const GENERIC_NAME_PATTERN = /^(?:(?:user|guest|bot|anon|player)\d+|_?\d{5,})$/i;

export function assessUserBehavior(username, user, now = Date.now()) {
  const visitStart = Number(user?._currentVisitStart) || 0;
  if (!visitStart || visitStart > now) return null;

  const hasCompleteActivityCounters = [
    user?.messages,
    user?.tokens,
    user?._visitMessagesStart,
    user?._visitTokensStart,
  ].every((value) =>
    value !== undefined &&
    value !== null &&
    value !== "" &&
    Number.isFinite(Number(value)),
  );
  if (!hasCompleteActivityCounters) return null;

  const timeInRoom = now - visitStart;
  const messages = Math.max(
    0,
    Number(user.messages) - Number(user._visitMessagesStart),
  );
  const tokens = Math.max(
    0,
    Number(user.tokens) - Number(user._visitTokensStart),
  );
  const recentActivityWindow = 30 * 1000;
  const messagedDuringVisit =
    Number(user._lastMessageTimestamp) >= visitStart - recentActivityWindow;
  const tippedDuringVisit =
    Number(user._lastTipTimestamp) >= visitStart - recentActivityWindow;

  if (
    timeInRoom < 20 * 60 * 1000 ||
    messages > 0 ||
    tokens > 0 ||
    messagedDuringVisit ||
    tippedDuringVisit
  ) {
    return null;
  }

  const syncExits = Math.max(0, Number(user.syncExits) || 0);
  const syncReturns = Math.max(0, Number(user.syncReturns) || 0);
  const totalSyncActions = syncExits + syncReturns;
  const hasGenericName = GENERIC_NAME_PATTERN.test(String(username || "").trim());
  const repeatedSync = totalSyncActions >= 2;
  const longInactivity = timeInRoom >= 60 * 60 * 1000;
  const veryLongInactivity = timeInRoom >= 2 * 60 * 60 * 1000;
  const hasIndependentSignals =
    (repeatedSync && longInactivity) ||
    (hasGenericName && veryLongInactivity) ||
    (hasGenericName && repeatedSync);
  if (!hasIndependentSignals) return null;

  const signals = [];
  if (hasGenericName) signals.push("generic-name-pattern");
  if (longInactivity) signals.push("prolonged-inactivity");
  if (repeatedSync) signals.push("repeated-sync-transitions");

  let suspicionScore = 0;
  if (hasGenericName) suspicionScore += 10;
  if (totalSyncActions === 1) suspicionScore += 5;
  if (repeatedSync) suspicionScore += 20;
  if (longInactivity) suspicionScore += 5;
  if (timeInRoom >= 2 * 60 * 60 * 1000) suspicionScore += 5;
  if (timeInRoom >= 4 * 60 * 60 * 1000) suspicionScore += 5;

  let suspicionLevel = "Permanência sem atividade + transições repetidas";
  if (hasGenericName && repeatedSync) {
    suspicionLevel = "Padrão de nome + transições repetidas";
  } else if (hasGenericName) {
    suspicionLevel = "Padrão de nome + permanência prolongada sem atividade";
  }

  return {
    timeInRoomMinutes: Math.max(0, Math.floor(timeInRoom / 60000)),
    syncExits,
    syncReturns,
    messages,
    tokens,
    suspicionScore,
    suspicionLevel,
    scoreVersion: 2,
    signals,
    observedAt: now,
  };
}
