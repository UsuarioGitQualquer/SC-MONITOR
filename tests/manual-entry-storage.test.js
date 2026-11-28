import assert from "node:assert/strict";
import test from "node:test";
import {
  removeManualEntryFromDaily,
  setShowParticipantInDaily,
} from "../src/ui/manual-entry-storage.js";

test("removes a manual earning from daily and live copies without changing other events", () => {
  const manualEntry = {
    id: "manual-entry-1",
    manualEntry: true,
    manualAmount: 40,
  };
  const daily = {
    manualEarnings: [manualEntry, {
      id: "manual-entry-2",
      manualEntry: true,
      manualAmount: 15,
    }],
    capturedEvents: [manualEntry, { id: "ticket-sale", type: "Ingresso Ticket" }],
    liveSessions: {
      liveA: { capturedEvents: [manualEntry, { id: "chat-message" }] },
    },
  };

  const result = removeManualEntryFromDaily(daily, manualEntry.id);

  assert.equal(result.removed, true);
  assert.deepEqual(result.daily.manualEarnings.map((entry) => entry.id), ["manual-entry-2"]);
  assert.deepEqual(result.daily.capturedEvents.map((entry) => entry.id), ["ticket-sale"]);
  assert.deepEqual(
    result.daily.liveSessions.liveA.capturedEvents.map((entry) => entry.id),
    ["chat-message"],
  );
  assert.equal(daily.manualEarnings.length, 2);
});

test("does not remove an unrelated or non-manual record with the same id", () => {
  const daily = {
    manualEarnings: [{ id: "same-id", type: "Chat privado", manualEntry: false }],
    capturedEvents: [{ id: "same-id", type: "Gorjeta" }],
  };

  const result = removeManualEntryFromDaily(daily, "same-id");

  assert.equal(result.removed, false);
  assert.deepEqual(result.daily, daily);
});

test("associates a participant with private and exclusive shows in daily and live records", () => {
  const privateStart = {
    id: "private-start",
    timestamp: 100,
    type: "Show Privado",
    item: "Show Privado (Início)",
    showBoundary: "start",
  };
  const exclusiveStart = {
    id: "exclusive-start",
    timestamp: 200,
    type: "Show Exclusivo",
    item: "Show Exclusivo (Início)",
    showBoundary: "start",
  };
  const daily = {
    capturedEvents: [privateStart, exclusiveStart],
    liveSessions: {
      liveA: { capturedEvents: [{ ...privateStart }, { ...exclusiveStart }] },
    },
  };

  const result = setShowParticipantInDaily(daily, {
    showId: privateStart.id,
    showType: "private",
    startedAt: privateStart.timestamp,
    username: "PrivateUser",
  });

  assert.equal(result.updated, true);
  assert.equal(result.daily.capturedEvents[0].showAssociatedUser, "PrivateUser");
  assert.equal(
    result.daily.liveSessions.liveA.capturedEvents[0].showAssociatedUser,
    "PrivateUser",
  );
  assert.equal(result.daily.capturedEvents[1].showAssociatedUser, undefined);
  assert.equal(daily.capturedEvents[0].showAssociatedUser, undefined);

  const removed = setShowParticipantInDaily(result.daily, {
    showId: privateStart.id,
    showType: "private",
    startedAt: privateStart.timestamp,
  });
  assert.equal(removed.daily.capturedEvents[0].showAssociatedUser, undefined);

  const associatedExclusive = setShowParticipantInDaily(result.daily, {
    showId: exclusiveStart.id,
    showType: "exclusive",
    startedAt: exclusiveStart.timestamp,
    username: "ExclusiveUser",
  });
  assert.equal(associatedExclusive.daily.capturedEvents[1].showAssociatedUser, "ExclusiveUser");
});

test("matches a saved show without a native event id by its start timestamp", () => {
  const daily = {
    capturedEvents: [{
      timestamp: 300,
      type: "Show Exclusivo",
      item: "Show Exclusivo (Início)",
      showBoundary: "start",
    }],
  };

  const result = setShowParticipantInDaily(daily, {
    showId: "300|Show Exclusivo|Show Exclusivo (Início)||",
    showType: "exclusive",
    startedAt: 300,
    username: "User",
  });

  assert.equal(result.updated, true);
  assert.equal(result.daily.capturedEvents[0].showAssociatedUser, "User");
});
