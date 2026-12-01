import assert from "node:assert/strict";
import test from "node:test";
import {
  removeManualEntryFromDaily,
  setShowParticipantInDaily,
  updateManualShowInDaily,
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

test("updates a manually created show without changing the original stored event", () => {
  const show = {
    id: "manual-show",
    timestamp: 100,
    type: "Show Exclusivo",
    item: "Show exclusivo · ganho manual",
    showBoundary: "start",
    manualNewShow: true,
    manualEntry: true,
    manualShowStartedAt: 100,
    manualShowEndedAt: 200,
    manualAmount: 50,
    price: 50,
    tokens: 50,
  };
  const daily = { manualEarnings: [show] };
  const result = updateManualShowInDaily(daily, {
    showId: show.id,
    showType: "exclusive",
    scope: "day",
    startedAt: 300,
    endedAt: 400,
    earnings: 75,
  });

  assert.equal(result.updated, true);
  assert.deepEqual(result.daily.manualEarnings[0], {
    ...show,
    manualShowStartedAt: 300,
    manualShowEndedAt: 400,
    manualAmount: 75,
    price: 75,
    tokens: 75,
  });
  assert.equal(daily.manualEarnings[0].manualAmount, 50);
});

test("updates the selected live show while leaving other sessions unchanged", () => {
  const show = {
    id: "live-show",
    timestamp: 100,
    type: "Show Privado",
    item: "Show Privado (Início)",
    showBoundary: "start",
  };
  const daily = {
    liveSessions: {
      liveA: { sessionId: "session-a", capturedEvents: [show] },
      liveB: { sessionId: "session-b", capturedEvents: [{ id: "other-show" }] },
    },
  };
  const result = updateManualShowInDaily(daily, {
    showId: show.id,
    showType: "private",
    scope: "live",
    sessionId: "session-a",
    startedAt: 300,
    endedAt: 400,
    earnings: 75,
  });

  assert.equal(result.updated, true);
  assert.equal(
    result.daily.liveSessions.liveA.capturedEvents[0].manualShowOverrideEarnings,
    75,
  );
  assert.deepEqual(result.daily.liveSessions.liveB, daily.liveSessions.liveB);
  assert.equal(show.manualShowOverrideEarnings, undefined);
});
