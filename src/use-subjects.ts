import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

import type { Subject, SubjectDraft } from "./study-plan";

const STORAGE_KEY = "exampulse.subjects";

// The app opens on an empty board: a download has no tasks until the user adds
// their own exam, and Reset returns the list to exactly this state.
export function defaultSubjects(): Subject[] {
  return [];
}

function isSubject(value: unknown): value is Subject {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<Subject>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.tone === "string" &&
    typeof candidate.examDate === "string" &&
    typeof candidate.modules === "number" &&
    typeof candidate.dailyMinutes === "number" &&
    typeof candidate.revisionPasses === "number"
  );
}

export function useSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>(defaultSubjects);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (cancelled || !stored) return;
        try {
          const parsed: unknown = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.every(isSubject)) {
            setSubjects(parsed);
          }
        } catch {
          // Corrupt payload: start empty rather than blocking the screen.
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const commit = useCallback((next: Subject[]) => {
    setSubjects(next);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const addSubject = useCallback(
    (draft: SubjectDraft) => {
      const subject: Subject = {
        ...draft,
        id: `${draft.tone}-${Date.now().toString(36)}`,
      };
      setSubjects((current) => {
        const next = [...current, subject];
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
      return subject.id;
    },
    [],
  );

  // Reset clears every task the user added and drops back to the default board.
  const resetSubjects = useCallback(() => {
    commit(defaultSubjects());
  }, [commit]);

  return { subjects, hydrated, addSubject, resetSubjects };
}
