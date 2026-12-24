import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Image } from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { usePlayerStore } from "../store/playerStore";
import { formatShowDisplayTitle, isPlaceholderArtwork } from "../api/showInfo";
import { StationLogo } from "./StationLogo";
import { useAppTheme } from "../theme/colors";
import { Preferences } from "../storage/preferences";
import { useResponsiveLayout } from "../theme/responsive";
import { useNow } from "../hooks/useNow";
import { formatSleepTimerRemaining, getSleepTimerRemainingMs } from "../audio/sleepTimer";

export function MiniPlayer() {
  const router = useRouter();
  const theme = useAppTheme();
  const responsive = useResponsiveLayout();
  const [, forceRefresh] = React.useState(0);
  // Per-field selectors. This component is mounted above every tab, so a whole-store
  // subscription made it re-render on writes that have nothing to do with what it shows —
  // notably the `currentShow` refresh the 5s radio poll performs. It does still subscribe
  // to `positionSeconds`, because its progress bar and time readouts are meant to move each
  // tick.
  const currentStation = usePlayerStore((s) => s.currentStation);
  const currentShow = usePlayerStore((s) => s.currentShow);
  const currentPodcast = usePlayerStore((s) => s.currentPodcast);
  const currentEpisode = usePlayerStore((s) => s.currentEpisode);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const positionSeconds = usePlayerStore((s) => s.positionSeconds);
  const durationSeconds = usePlayerStore((s) => s.durationSeconds);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const pause = usePlayerStore((s) => s.pause);
  const stop = usePlayerStore((s) => s.stop);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrevious = usePlayerStore((s) => s.playPrevious);
  const seekBy = usePlayerStore((s) => s.seekBy);
  const favorites = usePlayerStore((s) => s.favorites);
  const toggleFavorite = usePlayerStore((s) => s.toggleFavorite);
  const sleepTimerMode = usePlayerStore((s) => s.sleepTimerMode);
  const sleepTimerEndAtMs = usePlayerStore((s) => s.sleepTimerEndAtMs);

  const isTimedSleep = sleepTimerMode === "duration" || sleepTimerMode === "end_of_show";
  const sleepNowMs = useNow(1000, isTimedSleep);
  const sleepRemainingMs = isTimedSleep ? getSleepTimerRemainingMs(sleepTimerEndAtMs, sleepNowMs) : 0;
  const sleepTimerActive = sleepTimerMode === "end_of_episode" || (isTimedSleep && sleepRemainingMs > 0);
  const sleepTimerLabel =
    sleepTimerMode === "end_of_episode"
      ? "End of ep"
      : formatSleepTimerRemaining(sleepRemainingMs);

  const isPodcast = !currentStation && (!!currentEpisode || !!currentPodcast);
  const isFav = currentStation ? favorites.includes(currentStation.id) : false;
  const isSubscribed = currentPodcast ? Preferences.getSubscribedPodcasts().includes(currentPodcast.id) : false;
  const title = currentStation ? currentStation.title : (currentEpisode?.title || "Podcast Episode");
  const subtitle = currentStation
    ? (currentShow ? formatShowDisplayTitle(currentShow) : "Radio")
    : (currentPodcast?.title || "BBC Podcast");
  const [imageError, setImageError] = React.useState(false);
  const isSongPlaying = !isPodcast && !!(currentShow?.artist || currentShow?.track);
  const isOfficialLogo =
    !!currentStation &&
    (currentShow?.imageUrl === currentStation.logoUrl ||
      currentShow?.imageUrl?.includes("/services/") ||
      currentShow?.imageUrl?.includes("blocks-colour-black") ||
      currentShow?.songImageUrl === currentStation.logoUrl ||
      currentShow?.songImageUrl?.includes("/services/") ||
      currentShow?.songImageUrl?.includes("blocks-colour-black"));

  const rawSongArtwork = currentShow?.songImageUrl || currentShow?.rawImageUrl;
  const songArtworkUrl =
    isSongPlaying && rawSongArtwork && !isOfficialLogo && !isPlaceholderArtwork(rawSongArtwork, currentStation?.logoUrl)
      ? rawSongArtwork
      : undefined;

  const artworkUrl = currentStation
    ? songArtworkUrl
    : currentEpisode?.imageUrl || currentPodcast?.imageUrl;

  React.useEffect(() => {
    setImageError(false);
  }, [currentStation?.id, artworkUrl]);

  // Every hook above runs unconditionally; bailing out any earlier changes the hook
  // count between renders and throws "Rendered more hooks than during the previous render"
  // the moment playback starts.
  if (!currentStation && !isPodcast) return null;

  // Tapping the mini player always opens the unified Now Playing screen, matching the
  // legacy Kotlin behaviour for both live radio and podcast playback.
  const openNowPlaying = () => {
    router.push("/modal/now-playing");
  };

  const handlePrevious = () => {
    if (isPodcast) void seekBy(-10);
    else void playPrevious();
  };

  const handleNext = () => {
    if (isPodcast) void seekBy(30);
    else void playNext();
  };

  const artworkSize = responsive.miniPlayerArtworkSize;
  const isTablet = responsive.isTablet;
  const iconSize = isTablet ? 28 : 26;
  const playIconSize = isTablet ? 32 : 30;

  const renderTextContent = () => (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={openNowPlaying}
      style={isTablet ? styles.textContainerTablet : styles.textContainerPhone}
    >
      <View style={styles.titleRow}>
        <Text
          style={[styles.stationTitle, styles.titleText, { color: theme.onSurface }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {sleepTimerActive ? (
          <View style={[styles.sleepBadge, { backgroundColor: theme.surfaceVariant }]}>
            <MaterialIcons name="bedtime" size={12} color={theme.primary} />
            <Text style={[styles.sleepBadgeText, { color: theme.onSurfaceVariant }]}>
              {sleepTimerLabel}
            </Text>
          </View>
        ) : null}
      </View>
      <Text
        style={[styles.showSubtitle, { color: theme.onSurfaceVariant }]}
        numberOfLines={1}
      >
        {subtitle}
      </Text>
      {isPodcast && durationSeconds > 0 ? (
        <View style={[styles.progressTrack, { backgroundColor: theme.surfaceVariant }]}>
          <View
            style={[
              styles.progressIndicator,
              {
                backgroundColor: theme.primary,
                width: `${Math.min(100, Math.max(0, (positionSeconds / durationSeconds) * 100))}%`
              }
            ]}
          />
        </View>
      ) : null}
    </TouchableOpacity>
  );

  const controlButtonStyle = isTablet
    ? [
        styles.controlButtonTablet,
        {
          width: responsive.miniPlayerButtonSize,
          height: responsive.miniPlayerButtonSize,
          padding: responsive.miniPlayerButtonPadding
        }
      ]
    : [
        styles.controlButtonPhone,
        {
          flex: 1,
          maxWidth: responsive.miniPlayerButtonSize,
          height: responsive.miniPlayerButtonSize
        }
      ];

  const renderControls = () => (
    <View style={isTablet ? styles.controlsRowTablet : styles.controlsRowPhone}>
      {/* Stop Button */}
      <TouchableOpacity
        style={controlButtonStyle}
        onPress={stop}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <MaterialIcons name="stop" size={iconSize} color={theme.miniPlayerIconTint} />
      </TouchableOpacity>

      {/* Previous Button */}
      <TouchableOpacity
        style={controlButtonStyle}
        onPress={handlePrevious}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityLabel={isPodcast ? "Rewind 10 seconds" : "Previous station"}
      >
        <MaterialIcons name={isPodcast ? "replay-10" : "skip-previous"} size={iconSize} color={theme.miniPlayerIconTint} />
      </TouchableOpacity>

      {/* Play/Pause Button */}
      <TouchableOpacity
        style={controlButtonStyle}
        onPress={togglePlayPause}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        {isBuffering ? (
          <ActivityIndicator size="small" color={theme.primary} />
        ) : (
          <MaterialIcons
            name={isPlaying ? "pause" : "play-arrow"}
            size={playIconSize}
            color={theme.miniPlayerIconTint}
          />
        )}
      </TouchableOpacity>

      {/* Next Button */}
      <TouchableOpacity
        style={controlButtonStyle}
        onPress={handleNext}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityLabel={isPodcast ? "Skip forward 30 seconds" : "Next station"}
      >
        <MaterialIcons name={isPodcast ? "forward-30" : "skip-next"} size={iconSize} color={theme.miniPlayerIconTint} />
      </TouchableOpacity>

      {/* Favorite / Subscribed Star Button */}
      <TouchableOpacity
        style={controlButtonStyle}
        onPress={() => {
          if (currentStation) {
            toggleFavorite(currentStation.id);
          } else if (currentPodcast) {
            Preferences.togglePodcastSubscription(currentPodcast.id);
            forceRefresh((value) => value + 1);
          }
        }}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <MaterialIcons
          name={isPodcast ? (isSubscribed ? "star" : "star-border") : isFav ? "star" : "star-border"}
          size={iconSize}
          color={isPodcast ? (isSubscribed ? theme.star : theme.miniPlayerIconTint) : isFav ? theme.star : theme.miniPlayerIconTint}
        />
      </TouchableOpacity>
    </View>
  );

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.miniPlayerBg,
          paddingVertical: isTablet ? 12 : 8,
          minHeight: responsive.miniPlayerHeight
        }
      ]}
    >
      {/* Station / Podcast Artwork */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={openNowPlaying}
        style={[
          styles.artworkContainer,
          {
            width: artworkSize,
            height: artworkSize,
            marginRight: isTablet ? 20 : 16
          }
        ]}
      >
        {artworkUrl && !imageError ? (
          <Image
            source={{ uri: artworkUrl }}
            style={{ width: artworkSize, height: artworkSize, borderRadius: 10 }}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : currentStation ? (
          <StationLogo stationId={currentStation.id} size={artworkSize} borderRadius={10} />
        ) : (
          <View
            style={{
              width: artworkSize,
              height: artworkSize,
              borderRadius: 10,
              backgroundColor: theme.primaryContainer,
              alignItems: "center",
              justifyContent: "center"
            }}
          >
            <MaterialIcons name="podcasts" size={isTablet ? 40 : 36} color={theme.primary} />
          </View>
        )}
      </TouchableOpacity>

      {/* Info & Controls */}
      {isTablet ? (
        <View style={styles.contentRowTablet}>
          {renderTextContent()}
          {renderControls()}
        </View>
      ) : (
        <View style={styles.contentColumnPhone}>
          {renderTextContent()}
          {renderControls()}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(0,0,0,0.08)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4
  },
  artworkContainer: {
    alignItems: "center",
    justifyContent: "center"
  },
  contentColumnPhone: {
    flex: 1,
    justifyContent: "center"
  },
  contentRowTablet: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  textContainerPhone: {
    marginBottom: 2,
    justifyContent: "center"
  },
  textContainerTablet: {
    flex: 1,
    marginRight: 16,
    justifyContent: "center"
  },
  stationTitle: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: "bold",
    letterSpacing: 0.15
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  titleText: {
    flexShrink: 1
  },
  sleepBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10
  },
  sleepBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    fontVariant: ["tabular-nums"]
  },
  showSubtitle: {
    fontSize: 13,
    lineHeight: 16,
    marginTop: 1
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    marginTop: 4,
    overflow: "hidden"
  },
  progressIndicator: {
    height: "100%",
    borderRadius: 2
  },
  controlsRowPhone: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  controlsRowTablet: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end"
  },
  controlButtonPhone: {
    alignItems: "center",
    justifyContent: "center"
  },
  controlButtonTablet: {
    alignItems: "center",
    justifyContent: "center"
  }
});
