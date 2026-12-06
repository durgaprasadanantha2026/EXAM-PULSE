import * as Haptics from "expo-haptics";
import { useRef } from "react";
import { Animated, PanResponder, Pressable, View } from "react-native";

import { createThemedStyles, type ColorScheme } from "../../theme";

const THREAD_REST = 84;
const BOB_SIZE = 22;
const PULL_LIMIT = 44;
const PULL_TRIGGER = 16;
const STAGE_HEIGHT = 166;

// The pendulum's weight stays yellow in both schemes, with a darker rim so it
// reads as a solid bob rather than a flat dot.
const BOB_YELLOW = "#FACC15";
const BOB_CORE = "#FDE68A";
const BOB_EDGE = "#B45309";

// Real pendulum motion: θ'' = -(g/L)·sin θ - drag·θ', integrated in small fixed
// steps so a fast flick never explodes. GRAVITY is g/L for the 84px string,
// which puts a full swing at roughly 1.3 seconds.
const GRAVITY = 6.6; // s^-2
const SWING_DRAG = 0.9; // s^-1
const STRETCH_STIFFNESS = 190; // s^-2, the thread behaving as a spring
const STRETCH_DRAG = 9; // s^-1
const MAX_ANGLE = 0.62; // ~35 degrees, keeps the bob inside the stage
const FIXED_STEP = 1 / 240;
const MAX_STEP = 1 / 30;

type Props = {
  scheme: ColorScheme;
  onToggle: () => void;
};

type PendulumState = {
  angle: number; // radians from vertical
  speed: number; // radians per second
  stretch: number; // extra thread length in px
  stretchSpeed: number; // px per second
  dragging: boolean;
  frame: number | null;
  last: number;
};

// The simulation lives outside React: it writes straight into the two animated
// values, so no render happens per frame. The loop stops itself once the bob is
// hanging still, and starts again on the next pull, tap or release.
function createPendulum(angleDegrees: Animated.Value, stretchLength: Animated.Value) {
  const state: PendulumState = {
    angle: 0,
    speed: 0,
    stretch: 0,
    stretchSpeed: 0,
    dragging: false,
    frame: null,
    last: 0,
  };

  const integrate = (dt: number) => {
    let remaining = dt;
    while (remaining > 0) {
      const step = Math.min(FIXED_STEP, remaining);
      remaining -= step;

      const acceleration = -GRAVITY * Math.sin(state.angle) - SWING_DRAG * state.speed;
      state.speed += acceleration * step;
      state.angle += state.speed * step;

      if (Math.abs(state.angle) > MAX_ANGLE) {
        state.angle = Math.sign(state.angle) * MAX_ANGLE;
        state.speed *= -0.35; // the thread yanks on the bob at the extreme
      }

      if (!state.dragging) {
        const tension = -STRETCH_STIFFNESS * state.stretch - STRETCH_DRAG * state.stretchSpeed;
        state.stretchSpeed += tension * step;
        state.stretch += state.stretchSpeed * step;
        if (state.stretch < 0) {
          state.stretch = 0;
          if (state.stretchSpeed < 0) state.stretchSpeed = 0;
        }
      }
    }
  };

  const paint = () => {
    angleDegrees.setValue((state.angle * 180) / Math.PI);
    stretchLength.setValue(state.stretch);
  };

  const tick = (now: number) => {
    const dt = Math.min(Math.max((now - state.last) / 1000, 0), MAX_STEP);
    state.last = now;
    integrate(dt);
    paint();

    const settled =
      !state.dragging &&
      Math.abs(state.angle) < 0.004 &&
      Math.abs(state.speed) < 0.02 &&
      Math.abs(state.stretch) < 0.2 &&
      Math.abs(state.stretchSpeed) < 1;

    if (settled) {
      state.angle = 0;
      state.speed = 0;
      state.stretch = 0;
      state.stretchSpeed = 0;
      paint();
      state.frame = null;
      return;
    }
    state.frame = requestAnimationFrame(tick);
  };

  const start = () => {
    if (state.frame !== null) return;
    state.last = Date.now();
    state.frame = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (state.frame === null) return;
    cancelAnimationFrame(state.frame);
    state.frame = null;
  };

  return { state, start, stop, paint };
}

// One simulation shared by every mounted pendulum. Switching schemes swaps the
// whole screen tree, so keeping the values here means the bob carries on
// swinging across the wipe instead of snapping back to vertical.
const sharedAngle = new Animated.Value(0);
const sharedStretch = new Animated.Value(0);
const sharedPendulum = createPendulum(sharedAngle, sharedStretch);

