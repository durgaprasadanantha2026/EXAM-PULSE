import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View, type DimensionValue } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DOCUMENT_SUBJECT_LIMIT, formatBytes } from "../src/document-storage";
import { LampCord } from "../src/components/lamp-cord";
import { PressButton } from "../src/components/press-button";
import { SeasonBackdrop } from "../src/components/season-backdrop";
import { SeasonPicker } from "../src/components/season-picker";
import { SubjectCard } from "../src/components/subject-card";
import { SubjectSheet } from "../src/components/subject-sheet";
import { ThemeWipe } from "../src/components/theme-wipe";
import { subjectIcons } from "../src/subject-meta";
import type { Subject } from "../src/study-plan";
import { useSubjects } from "../src/use-subjects";
import { useThemeTransition } from "../src/theme-transition";
import { useSubjectDocuments, type DocumentMap, type DocumentNotice, type SubjectDocument } from "../src/use-subject-documents";
import { useUserName } from "../src/use-user-name";
import { useSeason } from "../src/use-season";
import {
  createThemedStyles,
  fontMono,
  subjectAccents,
  themes,
  type ColorScheme,
  type SubjectTone,
  type ThemeColors,
} from "../theme";
import type { Season } from "../src/seasons";

const TONE_ORDER: SubjectTone[] = [
  "physics",
  "chemistry",
  "maths",
  "biology",
  "computing",
  "custom",
];

type PaneProps = {
  scheme: ColorScheme;
  season: Season;
  colors: ThemeColors;
  subjects: Subject[];
  name: string;
  documents: DocumentMap;
  notice: DocumentNotice | null;
  limitBytes: number;
  onSaveName: (name: string) => void;
  onAddSubject: () => void;
  onResetSubjects: () => void;
  onToggle: () => void;
  onSelectSeason: (season: Season) => void;
  onUpload: (subjectId: string) => void;
  onRemoveDocument: (subjectId: string, documentId: string) => void;
  onOpenDocument: (document: SubjectDocument) => void;
};

