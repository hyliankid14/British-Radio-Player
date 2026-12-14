import React, { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { Station, StationCategory, StationRepository } from "../data/stations";
import { StationLogo } from "../components/StationLogo";
import { useAppTheme } from "../theme/colors";
import { usePlayerStore } from "../store/playerStore";

const TV_ACCENT = "#F52784";

interface StationShelfProps {
  title: string;
  stations: Station[];
  currentStationId?: string;
  firstShelf?: boolean;
  onPlay: (station: Station) => void;
}

function StationShelf({
  title,
  stations,
  currentStationId,
  firstShelf = false,
  onPlay
}: StationShelfProps) {
  const theme = useAppTheme();
  if (stations.length === 0) return null;

  return (
    <View style={styles.shelf}>
      <Text style={[styles.shelfTitle, { color: theme.onSurface }]}>{title}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cards}
        directionalLockEnabled
      >
        {stations.map((station, index) => {
          const isCurrent = currentStationId === station.id;
          return (
            <Pressable
              key={station.id}
              onPress={() => onPlay(station)}
              hasTVPreferredFocus={firstShelf && index === 0}
              accessibilityRole="button"
              accessibilityLabel={`${station.title}${isCurrent ? ", currently selected" : ""}. Select to listen live.`}
              style={({ focused, pressed }) => [
                styles.stationCard,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: focused ? TV_ACCENT : isCurrent ? theme.primary : "transparent",
                  transform: [{ scale: focused ? 1.06 : 1 }],
                  opacity: pressed ? 0.88 : 1
                }
              ]}
            >
              <StationLogo stationId={station.id} size={104} borderRadius={20} />
              <Text
                style={[styles.stationTitle, { color: theme.onSurface }]}
                numberOfLines={2}
              >
                {station.title}
              </Text>
              <Text style={[styles.stationAction, { color: theme.onSurfaceVariant }]}>
                {isCurrent ? "Tune in / pause" : "Listen live"}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** A first TV-focused station browser: large cards and native D-pad focus navigation. */
export function TvStationsScreen() {
  // This screen is now part of the main TV screen with tabs
  // The actual content is now in TvMainScreen.tsx
  return null;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    minHeight: 72,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28
  },
  brand: { fontSize: 30, fontWeight: "800", letterSpacing: 0.2 },
  tagline: { fontSize: 17, marginTop: 5 },
  liveLabel: { flexDirection: "row", alignItems: "center", gap: 9 },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: TV_ACCENT },
  liveText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800", letterSpacing: 1.5 },
  nowPlaying: {
    minHeight: 126,
    borderRadius: 22,
    padding: 18,
    marginBottom: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 20
  },
  nowPlayingInfo: { flex: 1 },
  eyebrow: { fontSize: 12, fontWeight: "800", letterSpacing: 1.2, marginBottom: 5 },
  nowPlayingTitle: { fontSize: 25, fontWeight: "800" },
  nowPlayingSubtitle: { fontSize: 17, marginTop: 4 },
  playButton: {
    minWidth: 140,
    height: 62,
    borderRadius: 16,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6
  },
  playButtonLabel: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  shelves: { gap: 28 },
  shelf: { gap: 12 },
  shelfTitle: { fontSize: 22, fontWeight: "700" },
  cards: { gap: 16, padding: 10, paddingLeft: 8, paddingRight: 20 },
  stationCard: {
    width: 185,
    minHeight: 205,
    borderWidth: 3,
    borderRadius: 20,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  stationTitle: { minHeight: 42, fontSize: 17, fontWeight: "700", textAlign: "center" },
  stationAction: { fontSize: 14, fontWeight: "600" }
});
