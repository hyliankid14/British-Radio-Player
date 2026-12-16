import { isAnalyticsEnabled } from "../analytics/analytics";
import { Episode, Podcast, PodcastApi } from "../api/podcasts";
import { latestEpisodeEpoch, parseEpisodeDateEpoch } from "../podcasts/episodeDates.ts";
import { normalizePodcastTitle } from "../podcasts/popularRanking";
import { getPlaylistEntriesForPlayback } from "../podcasts/playlistPlayback";
import { AudioQuality, StationRepository } from "../data/stations";
import {
  DownloadedEpisodeRecord,
  PodcastHistoryEntry,
  Preferences,
  SavedEpisodeEntry
} from "../storage/preferences";

/** Episode shape consumed by the native Android Auto service. */
export interface AutoEpisode {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  audioUrl: string;
  pubDate: string;
  pubDateEpochMs: number;
  durationMins: number;
  podcastId: string;
  podcastTitle: string;
  podcastImageUrl: string;
  localFilePath?: string;
  playedAtMs?: number;
}

interface AutoStation {
  id: string;
  title: string;
  serviceId: string;
  streamServiceIds: string[];
  directStreamUrls: string[];
  logoUrl: string;
  category: string;
}

interface AutoPodcast {
  id: string;
  title: string;
  description: string;
  rssUrl: string;
  imageUrl: string;
  genres: string[];
  typicalDurationMins: number;
  latestUpdateMs: number;
}

interface AutoPlaylist {
  id: string;
  name: string;
  isDefault: boolean;
  entries: AutoEpisode[];
}

/** The most recent station or podcast episode the listener started, for in-car resume. */
export interface AutoLastPlayed {
  kind: "station" | "episode";
  id: string;
  podcastId: string;
  atMs: number;
}

/** Complete state pushed to the native Android Auto service. */
export interface AutoSnapshot {
  version: number;
  generatedAtMs: number;
  stations: AutoStation[];
  favorites: string[];
  audioQuality: AudioQuality;
  autoQuality: boolean;
  geoBlocked: boolean;
  startupPage: string;
  scrollMode: string;
  podcastArtwork: string;
  pauseBuffering: boolean;
  autoplayNext: string;
  hidePlayedInPlaylists: boolean;
  carplayStation: string;
  carplayAutoResume: boolean;
  carplayHidePlayed: boolean;
  lastStationId: string;
  /** Most recently started item; preferred over `lastStationId` when resuming in the car. */
  lastPlayed: AutoLastPlayed | null;
  subscriptions: AutoPodcast[];
  subscribedIds: string[];
  catalog: AutoPodcast[];
  podcastSort: string;
  podcastManualOrder: string[];
  podcastTags: Record<string, string[]>;
  episodes: Record<string, AutoEpisode[]>;
  playlists: AutoPlaylist[];
  downloads: AutoEpisode[];
  history: AutoEpisode[];
  playedIds: string[];
  progress: Record<string, number>;
  lastPlayedEpoch: Record<string, number>;
  /** Whether the user has opted in to anonymous analytics. */
  analyticsEnabled: boolean;
  /** Set by the sync layer so native code can avoid double playback. */
  phonePlaybackActive: boolean;
}

/** @internal Re-exported so existing callers keep one canonical implementation. */
export { parseEpisodeDateEpoch };

function sortEpisodes(episodes: Episode[], podcastId: string): Episode[] {
  const order = Preferences.getPodcastEpisodeSort(podcastId);
  return [...episodes].sort((a, b) => {
    const aEpoch = parseEpisodeDateEpoch(a.pubDate);
    const bEpoch = parseEpisodeDateEpoch(b.pubDate);
    return order === "oldest_first" ? aEpoch - bEpoch : bEpoch - aEpoch;
  });
}

/**
 * Normalises a downloaded episode's URI into something both native players can open:
 * a `content://` URI is passed through for Android, a `file://` URI becomes a plain
 * filesystem path, and anything else is treated as a path already.
 */
function downloadedPathFor(episodeId: string, downloads: Record<string, DownloadedEpisodeRecord>): string {
  const localUri = downloads[episodeId]?.localUri;
  if (!localUri) return "";
  if (localUri.startsWith("content://")) return localUri;
  if (localUri.startsWith("file://")) return decodeURIComponent(localUri.slice("file://".length));
  return localUri;
}

function toAutoEpisode(
  episode: Episode,
  podcastId: string,
  podcastTitle: string,
  podcastImageUrl: string,
  downloads: Record<string, DownloadedEpisodeRecord>
): AutoEpisode {
  return {
    id: episode.id,
    title: episode.title,
    description: episode.description,
    imageUrl: episode.imageUrl || podcastImageUrl,
    audioUrl: episode.audioUrl,
    pubDate: episode.pubDate,
    pubDateEpochMs: parseEpisodeDateEpoch(episode.pubDate),
    durationMins: episode.durationMins,
    podcastId,
    podcastTitle,
    podcastImageUrl,
    localFilePath: downloadedPathFor(episode.id, downloads)
  };
}

