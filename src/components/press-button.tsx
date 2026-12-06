import * as Haptics from "expo-haptics";
import { useRef } from "react";
import {
  Animated,
  Easing,
  Pressable,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { createThemedStyles, fontMono, type ColorScheme } from "../../theme";

type Props = {
  label: string;
  onPress: () => void;
  scheme: ColorScheme;
  variant?: "primary" | "secondary";
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

// Brutalist plate: a solid face sitting on a hard offset edge, with an inset
// hairline and a square marker. Pressing drives the face 3px down onto its edge,
// so the button reads as a physical key, then springs back.
export function PressButton({
  label,
  onPress,
  scheme,
  variant = "primary",
  compact = false,
  style,
}: Props) {
  const styles = themedStyles[scheme];
  const press = useRef(new Animated.Value(0)).current;

  const faceTravel = press.interpolate({ inputRange: [0, 1], outputRange: [0, 3] });

  const pressIn = () => {
    press.stopAnimation();
    Animated.timing(press, {
      toValue: 1,
      duration: 90,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  };

  const pressOut = () => {
    press.stopAnimation();
    Animated.spring(press, {
      toValue: 0,
      speed: 22,
      bounciness: 8,
      useNativeDriver: false,
    }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress();
  };

  const tone =
    variant === "primary"
      ? {
          edge: styles.primaryEdge,
          face: styles.primaryFace,
          inset: styles.primaryInset,
          marker: styles.primaryMarker,
          label: styles.primaryLabel,
        }
      : {
          edge: styles.secondaryEdge,
          face: styles.secondaryFace,
          inset: styles.secondaryInset,
          marker: styles.secondaryMarker,
          label: styles.secondaryLabel,
        };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={handlePress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      style={[styles.pressable, style]}
    >
      <View style={[styles.edge, tone.edge]} />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.face,
          tone.face,
          compact && styles.faceCompact,
          { transform: [{ translateX: faceTravel }, { translateY: faceTravel }] },
        ]}
      >
        <View style={[styles.inset, tone.inset]} />
        <View style={[styles.marker, tone.marker]} />
        <Text style={[styles.label, tone.label, compact && styles.labelCompact]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const themedStyles = createThemedStyles((colors) => ({
  pressable: {
    paddingRight: 3,
    paddingBottom: 3,
  },
  edge: {
    position: "absolute",
    top: 3,
    left: 3,
    right: 0,
    bottom: 0,
  },
  face: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    paddingVertical: 15,
    paddingHorizontal: 14,
  },
  faceCompact: {
    paddingVertical: 9,
    paddingHorizontal: 10,
    gap: 6,
  },
  inset: {
    position: "absolute",
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderWidth: 1,
    opacity: 0.26,
  },
  marker: {
    width: 5,
    height: 5,
  },
  label: {
    fontFamily: fontMono,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
  labelCompact: {
    fontSize: 11,
    letterSpacing: 1.2,
  },

  primaryEdge: { backgroundColor: colors.brandSecondary },
  primaryFace: { backgroundColor: colors.brandPrimary, borderColor: colors.brandPrimary },
  primaryInset: { borderColor: colors.onBrandPrimary },
  primaryMarker: { backgroundColor: colors.onBrandPrimary },
  primaryLabel: { color: colors.onBrandPrimary },

  secondaryEdge: { backgroundColor: colors.borderStrong },
  secondaryFace: { backgroundColor: colors.surfaceSecondary, borderColor: colors.borderStrong },
  secondaryInset: { borderColor: colors.onSurface },
  secondaryMarker: { backgroundColor: colors.onSurface },
  secondaryLabel: { color: colors.onSurface },
}));
