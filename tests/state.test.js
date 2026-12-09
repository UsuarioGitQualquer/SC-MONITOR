import assert from "node:assert/strict";
import test from "node:test";
import {
  createEmptyDailyBucket,
  ensureDailyBucket,
  getDailyBucketTokenTotal,
  getLiveSegmentTokenTotal,
  localDateKey,
  recordMinuteMetric,
  recordUserVisitEvent,
  startOrTouchLiveSegment,
  state,
  trimCapturedEvents,
} from "../src/core/state.js";

test("records each user entry and exit once in the matching daily bucket", () => {
  const previousDailyBuckets = state.dailyBuckets;
  const previousDailyKey = state.dailyKey;
  const entryAt = Date.parse("2026-12-03T20:10:00-03:00");
  const firstExitAt = Date.parse("2026-12-03T20:25:00-03:00");
  const secondEntryAt = Date.parse("2026-12-03T20:40:00-03:00");
  const secondExitAt = Date.parse("2026-12-03T21:00:00-03:00");
  state.dailyBuckets = {};
  state.dailyKey = "2026-12-02";

  try {
    recordUserVisitEvent("User A", "entry", entryAt);
    recordUserVisitEvent("User A", "entry", entryAt);
    recordUserVisitEvent("User A", "exit", firstExitAt);
    recordUserVisitEvent("User A", "entry", secondEntryAt);
    recordUserVisitEvent("User A", "exit", secondExitAt);

    const bucket = state.dailyBuckets["2026-12-03"];
    assert.deepEqual(bucket.userVisitEvents.map(({ type, timestamp }) => [type, timestamp]), [
      ["entry", entryAt],
      ["exit", firstExitAt],
      ["entry", secondEntryAt],
      ["exit", secondExitAt],
    ]);
    assert.equal(state.dailyKey, "2026-12-02");
  } finally {
    state.dailyBuckets = previousDailyBuckets;
    state.dailyKey = previousDailyKey;
  }
});

test("records users with tokens in minute buckets", () => {
  const now = new Date();
  const dateKey = localDateKey();
  const bucket = ensureDailyBucket(dateKey);
  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const minuteKey = `${timeParts.find((part) => part.type === "hour").value}:${timeParts.find((part) => part.type === "minute").value}`;

  recordMinuteMetric(null, 0, 0, false, 8, null, 3);
  recordMinuteMetric(null, 0, 0, false, 8, null, 6);
  recordMinuteMetric(18, 0, 0, false, null, null, null);

  assert.equal(bucket.minuteBuckets[minuteKey].tokensUsersSum, 9);
  assert.equal(bucket.minuteBuckets[minuteKey].tokensUsersSamples, 2);
  assert.equal(bucket.minuteBuckets[minuteKey].tokensUsersPeak, 6);
  assert.equal(bucket.minuteBuckets[minuteKey].viewerSamples, 0);
});

test("retains ticket-show boundaries and ticket records when trimming captured events", () => {
  const marker = { showBoundary: "start", type: "Ticket show" };
  const sale = { type: "Ingresso Ticket", item: "Compra de Ingresso" };
  const events = [
    ...Array.from({ length: 501 }, (_, index) => ({ type: "Chat", id: index })),
    marker,
    sale,
  ];

  const trimmed = trimCapturedEvents(events);

  assert.equal(trimmed.length, 500);
  assert.ok(trimmed.includes(marker));
  assert.ok(trimmed.includes(sale));
});

test("migrates an overnight live segment to the current day's token baseline", () => {
  const previousState = {
    dailyBuckets: state.dailyBuckets,
    sessionId: state.sessionId,
    totalTokens: state.totalTokens,
    _sessionStartedAtTs: state._sessionStartedAtTs,
    _sessionTokensStart: state._sessionTokensStart,
    dailyTokenBaseline: state.dailyTokenBaseline,
  };
  const dayKey = "2026-11-28";
  const midnightTs = Date.parse(`${dayKey}T00:00:00-03:00`);
  const bucket = createEmptyDailyBucket(dayKey, 1867);
  bucket.liveSessions.overnight = {
    sessionId: "overnight",
    date: dayKey,
    startedAtTs: midnightTs,
    startedAt: "00:00:00",
    endedAtTs: midnightTs,
    endedAt: "00:00:00",
    durationSeconds: 0,
    tokens: 3163,
    status: "ATIVA",
  };

  try {
    state.dailyBuckets = { [dayKey]: bucket };
    state.sessionId = "overnight";
    state.totalTokens = 3859;
    state._sessionStartedAtTs = Date.parse("2026-11-27T21:57:04-03:00");
    state._sessionTokensStart = 696;
    state.dailyTokenBaseline = 1867;

    const segment = startOrTouchLiveSegment(dayKey, midnightTs + 60_000);

    assert.equal(segment.tokensStartBaseline, 1867);
    assert.equal(segment.tokens, 1992);
  } finally {
    Object.assign(state, previousState);
  }
});

test("uses the current session baseline when creating a live segment", () => {
  const previousState = {
    dailyBuckets: state.dailyBuckets,
    sessionId: state.sessionId,
    totalTokens: state.totalTokens,
    _sessionStartedAtTs: state._sessionStartedAtTs,
    _sessionTokensStart: state._sessionTokensStart,
    dailyTokenBaseline: state.dailyTokenBaseline,
  };
  const dateKey = localDateKey();
  const nowTs = Date.now();

  try {
    state.dailyBuckets = {
      [dateKey]: createEmptyDailyBucket(dateKey, 8044),
    };
    state.sessionId = "current-live";
    state.totalTokens = 8003;
    state._sessionStartedAtTs = nowTs - 1000;
    state._sessionTokensStart = 9248;
    state.dailyTokenBaseline = 8044;

    const segment = startOrTouchLiveSegment(dateKey, nowTs);

    assert.equal(segment.tokensStartBaseline, 9248);
    assert.equal(segment.tokens, 0);
    state.totalTokens = 9274;
    assert.equal(startOrTouchLiveSegment(dateKey, nowTs + 1000).tokens, 26);
  } finally {
    Object.assign(state, previousState);
  }
});

test("keeps live and daily tokens when the cumulative total drops below their baselines", () => {
  const liveSegment = {
    tokens: 0,
    tokensStartBaseline: 9785,
    minuteBuckets: {
      "22:05": { tokens: 18 },
      "22:10": { tokens: 7 },
    },
  };
  const bucket = {
    dayStartTokens: 9785,
    dailyTokens: 0,
    totalTokensDay: 0,
    minuteBuckets: {
      "22:00": { tokens: 458 },
      "22:05": { tokens: 25 },
    },
    capturedEvents: [{ price: 483 }],
  };

  assert.equal(getLiveSegmentTokenTotal(liveSegment), 25);
  assert.equal(getDailyBucketTokenTotal(bucket, 9032), 483);
});
