import { Ionicons } from "@expo/vector-icons";
import { Text, View, type DimensionValue } from "react-native";

import { subjectIcons } from "../subject-meta";
import {
  PLAN_STATUS_COPY,
  buildStudyPlan,
  formatShortRange,
  formatDate,
  type PlanStatus,
  type Subject,
} from "../study-plan";
import {
  createThemedStyles,
  fontMono,
  subjectAccents,
  themes,
  type ColorScheme,
} from "../../theme";

type Props = {
  subject: Subject;
  scheme: ColorScheme;
};

const STATUS_TONE: Record<PlanStatus, "success" | "warning" | "error" | "muted"> = {
  fits: "success",
  tight: "warning",
  late: "error",
  overdue: "error",
  unplanned: "muted",
};

export function SubjectCard({ subject, scheme }: Props) {
  const styles = themedStyles[scheme];
  const colors = themes[scheme];
  const accent = subjectAccents[scheme][subject.tone];
  const plan = buildStudyPlan(subject);
  const tone = STATUS_TONE[plan.status];
  const statusColor =
    tone === "success"
      ? colors.success
      : tone === "warning"
        ? colors.warning
        : tone === "error"
          ? colors.error
          : colors.muted;
  const fillWidth: DimensionValue = `${Math.round(Math.min(plan.loadRatio, 1) * 100)}%`;
  const countdown =
    plan.status === "unplanned"
      ? "NO DATE"
      : plan.status === "overdue"
        ? "PAST DUE"
        : `${plan.daysToExam}D`;
  const revision =
    plan.revisionDays > 0
      ? `REVISION ${subject.revisionPasses}× · ${formatShortRange(plan.revisionStart, plan.revisionEnd)}`
      : "NO REVISION BLOCK";

  return (
    <View style={[styles.card, { backgroundColor: accent.tint }]}>
      <View style={[styles.stripe, { backgroundColor: accent.bar }]} />
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={[styles.icon, { borderColor: accent.bar }]}>
            <Ionicons name={subjectIcons[subject.tone]} size={12} color={accent.text} />
          </View>
          <Text style={styles.name} numberOfLines={1}>
            {subject.name}
          </Text>
          <Text style={[styles.countdown, { color: accent.text }]}>{countdown}</Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>
            {plan.status === "unplanned" ? "EXAM —" : `EXAM ${formatDate(subject.examDate)}`}
          </Text>
          <Text style={styles.meta}>{`${subject.modules} MODULES`}</Text>
        </View>

        <View style={styles.track}>
          <View style={[styles.fill, { width: fillWidth, backgroundColor: statusColor }]} />
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>{`${plan.minutesPerModule} MIN / MODULE`}</Text>
          <Text style={styles.meta}>{`${plan.modulesPerDay.toFixed(1)} / DAY`}</Text>
        </View>

        <View style={styles.planRow}>
          <View style={[styles.statusTag, { borderColor: statusColor }]}>
            <Text style={[styles.statusText, { color: statusColor }]}>
              {PLAN_STATUS_COPY[plan.status]}
            </Text>
          </View>
          <Text style={styles.revision} numberOfLines={1}>
            {revision}
          </Text>
        </View>
      </View>
    </View>
  );
}

const themedStyles = createThemedStyles((colors) => ({
  card: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  stripe: {
    width: 5,
  },
  body: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
  },
  top: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  icon: {
    width: 22,
    height: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    flex: 1,
    color: colors.onSurface,
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
  countdown: {
    fontFamily: fontMono,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  meta: {
    color: colors.onSurfaceSecondary,
    fontFamily: fontMono,
    fontSize: 10,
    letterSpacing: 1,
  },
  track: {
    height: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceTertiary,
  },
  fill: {
    height: "100%",
  },
  planRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusTag: {
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  statusText: {
    fontFamily: fontMono,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  revision: {
    flex: 1,
    color: colors.onSurfaceSecondary,
    fontFamily: fontMono,
    fontSize: 9,
    letterSpacing: 0.6,
  },
}));
