import React, { useState, useEffect } from "react";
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
import { TvStationsScreen } from "./TvStationsScreen";
import { TvGuideScreen } from "./TvGuideScreen";
import { TvPodcastsScreen } from "./TvPodcastsScreen";
import { TvFavouritesScreen } from "./TvFavouritesScreen";

const TV_ACCENT = "#F52784";

type TvScreen = 'stations' | 'guide' | 'podcasts' | 'favourites' | 'settings';

interface TvTab {
  id: TvScreen;
  title: string;
  icon: string;
}

const TABS: TvTab[] = [
  { id: 'stations', title: 'All Stations', icon: 'list' },
  { id: 'guide', title: 'Guide', icon: 'calendar-view-week' },
  { id: 'podcasts', title: 'Podcasts', icon: 'podcasts' },
  { id: 'favourites', title: 'Favourites', icon: 'star' },
  { id: 'settings', title: 'Settings', icon: 'settings' }
];

export function TvMainScreen() {
  const theme = useAppTheme();
  const { width, height } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<TvScreen>('stations');
  const currentStation = usePlayerStore((state) => state.currentStation);
  const currentShow = usePlayerStore((state) => state.currentShow);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const togglePlayPause = usePlayerStore((state) => state.togglePlayPause);
  const playStation = usePlayerStore((state) => state.playStation);
  
  // Keep the content inside the TV overscan-safe area (about 5% horizontally).
  const horizontalInset = Math.max(40, width * 0.05);
  const verticalInset = Math.max(24, height * 0.05);

  const renderScreen = () => {
    switch (activeTab) {
      case 'stations':
        return <TvStationsScreen />;
      case 'guide':
        return <TvGuideScreen />;
      case 'podcasts':
        return <TvPodcastsScreen />;
      case 'favourites':
        return <TvFavouritesScreen />;
      case 'settings':
        return (
          <View style={[styles.settingsContainer, { backgroundColor: theme.background }]}>
            <Text style={[styles.settingsTitle, { color: theme.onSurface }]}>Settings</Text>
            <Text style={[styles.settingsSubtitle, { color: theme.onSurfaceVariant }]}>
              TV Settings Screen
            </Text>
          </View>
        );
      default:
        return <TvStationsScreen />;
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.brand, { color: theme.onSurface }]}>BBC Radio Player</Text>
          <Text style={[styles.tagline, { color: theme.onSurfaceVariant }]}>TV Edition</Text>
        </View>
        <View style={styles.liveLabel}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>LIVE RADIO</Text>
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
        {renderScreen()}
      </View>

      <View style={[styles.tabBar, { backgroundColor: theme.surfaceContainer }]}>
        <FlatList
          data={TABS}
          renderItem={({ item, index }) => (
            <Pressable
              key={item.id}
              onPress={() => setActiveTab(item.id)}
              accessibilityRole="button"
              accessibilityLabel={item.title}
              style={({ focused, pressed }) => [
                styles.tabButton,
                {
                  backgroundColor: activeTab === item.id ? theme.surfaceContainer : 'transparent',
                  borderColor: focused ? TV_ACCENT : activeTab === item.id ? theme.primary : 'transparent',
                  transform: [{ scale: focused ? 1.06 : 1 }],
                  opacity: pressed ? 0.86 : 1
                }
              ]}
            >
              <MaterialIcons
                name={item.icon as any}
                size={30}
                color={activeTab === item.id ? theme.primary : theme.onSurfaceVariant}
              />
              <Text 
                style={[
                  styles.tabLabel, 
                  { 
                    color: activeTab === item.id ? theme.onSurface : theme.onSurfaceVariant,
                    fontWeight: activeTab === item.id ? '700' : '500'
                  }
                ]}
              >
                {item.title}
              </Text>
            </Pressable>
          )}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabList}
          snapToAlignment="start"
          decelerationRate="fast"
        />
      </View>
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
    paddingHorizontal: 24,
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
  contentContainer: { flex: 1 },
  settingsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  settingsTitle: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 16
  },
  settingsSubtitle: {
    fontSize: 18,
    textAlign: 'center'
  },
  tabBar: {
    height: 108,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#333333'
  },
  tabList: {
    paddingHorizontal: 24,
    paddingVertical: 12
  },
  tabButton: {
    minWidth: 140,
    height: 84,
    borderWidth: 3,
    borderRadius: 16,
    padding: 12,
    marginRight: 16,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '500'
  }
});