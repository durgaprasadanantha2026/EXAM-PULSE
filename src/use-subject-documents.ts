import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import { useCallback, useEffect, useState } from "react";

import {
  DOCUMENT_SUBJECT_LIMIT,
  formatBytes,
  openDocument,
  removeDocument,
  storeDocument,
  type PickedDocument,
} from "./document-storage";

const STORAGE_KEY = "exampulse.documents";

export type SubjectDocument = {
  id: string;
  name: string;
  size: number; // bytes on this device
  mimeType: string;
  uri: string; // the on-device copy the row opens
};

export type DocumentMap = Record<string, SubjectDocument[]>;

export type DocumentNotice = {
  tone: "info" | "error";
  text: string;
};

async function pickDocuments(): Promise<PickedDocument[]> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (result.canceled) return [];
    return result.assets.map((asset) => ({
      uri: asset.uri,
      name: asset.name,
      size: asset.size ?? 0,
      mimeType: asset.mimeType ?? "application/octet-stream",
    }));
  } catch {
    return [];
  }
}

function isDocument(value: unknown): value is SubjectDocument {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<SubjectDocument>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.size === "number" &&
    typeof candidate.mimeType === "string" &&
    typeof candidate.uri === "string" &&
    candidate.uri.length > 0
  );
}

function sumFiles(files: SubjectDocument[]) {
  return files.reduce((total, file) => total + file.size, 0);
}

// Documents are grouped by subject and copied onto the device, so a note or past
// paper opens with no connection. Each subject keeps its own 100 MB budget; the
// list stores what is there and the store holds the files.
export function useSubjectDocuments() {
  const [documents, setDocuments] = useState<DocumentMap>({});
  const [notice, setNotice] = useState<DocumentNotice | null>(null);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (cancelled || !stored) return;
        try {
          const parsed: unknown = JSON.parse(stored);
          if (!parsed || typeof parsed !== "object") return;
          const next: DocumentMap = {};
          for (const [subjectId, list] of Object.entries(parsed as Record<string, unknown>)) {
            if (!Array.isArray(list)) continue;
            const files = list.filter(isDocument);
            if (files.length) next[subjectId] = files;
          }
          setDocuments(next);
        } catch {
          // Corrupt payload: start empty instead of crashing.
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const commit = useCallback((updater: (current: DocumentMap) => DocumentMap) => {
    setDocuments((current) => {
      const next = updater(current);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const upload = useCallback(
    async (subjectId: string) => {
      const picked = await pickDocuments();
      if (!picked.length) return;

      let used = sumFiles(documents[subjectId] ?? []);
      const accepted: SubjectDocument[] = [];
      const problems: string[] = [];

      const noRoom = () =>
        `${formatBytes(Math.max(DOCUMENT_SUBJECT_LIMIT - used, 0))} left for this subject`;

      for (const asset of picked) {
        if (asset.size > 0 && used + asset.size > DOCUMENT_SUBJECT_LIMIT) {
          problems.push(`${asset.name} does not fit — ${noRoom()}`);
          continue;
        }

        try {
          const copy = await storeDocument(asset);
          if (used + copy.size > DOCUMENT_SUBJECT_LIMIT) {
            await removeDocument(copy.uri);
            problems.push(`${asset.name} does not fit — ${noRoom()}`);
            continue;
          }
          accepted.push({
            id: `${subjectId}-${Date.now()}-${accepted.length}`,
            name: asset.name,
            size: copy.size,
            mimeType: asset.mimeType,
            uri: copy.uri,
          });
          used += copy.size;
        } catch {
          problems.push(`${asset.name} could not be saved`);
        }
      }

      if (accepted.length) {
        commit((current) => ({
          ...current,
          [subjectId]: [...(current[subjectId] ?? []), ...accepted],
        }));
      }

      setNotice(
        problems.length
          ? { tone: "error", text: `${problems.join(". ")}.` }
          : {
              tone: "info",
              text: `${accepted.length} ${accepted.length === 1 ? "file" : "files"} saved on this device.`,
            },
      );
    },
    [commit, documents],
  );

  const open = useCallback(async (file: SubjectDocument) => {
    try {
      const outcome = await openDocument(file.uri, file.mimeType);
      setNotice(
        outcome === "download"
          ? { tone: "info", text: `${file.name} was saved to your downloads — open it from there.` }
          : null,
      );
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "This file cannot be opened.",
      });
    }
  }, []);

  const remove = useCallback(
    (subjectId: string, documentId: string) => {
      const target = (documents[subjectId] ?? []).find((file) => file.id === documentId);
      if (target) removeDocument(target.uri).catch(() => {});
      commit((current) => ({
        ...current,
        [subjectId]: (current[subjectId] ?? []).filter((file) => file.id !== documentId),
      }));
    },
    [commit, documents],
  );

  // Reset wipes the attachments and the copies they made on the device.
  const clearAll = useCallback(() => {
    for (const list of Object.values(documents)) {
      for (const file of list) removeDocument(file.uri).catch(() => {});
    }
    setNotice(null);
    commit(() => ({}));
  }, [commit, documents]);

  return {
    documents,
    notice,
    limitBytes: DOCUMENT_SUBJECT_LIMIT,
    upload,
    open,
    remove,
    clearAll,
  };
}
