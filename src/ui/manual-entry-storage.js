function removeManualEntryFromCollection(records, entryId, onRemove) {
  const shouldKeep = (entry) => {
    const shouldRemove = entry?.manualEntry === true && String(entry.id || "") === entryId;
    if (shouldRemove) onRemove();
    return !shouldRemove;
  };
  if (Array.isArray(records)) return records.filter(shouldKeep);
  if (records && typeof records === "object") {
    return Object.fromEntries(
      Object.entries(records).filter(([, entry]) => shouldKeep(entry)),
    );
  }
  return records;
}

export function removeManualEntryFromDaily(daily, entryId) {
  if (!daily || typeof daily !== "object" || !entryId) {
    return { daily, removed: false };
  }

  let removed = false;
  const markRemoved = () => {
    removed = true;
  };
  const nextDaily = {
    ...daily,
    manualEarnings: removeManualEntryFromCollection(
      daily.manualEarnings,
      entryId,
      markRemoved,
    ),
    capturedEvents: removeManualEntryFromCollection(
      daily.capturedEvents,
      entryId,
      markRemoved,
    ),
  };

  if (daily.liveSessions && typeof daily.liveSessions === "object") {
    nextDaily.liveSessions = Object.fromEntries(
      Object.entries(daily.liveSessions).map(([sessionId, session]) => [
        sessionId,
        session && typeof session === "object"
          ? {
              ...session,
              manualEarnings: removeManualEntryFromCollection(
                session.manualEarnings,
                entryId,
                markRemoved,
              ),
              capturedEvents: removeManualEntryFromCollection(
                session.capturedEvents,
                entryId,
                markRemoved,
              ),
            }
          : session,
      ]),
    );
  }

  return { daily: nextDaily, removed };
}

function isShowStartEvent(event, showType) {
  const combined = `${String(event?.type || "")} ${String(event?.item || "")}`
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const matchesType = showType === "private"
    ? /show privado/.test(combined)
    : /show exclusivo/.test(combined);
  const isStart = event?.manualNewShow === true ||
    event?.showBoundary === "start" ||
    (event?.showBoundary !== "end" && /\binicio\b/.test(combined));
  return matchesType && isStart;
}

function updateShowParticipantCollection(records, showId, showType, startedAt, username) {
  let updated = false;
  const update = (event) => {
    if (!event || typeof event !== "object" || !isShowStartEvent(event, showType)) {
      return event;
    }

    const eventId = String(event.id || "");
    const timestamp = Number(event.timestamp ?? event.time) || 0;
    const matchesId = eventId === showId;
    const matchesFallback = !eventId && startedAt > 0 && timestamp === startedAt;
    if (!matchesId && !matchesFallback) return event;

    updated = true;
    const nextEvent = { ...event };
    if (username) nextEvent.showAssociatedUser = username;
    else delete nextEvent.showAssociatedUser;
    if (event.manualNewShow === true) nextEvent.user = username;
    return nextEvent;
  };

  if (Array.isArray(records)) {
    const nextRecords = records.map(update);
    return { records: updated ? nextRecords : records, updated };
  }
  if (records && typeof records === "object") {
    const nextRecords = Object.fromEntries(
      Object.entries(records).map(([key, event]) => [key, update(event)]),
    );
    return { records: updated ? nextRecords : records, updated };
  }
  return { records, updated };
}

export function setShowParticipantInDaily(
  daily,
  { showId, showType, startedAt = 0, username = "" } = {},
) {
  if (
    !daily ||
    typeof daily !== "object" ||
    !showId ||
    !["private", "exclusive"].includes(showType)
  ) {
    return { daily, updated: false };
  }

  let updated = false;
  const nextDaily = { ...daily };
  ["capturedEvents", "manualEarnings"].forEach((collection) => {
    const result = updateShowParticipantCollection(
      nextDaily[collection],
      String(showId),
      showType,
      Number(startedAt) || 0,
      String(username || "").trim().slice(0, 64),
    );
    nextDaily[collection] = result.records;
    updated = updated || result.updated;
  });

  if (daily.liveSessions && typeof daily.liveSessions === "object") {
    const liveSessions = {};
    Object.entries(daily.liveSessions).forEach(([sessionId, session]) => {
      if (!session || typeof session !== "object") {
        liveSessions[sessionId] = session;
        return;
      }
      const nextSession = { ...session };
      ["capturedEvents", "manualEarnings"].forEach((collection) => {
        const result = updateShowParticipantCollection(
          nextSession[collection],
          String(showId),
          showType,
          Number(startedAt) || 0,
          String(username || "").trim().slice(0, 64),
        );
        nextSession[collection] = result.records;
        updated = updated || result.updated;
      });
      liveSessions[sessionId] = nextSession;
    });
    if (updated) nextDaily.liveSessions = liveSessions;
  }

  return { daily: updated ? nextDaily : daily, updated };
}
