// Attachments live on the device so they open without a connection: a copy is
// written into the app's own storage on native (expo-file-system), and into
// IndexedDB in the browser. The first copy is what the list points at, so the
// picked file can be deleted or its cache cleared without losing the note.

import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

// Every subject gets its own 100 MB budget for attachments, so one subject's
// past papers cannot crowd out another subject's notes.
export const DOCUMENT_SUBJECT_LIMIT = 100 * 1024 * 1024;

export type PickedDocument = {
  uri: string;
  name: string;
  size: number;
  mimeType: string;
};

export type StoredCopy = {
  uri: string; // where the copy lives, readable offline
  size: number; // the bytes it takes on this device
};

// How a file reached the reader: the platform viewer opened it, or the browser
// had to save it to Downloads because it blocked a new tab.
export type OpenOutcome = "viewer" | "download";

const FOLDER = "documents";
const WEB_DB = "exampulse-files";
const WEB_STORE = "documents";
const WEB_PREFIX = "browser:";

export function formatBytes(bytes: number) {
  if (!bytes) return "0 MB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function documentsFolder() {
  const folder = new Directory(Paths.document, FOLDER);
  if (!folder.exists) {
    folder.create({ intermediates: true, idempotent: true });
  }
  return folder;
}

function splitName(name: string) {
  const dot = name.lastIndexOf(".");
  const rawBase = dot > 0 ? name.slice(0, dot) : name;
  const base = rawBase.replace(/[^a-zA-Z0-9 _-]+/g, "").trim().replace(/\s+/g, "_").slice(0, 60);
  const extension = dot > 0 ? name.slice(dot).replace(/[^a-zA-Z0-9.]+/g, "") : "";
  return { base: base || "document", extension };
}

async function storeOnDevice(document: PickedDocument): Promise<StoredCopy> {
  const folder = documentsFolder();
  const { base, extension } = splitName(document.name);
  const destination = new File(folder, `${Date.now()}-${base}${extension}`);
  const source = new File(document.uri);
  await source.copy(destination);
  return {
    uri: destination.uri,
    size: destination.exists ? destination.size : document.size,
  };
}

async function openOnDevice(uri: string, mimeType: string): Promise<OpenOutcome> {
  const file = new File(uri);
  if (!file.exists) {
    throw new Error("This file is no longer on the device.");
  }
  const mime = mimeType || file.type || "application/octet-stream";
  const previewable = await file.canPreview({ mimeType: mime });
  if (!previewable) {
    throw new Error("No app on this device can open this file.");
  }
  await file.preview({ mimeType: mime });
  return "viewer";
}

async function removeFromDevice(uri: string) {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Already gone: the list entry is what matters.
  }
}

type BrowserRecord = {
  id: string;
  name: string;
  mimeType: string;
  blob: Blob;
};

function openBrowserDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(WEB_DB, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(WEB_STORE)) {
        db.createObjectStore(WEB_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Local file store failed."));
  });
}

function browserStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openBrowserDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(WEB_STORE, mode);
        const request = run(transaction.objectStore(WEB_STORE));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("Local file store failed."));
        transaction.oncomplete = () => db.close();
        transaction.onabort = () => {
          db.close();
          reject(transaction.error ?? new Error("Local file store failed."));
        };
      }),
  );
}

function browserKey(uri: string) {
  return uri.startsWith(WEB_PREFIX) ? uri.slice(WEB_PREFIX.length) : "";
}

async function storeInBrowser(document: PickedDocument): Promise<StoredCopy> {
  const response = await fetch(document.uri);
  const blob = await response.blob();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await browserStore("readwrite", (store) =>
    store.put({ id, name: document.name, mimeType: document.mimeType, blob }),
  );
  return { uri: `${WEB_PREFIX}${id}`, size: blob.size };
}

async function openInBrowser(uri: string): Promise<OpenOutcome> {
  const id = browserKey(uri);
  if (!id) throw new Error("This file is not stored in this browser.");
  const record = await browserStore<BrowserRecord | undefined>("readonly", (store) => store.get(id));
  if (!record) throw new Error("This file is no longer on the device.");

  const url = URL.createObjectURL(record.blob);
  const tab = window.open(url, "_blank");
  if (tab) {
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return "viewer";
  }

  // Pop-ups are blocked, so hand the file to the browser as a download: it is
  // still a local copy and opens with no connection.
  const link = document.createElement("a");
  link.href = url;
  link.download = record.name;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return "download";
}

async function removeFromBrowser(uri: string) {
  const id = browserKey(uri);
  if (!id) return;
  try {
    await browserStore("readwrite", (store) => store.delete(id));
  } catch {
    // Already gone: the list entry is what matters.
  }
}

export function storeDocument(document: PickedDocument): Promise<StoredCopy> {
  return Platform.OS === "web" ? storeInBrowser(document) : storeOnDevice(document);
}

export function openDocument(uri: string, mimeType: string): Promise<OpenOutcome> {
  return Platform.OS === "web" ? openInBrowser(uri) : openOnDevice(uri, mimeType);
}

export function removeDocument(uri: string): Promise<void> {
  return Platform.OS === "web" ? removeFromBrowser(uri) : removeFromDevice(uri);
}
