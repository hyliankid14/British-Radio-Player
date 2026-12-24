import { AppState, type AppStateStatus } from "react-native";
import { NativeAndroid } from "../native/nativeAndroid";
import { Preferences } from "../storage/preferences";
import { LASTFM_PROXY_URL } from "../api/lastfm";
import { usePlayerStore } from "../store/playerStore";
import { buildWearPayload, mergeWearState } from "./wearPayload";

/**
 * Wear OS state sync. Pushes favourites, subscriptions, played ids, history and progress to
 * the companion watch app using the same Data Layer paths as the legacy Kotlin build, and
 * merges state received back from the watch.
 */
export function pushWearState(): void {
  if (!NativeAndroid.isAvailable()) return;
  try {
    const payload = buildWearPayload({
      favourites: Preferences.getFavorites(),
      subscribedPodcastIds: Preferences.getSubscribedPodcasts(),
      playedEpisodeIds: Preferences.getPlayedEpisodeIds(),
      podcastHistory: Preferences.getPodcastHistory(),
      episodeProgressSeconds: (id) => Preferences.getEpisodeProgress(id),
      lastFm: Preferences.getLastFm(),
      lastFmProxyUrl: LASTFM_PROXY_URL
    });
    NativeAndroid.pushWearState(JSON.stringify(payload));
  } catch (error) {
    console.warn("Wear state push failed:", error);
  }
}

/** Merges state received from the watch into local preferences. */
export function applyWearState(rawPayload: string): void {
  try {
    const parsed = JSON.parse(rawPayload) as unknown;
    const shouldPush = mergeWearState(parsed, {
      setFavorites: (ids) => {
        Preferences.setFavorites(ids);
        usePlayerStore.setState({ favorites: Preferences.getFavorites() });
      },
      setSubscribedPodcasts: (ids) => Preferences.setSubscribedPodcasts(ids),
      isEpisodePlayed: (id) => Preferences.isEpisodePlayed(id),
      markEpisodePlayed: (id) => Preferences.markEpisodePlayed(id),
      setEpisodeProgress: (id, seconds) => Preferences.setEpisodeProgress(id, seconds),
      addPodcastHistory: (entry) => Preferences.addPodcastHistory(entry)
    });
    if (shouldPush) pushWearState();
  } catch (error) {
    console.warn("Wear state merge failed:", error);
  }
}

let started = false;

/** Starts listening for state received from the watch and pushes the initial snapshot. */
export function initWearSync(): void {
  if (started) return;
  started = true;
  try {
    NativeAndroid.addWearStateListener(applyWearState);
    if (typeof AppState?.addEventListener === "function") {
      AppState.addEventListener("change", (status: AppStateStatus) => {
        if (status === "active" || status === "background") {
          pushWearState();
        }
      });
    }
    pushWearState();
  } catch {
    // Wear support is optional.
  }
}
