import assert from "node:assert/strict";
import test from "node:test";
import { createEngagementStats, getEngagementCounts } from "../src/engagement.mjs";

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

test("renders available counts with accessible labels and omits invalid counts", (t) => {
  const previousDocument = globalThis.document;
  const createElement = () => ({
    attributes: {},
    children: [],
    classList: { add() {} },
    setAttribute(name, value) { this.attributes[name] = value; },
    appendChild(child) { this.children.push(child); },
    append(...children) { this.children.push(...children); },
  });
  globalThis.document = { createElement, createElementNS: createElement };
  t.after(() => {
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }
  });

  const stats = createEngagementStats({
    reactions: { summary: { total_count: 0 } },
    comments: { summary: { total_count: 4 } },
    shares: { count: -1 },
  });
  assert.deepEqual(
    stats.children.map((stat) => stat.attributes["aria-label"]),
    ["0 reactions", "4 comments"],
  );
  assert.equal(createEngagementStats({}), null);
});