// A pendulum: one thread hanging from a small mount, with a yellow bob at the
// end. Drag the bob down like a pull switch (or tap it) and the scheme flips:
// the thread stretches against its tension, releases, and the bob swings back
// and forth until the drag brings it to rest.
export function LampCord({ scheme, onToggle }: Props) {
  const styles = themedStyles[scheme];
  const angle = sharedAngle;
  const stretch = sharedStretch;
  const pendulum = useRef(sharedPendulum).current;
  const onToggleRef = useRef(onToggle);
  onToggleRef.current = onToggle;

  const commitPull = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onToggleRef.current();
  };

  const responder = useRef(
    PanResponder.create({
      // The bob claims the gesture as soon as a finger lands on it, so a press
      // never turns into a scroll and a drag never turns into a press.
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        // The hand holds the bob: pause the simulation and take over its state.
        const { state } = pendulum;
        state.dragging = true;
        pendulum.stop();
      },
      onPanResponderMove: (_event, gesture) => {
        const { state } = pendulum;
        state.dragging = true;
        state.stretch = Math.min(Math.max(gesture.dy, 0), PULL_LIMIT);
        state.stretchSpeed = 0;
        // Horizontal travel swings the thread about its pivot.
        const reach = THREAD_REST + state.stretch;
        state.angle = Math.min(Math.max(gesture.dx / reach, -MAX_ANGLE), MAX_ANGLE);
        state.speed = 0;
        pendulum.paint();
      },
      onPanResponderRelease: (_event, gesture) => {
        const { state } = pendulum;
        const travel = Math.hypot(gesture.dx, gesture.dy);
        const triggered = state.stretch >= PULL_TRIGGER;
        state.dragging = false;

        if (travel < 6) {
          // A tap is the same switch, pulled at its lightest.
          state.stretch = 0;
          state.stretchSpeed = 0;
          state.speed = state.angle >= 0 ? 3.6 : -3.6;
          pendulum.paint();
          pendulum.start();
          commitPull();
          return;
        }

        // Snap the thread back under tension and hand the flick to gravity.
        state.stretchSpeed = -state.stretch * 14;
        state.speed = Math.min(Math.max(gesture.vx * 0.12, -5), 5) + state.angle * 2.4;
        pendulum.start();
        if (triggered) commitPull();
      },
      onPanResponderTerminate: () => {
        const { state } = pendulum;
        state.dragging = false;
        state.stretchSpeed = -state.stretch * 14;
        pendulum.start();
      },
    }),
  ).current;

  const lit = scheme === "dark";
  const rotate = angle.interpolate({
    inputRange: [-35, 35],
    outputRange: ["-35deg", "35deg"],
  });
  const threadHeight = stretch.interpolate({
    inputRange: [0, PULL_LIMIT],
    outputRange: [THREAD_REST, THREAD_REST + PULL_LIMIT],
  });

  const tap = () => {
    const { state } = pendulum;
    if (state.frame !== null) return; // an existing swing is already in flight
    state.speed = state.angle >= 0 ? 3.6 : -3.6;
    pendulum.start();
    commitPull();
  };

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Pendulum: pull to switch between light and dark mode"
      accessibilityState={{ checked: lit }}
      aria-checked={lit}
      onPress={tap}
      style={styles.hitArea}
    >
      <View style={styles.stage} {...responder.panHandlers}>
        <Animated.View style={[styles.pendulum, { transform: [{ rotate }] }]}>
          <View style={styles.rose} />
          <View style={styles.pin} />
          <Animated.View style={[styles.thread, { height: threadHeight }]} />
          <View style={styles.knot} />
          <View style={styles.collar} />
          <View style={styles.bob}>
            <View style={styles.bobCore} />
          </View>
        </Animated.View>
      </View>
    </Pressable>
  );
}

const themedStyles = createThemedStyles((colors) => ({
  hitArea: {
    alignItems: "center",
  },
  stage: {
    alignItems: "center",
    height: STAGE_HEIGHT,
    width: "100%",
  },
  // The sway pivots at the mount, so the thread and bob swing as one.
  pendulum: {
    alignItems: "center",
    transformOrigin: "top center",
  },
  // A pendulum reads in three parts: the ceiling rose it pins to, the taut
  // string, and the plumb bob it carries. The knot and collar are the join.
  rose: {
    width: 22,
    height: 4,
    borderWidth: 1,
    borderColor: colors.lampPlasticEdge,
    backgroundColor: colors.lampPlastic,
  },
  pin: {
    width: 3,
    height: 2,
    backgroundColor: colors.lampSocket,
  },
  thread: {
    width: 1,
    backgroundColor: colors.lampCord,
  },
  knot: {
    width: 5,
    height: 4,
    backgroundColor: colors.lampCord,
  },
  collar: {
    width: 7,
    height: 5,
    borderWidth: 1,
    borderColor: colors.lampPlasticEdge,
    backgroundColor: colors.lampSocket,
  },
  bob: {
    width: BOB_SIZE,
    height: BOB_SIZE,
    borderRadius: BOB_SIZE / 2,
    borderWidth: 1,
    borderColor: BOB_EDGE,
    backgroundColor: BOB_YELLOW,
    alignItems: "center",
    justifyContent: "center",
  },
  bobCore: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: BOB_EDGE,
    backgroundColor: BOB_CORE,
  },
}));