function historyToAutoEpisode(
  entry: PodcastHistoryEntry,
  downloads: Record<string, DownloadedEpisodeRecord>
): AutoEpisode {
  return {
    id: entry.id,
    title: entry.title,
    description: entry.description,
    imageUrl: entry.imageUrl,
    audioUrl: entry.audioUrl,
    pubDate: entry.pubDate,
    pubDateEpochMs: parseEpisodeDateEpoch(entry.pubDate),
    durationMins: entry.durationMins,
    podcastId: entry.podcastId,
    podcastTitle: entry.podcastTitle,
    podcastImageUrl: entry.imageUrl,
    localFilePath: downloadedPathFor(entry.id, downloads),
    playedAtMs: entry.playedAtMs
  };
}

function savedToAutoEpisode(
  entry: SavedEpisodeEntry,
  downloads: Record<string, DownloadedEpisodeRecord>
): AutoEpisode {
  return {
    id: entry.id,
    title: entry.title,
    description: entry.description,
    imageUrl: entry.imageUrl,
    audioUrl: entry.audioUrl,
    pubDate: entry.pubDate,
    pubDateEpochMs: parseEpisodeDateEpoch(entry.pubDate),
    durationMins: entry.durationMins,
    podcastId: entry.podcastId,
    podcastTitle: entry.podcastTitle,
    podcastImageUrl: entry.imageUrl,
    localFilePath: downloadedPathFor(entry.id, downloads)
  };
}

let catalogCache: Podcast[] = [];
let catalogFetchedAtMs = 0;
const CATALOG_TTL_MS = 10 * 60 * 1000;

async function loadCatalog(): Promise<Podcast[]> {
  const now = Date.now();
  if (catalogCache.length && now - catalogFetchedAtMs < CATALOG_TTL_MS) return catalogCache;
  try {
    const catalog = await PodcastApi.fetchLiveCatalog();
    if (Array.isArray(catalog) && catalog.length) {
      catalogCache = catalog;
      catalogFetchedAtMs = now;
    }
  } catch {
    // Offline: fall back to the last known catalogue.
  }
  return catalogCache;
}

/**
 * Builds the complete Android Auto state snapshot from React-side storage.
 *
 * Podcast episode data is taken from the in-memory episode cache, so this never
 * triggers a network fetch on the critical path. Pass `includePodcastData = false`
 * for a fast, stations-only snapshot (used to make the head unit browsable
 * immediately on cold start).
 */
