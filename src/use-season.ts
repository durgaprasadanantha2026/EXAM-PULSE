import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

import { seasonForMonth, type Season } from "./seasons";

const STORAGE_KEY = "exampulse.season";

const isSeason = (value: string | null): value is Season =>
  value === "spring" || value === "summer" || value === "autumn" || value === "winter";

// The page wears the season the calendar is in until the picker says otherwise;
// that choice is stored so it is still there on the next open.
export function useSeason() {
  const [season, setSeason] = useState<Season>(() => seasonForMonth(new Date().getMonth()));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (cancelled) return;
        if (isSeason(stored)) setSeason(stored);
        setHydrated(true);
      })
      .catch(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectSeason = useCallback((next: Season) => {
    setSeason(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  return { season, hydrated, selectSeason };
}
