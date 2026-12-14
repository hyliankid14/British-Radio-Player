import { normalizeEpisodeId } from "../downloads/downloadLimits.ts";
import type { Episode } from "../api/podcasts.ts";
import { byEpisodePubDate, byEpisodePubDateOldest, parseEpisodeDateEpoch } from "./episodeDates.ts";

/** @internal Re-exported so existing callers keep one canonical implementation. */
export { parseEpisodeDateEpoch as parseEpisodePubDateEpoch };

/**
 * Finds the next unplayed episode to advance to when the current episode ends.
 *
 * - When `order === "oldest_first"` (sorted oldest to newest):
 *   Advances to the next oldest unplayed episode (chronological order).
 * - When `order === "newest_first"` (sorted newest to oldest):
 *   Advances to the next unplayed episode in the reverse-chronological list.
 *
 * Falls back to matching by publication date or the first unplayed episode in the
 * configured order if the current episode cannot be matched by index.
 */
export function findNextEpisodeToPlay(
  episodes: Episode[],
  currentEpisode: Episode,
  order: "oldest_first" | "newest_first",
  isPlayed: (episodeId: string) => boolean
): Episode | undefined {
  if (!episodes.length) return undefined;

  const currentNormId = normalizeEpisodeId(currentEpisode.id) || currentEpisode.id;
  const currentTitle = currentEpisode.title?.trim().toLowerCase();
  const currentEpoch = parseEpisodeDateEpoch(currentEpisode.pubDate);

  const isCurrent = (ep: Episode) => {
    if (ep.id === currentEpisode.id) return true;
    const norm = normalizeEpisodeId(ep.id) || ep.id;
    if (norm && norm === currentNormId) return true;
    if (currentTitle && ep.title && ep.title.trim().toLowerCase() === currentTitle) return true;
    return false;
  };

  const checkPlayed = (ep: Episode) => {
    if (isPlayed(ep.id)) return true;
    const norm = normalizeEpisodeId(ep.id);
    if (norm && isPlayed(norm)) return true;
    return false;
  };

  const sorted = [...episodes].sort(
    order === "oldest_first" ? byEpisodePubDateOldest : byEpisodePubDate
  );

  const currentIndex = sorted.findIndex(isCurrent);
  if (currentIndex !== -1) {
    return sorted
      .slice(currentIndex + 1)
      .find((ep) => !checkPlayed(ep) && !isCurrent(ep));
  }

  // If not found by index, find the next unplayed episode by publication date.
  if (currentEpoch > 0) {
    return sorted.find((ep) => {
      if (isCurrent(ep) || checkPlayed(ep)) return false;
      const epoch = parseEpisodeDateEpoch(ep.pubDate);
      if (!epoch) return false;
      return order === "oldest_first" ? epoch > currentEpoch : epoch < currentEpoch;
    });
  }

  // Fallback only when currentEpisode could not be matched by ID, title, or pubDate.
  return sorted.find((ep) => !isCurrent(ep) && !checkPlayed(ep));
}