export async function buildAutoSnapshot(includePodcastData = true): Promise<AutoSnapshot> {
  const catalog = includePodcastData ? await loadCatalog() : [];
  const catalogById = new Map(catalog.map((podcast) => [podcast.id, podcast]));

  const subscribedIds = Preferences.getSubscribedPodcasts();
  const downloads = Preferences.getDownloadedEntries();
  const episodes: Record<string, AutoEpisode[]> = {};
  const podcastTags: Record<string, string[]> = {};
  const subscriptions: AutoPodcast[] = [];
  const uniqueSubscribedIds: string[] = [];

  const historyEntries = Preferences.getPodcastHistory();
  const savedEntriesList = Preferences.getPodcastPlaylistEntries("saved");
  const findFallbackTitle = (id: string): string => {
    const meta = Preferences.getPodcastMetadata(id);
    if (meta?.title && meta.title !== id) return meta.title;
    const hist = historyEntries.find((e) => e.podcastId === id && e.podcastTitle && e.podcastTitle !== id);
    if (hist) return hist.podcastTitle;
    const sav = savedEntriesList.find((e) => e.podcastId === id && e.podcastTitle && e.podcastTitle !== id);
    if (sav) return sav.podcastTitle;
    return id;
  };
  const findFallbackImage = (id: string): string => {
    const meta = Preferences.getPodcastMetadata(id);
    if (meta?.imageUrl) return meta.imageUrl;
    const hist = historyEntries.find((e) => e.podcastId === id && e.imageUrl);
    if (hist) return hist.imageUrl;
    return "";
  };

  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  // Resolved once per podcast. The persisted snapshot is the only source of truth after a cold
  // start, when the in-memory cache is empty and the background worker's feeds have just been
  // adopted, so this reads memory-then-disk rather than memory alone.
  const resolvedEpisodes = new Map<string, Episode[]>();

  for (const podcastId of subscribedIds) {
    if (!podcastId || seenIds.has(podcastId)) continue;
    const podcast = catalogById.get(podcastId);
    const title = (podcast?.title && podcast.title !== podcastId) ? podcast.title : findFallbackTitle(podcastId);
    const normTitle = normalizePodcastTitle(title);
    if (normTitle && seenTitles.has(normTitle)) continue;

    seenIds.add(podcastId);
    if (normTitle) seenTitles.add(normTitle);
    uniqueSubscribedIds.push(podcastId);

    const cached = PodcastApi.resolveEpisodes(podcastId);
    resolvedEpisodes.set(podcastId, cached);
    const latest = latestEpisodeEpoch(cached.map((episode) => episode.pubDate));
    const imageUrl = podcast?.imageUrl || findFallbackImage(podcastId);
    subscriptions.push({
      id: podcastId,
      title,
      description: podcast?.description || "",
      rssUrl: podcast?.rssUrl || `https://podcasts.files.bbci.co.uk/${podcastId}.rss`,
      imageUrl,
      genres: podcast?.genres || [],
      typicalDurationMins: podcast?.typicalDurationMins || 0,
      latestUpdateMs: latest
    });
    podcastTags[podcastId] = Preferences.getPodcastTags(podcastId, podcast?.genres || []);
  }

  if (includePodcastData) {
    for (const podcastId of uniqueSubscribedIds) {
      const cached = resolvedEpisodes.get(podcastId);
      if (cached && cached.length) {
        const podcast = catalogById.get(podcastId);
        const title = (podcast?.title && podcast.title !== podcastId) ? podcast.title : findFallbackTitle(podcastId);
        const image = podcast?.imageUrl || findFallbackImage(podcastId);
        // Cap to 50 episodes to prevent Android Binder TransactionTooLargeException
        const sorted = sortEpisodes(cached, podcastId).slice(0, 50);
        episodes[podcastId] = sorted.map((episode) =>
          toAutoEpisode(episode, podcastId, title, image, downloads)
        );
      }
    }
  }

  const autoCatalog: AutoPodcast[] = catalog.map((podcast) => ({
    id: podcast.id,
    title: podcast.title,
    description: podcast.description,
    rssUrl: podcast.rssUrl || `https://podcasts.files.bbci.co.uk/${podcast.id}.rss`,
    imageUrl: podcast.imageUrl,
    genres: podcast.genres || [],
    typicalDurationMins: podcast.typicalDurationMins || 0,
    latestUpdateMs: 0
  }));

  const playlists: AutoPlaylist[] = Preferences.getPodcastPlaylists()
    .filter((playlist) => !playlist.isDefault)
    .map((playlist) => {
      const entries = getPlaylistEntriesForPlayback(playlist.id, { isOnline: true });
      return {
        id: playlist.id,
        name: playlist.name,
        isDefault: false,
        entries: entries.map((entry) => savedToAutoEpisode(entry, downloads))
      };
    });
  const savedEntries = getPlaylistEntriesForPlayback("saved", { isOnline: true });
  playlists.unshift({
    id: "saved",
    name: "Saved Episodes",
    isDefault: true,
    entries: savedEntries.map((entry) => savedToAutoEpisode(entry, downloads))
  });

  const progressSeconds = Preferences.getMap("pref_episode_progress");
  const progressMs: Record<string, number> = {};
  for (const [episodeId, seconds] of Object.entries(progressSeconds)) {
    if (typeof seconds === "number" && seconds > 0) progressMs[episodeId] = Math.floor(seconds * 1000);
  }

  return {
    version: 1,
    generatedAtMs: Date.now(),
    stations: StationRepository.getAll().map((station) => ({
      id: station.id,
      title: station.title,
      serviceId: station.serviceId,
      streamServiceIds: station.streamServiceIds,
      directStreamUrls: station.directStreamUrls,
      logoUrl: station.logoUrl,
      category: station.category
    })),
    favorites: Preferences.getFavorites(),
    audioQuality: Preferences.getAudioQuality(),
    autoQuality: Preferences.getSetting("pref_auto_quality", true),
    geoBlocked: Preferences.getGeoBlocked(),
    startupPage: Preferences.getSetting("pref_startup_page", "all_stations"),
    scrollMode: Preferences.getSetting("pref_scroll_mode", "all"),
    podcastArtwork: Preferences.getSetting("pref_podcast_artwork", "episode"),
    pauseBuffering: Preferences.getSetting("pref_pause_buffering", true),
    autoplayNext: Preferences.getSetting("pref_autoplay_next", "none"),
    hidePlayedInPlaylists: Preferences.getHidePlayedEpisodesInPlaylists(),
    carplayStation: Preferences.getSetting("pref_carplay_station", ""),
    carplayAutoResume: Preferences.getSetting("pref_carplay_auto_resume", true),
    carplayHidePlayed: Preferences.getSetting("pref_carplay_hide_played", false),
    lastStationId: Preferences.getLastStationId(),
    lastPlayed: Preferences.getLastPlayed(),
    subscriptions,
    subscribedIds: uniqueSubscribedIds,
    catalog: autoCatalog,
    podcastSort: Preferences.getSubscribedPodcastSort(),
    podcastManualOrder: Preferences.getSubscribedPodcastManualOrder(),
    podcastTags,
    episodes,
    playlists,
    downloads: Preferences.getPodcastPlaylistEntries("downloaded").map((entry) =>
      savedToAutoEpisode(entry, downloads)
    ),
    history: Preferences.getPodcastHistory().map((entry) => historyToAutoEpisode(entry, downloads)),
    playedIds: Preferences.getPlayedEpisodeIds(),
    progress: progressMs,
    lastPlayedEpoch: Preferences.getMap("pref_last_played_epoch"),
    analyticsEnabled: isAnalyticsEnabled(),
    phonePlaybackActive: false
  };
}
