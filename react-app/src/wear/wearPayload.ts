export interface WearPayloadInput<T extends { id: string } = { id: string }> {
  favourites: string[];
  subscribedPodcastIds: string[];
  playedEpisodeIds: string[];
  podcastHistory: T[];
  episodeProgressSeconds: (episodeId: string) => number;
  lastFm: {
    sessionKey: string;
    username: string;
    direct: boolean;
    broadcast: boolean;
    podcasts: boolean;
  };
  lastFmProxyUrl: string;
}

export interface WearStateSink {
  setFavorites: (stationIds: string[]) => void;
  setSubscribedPodcasts: (podcastIds: string[]) => void;
  isEpisodePlayed: (episodeId: string) => boolean;
  markEpisodePlayed: (episodeId: string) => void;
  setEpisodeProgress: (episodeId: string, seconds: number) => void;
  addPodcastHistory: (entry: { id: string; [key: string]: unknown }) => void;
}

/** Builds the Wear OS Data Layer payload from phone state. */
export function buildWearPayload<T extends { id: string }>(input: WearPayloadInput<T>): Record<string, unknown> {
  const progressMap: Record<string, number> = {};
  for (const episodeId of input.playedEpisodeIds) {
    progressMap[episodeId] = 0;
  }
  for (const entry of input.podcastHistory) {
    progressMap[entry.id] = input.episodeProgressSeconds(entry.id) * 1000;
  }

  return {
    favourite_ids: input.favourites,
    favourite_order: input.favourites,
    has_subscription_snapshot: true,
    subscribed_podcast_ids: input.subscribedPodcastIds,
    has_episode_snapshot: true,
    played_episode_ids: input.playedEpisodeIds,
    history_episode_ids: input.podcastHistory.map((entry) => entry.id),
    history_meta_json: JSON.stringify(input.podcastHistory),
    episode_progress_json: JSON.stringify(progressMap),
    lastfm_session_key: input.lastFm.sessionKey,
    lastfm_username: input.lastFm.username,
    lastfm_proxy_url: input.lastFmProxyUrl,
    lastfm_direct_enabled: input.lastFm.direct,
    lastfm_broadcast_enabled: input.lastFm.broadcast,
    lastfm_scrobble_podcasts: input.lastFm.podcasts
  };
}

/**
 * Merges a state payload received from the Wear OS companion into [sink].
 * Returns `true` when the watch requested a fresh push (`{ request: true }`).
 */
export function mergeWearState(rawPayload: unknown, sink: WearStateSink): boolean {
  if (!rawPayload || typeof rawPayload !== "object") return false;
  const payload = rawPayload as Record<string, unknown>;
  if (payload.request) {
    return true;
  }

  const order = Array.isArray(payload.favourite_order)
    ? payload.favourite_order.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    : [];
  const ids = Array.isArray(payload.favourite_ids)
    ? payload.favourite_ids.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    : [];
  const incomingFavourites = order.length > 0 ? order : ids.length > 0 ? ids : null;
  if (incomingFavourites) {
    sink.setFavorites(incomingFavourites);
  }

  if (payload.has_subscription_snapshot && Array.isArray(payload.subscribed_podcast_ids)) {
    const subscribed = payload.subscribed_podcast_ids.filter(
      (id): id is string => typeof id === "string" && id.trim().length > 0
    );
    sink.setSubscribedPodcasts(subscribed);
  }

  if (payload.has_episode_snapshot && Array.isArray(payload.played_episode_ids)) {
    for (const episodeId of payload.played_episode_ids) {
      if (typeof episodeId === "string" && !sink.isEpisodePlayed(episodeId)) {
        sink.markEpisodePlayed(episodeId);
      }
    }
    if (typeof payload.episode_progress_json === "string" && payload.episode_progress_json.length > 0) {
      const progress = JSON.parse(payload.episode_progress_json) as Record<string, number>;
      for (const [episodeId, positionMs] of Object.entries(progress)) {
        if (typeof positionMs === "number" && positionMs > 0 && !sink.isEpisodePlayed(episodeId)) {
          sink.setEpisodeProgress(episodeId, Math.round(positionMs / 1000));
        }
      }
    }
    if (typeof payload.history_meta_json === "string" && payload.history_meta_json.length > 0) {
      const history = JSON.parse(payload.history_meta_json) as unknown;
      if (Array.isArray(history)) {
        for (const entry of history) {
          if (entry && typeof entry === "object" && typeof (entry as { id?: unknown }).id === "string") {
            sink.addPodcastHistory(entry as { id: string; [key: string]: unknown });
          }
        }
      }
    }
  }

  return false;
}
