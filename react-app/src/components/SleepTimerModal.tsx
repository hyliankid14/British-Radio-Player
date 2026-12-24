import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Switch,
  ScrollView
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "../theme/colors";
import { usePlayerStore } from "../store/playerStore";
import { Preferences } from "../storage/preferences";
import { useNow } from "../hooks/useNow";
import {
  SLEEP_TIMER_PRESETS_MINUTES,
  formatSleepTimerPresetLabel,
  formatSleepTimerRemaining,
  getSleepTimerRemainingMs
} from "../audio/sleepTimer";

export interface SleepTimerModalProps {
  visible: boolean;
  onClose: () => void;
}

export function SleepTimerModal({ visible, onClose }: SleepTimerModalProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  const sleepTimerMode = usePlayerStore((s) => s.sleepTimerMode);
  const sleepTimerEndAtMs = usePlayerStore((s) => s.sleepTimerEndAtMs);
  const currentStation = usePlayerStore((s) => s.currentStation);
  const currentShow = usePlayerStore((s) => s.currentShow);
  const currentEpisode = usePlayerStore((s) => s.currentEpisode);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);
  const setSleepTimerEndOfShow = usePlayerStore((s) => s.setSleepTimerEndOfShow);
  const setSleepTimerEndOfEpisode = usePlayerStore((s) => s.setSleepTimerEndOfEpisode);
  const extendSleepTimer = usePlayerStore((s) => s.extendSleepTimer);
  const cancelSleepTimer = usePlayerStore((s) => s.cancelSleepTimer);

  const [customMinutes, setCustomMinutes] = React.useState(20);
  const [fadeEnabled, setFadeEnabled] = React.useState<boolean>(() =>
    Preferences.getSetting<boolean>("pref_sleep_timer_fade", true)
  );

  const isTimedMode = sleepTimerMode === "duration" || sleepTimerMode === "end_of_show";
  const nowMs = useNow(1000, visible && (isTimedMode || !!currentShow?.endTimeMs));
  const remainingMs = isTimedMode ? getSleepTimerRemainingMs(sleepTimerEndAtMs, nowMs) : 0;
  const isActive =
    sleepTimerMode === "end_of_episode" || (isTimedMode && remainingMs > 0);

  const isPodcast = !currentStation && !!currentEpisode;
  const showEndTimeMs = currentShow?.endTimeMs;
  const canEndOfShow =
    !!currentStation &&
    typeof showEndTimeMs === "number" &&
    Number.isFinite(showEndTimeMs) &&
    showEndTimeMs > nowMs;

  const handleToggleFade = (next: boolean) => {
    setFadeEnabled(next);
    Preferences.setSetting("pref_sleep_timer_fade", next);
  };

  const handleStartPreset = (minutes: number) => {
    setSleepTimer(minutes);
    onClose();
  };

  const handleStartEndOfEpisode = () => {
    setSleepTimerEndOfEpisode();
    onClose();
  };

  const handleStartEndOfShow = () => {
    if (!canEndOfShow || !showEndTimeMs) return;
    setSleepTimerEndOfShow(showEndTimeMs);
    onClose();
  };

  const handleCancel = () => {
    cancelSleepTimer();
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surfaceContainer,
              paddingBottom: Math.max(16, insets.bottom + 8)
            }
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <MaterialIcons name="bedtime" size={22} color={theme.primary} />
              <Text style={[styles.title, { color: theme.onSurface }]}>Sleep timer</Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              accessibilityLabel="Close sleep timer"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialIcons name="close" size={22} color={theme.onSurfaceVariant} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
            {isActive ? (
              <View style={[styles.activeCard, { backgroundColor: theme.surfaceVariant }]}>
                <Text style={[styles.activeStatusLabel, { color: theme.onSurfaceVariant }]}>
                  {sleepTimerMode === "end_of_episode"
                    ? "Stops at end of episode"
                    : sleepTimerMode === "end_of_show"
                    ? "Stops at end of current show"
                    : "Playback stops in"}
                </Text>
                <Text style={[styles.activeCountdown, { color: theme.onSurface }]}>
                  {sleepTimerMode === "end_of_episode"
                    ? "End of episode"
                    : formatSleepTimerRemaining(remainingMs)}
                </Text>

                {isTimedMode ? (
                  <View style={styles.extendRow}>
                    <TouchableOpacity
                      style={[styles.extendButton, { backgroundColor: theme.surfaceContainer }]}
                      onPress={() => extendSleepTimer(5)}
                    >
                      <Text style={[styles.extendText, { color: theme.primary }]}>+5 min</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.extendButton, { backgroundColor: theme.surfaceContainer }]}
                      onPress={() => extendSleepTimer(10)}
                    >
                      <Text style={[styles.extendText, { color: theme.primary }]}>+10 min</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={[styles.cancelButton, { backgroundColor: theme.primary }]}
                  onPress={handleCancel}
                >
                  <Text style={[styles.cancelButtonText, { color: theme.onPrimary }]}>
                    Turn off timer
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.presetsGrid}>
                  {SLEEP_TIMER_PRESETS_MINUTES.map((minutes) => (
                    <TouchableOpacity
                      key={minutes}
                      style={[styles.presetChip, { backgroundColor: theme.surfaceVariant }]}
                      onPress={() => handleStartPreset(minutes)}
                    >
                      <Text style={[styles.presetText, { color: theme.onSurface }]}>
                        {formatSleepTimerPresetLabel(minutes)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={[styles.customRow, { backgroundColor: theme.surfaceVariant }]}>
                  <Text style={[styles.customLabel, { color: theme.onSurface }]}>Custom</Text>
                  <View style={styles.stepperGroup}>
                    <TouchableOpacity
                      style={[styles.stepperButton, { backgroundColor: theme.surfaceContainer }]}
                      onPress={() => setCustomMinutes((m) => Math.max(5, m - 5))}
                      accessibilityLabel="Decrease custom minutes"
                    >
                      <MaterialIcons name="remove" size={20} color={theme.onSurface} />
                    </TouchableOpacity>
                    <Text style={[styles.customValue, { color: theme.onSurface }]}>
                      {customMinutes} min
                    </Text>
                    <TouchableOpacity
                      style={[styles.stepperButton, { backgroundColor: theme.surfaceContainer }]}
                      onPress={() => setCustomMinutes((m) => Math.min(240, m + 5))}
                      accessibilityLabel="Increase custom minutes"
                    >
                      <MaterialIcons name="add" size={20} color={theme.onSurface} />
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    style={[styles.startCustomButton, { backgroundColor: theme.primary }]}
                    onPress={() => handleStartPreset(customMinutes)}
                  >
                    <Text style={[styles.startCustomText, { color: theme.onPrimary }]}>Start</Text>
                  </TouchableOpacity>
                </View>

                {isPodcast ? (
                  <TouchableOpacity
                    style={[styles.optionRow, { backgroundColor: theme.surfaceVariant }]}
                    onPress={handleStartEndOfEpisode}
                  >
                    <MaterialIcons name="podcasts" size={20} color={theme.primary} />
                    <Text style={[styles.optionText, { color: theme.onSurface }]}>
                      End of current episode
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {canEndOfShow && showEndTimeMs ? (
                  <TouchableOpacity
                    style={[styles.optionRow, { backgroundColor: theme.surfaceVariant }]}
                    onPress={handleStartEndOfShow}
                  >
                    <MaterialIcons name="schedule" size={20} color={theme.primary} />
                    <View style={styles.optionTextBlock}>
                      <Text style={[styles.optionText, { color: theme.onSurface }]}>
                        End of current show
                      </Text>
                      <Text style={[styles.optionSubtext, { color: theme.onSurfaceVariant }]}>
                        {formatSleepTimerRemaining(getSleepTimerRemainingMs(showEndTimeMs, nowMs))} remaining
                      </Text>
                    </View>
                  </TouchableOpacity>
                ) : null}
              </>
            )}

            <View style={[styles.fadeRow, { borderTopColor: theme.outlineVariant }]}>
              <View style={styles.fadeTextBlock}>
                <Text style={[styles.fadeTitle, { color: theme.onSurface }]}>
                  Fade out audio
                </Text>
                <Text style={[styles.fadeSubtitle, { color: theme.onSurfaceVariant }]}>
                  Gently lower volume over the final 10 seconds
                </Text>
              </View>
              <Switch
                value={fadeEnabled}
                onValueChange={handleToggleFade}
                trackColor={{ false: theme.surfaceVariant, true: theme.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.45)"
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 16,
    paddingHorizontal: 16,
    maxHeight: "80%"
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  title: {
    fontSize: 18,
    fontWeight: "700"
  },
  activeCard: {
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    marginBottom: 12
  },
  activeStatusLabel: {
    fontSize: 13,
    fontWeight: "500"
  },
  activeCountdown: {
    fontSize: 32,
    fontWeight: "700",
    marginTop: 4,
    marginBottom: 14,
    fontVariant: ["tabular-nums"]
  },
  extendRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12
  },
  extendButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10
  },
  extendText: {
    fontSize: 14,
    fontWeight: "700"
  },
  cancelButton: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center"
  },
  cancelButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700"
  },
  presetsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 12
  },
  presetChip: {
    width: "31%",
    flexGrow: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center"
  },
  presetText: {
    fontSize: 15,
    fontWeight: "600"
  },
  customRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10
  },
  customLabel: {
    fontSize: 15,
    fontWeight: "600"
  },
  stepperGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  stepperButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center"
  },
  customValue: {
    fontSize: 15,
    fontWeight: "700",
    minWidth: 56,
    textAlign: "center",
    fontVariant: ["tabular-nums"]
  },
  startCustomButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8
  },
  startCustomText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700"
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 10
  },
  optionTextBlock: {
    flex: 1
  },
  optionText: {
    fontSize: 15,
    fontWeight: "600"
  },
  optionSubtext: {
    fontSize: 12,
    marginTop: 2
  },
  fadeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    marginTop: 4,
    gap: 12
  },
  fadeTextBlock: {
    flex: 1
  },
  fadeTitle: {
    fontSize: 15,
    fontWeight: "600"
  },
  fadeSubtitle: {
    fontSize: 12,
    marginTop: 2
  }
});