function HomePane({
  scheme,
  season,
  colors,
  subjects,
  name,
  documents,
  notice,
  limitBytes,
  onSaveName,
  onAddSubject,
  onResetSubjects,
  onToggle,
  onSelectSeason,
  onUpload,
  onRemoveDocument,
  onOpenDocument,
}: PaneProps) {
  const styles = themedStyles[scheme];
  const [draft, setDraft] = useState("");

  const submitName = () => {
    if (!draft.trim()) return;
    onSaveName(draft);
    setDraft("");
  };

  const documentCount = Object.values(documents).reduce((total, list) => total + list.length, 0);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <SeasonBackdrop season={season} scheme={scheme} />
      <View style={styles.frame}>
        <View style={styles.masthead}>
          <View style={styles.info}>
            <Text style={styles.wordmark}>EXAMPULSE</Text>
            <Text style={styles.tagline}>ZERO-BLOAT SPRINT PLANNER</Text>
            <View style={styles.modeBadge}>
              <Text style={styles.modeText}>{scheme === "dark" ? "DARK" : "LIGHT"}</Text>
            </View>
          </View>
          <View style={styles.lampCorner}>
            <LampCord scheme={scheme} onToggle={onToggle} />
          </View>
        </View>

        <View style={styles.rule} />

        <SeasonPicker scheme={scheme} season={season} onSelect={onSelectSeason} />

        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.motivation}>
            <Text style={styles.motivationKicker}>TODAY&apos;S MISSION</Text>
            <Text style={styles.motivationTitle}>
              {name ? `GO ALL IN, ${name.toUpperCase()}` : "GO ALL IN."}
            </Text>
            <Text style={styles.motivationLine}>
              {name
                ? `Three takeaways per sprint, ${name}. No exceptions.`
                : "Write your name, then sprint 25 minutes and log 3 takeaways."}
            </Text>
            <View style={styles.nameRow}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={submitName}
                placeholder={name ? "CHANGE NAME" : "ENTER YOUR NAME"}
                placeholderTextColor={colors.muted}
                selectionColor={colors.onSurface}
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="done"
                maxLength={24}
                accessibilityLabel="Your name"
                style={styles.nameInput}
              />
              <PressButton
                label="Set"
                compact
                scheme={scheme}
                onPress={submitName}
                style={styles.nameAction}
              />
            </View>
          </View>

          <View style={styles.sectionRow}>
            <Text style={styles.sectionLabel}>SUBJECTS</Text>
            <Text style={styles.sectionCount}>{String(subjects.length).padStart(2, "0")}</Text>
          </View>
          <Text style={styles.sectionHint}>
            Each card counts down to the exam and divides the modules over the days left.
          </Text>
          {subjects.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>NO TASKS YET</Text>
              <Text style={styles.emptyCopy}>
                Add your first subject with its exam date. ExamPulse splits the modules across the
                days left and books the revision passes.
              </Text>
            </View>
          ) : null}
          {subjects.map((subject) => (
            <SubjectCard key={subject.id} subject={subject} scheme={scheme} />
          ))}

          <View style={styles.sectionRow}>
            <Text style={styles.sectionLabel}>DOCUMENTS</Text>
            <Text style={styles.sectionCount}>{String(documentCount).padStart(2, "0")}</Text>
          </View>
          <Text style={styles.sectionHint}>
            {`Notes and PDFs are copied onto this device; each subject keeps up to ${formatBytes(DOCUMENT_SUBJECT_LIMIT)}.`}
          </Text>
          {subjects.length === 0 ? (
            <Text style={styles.docEmpty}>Add a subject to attach its papers.</Text>
          ) : null}
          {subjects.map((subject) => {
            const accent = subjectAccents[scheme][subject.tone];
            const files = documents[subject.id] ?? [];
            const usedBytes = files.reduce((total, file) => total + file.size, 0);
            const usedRatio = limitBytes > 0 ? Math.min(usedBytes / limitBytes, 1) : 0;
            const usedFill: DimensionValue = `${Math.round(usedRatio * 100)}%`;
            return (
              <View key={subject.id} style={[styles.docGroup, { borderColor: accent.bar }]}>
                <View style={styles.docHead}>
                  <View style={[styles.docBadge, { borderColor: accent.bar }]}>
                    <Ionicons name={subjectIcons[subject.tone]} size={11} color={accent.text} />
                  </View>
                  <Text style={styles.docSubject} numberOfLines={1}>
                    {subject.name}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Upload documents for ${subject.name}`}
                    onPress={() => onUpload(subject.id)}
                    style={styles.upload}
                  >
                    <Ionicons name="cloud-upload-outline" size={12} color={colors.onSurface} />
                    <Text style={styles.uploadLabel}>UPLOAD</Text>
                  </Pressable>
                </View>

                <View style={styles.storageHead}>
                  <Text style={styles.storageLabel}>ON THIS DEVICE</Text>
                  <Text style={styles.storageValue}>
                    {`${formatBytes(usedBytes)} / ${formatBytes(limitBytes)}`}
                  </Text>
                </View>
                <View style={styles.storageTrack}>
                  <View style={[styles.storageFill, { width: usedFill }]} />
                </View>

                {files.length ? (
                  files.map((file) => (
                    <View key={file.id} style={styles.docRow}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${file.name}`}
                        onPress={() => onOpenDocument(file)}
                        style={styles.docOpen}
                      >
                        <Ionicons name="document-text-outline" size={12} color={accent.text} />
                        <Text style={styles.docName} numberOfLines={1}>
                          {file.name}
                        </Text>
                      </Pressable>
                      <Text style={styles.docSize}>{formatBytes(file.size)}</Text>
                      <Text style={styles.docTag}>ON DEVICE</Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${file.name}`}
                        onPress={() => onRemoveDocument(subject.id, file.id)}
                        hitSlop={10}
                      >
                        <Ionicons name="close" size={14} color={colors.muted} />
                      </Pressable>
                    </View>
                  ))
                ) : (
                  <Text style={styles.docEmpty}>No documents yet.</Text>
                )}
              </View>
            );
          })}

          {notice ? (
            <Text style={[styles.docNotice, notice.tone === "info" && styles.docNoticeInfo]}>
              {notice.text}
            </Text>
          ) : null}

          <Text style={styles.footnote}>PULL THE LAMP CORD TO FLIP THE THEME</Text>
        </ScrollView>

        <View style={styles.actions}>
          <PressButton
            label="Add subject"
            scheme={scheme}
            onPress={onAddSubject}
            style={styles.primaryAction}
          />
          <PressButton
            label="Reset"
            variant="secondary"
            scheme={scheme}
            onPress={onResetSubjects}
            style={styles.secondaryAction}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

// First run: the planner stays behind this until the user gives a name, which
// is what the mission card uses for its title.
function NameGate({
  scheme,
  season,
  onSave,
}: {
  scheme: ColorScheme;
  season: Season;
  onSave: (name: string) => void;
}) {
  const styles = themedStyles[scheme];
  const [draft, setDraft] = useState("");

  const submit = () => {
    if (!draft.trim()) return;
    onSave(draft);
    setDraft("");
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <SeasonBackdrop season={season} scheme={scheme} />
      <View style={styles.frame}>
        <View style={styles.gateTop}>
          <Text style={styles.wordmark}>EXAMPULSE</Text>
          <Text style={styles.tagline}>ZERO-BLOAT SPRINT PLANNER</Text>
        </View>
        <View style={styles.rule} />

        <View style={styles.gateBody}>
          <Text style={styles.gateKicker}>FIRST RUN</Text>
          <Text style={styles.gateTitle}>WHAT SHOULD{"\n"}WE CALL YOU?</Text>
          <Text style={styles.gateCopy}>
            Your name titles the daily mission. It stays on this device and is never sent anywhere.
          </Text>
          <View style={styles.nameRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={submit}
              placeholder="YOUR NAME"
              placeholderTextColor={themes[scheme].muted}
              selectionColor={themes[scheme].onSurface}
              autoCapitalize="words"
              autoCorrect={false}
              autoFocus
              returnKeyType="done"
              maxLength={24}
              accessibilityLabel="Your name"
              style={styles.nameInput}
            />
            <PressButton
              label="Set"
              compact
              scheme={scheme}
              onPress={submit}
              style={styles.nameAction}
            />
          </View>
        </View>

        <Text style={styles.footnote}>NO ACCOUNT · NO SUBSCRIPTION · YOUR TASKS, YOUR PACE</Text>
      </View>
    </SafeAreaView>
  );
}

export default function Index() {
  const { scheme, outgoing, hydrated: themeReady, progress, toggle } = useThemeTransition();
  const { season, hydrated: seasonReady, selectSeason } = useSeason();
  const { name, hydrated: nameReady, saveName } = useUserName();
  const { documents, notice, limitBytes, upload, open, remove, clearAll } = useSubjectDocuments();
  const { subjects, hydrated: subjectsReady, addSubject, resetSubjects } = useSubjects();
  const [adding, setAdding] = useState(false);

  // Reset is the one button that clears the whole board: every task and every
  // attached document goes back to the empty state the app ships with.
  const resetAll = useCallback(() => {
    setAdding(false);
    resetSubjects();
    clearAll();
  }, [resetSubjects, clearAll]);

  // Suggest the next unused colour so new cards keep a distinct identity.
  const suggestedTone = useMemo<SubjectTone>(
    () => TONE_ORDER.find((tone) => !subjects.some((item) => item.tone === tone)) ?? "custom",
    [subjects],
  );

  const saveSubject = useCallback(
    (draft: Parameters<typeof addSubject>[0]) => {
      addSubject(draft);
      setAdding(false);
    },
    [addSubject],
  );

  if (!themeReady || !subjectsReady || !nameReady || !seasonReady) {
    return <View style={{ flex: 1, backgroundColor: "#FAFAFA" }} />;
  }

  // Nothing is stored on a fresh install, so the app asks for the name before
  // it shows the planner.
  if (!name) {
    return <NameGate scheme={scheme} season={season} onSave={saveName} />;
  }

  return (
    <>
      <ThemeWipe
        progress={progress}
        scheme={scheme}
        outgoing={outgoing}
        render={(paneScheme, colors) => (
          <HomePane
            scheme={paneScheme}
            season={season}
            colors={colors}
            subjects={subjects}
            name={name}
            documents={documents}
            notice={notice}
            limitBytes={limitBytes}
            onSaveName={saveName}
            onAddSubject={() => setAdding(true)}
            onResetSubjects={resetAll}
            onToggle={toggle}
            onSelectSeason={selectSeason}
            onUpload={upload}
            onRemoveDocument={remove}
            onOpenDocument={open}
          />
        )}
      />
      <SubjectSheet
        visible={adding}
        scheme={scheme}
        suggestedTone={suggestedTone}
        onClose={() => setAdding(false)}
        onSave={saveSubject}
      />
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
    </>
  );
}

const themedStyles = createThemedStyles((colors) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: "center",
  },
  frame: {
    flex: 1,
    width: "100%",
    maxWidth: 560,
    paddingHorizontal: 16,
  },
  masthead: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  // The lamp hangs off the top-right corner of the page, so the cord starts at
  // the very top edge and the shade bleeds to the right edge.
  lampCorner: {
    width: 76,
    marginRight: -8,
    alignItems: "center",
  },
  info: {
    flex: 1,
    paddingTop: 12,
    gap: 6,
    alignItems: "flex-start",
  },
  wordmark: {
    color: colors.onSurface,
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: 2.6,
  },
  tagline: {
    color: colors.onSurfaceSecondary,
    fontFamily: fontMono,
    fontSize: 9,
    letterSpacing: 1.8,
    marginTop: 6,
  },
  modeBadge: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  modeText: {
    color: colors.onSurface,
    fontFamily: fontMono,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.6,
  },
  rule: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 10,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingTop: 8,
    paddingBottom: 12,
    gap: 10,
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingTop: 10,
  },
  sectionLabel: {
    color: colors.onSurface,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 2,
  },
  sectionCount: {
    color: colors.onSurfaceSecondary,
    fontFamily: fontMono,
    fontSize: 12,
  },
  sectionHint: {
    color: colors.onSurfaceSecondary,
    fontSize: 11,
    marginTop: -6,
  },
  emptyCard: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 6,
  },
  emptyTitle: {
    color: colors.onSurface,
    fontFamily: fontMono,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.8,
  },
  emptyCopy: {
    color: colors.onSurfaceSecondary,
    fontSize: 11,
    lineHeight: 17,
  },
  motivation: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 8,
  },
  motivationKicker: {
    color: colors.muted,
    fontFamily: fontMono,
    fontSize: 9,
    letterSpacing: 2.2,
  },
  motivationTitle: {
    color: colors.onSurface,
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 1,
  },
  motivationLine: {
    color: colors.onSurfaceSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  nameInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    color: colors.onSurface,
    fontFamily: fontMono,
    fontSize: 12,
    letterSpacing: 1.4,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  nameAction: {
    width: 78,
  },
  gateTop: {
    paddingTop: 16,
    gap: 6,
  },
  gateBody: {
    marginTop: 56,
    gap: 12,
  },
  gateKicker: {
    color: colors.muted,
    fontFamily: fontMono,
    fontSize: 9,
    letterSpacing: 2.4,
  },
  gateTitle: {
    color: colors.onSurface,
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: 0.6,
    lineHeight: 36,
  },
  gateCopy: {
    color: colors.onSurfaceSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 6,
  },
  docGroup: {
    borderWidth: 1,
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 8,
  },
  docHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  docBadge: {
    width: 20,
    height: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  docSubject: {
    flex: 1,
    color: colors.onSurface,
    fontSize: 13,
    fontWeight: "600",
  },
  upload: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  uploadLabel: {
    color: colors.onSurface,
    fontFamily: fontMono,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: 8,
  },
  docName: {
    flex: 1,
    color: colors.onSurfaceSecondary,
    fontFamily: fontMono,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  docSize: {
    color: colors.muted,
    fontFamily: fontMono,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  docEmpty: {
    color: colors.muted,
    fontFamily: fontMono,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  footnote: {
    color: colors.muted,
    fontFamily: fontMono,
    fontSize: 9,
    letterSpacing: 1.6,
    textAlign: "center",
    marginTop: 8,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    paddingTop: 12,
    paddingBottom: 8,
  },
  primaryAction: {
    flex: 1,
  },
  secondaryAction: {
    width: 118,
  },
  storageHead: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  storageLabel: {
    color: colors.onSurface,
    fontFamily: fontMono,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.6,
  },
  storageValue: {
    color: colors.onSurfaceSecondary,
    fontFamily: fontMono,
    fontSize: 10,
    letterSpacing: 0.6,
  },
  storageTrack: {
    height: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceTertiary,
  },
  storageFill: {
    height: "100%",
    backgroundColor: colors.brandPrimary,
  },
  docOpen: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  docTag: {
    color: colors.onSurfaceSecondary,
    fontFamily: fontMono,
    fontSize: 8,
    letterSpacing: 0.8,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  docNotice: {
    color: colors.error,
    fontFamily: fontMono,
    fontSize: 10,
    letterSpacing: 0.6,
    lineHeight: 15,
  },
  docNoticeInfo: {
    color: colors.onSurfaceSecondary,
  },
}));
