import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  buildStudyPlan,
  formatDateInput,
  formatShortRange,
  parseDateInput,
  planAdvice,
  addDays,
  todayISO,
  type SubjectDraft,
} from "../study-plan";
import {
  createThemedStyles,
  fontMono,
  subjectAccents,
  themes,
  type ColorScheme,
  type SubjectTone,
} from "../../theme";
import { subjectIcons } from "../subject-meta";
import { PressButton } from "./press-button";

const TONES: { tone: SubjectTone; label: string }[] = [
  { tone: "physics", label: "PHYSICS" },
  { tone: "chemistry", label: "CHEM" },
  { tone: "maths", label: "MATHS" },
  { tone: "biology", label: "BIO" },
  { tone: "computing", label: "COMP" },
  { tone: "custom", label: "OTHER" },
];

const MODULE_LIMITS = { min: 1, max: 60 };
const DAILY_LIMITS = { min: 15, max: 480, step: 15 };
const REVISION_LIMITS = { min: 0, max: 3 };
const DEFAULT_LEAD_DAYS = 14;
const DEFAULT_MODULES = 8;
const DEFAULT_DAILY_MINUTES = 90;
const DEFAULT_REVISION_PASSES = 1;

type Props = {
  visible: boolean;
  scheme: ColorScheme;
  suggestedTone: SubjectTone;
  onClose: () => void;
  onSave: (draft: SubjectDraft) => void;
};

type StepperProps = {
  label: string;
  hint: string;
  display: string;
  value: number;
  step: number;
  min: number;
  max: number;
  scheme: ColorScheme;
  onChange: (value: number) => void;
};

function Stepper({
  label,
  hint,
  display,
  value,
  step,
  min,
  max,
  scheme,
  onChange,
}: StepperProps) {
  const styles = themedStyles[scheme];
  const colors = themes[scheme];

  return (
    <View style={styles.field}>
      <View style={styles.fieldHead}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={styles.fieldHint}>{hint}</Text>
      </View>
      <View style={styles.stepperRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label.toLowerCase()}`}
          disabled={value <= min}
          onPress={() => onChange(Math.max(min, value - step))}
          style={[styles.stepButton, value <= min && styles.stepButtonIdle]}
          hitSlop={6}
        >
          <Ionicons name="remove" size={14} color={colors.onSurface} />
        </Pressable>
        <View style={styles.stepValue}>
          <Text style={styles.stepNumber}>{display}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label.toLowerCase()}`}
          disabled={value >= max}
          onPress={() => onChange(Math.min(max, value + step))}
          style={[styles.stepButton, value >= max && styles.stepButtonIdle]}
          hitSlop={6}
        >
          <Ionicons name="add" size={14} color={colors.onSurface} />
        </Pressable>
      </View>
    </View>
  );
}

