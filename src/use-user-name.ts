import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "exampulse.userName";
const MAX_LENGTH = 24;

// The name behind the motivational title. Kept as typed (trimmed and collapsed)
// so it reads naturally in a sentence. A fresh install has no name, which is
// what puts the name screen in front of the planner on first launch.
export function useUserName() {
  const [name, setName] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!cancelled && stored) setName(stored);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveName = useCallback((raw: string) => {
    const clean = raw.trim().replace(/\s+/g, " ").slice(0, MAX_LENGTH);
    if (!clean) return;
    setName(clean);
    AsyncStorage.setItem(STORAGE_KEY, clean).catch(() => {});
  }, []);

  return { name, hydrated, saveName };
}
