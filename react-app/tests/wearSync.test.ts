import test from "node:test";
import assert from "node:assert/strict";

import { buildWearPayload, mergeWearState, type WearStateSink } from "../src/wear/wearPayload.ts";

function makeSink(overrides: Partial<WearStateSink> = {}): {
  sink: WearStateSink;
  favorites: string[] | null;
  subscriptions: string[] | null;
} {
  const state = {
    favorites: null as string[] | null,
    subscriptions: null as string[] | null
  };
  const sink: WearStateSink = {
    setFavorites: (ids) => {
      state.favorites = ids;
    },
    setSubscribedPodcasts: (ids) => {
      state.subscriptions = ids;
    },
    isEpisodePlayed: () => false,
    markEpisodePlayed: () => {},
    setEpisodeProgress: () => {},
    addPodcastHistory: () => {},
    ...overrides
  };
  return {
    sink,
    get favorites() {
      return state.favorites;
    },
    get subscriptions() {
      return state.subscriptions;
    }
  };
}

test("buildWearPayload() includes favourites, subscriptions, and snapshot flags", () => {
  const payload = buildWearPayload({
    favourites: ["radio1", "radio4"],
    subscribedPodcastIds: ["p02nrss1", "b006qshd"],
    playedEpisodeIds: ["ep1"],
    podcastHistory: [{ id: "ep2", title: "Ep 2" }],
    episodeProgressSeconds: (id) => (id === "ep2" ? 42 : 0),
    lastFm: { sessionKey: "sk", username: "alice", direct: true, broadcast: false, podcasts: true },
    lastFmProxyUrl: "https://proxy.example.com"
  });

  assert.deepEqual(payload.favourite_ids, ["radio1", "radio4"]);
  assert.deepEqual(payload.favourite_order, ["radio1", "radio4"]);
  assert.equal(payload.has_subscription_snapshot, true);
  assert.deepEqual(payload.subscribed_podcast_ids, ["p02nrss1", "b006qshd"]);
  assert.equal(payload.has_episode_snapshot, true);
  assert.equal(payload.episode_progress_json, JSON.stringify({ ep1: 0, ep2: 42000 }));
});

test("mergeWearState() returns true on { request: true } without mutating stores", () => {
  const holder = makeSink();
  const shouldPush = mergeWearState({ request: true }, holder.sink);
  assert.equal(shouldPush, true);
  assert.equal(holder.favorites, null);
  assert.equal(holder.subscriptions, null);
});

test("mergeWearState() applies favourite_order or falls back to favourite_ids", () => {
  const holder1 = makeSink();
  assert.equal(
    mergeWearState({ favourite_order: ["radio2", "radio1"], favourite_ids: ["radio1", "radio2"] }, holder1.sink),
    false
  );
  assert.deepEqual(holder1.favorites, ["radio2", "radio1"]);

  const holder2 = makeSink();
  mergeWearState({ favourite_order: [], favourite_ids: ["radio6"] }, holder2.sink);
  assert.deepEqual(holder2.favorites, ["radio6"]);
});

test("mergeWearState() applies subscribed_podcast_ids only when has_subscription_snapshot is true", () => {
  const holder1 = makeSink();
  mergeWearState({ has_subscription_snapshot: false, subscribed_podcast_ids: ["p1"] }, holder1.sink);
  assert.equal(holder1.subscriptions, null);

  const holder2 = makeSink();
  mergeWearState({ has_subscription_snapshot: true, subscribed_podcast_ids: ["p1", "p2"] }, holder2.sink);
  assert.deepEqual(holder2.subscriptions, ["p1", "p2"]);
});
