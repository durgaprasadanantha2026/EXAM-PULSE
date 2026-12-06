import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";

import { defaultScheme, type ColorScheme } from "../theme";

const STORAGE_KEY = "exampulse.colorScheme";
const WIPE_MS = 560;

// Owns the active scheme. `progress` runs 0 → 1 for each switch and drives the
// corner wipe; `outgoing` is the scheme being wiped away, and is cleared once
// the wipe lands so only one tree stays mounted.
export function useThemeTransition() {
  const [scheme, setScheme] = useState<ColorScheme>(defaultScheme);
  const [outgoing, setOutgoing] = useState<ColorScheme | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const progress = useRef(new Animated.Value(1)).current;
  const schemeRef = useRef<ColorScheme>(defaultScheme);
  const busy = useRef(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (cancelled) return;
        if (stored === "light" || stored === "dark") {
          schemeRef.current = stored;
          setScheme(stored);
        }
        setHydrated(true);
      })
      .catch(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = useCallback(() => {
    if (busy.current) return;
    const next: ColorScheme = schemeRef.current === "dark" ? "light" : "dark";
    const previous = schemeRef.current;

    busy.current = true;
    schemeRef.current = next;
    setOutgoing(previous);
    setScheme(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});

    progress.stopAnimation();
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: WIPE_MS,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      busy.current = false;
      setOutgoing(null);
    });
  }, [progress]);

  return { scheme, outgoing, hydrated, progress, toggle };
}
