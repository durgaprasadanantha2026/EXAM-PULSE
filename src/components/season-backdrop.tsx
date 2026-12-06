import { StyleSheet, View } from "react-native";

import type { ColorScheme } from "../../theme";
import { seasonPalettes, type Season } from "../seasons";

type Props = {
  season: Season;
  scheme: ColorScheme;
};

// The season sits behind everything, so the cards keep their own surfaces and
// the page around them carries the colour: a tinted canvas, a pastel band on
// the top edge, a deep rail down both sides, a deep edge along the bottom and
// a flat pastel tile behind the pendulum.
export function SeasonBackdrop({ season, scheme }: Props) {
  const palette = seasonPalettes[season][scheme];

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.canvas }]} />
      <View style={styles.column}>
        <View style={[styles.tile, { backgroundColor: palette.band }]} />
        <View style={[styles.railLeft, { backgroundColor: palette.rail }]} />
        <View style={[styles.railRight, { backgroundColor: palette.rail }]} />
        <View style={[styles.band, { backgroundColor: palette.band }]} />
        <View style={[styles.edge, { backgroundColor: palette.edge }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Kept inside the same 560px column as the copy, so the frame hugs the
  // content on a wide screen instead of running to the window edges.
  column: {
    flex: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    overflow: "hidden",
  },
  tile: {
    position: "absolute",
    top: 10,
    right: -20,
    width: 100,
    height: 100,
  },
  railLeft: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 6,
  },
  railRight: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: 6,
  },
  band: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 8,
  },
  edge: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 8,
  },
});
