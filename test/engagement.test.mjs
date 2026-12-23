import assert from "node:assert/strict";
import test from "node:test";
import { getEngagementCounts } from "../src/engagement.mjs";

test("maps PROD engagement counters from their nested fields", () => {
  assert.deepEqual(
    getEngagementCounts({
      reactions: { summary: { total_count: 118 } },
      comments: { summary: { total_count: 4 } },
      shares: { count: 12 },
    }),
    { reactions: 118, comments: 4, shares: 12 },
  );
});

test("retains zero counts and leaves unavailable counters undefined", () => {
  assert.deepEqual(
    getEngagementCounts({
      reactions: { summary: { total_count: 0 } },
      comments: { summary: { total_count: 0 } },
    }),
    { reactions: 0, comments: 0, shares: undefined },
  );
});

test("supports the previous flat engagement shape", () => {
  assert.deepEqual(
    getEngagementCounts({
      engagement: { likes: 8, comments: 2, shares: 1 },
    }),
    { reactions: 8, comments: 2, shares: 1 },
  );
});
