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
import { Station, StationCategory, StationRepository } from "../data/stations";
import { StationLogo } from "../components/StationLogo";

const TV_ACCENT = "#F52784";

interface TvFavourite {
  id: string;
  title: string;
  type: 'station' | 'podcast';
  isSubscribed?: boolean;
}

function FavouriteItem({ 
  item, 
  onPress 
}: { 
  item: TvFavourite; 
  onPress: () => void; 
}) {
  const theme = useAppTheme();
  
  if (item.type === 'station') {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, select to listen`}
        style={({ focused, pressed }) => [
          styles.stationCard,
          {
            backgroundColor: theme.surfaceContainer,
            borderColor: focused ? TV_ACCENT : "transparent",
            transform: [{ scale: focused ? 1.06 : 1 }],
            opacity: pressed ? 0.88 : 1
          }
        ]}
      >
        <StationLogo stationId={item.id} size={80} borderRadius={12} />
        <Text style={[styles.stationTitle, { color: theme.onSurface }]} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.stationAction}>
          <MaterialIcons name="play-arrow" size={24} color={theme.onSurface} />
          <Text style={[styles.actionText, { color: theme.onSurface }]}>Listen</Text>
        </View>
      </Pressable>
    );
  } else {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, podcast, select to view`}
        style={({ focused, pressed }) => [
          styles.podcastCard,
          {
            backgroundColor: theme.surfaceContainer,
            borderColor: focused ? TV_ACCENT : "transparent",
            transform: [{ scale: focused ? 1.06 : 1 }],
            opacity: pressed ? 0.88 : 1
          }
        ]}
      >
        <View style={styles.podcastIcon}>
          <MaterialIcons name="podcasts" size={40} color={theme.onSurface} />
        </View>
        <Text style={[styles.podcastTitle, { color: theme.onSurface }]} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.podcastAction}>
          <MaterialIcons name="play-arrow" size={24} color={theme.onSurface} />
          <Text style={[styles.actionText, { color: theme.onSurface }]}>Listen</Text>
        </View>
      </Pressable>
    );
  }
}

export function TvFavouritesScreen() {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const currentStation = usePlayerStore((state) => state.currentStation);
  const currentShow = usePlayerStore((state) => state.currentShow);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const togglePlayPause = usePlayerStore((state) => state.togglePlayPause);
  const playStation = usePlayerStore((state) => state.playStation);
  
  // Mock data for favourites
  const favourites = useMemo<TvFavourite[]>(() => [
    {
      id: "radio1",
      title: "BBC Radio 1",
      type: 'station'
    },
    {
      id: "podcast-1",
      title: "BBC Radio 1 Today",
      type: 'podcast',
      isSubscribed: true
    },
    {
      id: "radio2",
      title: "BBC Radio 2",
      type: 'station'
    },
    {
      id: "podcast-2",
      title: "The Daily Podcast",
      type: 'podcast',
      isSubscribed: false
    },
    {
      id: "radio3",
      title: "BBC Radio 3",
      type: 'station'
    },
    {
      id: "podcast-3",
      title: "BBC Sounds News",
      type: 'podcast',
      isSubscribed: true
    },
    {
      id: "radio4",
      title: "BBC Radio 4",
      type: 'station'
    },
    {
      id: "podcast-4",
      title: "Science Weekly",
      type: 'podcast',
      isSubscribed: false
    }
  ], []);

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
            <Text style={[styles.tagline, { color: theme.onSurfaceVariant }]}>Your Favourites</Text>
          </View>
          <View style={styles.liveLabel}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>FAVOURITES</Text>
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

        <View style={styles.contentContainer}>
          <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>Your Favourites</Text>
          <FlatList
            data={favourites}
            renderItem={({ item }) => (
              <FavouriteItem 
                item={item} 
                onPress={() => {
                  if (item.type === 'station') {
                    const station = StationRepository.getById(item.id);
                    if (station) {
                      void playStation(station);
                    }
                  }
                }} 
              />
            )}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.favouritesContainer}
            numColumns={3}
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
  contentContainer: { gap: 24 },
  sectionTitle: { fontSize: 24, fontWeight: "800" },
  favouritesContainer: { gap: 20, paddingBottom: 20 },
  stationCard: {
    width: "30%",
    minHeight: 180,
    borderWidth: 3,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 12
  },
  stationTitle: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  stationAction: { flexDirection: "row", alignItems: "center", gap: 6 },
  podcastCard: {
    width: "30%",
    minHeight: 180,
    borderWidth: 3,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 12
  },
  podcastIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#F0F0F0",
    alignItems: "center",
    justifyContent: "center"
  },
  podcastTitle: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  podcastAction: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionText: { fontSize: 14, fontWeight: "600" }
});