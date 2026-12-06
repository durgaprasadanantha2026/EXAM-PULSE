import { Pressable, Text, View } from "react-native";

import {
  createThemedStyles,
  fontMono,
  type ColorScheme,
} from "../../theme";
import {
  seasonLabels,
  seasonOrder,
  seasonPalettes,
  type Season,
} from "../seasons";

type Props = {
  scheme: ColorScheme;
  season: Season;
  onSelect: (season: Season) => void;
};

// A four-stop season rail: the strip takes the active season's pastel band, and
// every chip carries that season's own colour, so all four are visible at once
// and the picked one is the filled chip.
export function SeasonPicker({ scheme, season, onSelect }: Props) {
  const styles = themedStyles[scheme];
  const palette = seasonPalettes[season][scheme];

  return (
    <View style={[styles.wrap, { backgroundColor: palette.band }]}>
      <Text style={styles.label}>SEASON</Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel="Season background"
        style={styles.track}
      >
        {seasonOrder.map((item) => {
          const active = item === season;
          const option = seasonPalettes[item][scheme];
          return (
            <Pressable
              key={item}
              accessibilityRole="radio"
              accessibilityLabel={`${seasonLabels[item].toLowerCase()} background`}
              accessibilityState={{ checked: active }}
              aria-checked={active}
              onPress={() => onSelect(item)}
              style={[
                styles.chip,
                active ? styles.chipActive : { borderColor: option.rail },
              ]}
            >
              <View style={[styles.swatch, { backgroundColor: option.swatch }]} />
              <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
                {seasonLabels[item]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const themedStyles = createThemedStyles((colors) => ({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  label: {
    color: colors.onSurface,
    fontFamily: fontMono,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  track: {
    flex: 1,
    flexDirection: "row",
    gap: 5,
  },
  chip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  chipActive: {
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSecondary,
  },
  swatch: {
    width: 8,
    height: 8,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  chipLabel: {
    color: colors.onSurfaceSecondary,
    fontFamily: fontMono,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  chipLabelActive: {
    color: colors.onSurface,
  },
}));
