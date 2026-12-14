import React, { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  FlatList
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useAppTheme } from "../theme/colors";
import { usePlayerStore } from "../store/playerStore";
import { Station, StationRepository } from "../data/stations";
import { StationLogo } from "../components/StationLogo";
import { useStationShowStore } from "../store/stationShowStore";

const TV_ACCENT = "#F52784";

interface TvGuideShow {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  isLive: boolean;
  stationId: string;
}

interface TvGuideSlot {
  time: string;
  shows: TvGuideShow[];
}

function GuideSlot({ slot, onShowSelect }: { slot: TvGuideSlot; onShowSelect: (show: TvGuideShow) => void }) {
  const theme = useAppTheme();
  const currentStation = usePlayerStore((state) => state.currentStation);
  
  return (
    <View style={styles.slotContainer}>
      <Text style={[styles.timeLabel, { color: theme.onSurfaceVariant }]}>{slot.time}</Text>
      <View style={styles.showsContainer}>
        {slot.shows.map((show) => {
          const isCurrentStation = currentStation?.id === show.stationId;
          const isLive = show.isLive;
          
          return (
            <Pressable
              key={show.id}
              onPress={() => onShowSelect(show)}
              accessibilityRole="button"
              accessibilityLabel={`${show.title} on ${show.stationId} from ${show.startTime} to ${show.endTime}`}
              style={({ focused, pressed }) => [
                styles.showCard,
                {
                  backgroundColor: theme.surfaceContainer,
                  borderColor: focused ? TV_ACCENT : isLive && isCurrentStation ? theme.primary : "transparent",
                  transform: [{ scale: focused ? 1.06 : 1 }],
                  opacity: pressed ? 0.88 : 1
                }
              ]}
            >
              <View style={styles.showInfo}>
                <Text style={[styles.showTitle, { color: theme.onSurface }]} numberOfLines={1}>
                  {show.title}
                </Text>
                <Text style={[styles.showTime, { color: theme.onSurfaceVariant }]}>
                  {show.startTime} - {show.endTime}
                </Text>
              </View>
              {isLive && (
                <View style={styles.liveBadge}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function TvGuideScreen() {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const currentStation = usePlayerStore((state) => state.currentStation);
  const currentShow = usePlayerStore((state) => state.currentShow);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const togglePlayPause = usePlayerStore((state) => state.togglePlayPause);
  const playStation = usePlayerStore((state) => state.playStation);
  const shows = useStationShowStore((s) => s.shows);
  
  // Generate 24-hour schedule with 30-minute slots
  const guideSlots = useMemo<TvGuideSlot[]>(() => {
    const slots: TvGuideSlot[] = [];
    const now = new Date();
    const startHour = now.getHours();
    
    // Generate 24 hours of schedule (from current hour)
    for (let i = 0; i < 24; i++) {
      const hour = (startHour + i) % 24;
      const timeString = `${hour.toString().padStart(2, '0')}:00`;
      
      // Create a mock schedule for this hour - in a real app, this would come from the API
      const showsInHour: TvGuideShow[] = [];
      
      // Add some sample shows for demonstration
      const stations = StationRepository.getAll();
      const stationCount = Math.min(3, stations.length);
      
      for (let j = 0; j < stationCount; j++) {
        const station = stations[j];
        const showTitle = `Show ${j + 1} on ${station.title}`;
        
        showsInHour.push({
          id: `${station.id}-${hour}-${j}`,
          title: showTitle,
          startTime: `${hour.toString().padStart(2, '0')}:${((j * 30) % 60).toString().padStart(2, '0')}`,
          endTime: `${hour.toString().padStart(2, '0')}:${(((j * 30) + 30) % 60).toString().padStart(2, '0')}`,
          durationMinutes: 30,
          isLive: i === 0 && j === 0, // Mark first show as live
          stationId: station.id
        });
      }
      
      slots.push({
        time: timeString,
        shows: showsInHour
      });
    }
    
    return slots;
  }, []);

  // Keep the content inside the TV overscan-safe area (about 5% horizontally).
  const horizontalInset = Math.max(40, width * 0.05);
  const verticalInset = Math.max(24, height * 0.05);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalInset,
          paddingTop: verticalInset,
          paddingBottom: verticalInset + 140
        }}
      >
        <View style={styles.header}>
          <View>
            <Text style={[styles.brand, { color: theme.onSurface }]}>BBC Radio Player</Text>
            <Text style={[styles.tagline, { color: theme.onSurfaceVariant }]}>Interactive Guide</Text>
          </View>
          <View style={styles.liveLabel}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE GUIDE</Text>
          </View>
        </View>

        {currentStation ? (
          <View style={[styles.nowPlaying, { backgroundColor: theme.surfaceContainer }]}>
            <StationLogo stationId={currentStation.id} size={88} borderRadius={18} />
            <View style={styles.nowPlayingInfo}>
              <Text style={[styles.eyebrow, { color: theme.onSurfaceVariant }]}>NOW PLAYING</Text>
              <Text style={[styles.nowPlayingTitle, { color: theme.onSurface }]} numberOfLines={1}>
                {currentStation.title}
              </Text>
              <Text style={[styles.nowPlayingSubtitle, { color: theme.onSurfaceVariant }]} numberOfLines={1}>
                {currentShow?.title || "Live BBC Radio"}
              </Text>
            </View>
            <Pressable
              onPress={() => void togglePlayPause()}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? "Pause radio" : "Resume radio"}
              style={({ focused, pressed }) => [
                styles.playButton,
                {
                  backgroundColor: focused ? TV_ACCENT : theme.primary,
                  transform: [{ scale: focused ? 1.06 : 1 }],
                  opacity: pressed ? 0.86 : 1
                }
              ]}
            >
              <MaterialIcons name={isPlaying ? "pause" : "play-arrow"} size={34} color="#FFFFFF" />
              <Text style={styles.playButtonLabel}>{isPlaying ? "Pause" : "Resume"}</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.guideContainer}>
          <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>Today's Schedule</Text>
          <FlatList
            data={guideSlots}
            renderItem={({ item }) => <GuideSlot slot={item} onShowSelect={() => {}} />}
            keyExtractor={(item) => item.time}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.slotsContainer}
          />
        </View>
      </ScrollView>
    </View>
  );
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
  guideContainer: { gap: 24 },
  sectionTitle: { fontSize: 24, fontWeight: "800", marginBottom: 16 },
  slotsContainer: { paddingBottom: 20 },
  slotContainer: { marginBottom: 20 },
  timeLabel: { fontSize: 20, fontWeight: "700", marginBottom: 12 },
  showsContainer: { flexDirection: "row", gap: 16 },
  showCard: {
    width: 280,
    minHeight: 100,
    borderWidth: 3,
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10
  },
  showInfo: { flex: 1 },
  showTitle: { fontSize: 17, fontWeight: "700", marginBottom: 4 },
  showTime: { fontSize: 14 },
  liveBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: TV_ACCENT },
  liveText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" }
});