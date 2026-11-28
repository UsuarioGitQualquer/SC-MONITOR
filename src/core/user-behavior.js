const BOT_NAME_PATTERN = /^(user|guest|bot|anon|player)\d+|_?\d{5,}$/i;

export function assessUserBehavior(username, user, now = Date.now()) {
  const visitStart = Number(user?._currentVisitStart) || 0;
  if (!visitStart || visitStart > now) return null;

  const timeInRoom = now - visitStart;
  const messages = Math.max(
    0,
    (Number(user.messages) || 0) - (Number(user._visitMessagesStart) || 0),
  );
  const tokens = Math.max(
    0,
    (Number(user.tokens) || 0) - (Number(user._visitTokensStart) || 0),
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
  const hasWeirdName = BOT_NAME_PATTERN.test(username) || /\d{4,}/.test(username);
  const repeatedSync = totalSyncActions >= 2;

  let suspicionScore = 5;
  if (hasWeirdName) suspicionScore += 35;
  if (repeatedSync) suspicionScore += 35;
  else if (totalSyncActions === 1) suspicionScore += 15;
  if (timeInRoom >= 60 * 60 * 1000) suspicionScore += 10;
  if (suspicionScore < 30) return null;

  let suspicionLevel = "Alto (Inatividade prolongada)";
  if (hasWeirdName && repeatedSync) {
    suspicionLevel = "Crítico (Nome suspeito + entradas/saídas repetidas)";
  } else if (hasWeirdName) {
    suspicionLevel = "Alto (Nome genérico ou numérico)";
  } else if (repeatedSync) {
    suspicionLevel = "Alto (Entradas/saídas sincronizadas)";
  }

  return {
    timeInRoomMinutes: Math.max(0, Math.floor(timeInRoom / 60000)),
    syncExits,
    syncReturns,
    messages,
    tokens,
    suspicionScore,
    suspicionLevel,
  };
}
