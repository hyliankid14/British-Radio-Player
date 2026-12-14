import React, { useMemo, useState } from "react";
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
import { StationLogo } from "../components/StationLogo";
import { useStationShowStore } from "../store/stationShowStore";

const TV_ACCENT = "#F52784";

interface TvPodcast {
  id: string;
  title: string;
  description: string;
  episodeCount: number;
  lastUpdated: string;
  isSubscribed: boolean;
}

interface TvEpisode {
  id: string;
  title: string;
  description: string;
  duration: string;
  publishDate: string;
  isPlayed: boolean;
}

function PodcastCard({ 
  podcast, 
  onPress, 
  onSubscribe 
}: { 
  podcast: TvPodcast; 
  onPress: () => void; 
  onSubscribe: () => void;
}) {
  const theme = useAppTheme();
  
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${podcast.title}, ${podcast.description}, ${podcast.episodeCount} episodes`}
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
      <View style={styles.podcastHeader}>
        <StationLogo stationId={podcast.id} size={80} borderRadius={12} />
        <View style={styles.podcastInfo}>
          <Text style={[styles.podcastTitle, { color: theme.onSurface }]} numberOfLines={2}>
            {podcast.title}
          </Text>
          <Text style={[styles.podcastMeta, { color: theme.onSurfaceVariant }]}>
            {podcast.episodeCount} episodes • Updated {podcast.lastUpdated}
          </Text>
        </View>
      </View>
      <Text style={[styles.podcastDescription, { color: theme.onSurfaceVariant }]} numberOfLines={2}>
        {podcast.description}
      </Text>
      <Pressable
        onPress={onSubscribe}
        accessibilityRole="button"
        accessibilityLabel={podcast.isSubscribed ? "Unsubscribe from podcast" : "Subscribe to podcast"}
        style={({ focused, pressed }) => [
          styles.subscribeButton,
          {
            backgroundColor: podcast.isSubscribed ? theme.primary : theme.surfaceContainer,
            borderColor: focused ? TV_ACCENT : podcast.isSubscribed ? theme.primary : theme.outline,
            transform: [{ scale: focused ? 1.06 : 1 }],
            opacity: pressed ? 0.86 : 1
          }
        ]}
      >
        <MaterialIcons 
          name={podcast.isSubscribed ? "check" : "add"} 
          size={20} 
          color={podcast.isSubscribed ? "#FFFFFF" : theme.onSurface} 
        />
        <Text style={[styles.subscribeButtonText, { color: podcast.isSubscribed ? "#FFFFFF" : theme.onSurface }]}>
          {podcast.isSubscribed ? "Subscribed" : "Subscribe"}
        </Text>
      </Pressable>
    </Pressable>
  );
}

function EpisodeListItem({ 
  episode, 
  onPress 
}: { 
  episode: TvEpisode; 
  onPress: () => void; 
}) {
  const theme = useAppTheme();
  
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${episode.title}, ${episode.description}, ${episode.duration} duration`}
      style={({ focused, pressed }) => [
        styles.episodeItem,
        {
          backgroundColor: theme.surfaceContainer,
          borderColor: focused ? TV_ACCENT : "transparent",
          transform: [{ scale: focused ? 1.06 : 1 }],
          opacity: pressed ? 0.88 : 1
        }
      ]}
    >
      <View style={styles.episodeInfo}>
        <Text style={[styles.episodeTitle, { color: theme.onSurface }]} numberOfLines={1}>
          {episode.title}
        </Text>
        <Text style={[styles.episodeDetails, { color: theme.onSurfaceVariant }]}>
          {episode.publishDate} • {episode.duration}
        </Text>
        <Text style={[styles.episodeDescription, { color: theme.onSurfaceVariant }]} numberOfLines={2}>
          {episode.description}
        </Text>
      </View>
      <View style={styles.episodeActions}>
        <MaterialIcons 
          name={episode.isPlayed ? "done" : "play-circle"} 
          size={32} 
          color={episode.isPlayed ? theme.primary : theme.onSurface} 
        />
      </View>
    </Pressable>
  );
}

