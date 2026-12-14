import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  Modal,
  Alert,
  Linking,
  StyleSheet,
  ActivityIndicator,
  Platform
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FontAwesome5, MaterialIcons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { Station, StationCategory, StationRepository } from "../../src/data/stations";
import { usePlayerStore } from "../../src/store/playerStore";
import { useStationShowStore } from "../../src/store/stationShowStore";
import { StationLogo } from "../../src/components/StationLogo";
import { useAppTheme } from "../../src/theme/colors";
import { Preferences } from "../../src/storage/preferences";
import { OfflineBanner, VpnBanner, PlaybackErrorBanner } from "../../src/components/NetworkBanners";
import { formatSongPlayedAt } from "../../src/utils/dateUtils";
import { useNow } from "../../src/hooks/useNow";
import { resolveRecentSong } from "../../src/api/showInfo";
import { drainAutoMutations } from "../../src/auto/autoSync";
import { ScreenHeader, HeaderIconButton } from "../../src/components/ScreenHeader";
import { TvMainScreen } from "../../src/tv/TvMainScreen";

type SubCategoryTab = "National" | "Regions" | "Local" | "Songs";

export default function AllStationsScreen() {
  if (Platform.isTV) return <TvMainScreen />;
  return <PhoneAllStationsScreen />;
}

function PhoneAllStationsScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const [activeSubTab, setActiveSubTab] = useState<SubCategoryTab>("National");
  const shows = useStationShowStore((s) => s.shows);
  const fetchShowsForStations = useStationShowStore((s) => s.fetchShowsForStations);
  const checkAndAdvanceShows = useStationShowStore((s) => s.checkAndAdvanceShows);
  const [recentSongs, setRecentSongs] = useState(Preferences.getRecentSongs());
  const [selectedSong, setSelectedSong] = useState<(typeof recentSongs)[number] | null>(null);
  // Only the Songs list and the music sheet render relative times, so keep the
  // clock paused elsewhere rather than re-rendering the whole tab every minute.
  const now = useNow(60_000, activeSubTab === "Songs" || selectedSong !== null);

  // Per-field selectors rather than one whole-store subscription: this screen renders a
  // list of every station, so re-rendering it on every store write meant every mounted row
  // was rebuilt once a second whenever a podcast was playing. None of the fields below
  // change on the playback tick, so the tab now sits still while audio plays.
  const currentStation = usePlayerStore((state) => state.currentStation);
  const currentShow = usePlayerStore((state) => state.currentShow);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const favorites = usePlayerStore((state) => state.favorites);
  const playStation = usePlayerStore((state) => state.playStation);
  const togglePlayPause = usePlayerStore((state) => state.togglePlayPause);
  const toggleFavorite = usePlayerStore((state) => state.toggleFavorite);

  const allStations = useMemo(() => StationRepository.getAll(), []);

  useEffect(() => {
    const sub = Preferences.onChanged((key) => {
      if (key.includes("recent_songs")) {
        setRecentSongs(Preferences.getRecentSongs());
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (activeSubTab === "Songs") {
      drainAutoMutations();
      setRecentSongs(Preferences.getRecentSongs());
    }
  }, [activeSubTab, currentShow]);

  const openSongInMusicApp = (song: (typeof recentSongs)[number]) => {
    if (!`${song.artist} ${song.track}`.trim()) return;
    setSelectedSong(song);
  };

  const musicServices = selectedSong
    ? (() => {
        const encodedQuery = encodeURIComponent(
          `${selectedSong.artist} ${selectedSong.track}`.trim()
        );
        return [
          { name: "Spotify", icon: "spotify" as const, colour: "#1DB954", url: `https://open.spotify.com/search/${encodedQuery}` },
          { name: "YouTube Music", icon: "youtube" as const, colour: "#FF0000", url: `https://music.youtube.com/search?q=${encodedQuery}` },
          { name: "Amazon Music", icon: "amazon" as const, colour: "#00A8E1", url: `https://music.amazon.co.uk/search/${encodedQuery}` },
          { name: "Apple Music", icon: "apple" as const, colour: theme.onSurface, url: `https://music.apple.com/gb/search?term=${encodedQuery}` },
          { name: "Deezer", icon: "deezer" as const, colour: "#A238FF", url: `https://www.deezer.com/search/${encodedQuery}` }
        ];
      })()
    : [];

  const openMusicService = (service: (typeof musicServices)[number]) => {
    setSelectedSong(null);
    Linking.openURL(service.url).catch(() => {
      Alert.alert("Unable to open link", `Could not open ${service.name}.`);
    });
  };

  useEffect(() => {
    if (!currentStation || !currentShow) return;
    const song = resolveRecentSong(currentShow, currentStation.logoUrl);
    if (!song) return;
    Preferences.addRecentSong({
      artist: song.artist,
      track: song.track,
      imageUrl: song.imageUrl,
      stationId: currentStation.id,
      stationName: currentStation.title
    });
    setRecentSongs(Preferences.getRecentSongs());
  }, [currentShow, currentStation]);

  const filteredStations = useMemo(() => {
    if (activeSubTab === "National") {
      return allStations.filter((s) => s.category === StationCategory.NATIONAL);
    } else if (activeSubTab === "Regions") {
      return allStations.filter((s) => s.category === StationCategory.REGIONS);
    } else if (activeSubTab === "Local") {
      return allStations.filter((s) => s.category === StationCategory.LOCAL);
    }
    return [];
  }, [allStations, activeSubTab]);

  // One trigger, not two. Both a `useEffect` and a `useFocusEffect` keyed on the same station
  // list used to fan out on open — and the Local category holds 44 stations, so that was 88
  // show-info requests per visit. `fetchShowsForStations` already skips stations with a
  // fresh cached show, so refetching on focus is what keeps returning data current.
  useFocusEffect(
    useCallback(() => {
      drainAutoMutations();
      setRecentSongs(Preferences.getRecentSongs());
      checkAndAdvanceShows();
      if (filteredStations.length > 0) {
        void fetchShowsForStations(filteredStations.map((s) => s.id));
      }
    }, [filteredStations, checkAndAdvanceShows, fetchShowsForStations])
  );

  const renderStationItem = ({ item }: { item: Station }) => {
    const isCurrent = currentStation?.id === item.id;
    const isFav = favorites.includes(item.id);
    const livePlayingTitle =
      isCurrent && currentShow?.title && currentShow.title !== "BBC Radio"
        ? currentShow.title
        : undefined;
    const subtitle = livePlayingTitle || shows[item.id]?.title || "";

    return (
      <TouchableOpacity
        style={[
          styles.stationRow,
          { backgroundColor: theme.surface }
        ]}
        activeOpacity={0.7}
        onPress={() => {
          if (isCurrent) {
            togglePlayPause();
          } else {
            playStation(item);
          }
        }}
      >
        {/* 56dp Station Logo with rounded corners matching station_list_item.xml */}
        <StationLogo stationId={item.id} size={56} borderRadius={12} />

        {/* Station Title & Subtitle */}
        <View style={styles.stationInfo}>
          <Text
            style={[
              styles.stationTitle,
              { color: theme.onSurface }
            ]}
            numberOfLines={1}
          >
            {item.title}
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.stationSubtitle,
                { color: theme.onSurfaceVariant }
              ]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {/* Schedule Button */}
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => {
            router.push({
              pathname: "/modal/schedule",
              params: {
                stationId: item.id,
                stationTitle: item.title
              }
            });
          }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <MaterialIcons
            name="calendar-today"
            size={22}
            color={theme.onSurfaceVariant}
          />
        </TouchableOpacity>

        {/* Favorite Star Button */}
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => toggleFavorite(item.id)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <MaterialIcons
            name={isFav ? "star" : "star-border"}
            size={24}
            color={isFav ? theme.star : theme.starInactive}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={[styles.container, { backgroundColor: theme.surfaceContainer }]}
    >
      <ScreenHeader
        title="All Stations"
        rightActions={
          <HeaderIconButton
            icon="calendar-view-week"
            accessibilityLabel="Open Radio Guide"
            onPress={() => router.navigate("/(tabs)/guide")}
          />
        }
      />

      <OfflineBanner />
      <VpnBanner />
      <PlaybackErrorBanner />

      {/* Underline Tabs: National, Regions, Local, Songs */}
      <View
        style={[
          styles.tabBarStrip,
          {
            backgroundColor: theme.surfaceContainer,
            borderBottomColor: theme.divider
          }
        ]}
      >
        {(["National", "Regions", "Local", "Songs"] as SubCategoryTab[]).map(
          (tab) => {
            const isSelected = activeSubTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tabItem,
                  isSelected && [
                    styles.tabItemActive,
                    { borderBottomColor: theme.primary }
                  ]
                ]}
                onPress={() => {
                  setActiveSubTab(tab);
                  if (tab === "Songs") {
                    drainAutoMutations();
                    setRecentSongs(Preferences.getRecentSongs());
                  }
                }}
              >
                <Text
                  style={[
                    styles.tabItemText,
                    {
                      color: isSelected ? theme.primary : theme.onSurfaceVariant,
                      fontWeight: isSelected ? "bold" : "normal"
                    }
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          }
        )}
      </View>

      {activeSubTab === "Songs" ? (
        <FlatList
          key="recent-songs"
          data={recentSongs}
          keyExtractor={(item, index) => `${item.playedAtMs}_${index}`}
          style={{ backgroundColor: theme.surface }}
          contentContainerStyle={[styles.listContent, { paddingBottom: 170 + insets.bottom }]}
          renderItem={({ item }) => {
            const playedAtStr = formatSongPlayedAt(item.playedAtMs, now);
            return (
              <TouchableOpacity
                style={[styles.songRow, { backgroundColor: theme.surface }]}
                onPress={() => openSongInMusicApp(item)}
                activeOpacity={0.7}
              >
                {item.imageUrl ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={styles.songArtwork}
                    resizeMode="cover"
                  />
                ) : (
                  <StationLogo stationId={item.stationId} size={56} borderRadius={12} />
                )}
                <View style={styles.songInfo}>
                  <Text style={[styles.songTitle, { color: theme.onSurface }]} numberOfLines={1}>
                    {item.track || "Unknown track"}
                  </Text>
                  {item.artist ? (
                    <Text style={[styles.songArtist, { color: theme.onSurfaceVariant }]} numberOfLines={1}>
                      {item.artist}
                    </Text>
                  ) : null}
                  <Text style={[styles.songMeta, { color: theme.onSurfaceVariant }]} numberOfLines={1}>
                    {item.stationName ? `${item.stationName}` : ""}
                    {item.stationName && playedAtStr ? " • " : ""}
                    {playedAtStr}
                  </Text>
                </View>
                <MaterialIcons
                  name="open-in-new"
                  size={22}
                  color={theme.onSurfaceVariant}
                  accessibilityLabel="Listen in an external music application"
                />
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: theme.onSurfaceVariant }]}>
                {"No recently played songs yet.\nSongs detected while a station is playing will appear here."}
              </Text>
            </View>
          }
        />
      ) : (
        <FlatList
          key="stations"
          data={filteredStations}
          keyExtractor={(item) => item.id}
          renderItem={renderStationItem}
          style={{ backgroundColor: theme.surface }}
          contentContainerStyle={[styles.listContent, { paddingBottom: 170 + insets.bottom }]}
        />
      )}
      <Modal
        visible={selectedSong !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedSong(null)}
      >
        <View style={styles.musicSheetBackdrop}>
          <View style={[styles.musicSheet, { backgroundColor: theme.surfaceContainer }]}>
            <View style={styles.musicSheetHeader}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={[styles.musicSheetTitle, { color: theme.onSurface }]} numberOfLines={1}>
                  Listen to: {selectedSong?.track || selectedSong?.artist}
                </Text>
                {selectedSong?.artist ? (
                  <Text style={{ color: theme.onSurfaceVariant, fontSize: 13, marginTop: 2 }} numberOfLines={1}>
                    {selectedSong.artist}
                    {selectedSong.stationName ? ` • ${selectedSong.stationName}` : ""}
                    {selectedSong.playedAtMs ? ` • ${formatSongPlayedAt(selectedSong.playedAtMs, now)}` : ""}
                  </Text>
                ) : null}
              </View>
              <TouchableOpacity
                onPress={() => setSelectedSong(null)}
                style={styles.musicSheetClose}
                accessibilityLabel="Close music applications"
              >
                <MaterialIcons name="close" size={24} color={theme.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            {musicServices.map((service) => (
              <TouchableOpacity
                key={service.name}
                style={styles.musicServiceRow}
                onPress={() => openMusicService(service)}
                activeOpacity={0.7}
              >
                <View style={styles.musicServiceIcon}>
                  <FontAwesome5 name={service.icon} size={20} color={service.colour} />
                </View>
                <Text style={[styles.musicServiceName, { color: theme.onSurface }]}>
                  {service.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  tabBarStrip: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth
  },
  tabItem: {
    flex: 1,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 3,
    borderBottomColor: "transparent"
  },
  tabItemActive: {
    borderBottomWidth: 3
  },
  tabItemText: {
    fontSize: 14
  },
  listContent: {
    paddingBottom: 170 // Space for MiniPlayer + Bottom Navigation
  },
  stationRow: {
    height: 72,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16
  },
  stationInfo: {
    flex: 1,
    marginLeft: 16,
    justifyContent: "center"
  },
  stationTitle: {
    fontSize: 16,
    fontWeight: "bold",
    letterSpacing: 0.15
  },
  stationSubtitle: {
    fontSize: 13,
    marginTop: 2
  },
  songArtwork: {
    width: 56,
    height: 56,
    borderRadius: 12
  },
  songRow: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  songInfo: {
    flex: 1,
    marginLeft: 16,
    marginRight: 8,
    justifyContent: "center"
  },
  songTitle: {
    fontSize: 15,
    fontWeight: "bold",
    letterSpacing: 0.15
  },
  songArtist: {
    fontSize: 13,
    marginTop: 1
  },
  songMeta: {
    fontSize: 11,
    marginTop: 2
  },
  actionButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 4
  },
  musicSheetBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.45)"
  },
  musicSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28
  },
  musicSheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    marginBottom: 8
  },
  musicSheetTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700"
  },
  musicSheetClose: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  musicServiceRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center"
  },
  musicServiceIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  musicServiceName: {
    marginLeft: 12,
    fontSize: 16
  },
  emptyContainer: {
    padding: 32,
    alignItems: "center",
    justifyContent: "center"
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20
  }
});
