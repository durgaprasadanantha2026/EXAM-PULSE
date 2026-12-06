import { useEffect, type ReactNode } from "react";
import { Animated, Platform, StyleSheet, View, useWindowDimensions } from "react-native";

import { themes, type ColorScheme, type ThemeColors } from "../../theme";

type Props = {
  progress: Animated.Value;
  scheme: ColorScheme;
  outgoing: ColorScheme | null;
  render: (scheme: ColorScheme, colors: ThemeColors) => ReactNode;
};

// Light changes the screen from one corner to the other: the new scheme is the
// full-screen base, and the outgoing scheme sits in a window pinned to the
// bottom-right corner. That window shrinks in both directions, so the new
// scheme is revealed from the top-left corner and sweeps across to the
// bottom-right. Hard-edged and flat, in keeping with the grid.
export function ThemeWipe({ progress, scheme, outgoing, render }: Props) {
  const { width, height } = useWindowDimensions();

  // The outgoing layer keeps focus inside a window that is about to be hidden.
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const active = document.activeElement as HTMLElement | null;
    active?.blur?.();
  }, [scheme]);

  const windowWidth = progress.interpolate({ inputRange: [0, 1], outputRange: [width, 0] });
  const windowHeight = progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] });

  return (
    <View style={styles.root}>
      <View style={styles.layer}>{render(scheme, themes[scheme])}</View>

      {outgoing ? (
        <Animated.View
          style={[
            styles.wipe,
            { width: windowWidth, height: windowHeight, backgroundColor: themes[outgoing].surface },
          ]}
          pointerEvents="none"
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <View style={[styles.wipeContent, { width, height }]}>
            {render(outgoing, themes[outgoing])}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  layer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  wipe: {
    position: "absolute",
    right: 0,
    bottom: 0,
    overflow: "hidden",
  },
  wipeContent: {
    position: "absolute",
    right: 0,
    bottom: 0,
  },
});