export function TvPodcastsScreen() {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const currentStation = usePlayerStore((state) => state.currentStation);
  const currentShow = usePlayerStore((state) => state.currentShow);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const togglePlayPause = usePlayerStore((state) => state.togglePlayPause);
  
  // Mock data for podcasts
  const podcasts = useMemo<TvPodcast[]>(() => [
    {
      id: "podcast-1",
      title: "BBC Radio 1 Today",
      description: "The latest news and entertainment from BBC Radio 1",
      episodeCount: 42,
      lastUpdated: "2 hours ago",
      isSubscribed: true
    },
    {
      id: "podcast-2",
      title: "The Daily Podcast",
      description: "A daily digest of the most important stories of the day",
      episodeCount: 156,
      lastUpdated: "1 day ago",
      isSubscribed: false
    },
    {
      id: "podcast-3",
      title: "BBC Sounds News",
      description: "Breaking news and updates from around the world",
      episodeCount: 89,
      lastUpdated: "3 hours ago",
      isSubscribed: true
    },
    {
      id: "podcast-4",
      title: "Science Weekly",
      description: "Exploring the latest scientific discoveries",
      episodeCount: 67,
      lastUpdated: "5 days ago",
      isSubscribed: false
    },
    {
      id: "podcast-5",
      title: "History Hour",
      description: "Historical events and stories from the past",
      episodeCount: 124,
      lastUpdated: "1 week ago",
      isSubscribed: true
    }
  ], []);

  // Mock data for episodes
  const episodes = useMemo<TvEpisode[]>(() => [
    {
      id: "episode-1",
      title: "Morning News Brief",
      description: "Catch up on the top stories from the morning",
      duration: "25 min",
      publishDate: "Today, 7:00 AM",
      isPlayed: false
    },
    {
      id: "episode-2",
      title: "Weather Forecast",
      description: "Detailed weather forecast for the day",
      duration: "15 min",
      publishDate: "Yesterday, 8:00 PM",
      isPlayed: true
    },
    {
      id: "episode-3",
      title: "Technology Trends",
      description: "Latest developments in tech industry",
      duration: "30 min",
      publishDate: "Yesterday, 6:00 PM",
      isPlayed: false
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
            <Text style={[styles.tagline, { color: theme.onSurfaceVariant }]}>Podcasts</Text>
          </View>
          <View style={styles.liveLabel}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>PODCASTS</Text>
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
          <Text style={[styles.sectionTitle, { color: theme.onSurface }]}>Popular Podcasts</Text>
          <FlatList
            data={podcasts}
            renderItem={({ item }) => (
              <PodcastCard 
                podcast={item} 
                onPress={() => {}} 
                onSubscribe={() => {}} 
              />
            )}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.podcastsContainer}
            numColumns={2}
          />

          <Text style={[styles.sectionTitle, { color: theme.onSurface, marginTop: 32 }]}>Latest Episodes</Text>
          <FlatList
            data={episodes}
            renderItem={({ item }) => <EpisodeListItem episode={item} onPress={() => {}} />}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.episodesContainer}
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
  podcastsContainer: { gap: 20, paddingBottom: 20 },
  podcastCard: {
    width: "48%",
    minHeight: 220,
    borderWidth: 3,
    borderRadius: 16,
    padding: 16,
    gap: 12
  },
  podcastHeader: { flexDirection: "row", gap: 12 },
  podcastInfo: { flex: 1, justifyContent: "center" },
  podcastTitle: { fontSize: 17, fontWeight: "700", marginBottom: 4 },
  podcastMeta: { fontSize: 13 },
  podcastDescription: { fontSize: 14 },
  subscribeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 40,
    borderRadius: 16,
    borderWidth: 2
  },
  subscribeButtonText: { fontSize: 14, fontWeight: "600" },
  episodesContainer: { gap: 16, paddingBottom: 20 },
  episodeItem: {
    minHeight: 120,
    borderWidth: 3,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16
  },
  episodeInfo: { flex: 1 },
  episodeTitle: { fontSize: 17, fontWeight: "700", marginBottom: 4 },
  episodeDetails: { fontSize: 14, marginBottom: 8 },
  episodeDescription: { fontSize: 14 },
  episodeActions: { width: 40 }
});