// The planner: asks the four questions a real plan needs — which subject, when
// the exam is, how many modules or chapters are left, how much time the student
// can give it every day, and how many revision passes those modules get — then
// shows the computed plan before anything is saved.
export function SubjectSheet({
  visible,
  scheme,
  suggestedTone,
  onClose,
  onSave,
}: Props) {
  const styles = themedStyles[scheme];
  const colors = themes[scheme];
  const [name, setName] = useState("");
  const [tone, setTone] = useState<SubjectTone>(suggestedTone);
  const [dateText, setDateText] = useState("");
  const [modules, setModules] = useState(DEFAULT_MODULES);
  const [dailyMinutes, setDailyMinutes] = useState(DEFAULT_DAILY_MINUTES);
  const [revisionPasses, setRevisionPasses] = useState(DEFAULT_REVISION_PASSES);
  const [error, setError] = useState("");

  // Every open starts clean: the suggested colour, a two-week lead and the
  // comfortable defaults, so nothing from a previous draft leaks in.
  useEffect(() => {
    if (!visible) return;
    setName("");
    setTone(suggestedTone);
    setDateText(formatDateInput(addDays(todayISO(), DEFAULT_LEAD_DAYS)));
    setModules(DEFAULT_MODULES);
    setDailyMinutes(DEFAULT_DAILY_MINUTES);
    setRevisionPasses(DEFAULT_REVISION_PASSES);
    setError("");
  }, [visible, suggestedTone]);

  const examDate = parseDateInput(dateText);
  const plan = useMemo(
    () =>
      examDate
        ? buildStudyPlan({ examDate, modules, dailyMinutes, revisionPasses })
        : null,
    [examDate, modules, dailyMinutes, revisionPasses],
  );

  const setLead = (days: number) => {
    setDateText(formatDateInput(addDays(todayISO(), days)));
    setError("");
  };

  const submit = () => {
    if (!name.trim()) {
      setError("Name the subject first.");
      return;
    }
    if (!examDate) {
      setError("Enter the exam date as DD/MM/YYYY.");
      return;
    }
    if (!plan || plan.status === "overdue") {
      setError("The exam date must be today or later.");
      return;
    }
    onSave({
      name: name.trim().replace(/\s+/g, " ").slice(0, 40),
      tone,
      examDate,
      modules: Math.round(modules),
      dailyMinutes: Math.round(dailyMinutes),
      revisionPasses: Math.round(revisionPasses),
    });
  };

  const revisionWindow =
    plan && plan.revisionDays > 0
      ? formatShortRange(plan.revisionStart, plan.revisionEnd)
      : "";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.backdrop}
      >
        <View style={styles.panel}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.eyebrow}>NEW SUBJECT</Text>
              <Text style={styles.title}>PLAN THE RUN-UP</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close the planner"
              onPress={onClose}
              hitSlop={10}
              style={styles.close}
            >
              <Ionicons name="close" size={16} color={colors.onSurface} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.field}>
              <View style={styles.fieldHead}>
                <Text style={styles.fieldLabel}>SUBJECT</Text>
                <Text style={styles.fieldHint}>NAME ON THE CARD</Text>
              </View>
              <TextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setError("");
                }}
                placeholder="E.G. PHYSICS · WAVES"
                placeholderTextColor={colors.muted}
                selectionColor={colors.onSurface}
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={40}
                accessibilityLabel="Subject name"
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <View style={styles.fieldHead}>
                <Text style={styles.fieldLabel}>EXAM DATE</Text>
                <Text style={styles.fieldHint}>WHEN IS THE EXAM?</Text>
              </View>
              <TextInput
                value={dateText}
                onChangeText={(text) => {
                  setDateText(text);
                  setError("");
                }}
                placeholder="DD/MM/YYYY"
                placeholderTextColor={colors.muted}
                selectionColor={colors.onSurface}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={10}
                accessibilityLabel="Exam date, day month year"
                style={styles.input}
              />
              <View style={styles.chipRow}>
                {[7, 14, 30].map((days) => (
                  <Pressable
                    key={days}
                    accessibilityRole="button"
                    accessibilityLabel={`Set the exam in ${days} days`}
                    onPress={() => setLead(days)}
                    style={styles.chip}
                  >
                    <Text style={styles.chipText}>{`+${days}D`}</Text>
                  </Pressable>
                ))}
                {examDate ? (
                  <Text style={styles.chipNote}>
                    {plan && plan.status !== "overdue"
                      ? `IN ${plan.daysToExam} DAYS`
                      : "IN THE PAST"}
                  </Text>
                ) : null}
              </View>
            </View>

            <Stepper
              label="MODULES / CHAPTERS"
              hint="HOW MUCH IS LEFT TO COVER"
              display={String(modules)}
              value={modules}
              step={1}
              min={MODULE_LIMITS.min}
              max={MODULE_LIMITS.max}
              scheme={scheme}
              onChange={setModules}
            />

            <Stepper
              label="STUDY TIME PER DAY"
              hint="WHAT YOU CAN GIVE EVERY DAY"
              display={`${dailyMinutes} MIN`}
              value={dailyMinutes}
              step={DAILY_LIMITS.step}
              min={DAILY_LIMITS.min}
              max={DAILY_LIMITS.max}
              scheme={scheme}
              onChange={setDailyMinutes}
            />

            <Stepper
              label="REVISION PASSES"
              hint="FULL REVIEWS BEFORE THE EXAM"
              display={
                revisionPasses === 0
                  ? "NONE"
                  : `${revisionPasses} ${revisionPasses === 1 ? "PASS" : "PASSES"}`
              }
              value={revisionPasses}
              step={1}
              min={REVISION_LIMITS.min}
              max={REVISION_LIMITS.max}
              scheme={scheme}
              onChange={setRevisionPasses}
            />

            <View style={styles.field}>
              <View style={styles.fieldHead}>
                <Text style={styles.fieldLabel}>SUBJECT COLOUR</Text>
                <Text style={styles.fieldHint}>CARD STRIPE AND SYMBOL</Text>
              </View>
              <View style={styles.chipRow}>
                {TONES.map((item) => {
                  const accent = subjectAccents[scheme][item.tone];
                  const active = item.tone === tone;
                  return (
                    <Pressable
                      key={item.tone}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`${item.label} colour`}
                      onPress={() => setTone(item.tone)}
                      style={[
                        styles.chip,
                        active && { borderColor: accent.bar, backgroundColor: accent.tint },
                      ]}
                    >
                      <Ionicons
                        name={subjectIcons[item.tone]}
                        size={11}
                        color={active ? accent.text : colors.muted}
                      />
                      <Text
                        style={[styles.chipText, active && { color: accent.text }]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {plan && plan.status !== "unplanned" ? (
              <View style={styles.preview}>
                <Text style={styles.previewLabel}>COMPUTED PLAN</Text>
                <Text style={styles.previewLine}>
                  {plan.status === "overdue"
                    ? "EXAM DATE IS IN THE PAST"
                    : `${plan.daysToExam} DAYS · ${modules} MODULES`}
                </Text>
                {plan.status !== "overdue" ? (
                  <>
                    <Text style={styles.previewLine}>
                      {`FIRST PASS ${plan.learningDays}D · REVISION ${plan.revisionDays}D`}
                    </Text>
                    <Text style={styles.previewLine}>
                      {`${plan.minutesPerModule} MIN / MODULE · ${plan.modulesPerDay.toFixed(1)} / DAY`}
                    </Text>
                    <Text style={styles.previewLine}>
                      {revisionWindow
                        ? `REVISION WINDOW ${revisionWindow}`
                        : "NO REVISION WINDOW"}
                    </Text>
                    <Text style={styles.previewAdvice}>{planAdvice(plan)}</Text>
                  </>
                ) : null}
              </View>
            ) : null}

            {error ? <Text style={styles.error}>{error}</Text> : null}
          </ScrollView>

          <View style={styles.footer}>
            <PressButton
              label="Cancel"
              variant="secondary"
              compact
              scheme={scheme}
              onPress={onClose}
              style={styles.footerCancel}
            />
            <PressButton
              label="Save subject"
              compact
              scheme={scheme}
              onPress={submit}
              style={styles.footerSave}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const themedStyles = createThemedStyles((colors) => ({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(9, 9, 11, 0.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
  },
  panel: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSecondary,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  eyebrow: {
    color: colors.muted,
    fontFamily: fontMono,
    fontSize: 9,
    letterSpacing: 2.2,
  },
  title: {
    color: colors.onSurface,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  close: {
    width: 26,
    height: 26,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 12,
  },
  field: {
    gap: 6,
  },
  fieldHead: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  fieldLabel: {
    color: colors.onSurface,
    fontFamily: fontMono,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  fieldHint: {
    color: colors.muted,
    fontFamily: fontMono,
    fontSize: 8,
    letterSpacing: 0.8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    color: colors.onSurface,
    fontFamily: fontMono,
    fontSize: 13,
    letterSpacing: 1.2,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  chipRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  chipText: {
    color: colors.onSurfaceSecondary,
    fontFamily: fontMono,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
  },
  chipNote: {
    color: colors.muted,
    fontFamily: fontMono,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  stepButton: {
    width: 40,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  stepButtonIdle: {
    opacity: 0.4,
  },
  stepValue: {
    flex: 1,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  stepNumber: {
    color: colors.onSurface,
    fontFamily: fontMono,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  preview: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceTertiary,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 5,
  },
  previewLabel: {
    color: colors.muted,
    fontFamily: fontMono,
    fontSize: 8,
    letterSpacing: 2,
  },
  previewLine: {
    color: colors.onSurface,
    fontFamily: fontMono,
    fontSize: 11,
    letterSpacing: 1,
  },
  previewAdvice: {
    color: colors.onSurfaceSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },
  error: {
    color: colors.error,
    fontFamily: fontMono,
    fontSize: 10,
    letterSpacing: 1,
  },
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerCancel: {
    width: 108,
  },
  footerSave: {
    flex: 1,
  },
}));
