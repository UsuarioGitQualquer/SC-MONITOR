import {
  buildDayTimeBars,
  buildSessionBars,
  getAdaptiveTimeStep,
  normalizeMinuteBuckets,
} from "./chart-data.js";
import { getDailyBucketTokenTotal } from "../core/state.js";
import { getUserClassification } from "../core/user-classifications.js";

const MAX_PERIOD_REPORT_DAYS = 400;

function getDailyTokenTotal(daily, fallback = 0) {
  const recordedTokens = getDailyBucketTokenTotal(
    { ...daily, dailyTokens: 0, totalTokensDay: 0, dayStartTokens: 0 },
    0,
  );
  const dailyTokens = Number(daily?.dailyTokens);
  if (
    daily?.dailyTokens !== undefined &&
    daily?.dailyTokens !== null &&
    Number.isFinite(dailyTokens)
  ) {
    return Math.max(0, dailyTokens, recordedTokens);
  }
  const totalTokensDay = Number(daily?.totalTokensDay);
  if (Number.isFinite(totalTokensDay) && totalTokensDay > 0) {
    return Math.max(totalTokensDay, recordedTokens);
  }
  return Math.max(
    recordedTokens,
    Math.max(0, Number(fallback) || 0),
  );
}

function formatSecondsToTimeForReportData(totalSeconds) {
  const total = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export const WEEKDAY_NAMES = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];

export function getHistoryModelId(entryKey, item = {}) {
  if (item?.modelId) return String(item.modelId);
  if (item?.historyKey && String(item.historyKey).includes("::")) {
    return String(item.historyKey).split("::")[0];
  }
  if (entryKey && String(entryKey).includes("::")) {
    return String(entryKey).split("::")[0];
  }
  return String(entryKey || item?.modelName || "");
}

export function getCanonicalModelKey(entryKey, item = {}) {
  const name = String(item?.modelName || "").trim();
  const modelId = getHistoryModelId(entryKey, item);
  if (name && name !== "Modelo" && name !== "Sala Desconhecida") {
    return name.toLocaleLowerCase();
  }
  return modelId.toLocaleLowerCase();
}

function getHistoryUpdateOrder(entry) {
  const updated = entry?.lastUpdated;
  const numeric = Number(updated);
  if (Number.isFinite(numeric) && numeric > 0) return numeric;
  const match = String(updated || "").match(/^(\d{1,2}):(\d{2}):(\d{2})$/);
  return match
    ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3])
    : 0;
}

export function listHistoryModels(history = {}) {
  const modelsByName = new Map();
  Object.entries(history).forEach(([entryKey, entry]) => {
    const modelId = getHistoryModelId(entryKey, entry);
    if (!modelId || modelId === "::") return;
    const modelName = String(entry?.modelName || modelId);
    const canonicalName = getCanonicalModelKey(entryKey, entry);
    const dateKey = String(entry?.dateKey || String(entryKey).split("::")[1] || "");
    const lastUpdated = getHistoryUpdateOrder(entry);
    const existing = modelsByName.get(canonicalName);
    if (!existing) {
      modelsByName.set(canonicalName, {
        modelId,
        modelIds: new Set([modelId]),
        modelName,
        dateKey,
        lastUpdated,
      });
    } else {
      existing.modelIds.add(modelId);
      if (
        dateKey > existing.dateKey ||
        (dateKey === existing.dateKey && lastUpdated > existing.lastUpdated)
      ) {
        existing.modelId = modelId;
        existing.modelName = modelName;
        existing.dateKey = dateKey;
        existing.lastUpdated = lastUpdated;
      }
    }
  });

  return Array.from(modelsByName.values())
    .map(({ modelId, modelIds, modelName }) => ({
      modelId,
      modelIds: Array.from(modelIds),
      modelName,
      label: modelName,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}

export function listHistoryEntriesForModel(history = {}, modelId) {
  const targetModelId = String(modelId || "");
  const targetEntry = Object.entries(history).find(
    ([entryKey, entry]) => getHistoryModelId(entryKey, entry) === targetModelId,
  );
  const targetCanonicalName = targetEntry
    ? getCanonicalModelKey(targetEntry[0], targetEntry[1])
    : targetModelId.toLocaleLowerCase();
  const entriesByDate = new Map();

  Object.entries(history).forEach(([entryKey, entry]) => {
    if (getCanonicalModelKey(entryKey, entry) !== targetCanonicalName) return;
    const dateKey = String(entry?.dateKey || String(entryKey).split("::")[1] || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    const candidate = {
      ...entry,
      modelId: getHistoryModelId(entryKey, entry),
      dateKey,
    };
    const previous = entriesByDate.get(dateKey);
    if (!previous) {
      entriesByDate.set(dateKey, {
        ...candidate,
        modelIds: [candidate.modelId],
        sourceEntries: [candidate],
      });
      return;
    }
    if (!previous.modelIds.includes(candidate.modelId)) previous.modelIds.push(candidate.modelId);
    previous.sourceEntries.push(candidate);
    if (getHistoryUpdateOrder(candidate) > getHistoryUpdateOrder(previous)) {
      Object.assign(previous, candidate, {
        modelIds: previous.modelIds,
        sourceEntries: previous.sourceEntries,
      });
    }
  });

  return Array.from(entriesByDate.values()).map((entry) => {
    const sources = entry.sourceEntries;
    entry.totalTokens = sources.reduce(
      (total, source) => total + Math.max(0, Number(source.totalTokens) || 0),
      0,
    );
    entry.peakViewers = Math.max(
      0,
      ...sources.map((source) => Number(source.peakViewers) || 0),
    );
    delete entry.sourceEntries;
    return entry;
  });
}

function sumNumericFields(target, source) {
  Object.entries(source && typeof source === "object" ? source : {}).forEach(([key, value]) => {
    if (Number.isFinite(Number(value))) {
      target[key] = (Number(target[key]) || 0) + Number(value);
    }
  });
  return target;
}

function maxNumericFields(target, source) {
  Object.entries(source && typeof source === "object" ? source : {}).forEach(([key, value]) => {
    if (Number.isFinite(Number(value))) {
      target[key] = Math.max(Number(target[key]) || 0, Number(value));
    }
  });
  return target;
}

function mergeDailyRecordArrays(sources, property, identity) {
  const records = new Map();
  sources.forEach((source) => {
    const values = Array.isArray(source?.[property])
      ? source[property]
      : Object.values(source?.[property] || {});
    values.forEach((value, index) => {
      if (!value || typeof value !== "object") return;
      const key = identity(value, index);
      if (key && !records.has(key)) records.set(key, value);
    });
  });
  return Array.from(records.values());
}

function mergeDailyMinuteBuckets(sources) {
  const buckets = {};
  sources.forEach((source) => {
    Object.entries(source?.minuteBuckets || {}).forEach(([key, minute]) => {
      if (!minute || typeof minute !== "object") return;
      const target = buckets[key];
      if (!target) {
        buckets[key] = {
          ...minute,
          leagueSums: { ...(minute.leagueSums || {}) },
        };
        return;
      }
      Object.entries(minute).forEach(([field, value]) => {
        if (field === "minute" || field === "leagueSums") return;
        if (Number.isFinite(Number(value))) {
          target[field] = (Number(target[field]) || 0) + Number(value);
        }
      });
      sumNumericFields(target.leagueSums, minute.leagueSums);
    });
  });
  return buckets;
}

function mergeDailySessions(sources) {
  const sessions = {};
  sources.forEach((source) => {
    Object.entries(source?.liveSessions || {}).forEach(([key, session]) => {
      if (!session || typeof session !== "object") return;
      const sessionId = String(session.sessionId || key);
      const previous = sessions[sessionId];
      const completeness = (item) =>
        Object.keys(item.minuteBuckets || {}).length +
        Object.keys(item.minuteBucketsByMinute || {}).length +
        (Array.isArray(item.capturedEvents) ? item.capturedEvents.length : 0);
      if (!previous || completeness(session) > completeness(previous)) {
        sessions[sessionId] = { ...session, sessionId };
      }
    });
  });
  return sessions;
}

function mergeDailyNamedTotals(sources, property) {
  const totals = {};
  sources.forEach((source) => mergeNamedTotals(totals, source?.[property]));
  return totals;
}

function mergeDailyKeyedTotals(sources, property, numericFields) {
  const totals = {};
  const keysByName = new Map();
  sources.forEach((source) => {
    Object.entries(source?.[property] || {}).forEach(([key, value]) => {
      if (!value || typeof value !== "object") return;
      const name = String(value.name || value.label || key).trim();
      const normalizedName = name.toLocaleLowerCase();
      const targetKey = keysByName.get(normalizedName) || key;
      const previous = totals[targetKey];
      const target = { ...(previous || {}), ...value };
      if (previous) {
        numericFields.forEach((field) => {
          target[field] = (Number(previous[field]) || 0) + (Number(value[field]) || 0);
        });
      }
      if (name) keysByName.set(normalizedName, targetKey);
      totals[targetKey] = target;
    });
  });
  return totals;
}

export function mergeDailyReportBuckets(dailies = []) {
  const sources = dailies.filter(
    (daily) => daily && typeof daily === "object" && !Array.isArray(daily),
  );
  if (sources.length === 0) return {};
  if (sources.length === 1) return sources[0];

  const merged = { ...sources[sources.length - 1] };
  merged.dailyTokens = sources.reduce((total, daily) => {
    const dailyTokens = Number(daily.dailyTokens);
    const hasDailyTokens =
      daily.dailyTokens !== undefined &&
      daily.dailyTokens !== null &&
      Number.isFinite(dailyTokens);
    const tokens = hasDailyTokens
      ? dailyTokens
      : Number(daily.totalTokensDay) || 0;
    return total + Math.max(0, tokens);
  }, 0);
  [
    "totalTokensDay",
    "bruteDaySeconds",
    "netDaySeconds",
    "viewerSum",
    "viewerSamplesCount",
    "userSamplesCount",
    "leagueSamplesCount",
    "samplesCount",
  ].forEach((field) => {
    merged[field] = sources.reduce(
      (total, daily) => total + Math.max(0, Number(daily[field]) || 0),
      0,
    );
  });
  ["peakViewers", "peakViewersDay"].forEach((field) => {
    merged[field] = Math.max(0, ...sources.map((daily) => Number(daily[field]) || 0));
  });

  merged.liveSessions = mergeDailySessions(sources);
  merged.minuteBuckets = mergeDailyMinuteBuckets(sources);
  merged.hourlyTokens = Array.from({ length: 24 }, (_, hour) =>
    sources.reduce(
      (total, daily) => total + (Number(daily.hourlyTokens?.[hour]) || 0),
      0,
    ),
  );

  ["userSum", "leagueSum", "moderationStats"].forEach((field) => {
    const target = {};
    sources.forEach((daily) => sumNumericFields(target, daily[field]));
    merged[field] = target;
  });
  ["eventSummaryTotals", "menuOptionTotals", "rouletteOutcomeTotals"].forEach((field) => {
    merged[field] = mergeDailyNamedTotals(sources, field);
  });
  merged.kingChatTotals = mergeDailyKeyedTotals(
    sources,
    "kingChatTotals",
    ["tokens", "tips"],
  );
  merged.moderationPendingById = Object.assign(
    {},
    ...sources.map((daily) => daily.moderationPendingById || {}),
  );
  ["userPeak", "leaguePeak"].forEach((field) => {
    const target = {};
    sources.forEach((daily) => maxNumericFields(target, daily[field]));
    merged[field] = target;
  });

  const audienceFields = new Set([
    "newUsers", "returningUsers", "newTippers", "returningTippers",
    "newTokens", "returningTokens",
  ]);
  merged.audienceStats = {};
  sources.forEach((daily) => {
    Object.entries(daily.audienceStats || {}).forEach(([field, value]) => {
      if (!Number.isFinite(Number(value))) return;
      merged.audienceStats[field] = audienceFields.has(field)
        ? (Number(merged.audienceStats[field]) || 0) + Number(value)
        : Number(value);
    });
  });

  merged.capturedEvents = mergeDailyRecordArrays(
    sources,
    "capturedEvents",
    (event, index) => String(
      event.id ||
      `${event.timestamp || event.time || ""}|${event.username || event.user || ""}|${event.item || ""}|${event.price || event.tokens || ""}|${index}`,
    ),
  );
  merged.manualEarnings = mergeDailyRecordArrays(
    sources,
    "manualEarnings",
    (event, index) => String(event.id || `manual-${index}`),
  );
  merged.moderationLogs = mergeDailyRecordArrays(
    sources,
    "moderationLogs",
    (log, index) => String(log.id || `${log.timestamp || ""}|${log.username || ""}|${index}`),
  );
  const deletedModerationIds = new Set(
    sources.flatMap((source) => Array.isArray(source.moderationLogDeletedIds)
      ? source.moderationLogDeletedIds
      : []).map((id) => String(id)),
  );
  merged.moderationLogs = merged.moderationLogs.filter(
    (log) => !deletedModerationIds.has(String(log.id || "")),
  );
  merged.moderationLogDeletedIds = Array.from(deletedModerationIds);
  merged.goalsSnapshot = mergeDailyRecordArrays(
    sources,
    "goalsSnapshot",
    (goal, index) => String(goal.id || `${goal.description || ""}|${goal.timestamp || goal.updatedAt || index}`),
  );
  merged.suspectBots = mergeDailyRecordArrays(
    sources,
    "suspectBots",
    (suspect) => String(suspect.username || "").toLocaleLowerCase(),
  );
  merged.behavioralAlerts = mergeDailyRecordArrays(
    sources,
    "behavioralAlerts",
    (alert) => String(alert.username || "").toLocaleLowerCase(),
  );
  merged.userVisitEvents = mergeDailyRecordArrays(
    sources,
    "userVisitEvents",
    (event) => `${String(event.username || "").toLocaleLowerCase()}|${event.type}|${Number(event.timestamp) || 0}`,
  );
  const deletedMutedUserIds = new Set(
    sources.flatMap((source) => Array.isArray(source.mutedUserDeletedIds)
      ? source.mutedUserDeletedIds
      : []).map((id) => String(id)),
  );
  merged.mutedUserDeletedIds = Array.from(deletedMutedUserIds);
  merged.mutedUsers = mergeDailyRecordArrays(
    sources,
    "mutedUsers",
    (user) => String(user.username || "").toLocaleLowerCase(),
  );

  const topUsers = new Map();
  sources.forEach((daily) => {
    (Array.isArray(daily.topUsersSnapshot) ? daily.topUsersSnapshot : []).forEach((user) => {
      const name = String(user?.name || "").trim();
      if (!name) return;
      const key = name.toLocaleLowerCase();
      const previous = topUsers.get(key);
      if (!previous) {
        topUsers.set(key, { ...user });
        return;
      }
      ["tokens", "tips", "messages", "totalTimeSpent", "visitCount"].forEach((field) => {
        previous[field] = (Number(previous[field]) || 0) + (Number(user[field]) || 0);
      });
      if (user.firstSeenDate && (!previous.firstSeenDate || user.firstSeenDate < previous.firstSeenDate)) {
        previous.firstSeenDate = user.firstSeenDate;
      }
      if (user.lastSeenDate && user.lastSeenDate > (previous.lastSeenDate || "")) {
        previous.lastSeenDate = user.lastSeenDate;
      }
    });
  });
  merged.topUsersSnapshot = Array.from(topUsers.values());

  const presentUsers = new Map();
  sources.forEach((daily) => {
    (Array.isArray(daily.presentUsersSnapshot)
      ? daily.presentUsersSnapshot
      : Array.isArray(daily.topUsersSnapshot)
        ? daily.topUsersSnapshot
        : []).forEach((user) => {
      const name = String(user?.name || "").trim();
      if (!name) return;
      const key = name.toLocaleLowerCase();
      const previous = presentUsers.get(key);
      if (!previous) {
        presentUsers.set(key, { ...user, name });
        return;
      }
      [
        "visitCount",
        "totalTimeSpent",
        "dailyVisitCount",
        "dailyTimeSpent",
        "tokens",
        "tips",
        "messages",
      ].forEach((field) => {
        if (user[field] === undefined || user[field] === null) return;
        previous[field] = Math.max(Number(previous[field]) || 0, Number(user[field]) || 0);
      });
      previous.level = Math.max(Number(previous.level) || 0, Number(user.level) || 0);
      if (user.league && !previous.league) previous.league = user.league;
      previous.firstSeenTimestamp = Math.max(
        Number(previous.firstSeenTimestamp) || 0,
        Number(user.firstSeenTimestamp) || 0,
      );
      previous.lastVisitStartedAt = Math.max(
        Number(previous.lastVisitStartedAt) || 0,
        Number(user.lastVisitStartedAt) || 0,
      );
      previous.lastVisitEndedAt = Math.max(
        Number(previous.lastVisitEndedAt) || 0,
        Number(user.lastVisitEndedAt) || 0,
      );
      previous.currentVisitStart = Math.max(
        Number(previous.currentVisitStart) || 0,
        Number(user.currentVisitStart) || 0,
      );
      previous.isListed = previous.isListed || user.isListed === true;
      if (user.firstSeenDate && (!previous.firstSeenDate || user.firstSeenDate < previous.firstSeenDate)) {
        previous.firstSeenDate = user.firstSeenDate;
      }
      if (user.lastSeenDate && user.lastSeenDate > (previous.lastSeenDate || "")) {
        previous.lastSeenDate = user.lastSeenDate;
      }
    });
  });
  merged.presentUsersSnapshot = Array.from(presentUsers.values())
    .sort((a, b) => String(a.name).localeCompare(String(b.name), "pt-BR"));
  merged.leakFlagged = sources.some((daily) => daily?.leakFlagged === true);
  merged.leakFlaggedAt = sources.reduce(
    (latest, daily) => Math.max(latest, Number(daily?.leakFlaggedAt) || 0),
    0,
  );
  merged.leakNote = sources
    .map((daily) => String(daily?.leakNote || "").trim())
    .filter(Boolean)
    .slice(-1)[0] || "";
  const publishedAtValues = Array.from(new Set(sources
    .map((daily) => Number(daily?.leakPublishedAt) || 0)
    .filter((timestamp) => timestamp > 0)));
  if (sources.some((daily) =>
    Object.prototype.hasOwnProperty.call(daily, "leakPublishedAt"))) {
    merged.leakPublishedAt = publishedAtValues.length === 1
      ? publishedAtValues[0]
      : 0;
  }
  merged.leakSite = sources
    .map((daily) => String(daily?.leakSite || "").trim())
    .filter(Boolean)
    .slice(-1)[0]
    ?.slice(0, 120) || "";
  merged.leakSites = normalizeLeakSites(sources.flatMap(getLeakSites));
  if (sources.some((daily) =>
    Object.prototype.hasOwnProperty.call(daily, "presenceSnapshotStatus"))) {
    const coverageStatuses = sources.map((daily) =>
      daily?.presenceSnapshotStatus === "complete" ||
        daily?.presenceSnapshotStatus === "partial"
        ? daily.presenceSnapshotStatus
        : "unknown");
    merged.presenceSnapshotStatus = coverageStatuses.includes("partial")
      ? "partial"
      : coverageStatuses.every((status) => status === "complete")
        ? "complete"
        : "unknown";
    merged.presenceSnapshotUsersCount = Math.max(
      0,
      ...sources.map((daily) => Number(daily?.presenceSnapshotUsersCount) || 0),
    );
    merged.presenceSnapshotExpectedUsers = Math.max(
      0,
      ...sources.map((daily) => Number(daily?.presenceSnapshotExpectedUsers) || 0),
    );
    merged.presenceSnapshotCapturedAt = Math.max(
      0,
      ...sources.map((daily) => Number(daily?.presenceSnapshotCapturedAt) || 0),
    );
  }

  merged.largestTip = sources
    .map((daily) => daily.largestTip)
    .filter(Boolean)
    .reduce((best, tip) =>
      !best || (Number(tip.tokens ?? tip.price) || 0) >
        (Number(best.tokens ?? best.price) || 0)
        ? tip
        : best,
    null);
  merged.roomKingSnapshot = sources
    .map((daily) => daily.roomKingSnapshot)
    .filter(Boolean)
    .reduce((latest, snapshot) =>
      !latest || String(snapshot.capturedAt || "") > String(latest.capturedAt || "")
        ? snapshot
        : latest,
    null);
  merged.leagueUserTotals = {};
  sources.forEach((daily) => {
    Object.entries(daily.leagueUserTotals || {}).forEach(([key, league]) => {
      const target = merged.leagueUserTotals[key] || { ...league };
      if (target !== league) {
        target.users = Math.max(Number(target.users) || 0, Number(league.users) || 0);
        target.timeSpent = Math.max(Number(target.timeSpent) || 0, Number(league.timeSpent) || 0);
        ["tokens", "tips", "messages"].forEach((field) => {
          target[field] = (Number(target[field]) || 0) + (Number(league[field]) || 0);
        });
      }
      merged.leagueUserTotals[key] = target;
    });
  });
  return merged;
}

const MAX_LEAK_SITES = 10;

export function normalizeLeakSites(value) {
  const entries = Array.isArray(value)
    ? value
    : String(value || "").split(/[,;\n]+/);
  const sites = new Map();
  entries.forEach((entry) => {
    const site = String(entry || "").trim().slice(0, 120);
    const normalized = site.toLocaleLowerCase();
    if (site && !sites.has(normalized) && sites.size < MAX_LEAK_SITES) {
      sites.set(normalized, site);
    }
  });
  return Array.from(sites.values());
}

export function getLeakSites(daily) {
  const storedSites = normalizeLeakSites(daily?.leakSites);
  return storedSites.length
    ? storedSites
    : normalizeLeakSites(daily?.leakSite);
}

function getPresenceSnapshotStatus(daily) {
  const hasPresenceSnapshot = Array.isArray(daily?.presentUsersSnapshot) ||
    Array.isArray(daily?.topUsersSnapshot);
  if (!hasPresenceSnapshot) return "missing";
  return daily?.presenceSnapshotStatus === "complete" ||
    daily?.presenceSnapshotStatus === "partial"
    ? daily.presenceSnapshotStatus
    : "unknown";
}

export function getLeakSiteOptions(dateKeys, dailyByDate) {
  const sites = new Map();
  (Array.isArray(dateKeys) ? dateKeys : []).forEach((dateKey) => {
    const daily = dailyByDate?.[dateKey];
    if (daily?.leakFlagged !== true) return;
    getLeakSites(daily).forEach((site) => {
      const normalized = site.toLocaleLowerCase();
      if (!sites.has(normalized)) sites.set(normalized, site);
    });
  });
  return Array.from(sites.values()).sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function filterDateKeysByLeakSite(dateKeys, dailyByDate, site) {
  const normalizedSite = String(site || "").trim().toLocaleLowerCase();
  if (!normalizedSite) return [...dateKeys];
  return dateKeys.filter((dateKey) => {
    const daily = dailyByDate?.[dateKey];
    return daily?.leakFlagged === true &&
      getLeakSites(daily).some((entry) =>
        entry.toLocaleLowerCase() === normalizedSite
      );
  });
}

export function getPeriodBehaviorClassification(days, suspicionScore) {
  const observedDays = Math.max(0, Number(days) || 0);
  const score = Math.min(45, Math.max(0, Number(suspicionScore) || 0));
  if (observedDays >= 5) return "Recorrência alta";
  if (observedDays >= 3) return "Recorrente";
  if (observedDays >= 2) return "Repetido";
  if (score >= 30) return "Sinal combinado (pontual)";
  return "Sinal pontual";
}

function getSaoPauloDateParts(timestamp) {
  const date = new Date(Number(timestamp));
  if (!Number.isFinite(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = (type) => Number(parts.find((part) => part.type === type)?.value);
  const year = value("year");
  const month = value("month");
  const day = value("day");
  const hour = value("hour");
  if (![year, month, day, hour].every(Number.isInteger)) return null;
  return { year, month, day, hour };
}

export const LEAGUE_CHART_ITEMS = [
  { key: "grey", label: "Cinza", color: "#94a3b8" },
  { key: "bronze", label: "Bronze", color: "#f97316" },
  { key: "silver", label: "Prata", color: "#00e5ff" },
  { key: "gold", label: "Ouro", color: "#facc15" },
  { key: "diamond", label: "Diamante", color: "#c084fc" },
  { key: "royal", label: "Real", color: "#ff2a6d" },
  { key: "legend", label: "Lendária", color: "#ff7b00" },
];

function getShowTipCategory(itemName = "", itemType = "") {
  const combined = `${String(itemName)} ${String(itemType)}`.toLowerCase();
  const normalized = combined.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/gorjeta.*show\s+privado|private\s+show\s+tip/.test(normalized)) {
    return "Gorjeta no show privado";
  }
  if (/gorjeta.*show\s+exclusivo|exclusive\s+show\s+tip/.test(normalized)) {
    return "Gorjeta no Show Exclusivo";
  }
  return "";
}

export function classifyGainType(itemName = "", itemType = "") {
  const combined = `${String(itemName)} ${String(itemType)}`.toLowerCase();
  const normalized = combined.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const showTipCategory = getShowTipCategory(itemName, itemType);
  if (showTipCategory) return showTipCategory;
  if (/compra de conteudo|compra de contenido|content purchase|bought content/.test(normalized)) {
    return "Compra de Conteúdo";
  }
  if (combined.includes("battleship")) return "Battleship";
  if (/objetivo\s+épico|objetivo\s+epico|epic\s*goal/.test(combined)) {
    return "Objetivo Épico";
  }
  if (combined.includes("menu de gorjetas") || combined.includes("menu")) {
    return "Menu";
  }
  if (combined.includes("roleta") || combined.includes("wheel") || combined.includes("spin")) {
    return "Roleta";
  }
  if (/chat\s+privado|private\s+chat/.test(normalized)) return "Chat privado";
  if (combined.includes("show exclusivo") || combined.includes("exclusivo") || combined.includes("vip")) {
    return "Show exclusivo";
  }
  if (combined.includes("show privado") || combined.includes("privado") || combined.includes("private")) {
    return "Show privado";
  }
  if (combined.includes("ticket") || combined.includes("ingresso") || combined.includes("show")) {
    return "Ticket";
  }
  if (combined.includes("gorjeta avulsa") || combined.includes("gorjeta") || combined.includes("tip")) {
    return "Gorjeta avulsa";
  }
  return "Outros";
}

export function buildGainTypeRows(eventSummaryTotals = {}) {
  const totals = new Map();
  if (!eventSummaryTotals || typeof eventSummaryTotals !== "object" || Array.isArray(eventSummaryTotals)) {
    return [];
  }

  Object.entries(eventSummaryTotals).forEach(([itemName, summary]) => {
    const tokens = Math.max(0, Number(summary?.tokens) || 0);
    const count = Math.max(0, Number(summary?.count) || 0);
    if (tokens <= 0 && count <= 0) return;

    const label = classifyGainType(itemName, summary?.type);
    const previous = totals.get(label) || { value: 0, count: 0 };
    previous.value += tokens;
    previous.count += count;
    totals.set(label, previous);
  });

  return Array.from(totals.entries())
    .map(([label, total]) => ({
      label,
      value: Math.round(total.value),
      count: Math.round(total.count),
    }))
    .sort((a, b) => b.value - a.value);
}

export function buildNamedTotalRows(totals = {}) {
  if (!totals || typeof totals !== "object" || Array.isArray(totals)) return [];
  return Object.entries(totals)
    .map(([key, total]) => ({
      label: String(total?.label || key),
      count: Math.max(0, Number(total?.count) || 0),
      tokens: Math.max(0, Number(total?.tokens) || 0),
    }))
    .filter((row) => row.count > 0 || row.tokens > 0)
    .sort((a, b) => b.count - a.count || b.tokens - a.tokens);
}

export function buildDonorRows(kingChatTotals = {}) {
  if (!kingChatTotals || typeof kingChatTotals !== "object" || Array.isArray(kingChatTotals)) {
    return [];
  }
  return Object.values(kingChatTotals)
    .filter((donor) => donor && String(donor.name || "").trim())
    .map((donor) => ({
      name: String(donor.name).trim(),
      tokens: Math.max(0, Number(donor.tokens) || 0),
      tips: Math.max(0, Number(donor.tips) || 0),
    }))
    .filter((donor) => donor.tokens > 0)
    .sort((a, b) => b.tokens - a.tokens);
}

function addAssociatedShowEarningsToDonors(donors, showStats) {
  const rows = Array.isArray(donors) ? donors.map((donor) => ({ ...donor })) : [];
  const donorsByName = new Map();
  rows.forEach((donor) => {
    const key = String(donor.name || "").trim().toLocaleLowerCase();
    if (key && !donorsByName.has(key)) donorsByName.set(key, donor);
  });

  const shows = [
    ...(Array.isArray(showStats?.private?.privateShows) ? showStats.private.privateShows : []),
    ...(Array.isArray(showStats?.exclusive?.exclusiveShows) ? showStats.exclusive.exclusiveShows : []),
  ];
  shows.forEach((show) => {
    const username = String(show?.associatedUser || "").trim().toLocaleLowerCase();
    const donor = donorsByName.get(username);
    const earnings = Math.max(0, Math.round(Number(show?.earnings) || 0));
    if (!donor || earnings <= 0) return;
    donor.tokens = Math.max(0, Number(donor.tokens) || 0) + earnings;
  });

  return rows.sort((a, b) => b.tokens - a.tokens);
}

export function hasAudienceStats(stats) {
  return Boolean(
    stats &&
      typeof stats === "object" &&
      !Array.isArray(stats) &&
      ["newUsers", "returningUsers"].every(
        (key) =>
          stats[key] !== undefined &&
          stats[key] !== null &&
          stats[key] !== "" &&
          Number.isFinite(Number(stats[key])),
      ),
  );
}

export function hasAudienceConversionStats(stats) {
  if (
    !hasAudienceStats(stats) ||
    !["newTippers", "returningTippers"].every(
      (key) =>
        stats[key] !== undefined &&
        stats[key] !== null &&
        stats[key] !== "" &&
        Number.isFinite(Number(stats[key])) &&
        Number(stats[key]) >= 0,
    )
  ) {
    return false;
  }
  return (
    Number(stats.newTippers) >= 0 &&
    Number(stats.newTippers) <= Number(stats.newUsers) &&
    Number(stats.returningTippers) >= 0 &&
    Number(stats.returningTippers) <= Number(stats.returningUsers)
  );
}

function normalizeCapturedTip(event) {
  if (!event || typeof event !== "object") return null;
  const showTipCategory = getShowTipCategory(event.item, event.type);
  if (event.manualEntry === true && !showTipCategory) return null;
  if (isCapturedShowOrTicket(event) && !showTipCategory) return null;
  const rawTokens = event.manualEntry === true
    ? event.manualAmount
    : event.price ?? event.tokens;
  const tokens = Math.max(0, Number(rawTokens) || 0);
  const username = String(event.username || event.user || "").trim();
  if (tokens <= 0 || !username) return null;

  const item = String(
    event.menuOption || event.rouletteOutcome || event.item || "",
  ).trim();
  const type = event.rouletteOutcome
    ? "Roleta"
    : event.menuOption
      ? "Menu"
      : showTipCategory || classifyGainType(item, event.type);
  return {
    username,
    tokens,
    item,
    type,
    timestamp: Number(event.timestamp) || 0,
  };
}

const ROULETTE_TIP_DUPLICATE_WINDOW_MS = 60000;

function isMatchingRouletteTransaction(rouletteTip, otherTip) {
  return Boolean(
    rouletteTip &&
    otherTip &&
    rouletteTip.type === "Roleta" &&
    otherTip.type !== "Roleta" &&
    rouletteTip.timestamp > 0 &&
    otherTip.timestamp > 0 &&
    rouletteTip.tokens === otherTip.tokens &&
    rouletteTip.username.toLocaleLowerCase() === otherTip.username.toLocaleLowerCase() &&
    Math.abs(otherTip.timestamp - rouletteTip.timestamp) <= ROULETTE_TIP_DUPLICATE_WINDOW_MS,
  );
}

function buildTopTipCandidates(capturedEvents) {
  const normalizedEvents = capturedEvents
    .map((event, index) => ({ index, tip: normalizeCapturedTip(event) }))
    .filter(({ tip }) => tip);
  const pairedRouletteEvents = new Set();
  const reclassifiedTips = new Map();

  normalizedEvents.forEach(({ index, tip }) => {
    if (tip.type !== "Roleta") return;
    const matchingTip = normalizedEvents
      .filter((candidate) =>
        !reclassifiedTips.has(candidate.index) &&
        candidate.index !== index &&
        isMatchingRouletteTransaction(tip, candidate.tip),
      )
      .sort((a, b) =>
        Math.abs(a.tip.timestamp - tip.timestamp) -
        Math.abs(b.tip.timestamp - tip.timestamp),
      )[0];
    if (!matchingTip) return;
    pairedRouletteEvents.add(index);
    reclassifiedTips.set(matchingTip.index, {
      ...matchingTip.tip,
      item: tip.item || matchingTip.tip.item,
      type: "Roleta",
    });
  });

  return normalizedEvents
    .filter(({ index }) => !pairedRouletteEvents.has(index))
    .map(({ index, tip }) => reclassifiedTips.get(index) || tip);
}

function getDailyCapturedEvents(daily) {
  const capturedEvents = Array.isArray(daily?.capturedEvents)
    ? daily.capturedEvents
    : daily?.capturedEvents && typeof daily.capturedEvents === "object"
      ? Object.values(daily.capturedEvents)
      : [];
  const manualEvents = Array.isArray(daily?.manualEarnings)
    ? daily.manualEarnings
    : daily?.manualEarnings && typeof daily.manualEarnings === "object"
      ? Object.values(daily.manualEarnings)
      : [];
  const merged = new Map();
  [...capturedEvents, ...manualEvents].forEach((event, index) => {
    if (!event || typeof event !== "object") return;
    const key = String(event.id || `event-${index}`);
    if (!merged.has(key)) merged.set(key, event);
  });
  return Array.from(merged.values());
}

function getManualEarningEvents(daily) {
  return getDailyCapturedEvents(daily).filter((event) => event?.manualEntry === true);
}

function getManualEarningTotal(events = []) {
  return events.reduce(
    (total, event) => total + Math.max(0, Number(event.manualAmount) || 0),
    0,
  );
}

function addManualEarningSummary(eventSummaryTotals = {}, events = []) {
  const summary = { ...eventSummaryTotals };
  events.forEach((event) => {
    const type = String(event.type || "Ganho manual");
    const key = `__manual__:${type}`;
    const previous = summary[key] || {};
    summary[key] = {
      count: Math.max(0, Number(previous.count) || 0) + 1,
      tokens: Math.max(0, Number(previous.tokens) || 0) +
        Math.max(0, Number(event.manualAmount) || 0),
      type,
    };
  });
  return summary;
}

function copyShowWithParticipants(show, dateKey) {
  const copy = { ...show, dateKey };
  ["id", "associatedUser", "participants", "participantEntries"].forEach((key) => {
    if (!(key in show)) return;
    Object.defineProperty(copy, key, {
      value: key === "participants" || key === "participantEntries"
        ? [...show[key]]
        : show[key],
      enumerable: false,
    });
  });
  return copy;
}

export function buildDailyShowStats(daily = {}) {
  const stats = {
    ticket: {
      count: 0,
      earnings: 0,
      ticketsSold: 0,
      unpricedTicketsSold: 0,
      ticketShows: [],
    },
    private: { count: 0, earnings: 0, privateShows: [] },
    exclusive: { count: 0, earnings: 0, exclusiveShows: [] },
    group: { count: 0, earnings: 0, groupShows: [] },
  };
  const seen = new Set();
  const activeShows = { ticket: null, private: null, exclusive: null, group: null };
  const pendingParticipants = { ticket: [], group: [] };
  const pendingTicketSales = [];
  const ticketSales = [];
  const ticketSalesByShow = new Map();
  let lastEndedTicketShow = null;
  const events = getDailyCapturedEvents(daily)
    .map((event, index) => ({
      event,
      index,
      timestamp: Number(event?.timestamp ?? event?.time) || 0,
    }))
    .sort((left, right) => left.timestamp - right.timestamp || left.index - right.index);
  const addParticipant = (show, username) => {
    const name = String(username || "").trim();
    if (!name || name.toLocaleLowerCase() === "usuário") return;
    const normalizedName = name.toLocaleLowerCase();
    const existing = show.participantEntries.find((participant) =>
      participant.name.toLocaleLowerCase() === normalizedName
    );
    if (existing) {
      existing.count += 1;
      return;
    }
    show.participants.push(name);
    show.participantEntries.push({ name, count: 1 });
  };
  const attachManualShowFields = (show, showId) => {
    const associatedUser = String(show.associatedUser || "").trim();
    Object.defineProperties(show, {
      id: { value: showId, enumerable: false },
      associatedUser: { value: associatedUser, enumerable: false },
      participants: { value: [], enumerable: false },
      participantEntries: { value: [], enumerable: false },
    });
    if (associatedUser) addParticipant(show, associatedUser);
    return show;
  };
  const attachRecentParticipants = (showType, show, startedAt) => {
    pendingParticipants[showType].forEach((participant) => {
      const elapsed = startedAt - participant.timestamp;
      if (elapsed >= 0 && elapsed <= 15000) {
        addParticipant(show, participant.username);
      }
    });
    pendingParticipants[showType] = [];
  };
  const addTicketSaleToShow = (show, sale) => {
    sale.show = show;
    show.ticketsSold += 1;
    const username = String(sale.event.user || "").trim();
    if (username && username !== "—" && username.toLocaleLowerCase() !== "usuário") {
      addParticipant(show, username);
    }
    if (!ticketSalesByShow.has(show)) ticketSalesByShow.set(show, []);
    ticketSalesByShow.get(show).push(sale);
  };
  const attachRecentTicketSales = (show, startedAt) => {
    pendingTicketSales.forEach((sale) => {
      const elapsed = startedAt - sale.timestamp;
      if (elapsed >= 0 && elapsed <= 15000) addTicketSaleToShow(show, sale);
    });
    pendingTicketSales.length = 0;
  };

  events.forEach(({ event, index, timestamp }) => {
    if (!event || typeof event !== "object") return;
    const type = String(event.type || "");
    const item = String(event.item || "");
    const combined = `${type} ${item}`
      .toLocaleLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    const id = String(event.id || "");
    const eventKey = id || (timestamp > 0
      ? `${timestamp}|${type}|${item}|${String(event.user || "")}|${String(event.price ?? event.tokens ?? "")}`
      : `event-${index}`);
    if (seen.has(eventKey)) return;
    seen.add(eventKey);

    const participantType = String(event.showParticipantType || "");
    if (participantType === "ticket" || participantType === "group") {
      const username = String(event.user || event.item || "").trim();
      const activeShow = activeShows[participantType];
      if (activeShow) {
        addParticipant(activeShow, username);
      } else if (
        participantType === "ticket" &&
        lastEndedTicketShow &&
        timestamp >= lastEndedTicketShow.endedAt &&
        timestamp - lastEndedTicketShow.endedAt <= 15000
      ) {
        addParticipant(lastEndedTicketShow, username);
      } else {
        pendingParticipants[participantType].push({ timestamp, username });
      }
      return;
    }

    const isTicketPurchase = /ingresso ticket/.test(combined) ||
      /compra de ingresso/.test(combined);
    if (isTicketPurchase) {
      const activeTicketShow = activeShows.ticket;
      const sale = { event, timestamp, show: null };
      ticketSales.push(sale);
      stats.ticket.ticketsSold += 1;
      if (activeTicketShow) {
        addTicketSaleToShow(activeTicketShow, sale);
      } else if (
        lastEndedTicketShow &&
        timestamp >= lastEndedTicketShow.endedAt &&
        timestamp - lastEndedTicketShow.endedAt <= 15000
      ) {
        addTicketSaleToShow(lastEndedTicketShow, sale);
      } else {
        pendingTicketSales.push(sale);
      }
      return;
    }
    const showTipCategory = getShowTipCategory(item, type);
    if (showTipCategory) {
      if (event.manualEntry === true && event.manualShowTargetId) {
        const showType = showTipCategory === "Gorjeta no show privado"
          ? "private"
          : "exclusive";
        const showList = showType === "private"
          ? stats.private.privateShows
          : stats.exclusive.exclusiveShows;
        const targetShow = showList.find(
          (show) => show.id === String(event.manualShowTargetId),
        );
        if (targetShow) {
          const amount = Math.max(0, Number(event.manualAmount) || 0);
          stats[showType].earnings += amount;
          targetShow.earnings += amount;
          addParticipant(targetShow, event.user);
        }
      }
      return;
    }

    const showType = /show em grupo/.test(combined)
      ? "group"
      : /show privado/.test(combined)
        ? "private"
        : /show exclusivo/.test(combined)
          ? "exclusive"
          : /ticket show|show (?:por|de) (?:tickets?|ingressos?|bilhetes?|entradas?)/.test(combined)
            ? "ticket"
            : "";
    if (!showType) return;

    if (event.manualShowTargetId) {
      const showList = showType === "private"
        ? stats.private.privateShows
        : showType === "exclusive"
          ? stats.exclusive.exclusiveShows
          : [];
      const targetShow = showList.find((show) => show.id === String(event.manualShowTargetId));
      if (!targetShow) return;
      const amount = Math.max(0, Number(event.manualAmount) || 0);
      stats[showType].earnings += amount;
      targetShow.earnings += amount;
      addParticipant(targetShow, event.user);
      return;
    }

    const isEnd = event.showBoundary === "end" ||
      (event.showBoundary !== "start" && /\bfim\b/.test(combined));
    if (isEnd) {
      if (activeShows[showType]) {
        activeShows[showType].endedAt =
          activeShows[showType].manualShowOverrideEndedAt || timestamp;
        if (showType === "ticket") lastEndedTicketShow = activeShows.ticket;
        activeShows[showType] = null;
      } else if (
        showType === "ticket" &&
        stats.ticket.ticketShows.length === 0 &&
        (pendingTicketSales.length || pendingParticipants.ticket.length)
      ) {
        const priorActivityTimes = [
          ...pendingTicketSales.map((sale) => sale.timestamp),
          ...pendingParticipants.ticket.map((participant) => participant.timestamp),
        ].filter((activityTime) => activityTime < timestamp);
        if (priorActivityTimes.length) {
          const inferredShow = {
            startedAt: Math.min(...priorActivityTimes),
            endedAt: timestamp,
            inferredStart: true,
            ticketPrice: 0,
            ticketsSold: 0,
            unpricedTicketsSold: 0,
            earnings: 0,
            ticketPriceBreakdown: [],
            participants: [],
            participantEntries: [],
          };
          stats.ticket.count += 1;
          stats.ticket.ticketShows.push(inferredShow);
          pendingTicketSales.forEach((sale) => addTicketSaleToShow(inferredShow, sale));
          pendingTicketSales.length = 0;
          pendingParticipants.ticket.forEach((participant) =>
            addParticipant(inferredShow, participant.username)
          );
          pendingParticipants.ticket = [];
          lastEndedTicketShow = inferredShow;
        }
      }
      return;
    }

    const isStart = event.showBoundary === "start" ||
      (event.showBoundary !== "end" && /\binicio\b/.test(combined));
    if (isStart && showType === "ticket" && activeShows.ticket) {
      activeShows.ticket.endedAt = timestamp;
      lastEndedTicketShow = activeShows.ticket;
      activeShows.ticket = null;
    }
    if (
      isStart &&
      event.manualNewShow === true &&
      (showType === "private" || showType === "exclusive")
    ) {
      const manualShow = attachManualShowFields({
        startedAt: event.manualShowStartedAt ? Number(event.manualShowStartedAt) : null,
        endedAt: event.manualShowEndedAt ? Number(event.manualShowEndedAt) : null,
        earnings: Math.max(0, Number(event.manualAmount) || 0),
        manual: true,
        associatedUser: event.showAssociatedUser || event.user,
      }, id || eventKey);
      stats[showType].count += 1;
      stats[showType].earnings += manualShow.earnings;
      if (showType === "private") stats.private.privateShows.push(manualShow);
      else stats.exclusive.exclusiveShows.push(manualShow);
      if (
        event.user &&
        String(event.user).toLocaleLowerCase() !== manualShow.associatedUser.toLocaleLowerCase()
      ) {
        addParticipant(manualShow, event.user);
      }
      return;
    }

    if (isStart) {
      stats[showType].count += 1;
      if (showType === "ticket") {
        activeShows.ticket = {
          startedAt: timestamp,
          endedAt: null,
          ticketPrice: Math.max(0, Number(event.ticketPrice) || 0),
          ticketsSold: 0,
          unpricedTicketsSold: 0,
          earnings: 0,
          ticketPriceBreakdown: [],
          participants: [],
          participantEntries: [],
        };
        stats.ticket.ticketShows.push(activeShows.ticket);
        attachRecentParticipants("ticket", activeShows.ticket, timestamp);
        attachRecentTicketSales(activeShows.ticket, timestamp);
      } else if (showType === "group") {
        activeShows.group = {
          startedAt: timestamp,
          endedAt: null,
          earnings: 0,
          participants: [],
          participantEntries: [],
        };
        stats.group.groupShows.push(activeShows.group);
        attachRecentParticipants("group", activeShows.group, timestamp);
      } else if (showType === "private") {
        const show = attachManualShowFields({
          startedAt: Number(event.manualShowOverrideStartedAt) || timestamp,
          endedAt: Number(event.manualShowOverrideEndedAt) || null,
          earnings: 0,
          associatedUser: event.showAssociatedUser,
        }, id || eventKey);
        Object.defineProperties(show, {
          manualShowOverrideEndedAt: {
            value: Number(event.manualShowOverrideEndedAt) || 0,
          },
          manualShowOverrideEarnings: {
            value: event.manualShowOverrideEarnings === undefined
              ? null
              : Math.max(0, Number(event.manualShowOverrideEarnings) || 0),
          },
        });
        activeShows.private = show;
        stats.private.privateShows.push(show);
      } else {
        const show = attachManualShowFields({
          startedAt: Number(event.manualShowOverrideStartedAt) || timestamp,
          endedAt: Number(event.manualShowOverrideEndedAt) || null,
          earnings: 0,
          associatedUser: event.showAssociatedUser,
        }, id || eventKey);
        Object.defineProperties(show, {
          manualShowOverrideEndedAt: {
            value: Number(event.manualShowOverrideEndedAt) || 0,
          },
          manualShowOverrideEarnings: {
            value: event.manualShowOverrideEarnings === undefined
              ? null
              : Math.max(0, Number(event.manualShowOverrideEarnings) || 0),
          },
        });
        activeShows.exclusive = show;
        stats.exclusive.exclusiveShows.push(show);
      }
      if (
        event.manualEntry === true &&
        event.user &&
        String(event.user).toLocaleLowerCase() !==
          String(activeShows[showType]?.associatedUser || "").toLocaleLowerCase()
      ) {
        addParticipant(activeShows[showType], event.user);
      }
    }

    if (isStart || /\b1 min\b/.test(combined)) {
      const rawAmount = Number(event.tokens ?? event.price);
      const amount = Number.isFinite(rawAmount) ? Math.max(0, rawAmount) : 0;
      stats[showType].earnings += amount;
      if (showType !== "ticket" && activeShows[showType]) {
        activeShows[showType].earnings += amount;
      }
    }
  });

  ["private", "exclusive"].forEach((showType) => {
    const shows = showType === "private"
      ? stats.private.privateShows
      : stats.exclusive.exclusiveShows;
    shows.forEach((show) => {
      if (!Number.isFinite(show.manualShowOverrideEarnings)) return;
      const earnings = show.manualShowOverrideEarnings;
      stats[showType].earnings += earnings - show.earnings;
      show.earnings = earnings;
    });
  });

  let unassignedTicketSales = 0;
  ticketSales.forEach((sale) => {
    if (!sale.show) unassignedTicketSales += 1;
  });
  stats.ticket.earnings = 0;
  stats.ticket.unpricedTicketsSold = unassignedTicketSales;
  stats.ticket.ticketShows.forEach((show) => {
    const sales = ticketSalesByShow.get(show) || [];
    const markerPrice = Math.max(0, Number(show.ticketPrice) || 0);
    let pricedQuantity = 0;
    let salePrice = markerPrice;
    if (salePrice > 0) {
      pricedQuantity = sales.length;
    } else {
      const priceCounts = new Map();
      sales.forEach((sale) => {
        const observedPrice = Math.max(
          0,
          Number(sale.event.ticketPrice ?? sale.event.price ?? sale.event.tokens) || 0,
        );
        if (observedPrice > 0) {
          priceCounts.set(observedPrice, (priceCounts.get(observedPrice) || 0) + 1);
        }
      });
      const candidates = Array.from(priceCounts.entries()).sort(
        ([priceA, countA], [priceB, countB]) => countB - countA || priceA - priceB,
      );
      if (candidates.length && candidates[0][1] >= 2 &&
          (candidates.length === 1 || candidates[0][1] > candidates[1][1])) {
        [salePrice, pricedQuantity] = candidates[0];
        show.ticketPrice = salePrice;
      }
    }
    show.ticketsSold = sales.length;
    show.unpricedTicketsSold = sales.length - pricedQuantity;
    show.earnings = salePrice * pricedQuantity;
    show.ticketPriceBreakdown = pricedQuantity > 0
      ? [{ price: salePrice, quantity: pricedQuantity }]
      : [];
    stats.ticket.earnings += show.earnings;
    stats.ticket.unpricedTicketsSold += show.unpricedTicketsSold;
  });

  return stats;
}

export function buildDailyShowCounts(daily = {}) {
  const stats = buildDailyShowStats(daily);
  return {
    ticket: stats.ticket.count,
    private: stats.private.count,
    exclusive: stats.exclusive.count,
    group: stats.group.count,
  };
}

function getDailyCapturedEventEntries(daily) {
  if (Array.isArray(daily?.capturedEvents)) {
    return daily.capturedEvents.map((event, sourceIndex) => ({
      event,
      sourceIndex,
      sourceKey: "",
    }));
  }
  if (daily?.capturedEvents && typeof daily.capturedEvents === "object") {
    return Object.entries(daily.capturedEvents).map(([sourceKey, event], sourceIndex) => ({
      event,
      sourceIndex,
      sourceKey,
    }));
  }
  return [];
}

function isCapturedShowOrTicket(event) {
  if (!event || typeof event !== "object") return false;
  if (event.manualEntry === true) return false;
  const type = String(event.type || "").trim();
  const item = String(event.item || event.menuOption || event.rouletteOutcome || "").trim();
  const normalizedType = `${type} ${item}`
    .toLocaleLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (
    /menu de gorjetas|menu|gorjeta avulsa|roleta|battleship|objetivo epico|compra de conteudo/.test(normalizedType)
  ) {
    return false;
  }

  return /(?:^|\s)(show (?:privado|exclusivo|em grupo)|ticket|ingresso|show privado|show exclusivo)(?:\s|$)/.test(normalizedType);
}

function getDailyLargestTip(daily) {
  const candidates = [
    normalizeCapturedTip(daily?.largestTip),
    ...getDailyCapturedEvents(daily).map(normalizeCapturedTip),
  ].filter(Boolean);
  return candidates.reduce(
    (best, tip) => (!best || tip.tokens > best.tokens ? tip : best),
    null,
  );
}

function buildDailyTopTipRows(capturedEvents, largestTip) {
  const candidates = buildTopTipCandidates(capturedEvents);
  const largestTipExists = largestTip && candidates.some((tip) =>
    tip.tokens === largestTip.tokens &&
    tip.username.toLocaleLowerCase() === largestTip.username.toLocaleLowerCase() &&
    tip.item === largestTip.item
  );
  if (largestTip && !largestTipExists) {
    const matchingTipIndex = largestTip.type === "Roleta"
      ? candidates.findIndex((tip) => isMatchingRouletteTransaction(largestTip, tip))
      : -1;
    if (matchingTipIndex >= 0) {
      candidates[matchingTipIndex] = {
        ...candidates[matchingTipIndex],
        item: largestTip.item || candidates[matchingTipIndex].item,
        type: "Roleta",
      };
    } else {
      candidates.push(largestTip);
    }
  }
  return candidates
    .sort((a, b) => b.tokens - a.tokens || b.timestamp - a.timestamp)
    .slice(0, 10);
}

function mergeNamedTotals(target, source) {
  Object.entries(source && typeof source === "object" ? source : {}).forEach(([key, value]) => {
    if (!value || typeof value !== "object") return;
    const label = String(value.label || key).trim();
    if (!label) return;
    const normalized = label.toLocaleLowerCase();
    const existingKey = Object.keys(target).find(
      (itemKey) => String(target[itemKey]?.label || itemKey).toLocaleLowerCase() === normalized,
    );
    const targetKey = existingKey || label;
    const current = target[targetKey] || { label, count: 0, tokens: 0 };
    current.count += Math.max(0, Number(value.count) || 0);
    current.tokens += Math.max(0, Number(value.tokens) || 0);
    if (value.type) current.type = value.type;
    target[targetKey] = current;
  });
}

function groupPeriodMetricBars(bars, granularity, unitLabel) {
  if (granularity === "day") return bars;
  const grouped = new Map();
  if (granularity === "week") {
    bars.forEach((bar) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(bar.dateKey || ""))) return;
      const weekStart = dateKeyToUtcDate(bar.dateKey);
      weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
      const weekKey = weekStart.toISOString().slice(0, 10);
      const week = grouped.get(weekKey) || {
        label: `${weekKey.slice(8, 10)}/${weekKey.slice(5, 7)}`,
        value: 0,
        first: bar.label,
        last: bar.label,
      };
      week.value += Number(bar.value) || 0;
      week.last = bar.label;
      grouped.set(weekKey, week);
    });
    return Array.from(grouped.values()).map((week) => ({
      label: week.label,
      value: week.value,
      tooltip: `Semana de ${week.label} (${week.first}${week.first === week.last ? "" : `–${week.last}`}): ${week.value} ${unitLabel}`,
    }));
  }

  bars.forEach((bar) => {
    const monthKey = String(bar.dateKey || "").slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return;
    const monthDate = new Date(`${monthKey}-01T00:00:00Z`);
    const label = new Intl.DateTimeFormat("pt-BR", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    }).format(monthDate);
    const month = grouped.get(monthKey) || { label, value: 0 };
    month.value += Number(bar.value) || 0;
    grouped.set(monthKey, month);
  });
  return Array.from(grouped.entries()).map(([monthKey, month]) => ({
    ...month,
    tooltip: `${month.label}: ${month.value} ${unitLabel}`,
    monthKey,
  }));
}

function groupPeriodMaxMetricBars(bars, granularity) {
  if (granularity === "day") return bars;
  const grouped = new Map();
  (Array.isArray(bars) ? bars : []).forEach((bar) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(bar.dateKey || ""))) return;
    let key;
    let label;
    if (granularity === "week") {
      const weekStart = dateKeyToUtcDate(bar.dateKey);
      weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
      key = weekStart.toISOString().slice(0, 10);
      label = `${key.slice(8, 10)}/${key.slice(5, 7)}`;
    } else {
      key = String(bar.dateKey).slice(0, 7);
      label = new Intl.DateTimeFormat("pt-BR", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      }).format(new Date(`${key}-01T00:00:00Z`));
    }

    const current = grouped.get(key);
    if (!current || Number(bar.value) > current.value) {
      grouped.set(key, {
        label,
        value: Number(bar.value) || 0,
        tooltip: `${granularity === "week" ? "Semana" : label}: maior gorjeta de ${Number(bar.value) || 0} tk`,
      });
    }
  });
  return Array.from(grouped.values());
}

export function weekdayIndexFromDateKey(dateKey) {
  const [year, month, day] = String(dateKey || "").split("-").map(Number);
  if (!year || !month || !day) return -1;
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function dateKeyToUtcDate(dateKey) {
  return new Date(`${dateKey}T12:00:00Z`);
}

export function formatHistoryDate(room) {
  if (room?.savedDate) return String(room.savedDate);
  if (room?.lastDate && /^\d{4}-\d{2}-\d{2}$/.test(String(room.lastDate))) {
    const [year, month, day] = String(room.lastDate).split("-");
    return `${day}/${month}/${year}`;
  }
  return "—";
}

export function buildAudienceChartPoints(
  minuteRows,
  stepMinutes = getAdaptiveTimeStep(minuteRows),
) {
  const step = [1, 2, 5, 10, 15, 20, 30, 60].includes(Number(stepMinutes))
    ? Number(stepMinutes)
    : getAdaptiveTimeStep(minuteRows);
  const buckets = new Map();
  (Array.isArray(minuteRows) ? minuteRows : []).forEach((minute) => {
    const [hour, minuteOfHour] = String(minute?.minute || "").split(":").map(Number);
    if (!Number.isInteger(hour) || !Number.isInteger(minuteOfHour)) return;
    if (
      minute?.netSeconds !== undefined &&
      minute?.netSeconds !== null &&
      Number(minute.netSeconds) <= 0
    ) return;

    const startMinute = Math.floor((hour * 60 + minuteOfHour) / step) * step;
    let bucket = buckets.get(startMinute);
    if (!bucket) {
      bucket = {
        viewerSum: 0,
        viewerSamples: 0,
        leagueSamples: 0,
        leagueSums: Object.fromEntries(LEAGUE_CHART_ITEMS.map(({ key }) => [key, 0])),
      };
      buckets.set(startMinute, bucket);
    }

    const viewerSamples = Math.max(0, Number(minute.viewerSamples) || 0);
    const savedViewerSum =
      minute.viewersSum !== undefined &&
      minute.viewersSum !== null &&
      minute.viewersSum !== "" &&
      Number.isFinite(Number(minute.viewersSum))
        ? Number(minute.viewersSum)
        : (Number(minute.avgViewers) || 0) * viewerSamples;
    bucket.viewerSum += savedViewerSum;
    bucket.viewerSamples += viewerSamples;

    const leagueSamples = Math.max(0, Number(minute.leagueSamples) || 0);
    bucket.leagueSamples += leagueSamples;
    LEAGUE_CHART_ITEMS.forEach(({ key }) => {
      bucket.leagueSums[key] +=
        (Number(minute.leagueCounts?.[key]) || 0) * leagueSamples;
    });
  });

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a - b)
    .map(([startMinute, bucket]) => {
      const hour = String(Math.floor(startMinute / 60)).padStart(2, "0");
      const minute = String(startMinute % 60).padStart(2, "0");
      const label = `${hour}:${minute}`;
      const viewers = bucket.viewerSamples > 0
        ? Math.round(bucket.viewerSum / bucket.viewerSamples)
        : 0;
      const leagues = Object.fromEntries(
        LEAGUE_CHART_ITEMS.map(({ key }) => [
          key,
          bucket.leagueSamples > 0
            ? Math.round(bucket.leagueSums[key] / bucket.leagueSamples)
            : 0,
        ]),
      );
      const leagueTooltip = LEAGUE_CHART_ITEMS
        .map(({ key, label: leagueLabel }) => `${leagueLabel}: ${leagues[key]}`)
        .join(" • ");

      return {
        label,
        viewers,
        viewerSamples: bucket.viewerSamples,
        leagues,
        leagueSamples: bucket.leagueSamples,
        tooltip: `${label}: média de ${viewers} espectadores • ${leagueTooltip}`,
      };
    });
}

export function buildDailyReportChartData({
  report,
  daily = {},
  stepMinutes = 60,
  sessionId = null,
}) {
  const liveSessions = Array.isArray(report.liveSessions) ? report.liveSessions : [];
  const selectedSession = sessionId
    ? liveSessions.find((session) => session && session.sessionId === sessionId) ||
      liveSessions[liveSessions.length - 1] ||
      null
    : null;
  const minuteRows = selectedSession
    ? selectedSession.minuteRows || []
    : report.minuteRows || [];
  const timeBars = selectedSession
    ? buildSessionBars(report, selectedSession.sessionId, stepMinutes)
    : buildDayTimeBars(daily, report.minuteRows || [], stepMinutes);
  const audiencePoints = buildAudienceChartPoints(minuteRows, stepMinutes)
    .filter((point) => point.viewerSamples > 0);
  const timeBucketTokens = timeBars.reduce(
    (sum, bar) => sum + Math.max(0, Number(bar.value) || 0),
    0,
  );
  const tokensWithoutTime = selectedSession
    ? 0
    : Math.max(
      0,
      Math.round((Number(report.totalTokens) || 0) - timeBucketTokens),
    );

  return { timeBars, audiencePoints, tokensWithoutTime };
}

export function groupPeriodBarsByWeek(dayBars) {
  if (!Array.isArray(dayBars) || dayBars.length === 0) return [];
  const weeks = [];
  for (let i = 0; i < dayBars.length; i += 7) {
    const chunk = dayBars.slice(i, i + 7);
    const totalTk = chunk.reduce((acc, day) => acc + (Number(day.value) || 0), 0);
    const maxPk = Math.max(0, ...chunk.map((day) => Number(day.peakViewers) || 0));
    const firstLabel = chunk[0].label;
    const lastLabel = chunk[chunk.length - 1].label;
    const rangeLabel = firstLabel === lastLabel ? firstLabel : `${firstLabel}–${lastLabel}`;

    weeks.push({
      label: `Sem ${weeks.length + 1}`,
      value: Math.round(totalTk),
      peakViewers: maxPk,
      tooltip: `Semana ${weeks.length + 1} (${rangeLabel}): ${Math.round(totalTk)} tk • Pico: ${maxPk} viewers`,
    });
  }
  return weeks;
}

export function groupPeriodBarsByMonth(dayBars) {
  const months = new Map();
  (Array.isArray(dayBars) ? dayBars : []).forEach((day) => {
    const monthKey = String(day.dateKey || "").slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthKey)) return;
    if (!months.has(monthKey)) {
      const monthDate = new Date(`${monthKey}-01T12:00:00`);
      months.set(monthKey, {
        label: new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit" }).format(monthDate),
        value: 0,
        peakViewers: 0,
      });
    }
    const month = months.get(monthKey);
    month.value += Number(day.value) || 0;
    month.peakViewers = Math.max(month.peakViewers, Number(day.peakViewers) || 0);
  });
  return Array.from(months.entries()).map(([monthKey, month]) => ({
    ...month,
    value: Math.round(month.value),
    tooltip: `${month.label}: ${Math.round(month.value)} tk • Pico: ${month.peakViewers} viewers`,
    monthKey,
  }));
}

export function listPeriodReportDateKeys(start, end) {
  const current = dateKeyToUtcDate(start);
  const last = dateKeyToUtcDate(end);
  const dateKeys = [];

  while (current <= last && dateKeys.length < MAX_PERIOD_REPORT_DAYS) {
    dateKeys.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return dateKeys;
}

function deriveDailyPresenceFromCumulativeSnapshots(dailyByDate, dateKeys) {
  if (!dailyByDate || typeof dailyByDate !== "object") return;
  const sortedDateKeys = [...new Set((Array.isArray(dateKeys) ? dateKeys : [])
    .filter((dateKey) => /^\d{4}-\d{2}-\d{2}$/.test(String(dateKey))))]
    .sort((a, b) => a.localeCompare(b));
  const previous = new Map();

  sortedDateKeys.forEach((dateKey) => {
    const daily = dailyByDate[dateKey];
    if (!daily || typeof daily !== "object") return;
    const users = Array.isArray(daily.presentUsersSnapshot)
      ? daily.presentUsersSnapshot
      : Array.isArray(daily.topUsersSnapshot)
        ? daily.topUsersSnapshot
        : [];

    users.forEach((user) => {
      if (!user || typeof user !== "object") return;
      const name = String(user.name || "").trim();
      if (!name) return;
      const key = name.toLocaleLowerCase();
      const lastSeenDate = String(user.lastSeenDate || "");
      if (lastSeenDate && lastSeenDate !== dateKey) return;

      const cumulativeTime = Math.max(0, Number(user.totalTimeSpent) || 0);
      const cumulativeVisits = Math.max(0, Number(user.visitCount) || 0);
      const previousValues = previous.get(key);

      if (user.dailyTimeSpent === undefined || user.dailyTimeSpent === null) {
        if (previousValues) {
          user.dailyTimeSpent = Math.max(0, cumulativeTime - previousValues.time);
        } else if (String(user.firstSeenDate || "") === dateKey) {
          user.dailyTimeSpent = cumulativeTime;
        } else {
          user.dailyTimeSpent = 0;
        }
      }
      if (user.dailyVisitCount === undefined || user.dailyVisitCount === null) {
        if (previousValues) {
          user.dailyVisitCount = Math.max(0, cumulativeVisits - previousValues.visits);
        } else if (String(user.firstSeenDate || "") === dateKey) {
          user.dailyVisitCount = Math.max(1, cumulativeVisits);
        } else {
          user.dailyVisitCount = 0;
        }
      }
      previous.set(key, { time: cumulativeTime, visits: cumulativeVisits });
    });
  });
}

export function buildPeriodReportSummary({
  modelId,
  modelEntries = [],
  start,
  end,
  dateKeys = [],
  allDateKeys = null,
  presenceHistoryDateKeys = null,
  dailyByDate = {},
  userClassifications = {},
  selectedLeakSite = "",
  granularity = "day",
}) {
  deriveDailyPresenceFromCumulativeSnapshots(
    dailyByDate,
    presenceHistoryDateKeys || allDateKeys || dateKeys,
  );
  const entryByDate = new Map(modelEntries.map((entry) => [entry.dateKey, entry]));
  const hourlyTokens = Array(24).fill(0);
  const hourlyNetSeconds = Array(24).fill(0);
  const hourlyViewerSums = Array(24).fill(0);
  const hourlyViewerSamples = Array(24).fill(0);
  const hourlyListedUserSums = Array(24).fill(0);
  const hourlyListedUserSamples = Array(24).fill(0);
  const hourlyTokensUserSums = Array(24).fill(0);
  const hourlyTokensUserSamples = Array(24).fill(0);
  const hourlyTokensUserPeaks = Array(24).fill(0);
  const weekdayStats = WEEKDAY_NAMES.map((name) => ({
    name,
    days: 0,
    tokens: 0,
    netSeconds: 0,
    bruteSeconds: 0,
    viewerSum: 0,
    viewerSamples: 0,
    peakViewers: 0,
  }));
  const userKeys = [
    "listedUsersCount",
    "otherUsersCount",
    "tokensUsersCount",
    "ultimateUsersCount",
    "invisibleUsersCount",
    "moreUsersCount",
  ];
  const leagueKeys = ["grey", "bronze", "silver", "gold", "diamond", "royal", "legend"];
  const periodUserPeak = {};
  const periodUserSum = {};
  let periodUserSamples = 0;
  const periodLeaguePeak = {};
  const periodLeagueSum = {};
  let periodLeagueSamples = 0;
  const newUserBars = [];
  const returningUserBars = [];
  const newTipperBars = [];
  const returningTipperBars = [];
  const suspectBars = [];
  const behavioralBars = [];
  const mutedBars = [];
  const largestTipBars = [];
  const periodTopTipRows = [];
  const leagueEngagementTotals = new Map();
  const goalTimeline = [];
  const showTimeline = [];
  const showStats = buildDailyShowStats();
  let periodNetSeconds = 0;
  let periodBruteSeconds = 0;
  const heatmap = WEEKDAY_NAMES.map(() => Array.from({ length: 24 }, () => ({
    tokens: 0,
    events: 0,
    viewerSum: 0,
    viewerSamples: 0,
  })));
  const activityTimeline = Array.from({ length: 24 }, () => ({
    events: 0,
    moderation: 0,
  }));
  const engagementTotals = new Map();
  let audienceDays = 0;
  const audienceConversion = {
    days: 0,
    newUsers: 0,
    newTippers: 0,
    returningUsers: 0,
    returningTippers: 0,
  };
  const uniqueNewUserNames = new Set();
  const uniqueNewTipperNames = new Set();
  let fallbackNewUsers = 0;
  let fallbackNewTippers = 0;
  const roomKingRows = [];
  const liveSessionRows = [];
  const dayBars = [];
  const leakFlaggedDays = [];
  const leakPresenceMap = new Map();
  const periodPresenceDateKeys = Array.isArray(allDateKeys) ? allDateKeys : dateKeys;
  const selectedLeakSiteKey = String(selectedLeakSite || "").trim().toLocaleLowerCase();
  const selectedLeakDateKeys = selectedLeakSiteKey
    ? filterDateKeysByLeakSite(periodPresenceDateKeys, dailyByDate, selectedLeakSiteKey)
    : periodPresenceDateKeys.filter((dateKey) => dailyByDate[dateKey]?.leakFlagged === true);
  const selectedLeakDateSet = new Set(selectedLeakDateKeys);
  const outsideSelectedLeakDateKeys = selectedLeakSiteKey
    ? periodPresenceDateKeys.filter((dateKey) => !selectedLeakDateSet.has(dateKey))
    : periodPresenceDateKeys.filter((dateKey) => dailyByDate[dateKey]?.leakFlagged !== true);
  const otherSiteIncidentDateKeys = selectedLeakSiteKey
    ? outsideSelectedLeakDateKeys.filter((dateKey) => dailyByDate[dateKey]?.leakFlagged === true)
    : [];
  const otherSiteIncidentSitesByDate = Object.fromEntries(
    otherSiteIncidentDateKeys.map((dateKey) => [
      dateKey,
      getLeakSites(dailyByDate[dateKey]).filter(
        (site) => site.toLocaleLowerCase() !== selectedLeakSiteKey,
      ),
    ]),
  );
  const outsideSelectedLeakCompleteDateCount = outsideSelectedLeakDateKeys.filter((dateKey) =>
    getPresenceSnapshotStatus(dailyByDate[dateKey]) === "complete").length;
  const leakUnmarkedDateKeys = periodPresenceDateKeys
    .filter((dateKey) => dailyByDate[dateKey]?.leakFlagged !== true);
  const leakUnmarkedCompleteDateCount = leakUnmarkedDateKeys.filter((dateKey) =>
    getPresenceSnapshotStatus(dailyByDate[dateKey]) === "complete").length;
  const leakUnmarkedPartialDateCount = leakUnmarkedDateKeys.filter((dateKey) =>
    getPresenceSnapshotStatus(dailyByDate[dateKey]) === "partial").length;
  const leakUnmarkedUnknownDateCount = leakUnmarkedDateKeys.filter((dateKey) =>
    getPresenceSnapshotStatus(dailyByDate[dateKey]) === "unknown").length;
  const leakUnmarkedMissingDateCount = leakUnmarkedDateKeys.filter((dateKey) =>
    getPresenceSnapshotStatus(dailyByDate[dateKey]) === "missing").length;
  const leakUnmarkedPresenceMap = new Map();
  const otherSiteIncidentPresenceMap = new Map();
  const addPresenceByDate = (presenceMap, dateKey) => {
    const daily = dailyByDate[dateKey] || {};
    const users = Array.isArray(daily.presentUsersSnapshot)
      ? daily.presentUsersSnapshot
      : Array.isArray(daily.topUsersSnapshot)
        ? daily.topUsersSnapshot
        : [];
    users.forEach((user) => {
      const name = String(user?.name || "").trim();
      if (!name) return;
      const key = name.toLocaleLowerCase();
      const presentDates = presenceMap.get(key) || [];
      if (!presentDates.includes(dateKey)) presentDates.push(dateKey);
      presenceMap.set(key, presentDates);
    });
  };
  leakUnmarkedDateKeys.forEach((dateKey) => {
    addPresenceByDate(leakUnmarkedPresenceMap, dateKey);
  });
  otherSiteIncidentDateKeys.forEach((dateKey) => {
    addPresenceByDate(otherSiteIncidentPresenceMap, dateKey);
  });
  const durationDayBars = [];
  const bruteDurationDayBars = [];
  const dailyPaceBars = [];
  const dailyAudienceBars = [];
  const tokensUsersDayAverages = [];
  let totalPeriodTokens = 0;
  let activeDays = 0;
  const activeDayDates = [];
  let bestDay = { dateBr: "—", tokens: 0 };
  let maxPeak = 0;
  const eventSummaryTotals = {};
  let eventSummaryDays = 0;
  const menuOptionTotals = {};
  const rouletteOutcomeTotals = {};
  const donorTotals = {};
  const suspectTotals = new Map();
  const behavioralTotals = new Map();
  const mutedTotals = new Map();
  const mutedLogRows = [];
  let moderationLogCount = 0;
  let moderationSuccessCount = 0;
  let moderationFailureCount = 0;
  let moderationPendingCount = 0;
  const moderationLogs = [];
  let bestTip = null;
  let periodTotalTips = 0;
  let periodTotalMessages = 0;

  dateKeys.forEach((dateKey) => {
    const shortDate = `${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)}`;
    const entry = entryByDate.get(dateKey);
    const daily = dailyByDate[dateKey] || {};
    const manualEvents = getManualEarningEvents(daily);
    const dailyShowStats = buildDailyShowStats(daily);
    ["ticket", "private", "exclusive", "group"].forEach((showType) => {
      showStats[showType].count += dailyShowStats[showType].count;
      showStats[showType].earnings += dailyShowStats[showType].earnings;
    });
    showStats.ticket.ticketsSold += dailyShowStats.ticket.ticketsSold;
    showStats.ticket.unpricedTicketsSold += dailyShowStats.ticket.unpricedTicketsSold;
    showStats.ticket.ticketShows.push(
      ...dailyShowStats.ticket.ticketShows.map((show) => ({ ...show, dateKey })),
    );
    showStats.group.groupShows.push(
      ...dailyShowStats.group.groupShows.map((show) => ({ ...show, dateKey })),
    );
    showStats.private.privateShows.push(
      ...dailyShowStats.private.privateShows.map((show) => copyShowWithParticipants(show, dateKey)),
    );
    showStats.exclusive.exclusiveShows.push(
      ...dailyShowStats.exclusive.exclusiveShows.map((show) => copyShowWithParticipants(show, dateKey)),
    );
    if (daily.leakFlagged === true) {
      const dailyBehavioralAlerts = Array.isArray(daily.behavioralAlerts)
        ? daily.behavioralAlerts
        : Object.values(daily.behavioralAlerts || {});
      const dailyGraySuspects = Array.isArray(daily.suspectBots)
        ? daily.suspectBots
        : Object.values(daily.suspectBots || {});
      const dailyBehavioralNames = new Set(dailyBehavioralAlerts
        .map((alert) => String(alert?.username || "").trim().toLocaleLowerCase())
        .filter(Boolean));
      const dailyGraySuspectNames = new Set(dailyGraySuspects
        .map((suspect) => String(suspect?.username || "").trim().toLocaleLowerCase())
        .filter(Boolean));
      const dailyBehavioralDetailsByUser = new Map();
      dailyBehavioralAlerts.forEach((alert) => {
        const key = String(alert?.username || "").trim().toLocaleLowerCase();
        if (!key) return;
        const details = dailyBehavioralDetailsByUser.get(key) || [];
        details.push({
          ...alert,
          dateKey,
          publishedAt: Number(daily.leakPublishedAt) || 0,
        });
        dailyBehavioralDetailsByUser.set(key, details);
      });
      const dailyGrayDetailsByUser = new Map();
      dailyGraySuspects.forEach((suspect) => {
        const key = String(suspect?.username || "").trim().toLocaleLowerCase();
        if (!key) return;
        const details = dailyGrayDetailsByUser.get(key) || [];
        details.push({
          ...suspect,
          dateKey,
          publishedAt: Number(daily.leakPublishedAt) || 0,
        });
        dailyGrayDetailsByUser.set(key, details);
      });
      const dailyVisitEventsByUser = new Map();
      (Array.isArray(daily.userVisitEvents) ? daily.userVisitEvents : []).forEach((event) => {
        const key = String(event?.username || "").trim().toLocaleLowerCase();
        const type = event?.type === "entry" || event?.type === "exit" ? event.type : "";
        const timestamp = Number(event?.timestamp) || 0;
        if (!key || !type || timestamp <= 0) return;
        const events = dailyVisitEventsByUser.get(key) || [];
        events.push({ ...event, type, timestamp, dateKey: event.dateKey || dateKey });
        dailyVisitEventsByUser.set(key, events);
      });
      leakFlaggedDays.push({
        dateKey,
        label: shortDate,
        flaggedAt: Math.max(0, Number(daily.leakFlaggedAt) || 0),
        publishedAt: Math.max(0, Number(daily.leakPublishedAt) || 0),
        note: String(daily.leakNote || "").slice(0, 2000),
        site: getLeakSites(daily).join(", "),
      });
      (Array.isArray(daily.presentUsersSnapshot)
        ? daily.presentUsersSnapshot
        : Array.isArray(daily.topUsersSnapshot)
          ? daily.topUsersSnapshot
          : []).forEach((user) => {
        const name = String(user?.name || "").trim();
        if (!name) return;
        const key = name.toLocaleLowerCase();
        const previous = leakPresenceMap.get(key);
        if (!previous) {
          const dailyVisitCount = Number.isFinite(Number(user.dailyVisitCount))
            ? Math.max(0, Number(user.dailyVisitCount))
            : null;
          const dailyTimeSpent = Number.isFinite(Number(user.dailyTimeSpent))
            ? Math.max(0, Number(user.dailyTimeSpent))
            : null;
          leakPresenceMap.set(key, {
            name,
            markedDays: [dateKey],
            tokens: Math.max(0, Number(user.tokens) || 0),
            tokensDaysRecorded: user.tokens !== undefined &&
              user.tokens !== null &&
              Number.isFinite(Number(user.tokens)) ? 1 : 0,
            tips: Math.max(0, Number(user.tips) || 0),
            messages: Math.max(0, Number(user.messages) || 0),
            messagesDaysRecorded: user.messages !== undefined &&
              user.messages !== null &&
              Number.isFinite(Number(user.messages)) ? 1 : 0,
            totalTimeSpent: Math.max(0, Number(user.totalTimeSpent) || 0),
            visitCount: Math.max(1, Number(user.visitCount) || 1),
            league: String(user.league || ""),
            level: Math.max(0, Number(user.level) || 0),
            lastVisitStartedAt: Math.max(0, Number(user.lastVisitStartedAt) || 0),
            lastVisitEndedAt: Math.max(0, Number(user.lastVisitEndedAt) || 0),
            isListed: user.isListed === true,
            markedDayVisitCount: dailyVisitCount || 0,
            markedDayTimeSpent: dailyTimeSpent || 0,
            visitCountDaysRecorded: dailyVisitCount === null ? 0 : 1,
            timeDaysRecorded: dailyTimeSpent === null ? 0 : 1,
            behavioralAlertDays: dailyBehavioralNames.has(key) ? [dateKey] : [],
            graySuspectDays: dailyGraySuspectNames.has(key) ? [dateKey] : [],
            behavioralEvidenceDays: dailyBehavioralDetailsByUser.get(key) || [],
            graySuspectEvidenceDays: dailyGrayDetailsByUser.get(key) || [],
            visitEvents: dailyVisitEventsByUser.get(key) || [],
            unmarkedDays: leakUnmarkedPresenceMap.get(key) || [],
            hasUnmarkedDays: leakUnmarkedDateKeys.length > 0,
            unmarkedDayCount: leakUnmarkedDateKeys.length,
            unmarkedDaysWithCompletePresence: leakUnmarkedCompleteDateCount,
            unmarkedDaysWithPartialPresence: leakUnmarkedPartialDateCount,
            unmarkedDaysWithUnknownPresence: leakUnmarkedUnknownDateCount,
            unmarkedDaysWithoutSnapshot: leakUnmarkedMissingDateCount,
            otherSiteIncidentDays: otherSiteIncidentPresenceMap.get(key) || [],
            otherSiteIncidentSitesByDate,
            outsideSelectedLeakDayCount: outsideSelectedLeakDateKeys.length,
            outsideSelectedLeakDaysWithCompletePresence: outsideSelectedLeakCompleteDateCount,
          });
          return;
        }
        if (!previous.markedDays.includes(dateKey)) previous.markedDays.push(dateKey);
        const dailyVisitCount = Number.isFinite(Number(user.dailyVisitCount))
          ? Math.max(0, Number(user.dailyVisitCount))
          : null;
        const dailyTimeSpent = Number.isFinite(Number(user.dailyTimeSpent))
          ? Math.max(0, Number(user.dailyTimeSpent))
          : null;
        if (dailyVisitCount !== null) {
          previous.markedDayVisitCount += dailyVisitCount;
          previous.visitCountDaysRecorded += 1;
        }
        if (dailyTimeSpent !== null) {
          previous.markedDayTimeSpent += dailyTimeSpent;
          previous.timeDaysRecorded += 1;
        }
        if (
          user.tokens !== undefined &&
          user.tokens !== null &&
          Number.isFinite(Number(user.tokens))
        ) {
          previous.tokensDaysRecorded += 1;
        }
        if (
          user.messages !== undefined &&
          user.messages !== null &&
          Number.isFinite(Number(user.messages))
        ) {
          previous.messagesDaysRecorded += 1;
        }
        if (
          dailyBehavioralNames.has(key) &&
          !previous.behavioralAlertDays.includes(dateKey)
        ) {
          previous.behavioralAlertDays.push(dateKey);
        }
        if (
          dailyGraySuspectNames.has(key) &&
          !previous.graySuspectDays.includes(dateKey)
        ) {
          previous.graySuspectDays.push(dateKey);
        }
        [
          [previous.behavioralEvidenceDays, dailyBehavioralDetailsByUser.get(key) || []],
          [previous.graySuspectEvidenceDays, dailyGrayDetailsByUser.get(key) || []],
        ].forEach(([existingDetails, dailyDetails]) => {
          const knownDateKeys = new Set(existingDetails.map((detail) => detail.dateKey));
          dailyDetails.forEach((detail) => {
            if (!knownDateKeys.has(detail.dateKey)) existingDetails.push(detail);
          });
        });
        const previousVisitEvents = Array.isArray(previous.visitEvents)
          ? previous.visitEvents
          : [];
        const knownVisitEvents = new Set(previousVisitEvents.map((event) =>
          `${event.type}|${Number(event.timestamp) || 0}`));
        (dailyVisitEventsByUser.get(key) || []).forEach((event) => {
          const eventKey = `${event.type}|${Number(event.timestamp) || 0}`;
          if (knownVisitEvents.has(eventKey)) return;
          knownVisitEvents.add(eventKey);
          previousVisitEvents.push(event);
        });
        previous.visitEvents = previousVisitEvents;
        previous.unmarkedDays = leakUnmarkedPresenceMap.get(key) || [];
        previous.hasUnmarkedDays = leakUnmarkedDateKeys.length > 0;
        previous.unmarkedDayCount = leakUnmarkedDateKeys.length;
        previous.unmarkedDaysWithCompletePresence = leakUnmarkedCompleteDateCount;
        previous.unmarkedDaysWithPartialPresence = leakUnmarkedPartialDateCount;
        previous.unmarkedDaysWithUnknownPresence = leakUnmarkedUnknownDateCount;
        previous.unmarkedDaysWithoutSnapshot = leakUnmarkedMissingDateCount;
        previous.otherSiteIncidentDays = otherSiteIncidentPresenceMap.get(key) || [];
        previous.otherSiteIncidentSitesByDate = otherSiteIncidentSitesByDate;
        previous.outsideSelectedLeakDayCount = outsideSelectedLeakDateKeys.length;
        previous.outsideSelectedLeakDaysWithCompletePresence =
          outsideSelectedLeakCompleteDateCount;
        previous.tokens = Math.max(previous.tokens, Math.max(0, Number(user.tokens) || 0));
        previous.tips = Math.max(previous.tips, Math.max(0, Number(user.tips) || 0));
        previous.messages = Math.max(previous.messages, Math.max(0, Number(user.messages) || 0));
        previous.visitCount = Math.max(
          previous.visitCount,
          Math.max(1, Number(user.visitCount) || 1),
        );
        previous.level = Math.max(previous.level, Math.max(0, Number(user.level) || 0));
        if (!previous.league && user.league) previous.league = String(user.league);
        previous.lastVisitStartedAt = Math.max(
          previous.lastVisitStartedAt,
          Math.max(0, Number(user.lastVisitStartedAt) || 0),
        );
        previous.lastVisitEndedAt = Math.max(
          previous.lastVisitEndedAt,
          Math.max(0, Number(user.lastVisitEndedAt) || 0),
        );
        previous.isListed = previous.isListed || user.isListed === true;
        previous.totalTimeSpent = Math.max(
          previous.totalTimeSpent,
          Math.max(0, Number(user.totalTimeSpent) || 0),
        );
      });
    }
    const minuteBuckets = Object.values(daily.minuteBuckets || {});
    const tokensUsersDailyTotals = minuteBuckets.reduce((totals, minute) => {
      totals.sum += Math.max(0, Number(minute?.tokensUsersSum) || 0);
      totals.samples += Math.max(0, Number(minute?.tokensUsersSamples) || 0);
      return totals;
    }, { sum: 0, samples: 0 });
    if (tokensUsersDailyTotals.samples > 0) {
      tokensUsersDayAverages.push({
        dateKey,
        label: shortDate,
        average: tokensUsersDailyTotals.sum / tokensUsersDailyTotals.samples,
        samples: tokensUsersDailyTotals.samples,
      });
    }
    periodNetSeconds += Math.max(0, Number(daily.netDaySeconds) || 0);
    periodBruteSeconds += Math.max(0, Number(daily.bruteDaySeconds) || 0);
    Object.entries(daily.leagueUserTotals || {}).forEach(([key, league]) => {
      if (!league || typeof league !== "object") return;
      const normalized = String(key || league.label || "").trim().toLocaleLowerCase();
      if (!normalized) return;
      const current = leagueEngagementTotals.get(normalized) || {
        label: String(league.label || key),
        users: 0,
        tokens: 0,
        tips: 0,
        messages: 0,
        timeSpent: 0,
      };
      current.users = Math.max(current.users, Math.max(0, Number(league.users) || 0));
      current.tokens += Math.max(0, Number(league.tokens) || 0);
      current.tips += Math.max(0, Number(league.tips) || 0);
      current.messages += Math.max(0, Number(league.messages) || 0);
      current.timeSpent = Math.max(current.timeSpent, Math.max(0, Number(league.timeSpent) || 0));
      leagueEngagementTotals.set(normalized, current);
    });
    (Array.isArray(daily.goalsSnapshot) ? daily.goalsSnapshot : []).forEach((goal, sourceIndex) => {
      goalTimeline.push({
        dateKey,
        sourceIndex,
        description: String(goal.description || "").trim(),
        status: String(goal.status || "Pendente"),
        amount: Math.max(0, Number(goal.amount) || 0),
        progress: goal.progress !== undefined && goal.progress !== null
          ? Math.max(0, Number(goal.progress) || 0)
          : null,
        timestamp: Math.max(
          0,
          Number(goal.timestamp) ||
          Number(goal.updatedAt) ||
          0,
        ),
      });
    });
    getDailyCapturedEventEntries(daily).forEach(({ event, sourceIndex, sourceKey }) => {
      if (!isCapturedShowOrTicket(event)) return;
      const timestamp = Number(event?.timestamp) ||
        Number(event?.time) ||
        0;
      showTimeline.push({
        dateKey,
        sourceIndex,
        sourceKey,
        eventId: String(event?.id || ""),
        timestamp,
        label: String(event?.item || event?.type || "Show"),
        type: String(event?.type || "Show"),
        tokens: Math.max(0, Number(event?.price ?? event?.tokens) || 0),
      });
    });
    Object.values(daily.liveSessions || {}).forEach((session) => {
      if (!session || typeof session !== "object") return;
      const durationSeconds = Math.max(0, Number(session.durationSeconds) || 0);
      const tokens = Math.max(0, Math.round(Number(session.tokens) || 0));
      const viewerSamples = Math.max(0, Number(session.viewerSamples) || 0);
      const avgViewers = viewerSamples > 0
        ? Math.round((Number(session.viewerSum) || 0) / viewerSamples)
        : Math.max(0, Number(session.avgViewers) || 0);
      const startTime = String(session.startedAt || "--:--").slice(0, 5);
      const dateBr = `${shortDate}/${dateKey.slice(0, 4)}`;
      const label = `${shortDate} ${startTime}`;
      const tokensPerHour = durationSeconds > 0
        ? Math.round((tokens / durationSeconds) * 3600)
        : 0;
      liveSessionRows.push({
        dateKey,
        dateBr,
        startedAt: startTime,
        label,
        tokens,
        durationSeconds,
        tokensPerHour,
        avgViewers,
        peakViewers: Math.max(0, Number(session.peakViewers) || 0),
        tooltip: `${dateBr} · ${startTime}: ${tokens} tk · ${tokensPerHour} tk/h · média ${avgViewers} espectadores`,
        startedAtTs: Number(session.startedAtTs) || 0,
      });
    });
    const largestTip = getDailyLargestTip(daily);
    buildDailyTopTipRows(getDailyCapturedEvents(daily), largestTip).forEach((tip) => {
      periodTopTipRows.push({
        ...tip,
        dateKey,
        dateBr: `${shortDate}/${dateKey.slice(0, 4)}`,
      });
    });
    if (largestTip && (!bestTip || largestTip.tokens > bestTip.tokens)) {
      bestTip = {
        ...largestTip,
        dateKey,
        dateBr: `${shortDate}/${dateKey.slice(0, 4)}`,
      };
    }
    if (largestTip) {
      largestTipBars.push({
        dateKey,
        label: shortDate,
        value: largestTip.tokens,
        tooltip: `${shortDate}: maior gorjeta de ${largestTip.tokens} tk (${largestTip.username})`,
        username: largestTip.username,
        type: largestTip.type,
      });
    }
    const audience = daily.audienceStats;
    const newTippers = Math.max(0, Number(audience?.newTippers) || 0);
    const returningTippers = Math.max(0, Number(audience?.returningTippers) || 0);
    let hasEventSummary = false;
    Object.entries(addManualEarningSummary(daily.eventSummaryTotals, manualEvents)).forEach(([key, eventSummary]) => {
      const count = Math.max(0, Number(eventSummary?.count) || 0);
      const tokens = Math.max(0, Number(eventSummary?.tokens) || 0);
      if (count <= 0 && tokens <= 0) return;
      hasEventSummary = true;
      if (!eventSummaryTotals[key]) {
        eventSummaryTotals[key] = {
          count: 0,
          tokens: 0,
          type: String(eventSummary?.type || "Geral"),
        };
      }
      eventSummaryTotals[key].count += count;
      eventSummaryTotals[key].tokens += tokens;
    });
    mergeNamedTotals(menuOptionTotals, daily.menuOptionTotals);
    mergeNamedTotals(rouletteOutcomeTotals, daily.rouletteOutcomeTotals);
    Object.entries(daily.kingChatTotals || {}).forEach(([key, donor]) => {
      if (!donor || typeof donor !== "object") return;
      const normalized = String(donor.name || key).trim().toLocaleLowerCase();
      if (!normalized) return;
      const total = donorTotals[normalized] || {
        name: String(donor.name || key).trim(),
        tokens: 0,
        tips: 0,
        days: 0,
      };
      const tokens = Math.max(0, Number(donor.tokens) || 0);
      total.name = String(donor.name || total.name);
      total.tokens += tokens;
      total.tips += Math.max(0, Number(donor.tips) || 0);
      if (tokens > 0) total.days += 1;
      donorTotals[normalized] = total;
    });

    const dailySuspects = Array.isArray(daily.suspectBots)
      ? daily.suspectBots
      : Object.values(daily.suspectBots || {});
    const suspectNames = new Set();
    dailySuspects.forEach((suspect) => {
      const username = String(suspect?.username || "").trim();
      const normalized = username.toLocaleLowerCase();
      if (!normalized) return;
      suspectNames.add(normalized);
      const total = suspectTotals.get(normalized) || {
        username,
        days: 0,
        periodDates: new Set(),
        suspicionScore: 0,
        scoreVersion: 0,
        legacySuspicionScore: 0,
        dateDetails: [],
        suspicionLevel: "",
        league: "",
        messages: 0,
        tokens: 0,
      };
      if (!total.periodDates.has(dateKey)) {
        total.periodDates.add(dateKey);
        total.days += 1;
        total.dateDetails.push({
          dateKey,
          suspicionLevel: String(suspect.suspicionLevel || ""),
          suspicionScore: Number(suspect.suspicionScore) || 0,
          scoreVersion: Number(suspect.scoreVersion) || 0,
          timeInRoomMinutes: Number(suspect.timeInRoomMinutes) || 0,
          messages: Number(suspect.messages) || 0,
          tokens: Number(suspect.tokens) || 0,
          syncExits: Number(suspect.syncExits) || 0,
          syncReturns: Number(suspect.syncReturns) || 0,
          signals: Array.isArray(suspect.signals) ? suspect.signals.slice() : [],
          observedAt: Number(suspect.observedAt) || 0,
          publishedAt: daily.leakFlagged === true
            ? Number(daily.leakPublishedAt) || 0
            : 0,
        });
      }
      const currentScore = Number(suspect.scoreVersion) === 2;
      const scoreField = currentScore ? "suspicionScore" : "legacySuspicionScore";
      if ((Number(suspect.suspicionScore) || 0) >= total[scoreField]) {
        total[scoreField] = Number(suspect.suspicionScore) || 0;
      }
      if (currentScore && (Number(suspect.suspicionScore) || 0) >= total.suspicionScore) {
        total.suspicionScore = Number(suspect.suspicionScore) || 0;
        total.scoreVersion = 2;
        total.suspicionLevel = String(suspect.suspicionLevel || total.suspicionLevel);
        total.league = String(suspect.league || total.league);
        total.messages = Math.max(total.messages, Number(suspect.messages) || 0);
        total.tokens = Math.max(total.tokens, Number(suspect.tokens) || 0);
      }
      suspectTotals.set(normalized, total);
    });

    const dailyBehavioralAlerts = Array.isArray(daily.behavioralAlerts)
      ? daily.behavioralAlerts
      : Object.values(daily.behavioralAlerts || {});
    const behavioralNames = new Set();
    dailyBehavioralAlerts.forEach((alert) => {
      const username = String(alert?.username || "").trim();
      const normalized = username.toLocaleLowerCase();
      if (!normalized) return;
      behavioralNames.add(normalized);
      const total = behavioralTotals.get(normalized) || {
        username,
        days: 0,
        periodDates: new Set(),
        suspicionScore: 0,
        scoreVersion: 0,
        legacySuspicionScore: 0,
        dateDetails: [],
        suspicionLevel: "",
        league: "",
        timeInRoomMinutes: 0,
        consecutiveDays: 0,
      };
      if (!total.periodDates.has(dateKey)) {
        total.periodDates.add(dateKey);
        total.days += 1;
        total.dateDetails.push({
          dateKey,
          suspicionLevel: String(alert.suspicionLevel || ""),
          suspicionScore: Number(alert.suspicionScore) || 0,
          scoreVersion: Number(alert.scoreVersion) || 0,
          timeInRoomMinutes: Number(alert.timeInRoomMinutes) || 0,
          messages: Number(alert.messages) || 0,
          tokens: Number(alert.tokens) || 0,
          syncExits: Number(alert.syncExits) || 0,
          syncReturns: Number(alert.syncReturns) || 0,
          signals: Array.isArray(alert.signals) ? alert.signals.slice() : [],
          observedAt: Number(alert.observedAt) || 0,
          publishedAt: daily.leakFlagged === true
            ? Number(daily.leakPublishedAt) || 0
            : 0,
        });
      }
      const currentScore = Number(alert.scoreVersion) === 2;
      const scoreField = currentScore ? "suspicionScore" : "legacySuspicionScore";
      if ((Number(alert.suspicionScore) || 0) >= total[scoreField]) {
        total[scoreField] = Number(alert.suspicionScore) || 0;
      }
      if (currentScore && (Number(alert.suspicionScore) || 0) >= total.suspicionScore) {
        total.username = username;
        total.suspicionScore = Number(alert.suspicionScore) || 0;
        total.scoreVersion = 2;
        total.suspicionLevel = String(alert.suspicionLevel || total.suspicionLevel);
        total.league = String(alert.league || total.league);
        total.timeInRoomMinutes = Math.max(
          total.timeInRoomMinutes,
          Number(alert.timeInRoomMinutes) || 0,
        );
        total.consecutiveDays = Math.max(
          total.consecutiveDays,
          Number(alert.consecutiveDays) || 0,
        );
      }
      behavioralTotals.set(normalized, total);
    });

    const dailyMutedUsers = Array.isArray(daily.mutedUsers)
      ? daily.mutedUsers
      : Object.values(daily.mutedUsers || {});
    const mutedNames = new Set();
    const deletedMutedUserIds = new Set(
      Array.isArray(daily.mutedUserDeletedIds)
        ? daily.mutedUserDeletedIds.map((id) => String(id))
        : [],
    );
    dailyMutedUsers.forEach((muted) => {
      const username = String(muted?.username || "").trim();
      const normalized = username.toLocaleLowerCase();
      if (!normalized) return;
      mutedNames.add(normalized);
      const timestamp = Number(muted.timestamp ?? muted._timestamp) || 0;
      if (deletedMutedUserIds.has(`${normalized}|${timestamp}`)) return;
      const lastMessage = String(
        muted.lastMessage ||
        (Array.isArray(muted.recentMessages) ? muted.recentMessages[0] : "") ||
        "",
      ).trim();
      mutedLogRows.push({
        ...muted,
        username,
        dateKey,
        timestamp,
        lastMessage,
      });
      const total = mutedTotals.get(normalized) || {
        username,
        days: 0,
        mutedBy: "",
        timestamp: 0,
        lastMessage: "",
        dateKey: "",
      };
      total.days += 1;
      if (timestamp >= total.timestamp) {
        total.timestamp = timestamp;
        total.mutedBy = String(muted.mutedBy || "");
        total.dateKey = dateKey;
        if (lastMessage) total.lastMessage = lastMessage;
      }
      mutedTotals.set(normalized, total);
    });

    if (daily.moderationStats && typeof daily.moderationStats === "object") {
      moderationLogCount += Math.max(0, Number(daily.moderationStats.attempts) || 0);
      moderationSuccessCount += Math.max(0, Number(daily.moderationStats.successes) || 0);
      moderationFailureCount += Math.max(0, Number(daily.moderationStats.failures) || 0);
      moderationPendingCount += Math.max(0, Number(daily.moderationStats.pending) || 0);
    } else {
      const dailyModerationLogs = Array.isArray(daily.moderationLogs)
        ? daily.moderationLogs
        : Object.values(daily.moderationLogs || {});
      moderationLogCount += dailyModerationLogs.length;
      moderationSuccessCount += dailyModerationLogs.filter(
        (log) => String(log?.status || "").toUpperCase() === "SUCESSO",
      ).length;
      moderationFailureCount += dailyModerationLogs.filter(
        (log) => String(log?.status || "").toUpperCase() === "FALHA",
      ).length;
      moderationPendingCount += dailyModerationLogs.filter(
        (log) => String(log?.status || "").toUpperCase() === "PENDENTE",
      ).length;
    }
    const dailyModerationLogs = Array.isArray(daily.moderationLogs)
      ? daily.moderationLogs
      : Object.values(daily.moderationLogs || {});
    dailyModerationLogs.forEach((log) => moderationLogs.push({ ...log, dateKey }));
    const hourlyModeration = daily.moderationHourlyTotals;
    if (
      hourlyModeration &&
      typeof hourlyModeration === "object" &&
      Object.keys(hourlyModeration).length > 0
    ) {
      Object.entries(hourlyModeration).forEach(([hour, count]) => {
        const hourIndex = Number(hour);
        if (
          Number.isInteger(hourIndex) &&
          hourIndex >= 0 &&
          hourIndex < 24
        ) {
          activityTimeline[hourIndex].moderation += Math.max(0, Number(count) || 0);
        }
      });
    } else {
      dailyModerationLogs.forEach((log) => {
        const timestamp = Number(log?.timestamp);
        if (!timestamp) return;
        const parts = getSaoPauloDateParts(timestamp);
        if (parts && parts.hour >= 0 && parts.hour < 24) {
          activityTimeline[parts.hour].moderation += 1;
        }
      });
    }

    getDailyCapturedEvents(daily).forEach((event) => {
      const timestamp = Number(event?.timestamp ?? event?.time);
      if (!timestamp) return;
      const parts = getSaoPauloDateParts(timestamp);
      if (parts && parts.hour >= 0 && parts.hour < 24) {
        activityTimeline[parts.hour].events += 1;
        const weekday = weekdayIndexFromDateKey(
          `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}`,
        );
        if (weekday >= 0) heatmap[weekday][parts.hour].events += 1;
      }
    });

    (Array.isArray(daily.topUsersSnapshot) ? daily.topUsersSnapshot : []).forEach((user) => {
      const name = String(user?.name || "").trim();
      if (!name) return;
      const normalizedName = name.toLocaleLowerCase();
      if (String(user?.firstSeenDate || "") === dateKey) {
        uniqueNewUserNames.add(normalizedName);
        if (Math.max(0, Number(user?.tokens) || 0) > 0) {
          uniqueNewTipperNames.add(normalizedName);
        }
      }
      periodTotalTips += Math.max(0, Number(user.tips) || 0);
      periodTotalMessages += Math.max(0, Number(user.messages) || 0);
      const key = name.toLocaleLowerCase();
      const current = engagementTotals.get(key) || {
        name,
        tokens: 0,
        tips: 0,
        messages: 0,
        totalTimeSpent: 0,
        visitCount: 0,
        days: 0,
        firstSeenDate: String(user?.firstSeenDate || ""),
      };
      current.tokens += Math.max(0, Number(user.tokens) || 0);
      current.tips += Math.max(0, Number(user.tips) || 0);
      current.messages += Math.max(0, Number(user.messages) || 0);
      current.totalTimeSpent += Math.max(0, Number(user.totalTimeSpent) || 0);
      current.visitCount += Math.max(1, Number(user.visitCount) || 1);
      current.days += 1;
      if (!current.firstSeenDate) current.firstSeenDate = String(user?.firstSeenDate || "");
      engagementTotals.set(key, current);
    });
    suspectBars.push({
      dateKey,
      label: shortDate,
      value: suspectNames.size,
      tooltip: `${shortDate}: ${suspectNames.size} suspeita(s) registrada(s)`,
    });
    behavioralBars.push({
      dateKey,
      label: shortDate,
      value: behavioralNames.size,
      tooltip: `${shortDate}: ${behavioralNames.size} usuário(s) com comportamento atípico`,
    });
    mutedBars.push({
      dateKey,
      label: shortDate,
      value: mutedNames.size,
      tooltip: `${shortDate}: ${mutedNames.size} usu\u00e1rio(s) silenciado(s)`,
    });

    if (hasEventSummary) eventSummaryDays += 1;
    if (hasAudienceStats(audience)) {
      audienceDays += 1;
      const newUsers = Math.max(0, Number(audience.newUsers) || 0);
      const returningUsers = Math.max(0, Number(audience.returningUsers) || 0);
      newUserBars.push({
        dateKey,
        label: shortDate,
        value: newUsers,
        tooltip: `${shortDate}: ${newUsers} novos usuários`,
      });
      returningUserBars.push({
        dateKey,
        label: shortDate,
        value: returningUsers,
        tooltip: `${shortDate}: ${returningUsers} usuários recorrentes`,
      });
    }
    if (hasAudienceConversionStats(audience)) {
      audienceConversion.days += 1;
      audienceConversion.returningUsers += Number(audience.returningUsers);
      audienceConversion.returningTippers += Number(audience.returningTippers);
      const topUsersSnapshot = Array.isArray(daily.topUsersSnapshot)
        ? daily.topUsersSnapshot
        : [];
      if (topUsersSnapshot.length === 0) {
        fallbackNewUsers += Number(audience.newUsers);
        fallbackNewTippers += Number(audience.newTippers);
      }
    }
    if (hasAudienceStats(audience)) {
      newTipperBars.push({
        dateKey,
        label: shortDate,
        value: newTippers,
        tooltip: `${shortDate}: ${newTippers} doador(es) novo(s)`,
      });
      returningTipperBars.push({
        dateKey,
        label: shortDate,
        value: returningTippers,
        tooltip: `${shortDate}: ${returningTippers} doador(es) recorrente(s)`,
      });
    }

    const king = daily.roomKingSnapshot;
    if (king?.name) {
      const chatTokens = Math.max(0, Number(king.chatTokens) || 0);
      const effectiveTokens = Math.max(0, Number(king.tokens) || 0) > 0
        ? Math.max(0, Number(king.tokens) || 0)
        : chatTokens;
      const effectiveSource = Math.max(0, Number(king.tokens) || 0) > 0
        ? String(king.valueSource || "site")
        : chatTokens > 0
          ? "chat"
          : String(king.valueSource || "site");
      roomKingRows.push({
        dateKey,
        dateBr: `${shortDate}/${dateKey.slice(0, 4)}`,
        name: String(king.name),
        tokens: effectiveTokens,
        valueSource: effectiveSource,
      });
    }

    minuteBuckets.forEach((minute) => {
      const hour = Number(String(minute?.minute || "").split(":")[0]);
      if (!Number.isInteger(hour) || hour < 0 || hour > 23) return;
      hourlyTokens[hour] += Number(minute.tokens) || 0;
      hourlyNetSeconds[hour] += Math.max(
        0,
        Number(minute.netSeconds) || 60,
      );
      hourlyViewerSums[hour] += Number(minute.viewersSum) || 0;
      hourlyViewerSamples[hour] += Number(minute.viewerSamples) || 0;
      hourlyListedUserSums[hour] += Number(minute.listedUsersSum) || 0;
      hourlyListedUserSamples[hour] += Number(minute.listedUsersSamples) || 0;
      hourlyTokensUserSums[hour] += Number(minute.tokensUsersSum) || 0;
      hourlyTokensUserSamples[hour] += Number(minute.tokensUsersSamples) || 0;
      hourlyTokensUserPeaks[hour] = Math.max(
        hourlyTokensUserPeaks[hour],
        Number(minute.tokensUsersPeak) || 0,
      );
      const weekday = weekdayIndexFromDateKey(dateKey);
      if (weekday >= 0) {
        heatmap[weekday][hour].tokens += Math.max(0, Number(minute.tokens) || 0);
        const viewerSamples = Math.max(0, Number(minute.viewerSamples) || 0);
        heatmap[weekday][hour].viewerSamples += viewerSamples;
        heatmap[weekday][hour].viewerSum +=
          (Number(minute.viewersSum) || 0) * (viewerSamples > 0 ? 1 : 0);
      }
    });

    const tokens = Math.round(getDailyTokenTotal(daily, entry?.totalTokens)) +
      getManualEarningTotal(manualEvents);
    const peakViewers = Math.max(
      Number(daily.peakViewersDay) || 0,
      Number(entry?.peakViewers) || 0,
    );
    const weekdayIndex = weekdayIndexFromDateKey(dateKey);
    const hasDailyRecord = Boolean(entry || daily.date);
    if (hasDailyRecord && weekdayIndex >= 0) {
      const weekday = weekdayStats[weekdayIndex];
      weekday.days += 1;
      weekday.tokens += tokens;
      weekday.netSeconds += Math.max(0, Number(daily.netDaySeconds) || 0);
      weekday.bruteSeconds += Math.max(0, Number(daily.bruteDaySeconds) || 0);
      weekday.peakViewers = Math.max(weekday.peakViewers, peakViewers);

      let viewerSum = Number(daily.viewerSum) || 0;
      let viewerSamples = Number(daily.viewerSamplesCount) || 0;
      if (viewerSamples === 0) {
        Object.values(daily.minuteBuckets || {}).forEach((minute) => {
          viewerSum += Number(minute?.viewersSum) || 0;
          viewerSamples += Number(minute?.viewerSamples) || 0;
        });
      }
      weekday.viewerSum += viewerSum;
      weekday.viewerSamples += viewerSamples;
    }

    totalPeriodTokens += tokens;
    if (tokens > 0 || entry) {
      activeDays++;
      activeDayDates.push(`${shortDate}/${dateKey.slice(0, 4)}`);
    }
    if (tokens > bestDay.tokens) {
      bestDay = { dateBr: `${shortDate}/${dateKey.slice(0, 4)}`, tokens };
    }
    if (peakViewers > maxPeak) maxPeak = peakViewers;

    let dailyViewerSum = Number(daily.viewerSum) || 0;
    let dailyViewerSamples = Number(daily.viewerSamplesCount) || 0;
    if (dailyViewerSamples === 0) {
      Object.values(daily.minuteBuckets || {}).forEach((minute) => {
        dailyViewerSum += Number(minute?.viewersSum) || 0;
        dailyViewerSamples += Number(minute?.viewerSamples) || 0;
      });
    }
    const avgViewers = dailyViewerSamples > 0
      ? Math.round(dailyViewerSum / dailyViewerSamples)
      : 0;
    if (hasDailyRecord && (avgViewers > 0 || peakViewers > 0)) {
      dailyAudienceBars.push({
        dateKey,
        label: shortDate,
        avgViewers,
        peakViewers,
        tokens,
        tooltip: `${shortDate}: média ${avgViewers} • pico ${peakViewers} espectadores • ganhos ${tokens} tk`,
      });
    }

    if (daily.userPeak) {
      userKeys.forEach((key) => {
        periodUserPeak[key] = Math.max(
          periodUserPeak[key] || 0,
          Number(daily.userPeak[key]) || 0,
        );
      });
    }
    if ((Number(daily.userSamplesCount) || 0) > 0 && daily.userSum) {
      periodUserSamples += Number(daily.userSamplesCount) || 0;
      userKeys.forEach((key) => {
        periodUserSum[key] =
          (periodUserSum[key] || 0) + (Number(daily.userSum[key]) || 0);
      });
    }

    if (daily.leaguePeak) {
      leagueKeys.forEach((key) => {
        periodLeaguePeak[key] = Math.max(
          periodLeaguePeak[key] || 0,
          Number(daily.leaguePeak[key]) || 0,
        );
      });
    }
    if ((Number(daily.leagueSamplesCount) || 0) > 0 && daily.leagueSum) {
      periodLeagueSamples += Number(daily.leagueSamplesCount) || 0;
      leagueKeys.forEach((key) => {
        periodLeagueSum[key] =
          (periodLeagueSum[key] || 0) + (Number(daily.leagueSum[key]) || 0);
      });
    }

    dayBars.push({
      dateKey,
      dateBr: `${shortDate}/${dateKey.slice(0, 4)}`,
      label: shortDate,
      value: tokens,
      peakViewers,
      tooltip: `${shortDate}: ${tokens} tk • Pico: ${peakViewers} viewers`,
    });
    const netSeconds = Math.max(0, Number(daily.netDaySeconds) || 0);
    durationDayBars.push({
      dateKey,
      label: shortDate,
      value: Math.round(netSeconds / 60),
      tooltip: `${shortDate}: ${formatSecondsToTimeForReportData(netSeconds)} líquidos`,
    });
    const bruteSeconds = Math.max(0, Number(daily.bruteDaySeconds) || 0);
    bruteDurationDayBars.push({
      dateKey,
      label: shortDate,
      value: Math.round(bruteSeconds / 60),
      tooltip: `${shortDate}: ${formatSecondsToTimeForReportData(bruteSeconds)} brutos`,
    });
    const netSecondsForPace = Math.max(0, Number(daily.netDaySeconds) || 0);
    if (netSecondsForPace > 0) {
      dailyPaceBars.push({
        dateKey,
        label: shortDate,
        value: Math.round((tokens / netSecondsForPace) * 3600),
        tooltip: `${shortDate}: ${Math.round((tokens / netSecondsForPace) * 3600)} tk/h · ${formatSecondsToTimeForReportData(netSecondsForPace)} líquidos`,
      });
    }
  });

  const avgPerActiveDay =
    activeDays > 0 ? Math.round(totalPeriodTokens / activeDays) : 0;
  const periodViewerSum = weekdayStats.reduce((sum, day) => sum + day.viewerSum, 0);
  const periodViewerSamples = weekdayStats.reduce((sum, day) => sum + day.viewerSamples, 0);
  const periodAvgViewers = periodViewerSamples > 0
    ? Math.round(periodViewerSum / periodViewerSamples)
    : 0;
  const modelName = modelEntries[0]?.modelName || modelId;
  const periodUserAvg = Object.fromEntries(
    userKeys.map((key) => [
      key,
      periodUserSamples > 0
        ? Math.round((periodUserSum[key] || 0) / periodUserSamples)
        : 0,
    ]),
  );
  const periodLeagueAvg = Object.fromEntries(
    leagueKeys.map((key) => [
      key,
      periodLeagueSamples > 0
        ? Math.round((periodLeagueSum[key] || 0) / periodLeagueSamples)
        : 0,
    ]),
  );
  const tokensUsersDayBars = tokensUsersDayAverages.map((day) => {
    const average = Math.round(day.average);
    const sampleLabel = day.samples === 1 ? "amostra" : "amostras";
    return {
      dateKey: day.dateKey,
      label: day.label,
      value: average,
      tooltip: `${day.label}: média de ${average} usuários com tokens calculada a partir de ${day.samples} ${sampleLabel}`,
    };
  });
  const tokensUsersByWeekday = WEEKDAY_NAMES.map(() => ({ sum: 0, days: 0 }));
  tokensUsersDayAverages.forEach((day) => {
    const weekday = weekdayIndexFromDateKey(day.dateKey);
    if (weekday < 0) return;
    tokensUsersByWeekday[weekday].sum += day.average;
    tokensUsersByWeekday[weekday].days += 1;
  });
  const tokensUsersWeekdayBars = tokensUsersDayAverages.length > 0
    ? WEEKDAY_NAMES.map((name, weekday) => {
      const { sum, days } = tokensUsersByWeekday[weekday];
      const average = days > 0 ? Math.round(sum / days) : 0;
      return {
        label: name,
        value: average,
        days,
        tooltip: days > 0
          ? `${name}: média de ${average} usuários com tokens em ${days} ${days === 1 ? "dia" : "dias"}`
          : `${name}: sem registros no período`,
      };
    })
    : [];
  const isWeekly = granularity === "week";
  const isMonthly = granularity === "month";
  const chartBars = isWeekly
    ? groupPeriodBarsByWeek(dayBars)
    : isMonthly
      ? groupPeriodBarsByMonth(dayBars)
      : dayBars;
  const hourlyBars = hourlyTokens.map((tokens, hour) => {
    const label = `${String(hour).padStart(2, "0")}h`;
    const avgViewers = hourlyViewerSamples[hour] > 0
      ? Math.round(hourlyViewerSums[hour] / hourlyViewerSamples[hour])
      : 0;
    return {
      label,
      value: Math.round(tokens),
      avgViewers,
      tooltip: `${label}: ${Math.round(tokens)} tk • Média ${avgViewers} viewers`,
    };
  });
  const audienceHourBars = hourlyBars
    .filter((hour) => hour.avgViewers > 0)
    .map((hour) => ({
      label: hour.label,
      value: hour.avgViewers,
      tooltip: `${hour.label}: média de ${hour.avgViewers} espectadores`,
    }));
  const listedUsersHourBars = hourlyListedUserSamples
    .map((samples, hour) => {
      if (samples <= 0) return null;
      const label = `${String(hour).padStart(2, "0")}h`;
      const value = Math.round(hourlyListedUserSums[hour] / samples);
      return {
        label,
        value,
        tooltip: `${label}: média de ${value} usuários listados`,
      };
    })
    .filter((bar) => bar && bar.value > 0);
  const tokensUsersHourBars = hourlyTokensUserSamples
    .map((samples, hour) => {
      if (samples <= 0) return null;
      const label = `${String(hour).padStart(2, "0")}h`;
      const value = Math.round(hourlyTokensUserSums[hour] / samples);
      return {
        label,
        value,
        tooltip: `${label}: média de ${value} usuários com tokens`,
      };
    })
    .filter((bar) => bar && bar.value > 0);
  const tokensUsersPeakHourBars = hourlyTokensUserPeaks
    .map((value, hour) => {
      if (value <= 0) return null;
      const label = `${String(hour).padStart(2, "0")}h`;
      return {
        label,
        value,
        tooltip: `${label}: pico de ${value} usuários com tokens`,
      };
    })
    .filter((bar) => bar !== null);
  const hourlyPaceBars = hourlyTokens
    .map((tokens, hour) => {
      const seconds = hourlyNetSeconds[hour];
      if (tokens <= 0 || seconds <= 0) return null;
      const label = `${String(hour).padStart(2, "0")}h`;
      const value = Math.round((tokens / seconds) * 3600);
      return {
        label,
        value,
        tooltip: `${label}: ${value} tk/h · ${formatSecondsToTimeForReportData(seconds)} líquidos`,
      };
    })
    .filter((bar) => bar && bar.value > 0);
  const weekdayPaceBars = weekdayStats
    .filter((day) => day.days > 0 && day.netSeconds > 0)
    .map((day) => {
      const value = Math.round((day.tokens / day.netSeconds) * 3600);
      return {
        label: day.name.slice(0, 3),
        value,
        tooltip: `${day.name}: ${value} tk/h em ${day.days} dia(s)`,
      };
    })
    .filter((bar) => bar.value > 0);
  const activeRatioPct =
    dayBars.length > 0 ? Math.round((activeDays / dayBars.length) * 100) : 0;
  const busiestWeekday = weekdayStats
    .filter((day) => day.days > 0 && day.viewerSamples > 0)
    .reduce((best, day) => {
      const average = day.viewerSum / day.viewerSamples;
      return !best || average > best.avg ? { name: day.name, avg: average } : best;
    }, null);
  const bestTokenWeekday = weekdayStats
    .filter((day) => day.days > 0)
    .reduce((best, day) => {
      const average = day.tokens / day.days;
      return !best || average > best.avg ? { name: day.name, avg: average } : best;
    }, null);
  const bestTokenHour = hourlyBars
    .filter((hour) => hour.value > 0)
    .reduce((best, hour) => !best || hour.value > best.tokens
      ? { label: hour.label, tokens: hour.value }
      : best, null);
  const bestAudienceHour = audienceHourBars
    .reduce((best, hour) => !best || hour.value > best.viewers
      ? { label: hour.label, viewers: hour.value }
      : best, null);
  liveSessionRows.sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey) ||
    a.startedAtTs - b.startedAtTs ||
    a.startedAt.localeCompare(b.startedAt),
  );
  const bestLiveByTokens = liveSessionRows
    .filter((session) => session.tokens > 0)
    .reduce((best, session) => !best || session.tokens > best.tokens ? session : best, null);
  const bestLiveByPace = liveSessionRows
    .filter((session) => session.durationSeconds > 0 && session.tokensPerHour > 0)
    .reduce((best, session) =>
      !best || session.tokensPerHour > best.tokensPerHour ? session : best,
    null);
  const manualClassificationPriority = (classification) => {
    if (classification === "blacklist") return 2;
    if (classification === "whitelist") return 0;
    return 1;
  };

  return {
    modelId,
    modelName,
    start,
    end,
    totalPeriodTokens,
    activeDays,
    activeDayDates,
    avgPerActiveDay,
    periodAvgViewers,
    bestDay,
    bestTip,
    topTipRows: periodTopTipRows
      .sort((a, b) => b.tokens - a.tokens || b.timestamp - a.timestamp)
      .slice(0, 10),
    largestTipBars: groupPeriodMaxMetricBars(largestTipBars, granularity),
    maxPeak,
    dayBars,
    leakFlaggedDays,
    unmarkedDayCoverage: {
      total: leakUnmarkedDateKeys.length,
      complete: leakUnmarkedCompleteDateCount,
      partial: leakUnmarkedPartialDateCount,
      unknown: leakUnmarkedUnknownDateCount,
      missing: leakUnmarkedMissingDateCount,
    },
    leakPresenceUsers: Array.from(leakPresenceMap.values())
      .sort((a, b) => b.markedDays.length - a.markedDays.length ||
        b.messages - a.messages ||
        a.name.localeCompare(b.name, "pt-BR")),
    durationDayBars: groupPeriodMetricBars(durationDayBars, granularity, "minutos"),
    bruteDurationDayBars: groupPeriodMetricBars(bruteDurationDayBars, granularity, "minutos"),
    weekdayStats,
    busiestWeekday,
    bestTokenWeekday,
    eventSummaryTotals,
    eventSummaryDays,
    showCounts: {
      ticket: showStats.ticket.count,
      private: showStats.private.count,
      exclusive: showStats.exclusive.count,
      group: showStats.group.count,
    },
    showStats,
    menuOptionTotals,
    menuOptionRows: buildNamedTotalRows(menuOptionTotals),
    rouletteOutcomeTotals,
    rouletteOutcomeRows: buildNamedTotalRows(rouletteOutcomeTotals),
    donorRows: addAssociatedShowEarningsToDonors(
      Object.values(donorTotals),
      showStats,
    ),
    totalTips: periodTotalTips,
    totalMessages: periodTotalMessages,
    suspectRows: Array.from(suspectTotals.values())
      .map(({ periodDates, ...row }) => ({
        ...row,
        manualClassification: getUserClassification(userClassifications, row.username),
        periodClassification: getPeriodBehaviorClassification(row.days, row.suspicionScore),
      }))
      .sort((a, b) =>
        manualClassificationPriority(b.manualClassification) -
          manualClassificationPriority(a.manualClassification) ||
        b.days - a.days ||
        b.suspicionScore - a.suspicionScore,
      ),
    behavioralRows: Array.from(behavioralTotals.values())
      .map(({ periodDates, ...row }) => ({
        ...row,
        manualClassification: getUserClassification(userClassifications, row.username),
        periodClassification: getPeriodBehaviorClassification(row.days, row.suspicionScore),
      }))
      .sort((a, b) =>
        manualClassificationPriority(b.manualClassification) -
          manualClassificationPriority(a.manualClassification) ||
        b.days - a.days ||
        b.suspicionScore - a.suspicionScore,
      ),
    mutedRows: Array.from(mutedTotals.values()).sort(
      (a, b) => b.days - a.days || b.timestamp - a.timestamp,
    ),
    mutedLogRows: mutedLogRows.sort((a, b) => b.timestamp - a.timestamp),
    moderationLogCount,
    moderationSuccessCount,
    moderationFailureCount,
    moderationPendingCount,
    moderationLogs,
    periodUserPeak,
    periodUserAvg,
    periodLeaguePeak,
    periodLeagueAvg,
    newUserBars: groupPeriodMetricBars(newUserBars, granularity, "usu\u00e1rios"),
    returningUserBars: groupPeriodMetricBars(returningUserBars, granularity, "usu\u00e1rios"),
    newTipperBars: groupPeriodMetricBars(newTipperBars, granularity, "doadores-dia"),
    returningTipperBars: groupPeriodMetricBars(
      returningTipperBars,
      granularity,
      "doadores-dia",
    ),
    suspectBars: groupPeriodMetricBars(suspectBars, granularity, "suspeitas"),
    behavioralBars: groupPeriodMetricBars(behavioralBars, granularity, "usuários"),
    mutedBars: groupPeriodMetricBars(mutedBars, granularity, "silenciados"),
    audienceDays,
    audienceConversion: {
      ...audienceConversion,
      newUsers: uniqueNewUserNames.size + fallbackNewUsers,
      newTippers: uniqueNewTipperNames.size + fallbackNewTippers,
    },
    bestTokenHour,
    bestAudienceHour,
    roomKingRows,
    isWeekly,
    isMonthly,
    chartBars,
    hourlyBars,
    hourlyPaceBars,
    weekdayPaceBars,
    dailyPaceBars,
    dailyAudienceBars,
    audienceHourBars,
    listedUsersHourBars,
    tokensUsersHourBars,
    tokensUsersDayBars,
    tokensUsersWeekdayBars,
    tokensUsersPeakHourBars,
    periodNetSeconds,
    periodBruteSeconds,
    audienceEfficiency: {
      tokensPerAverageViewer: periodAvgViewers > 0
        ? Math.round((totalPeriodTokens / periodAvgViewers) * 10) / 10
        : 0,
      tokensPerNetHour: periodNetSeconds > 0
        ? Math.round((totalPeriodTokens / periodNetSeconds) * 3600)
        : 0,
      averageViewers: periodAvgViewers,
      totalTokens: totalPeriodTokens,
    },
    leagueEngagementRows: Array.from(leagueEngagementTotals.values())
      .map((row) => ({
        ...row,
        tokensPerUser: row.users > 0 ? Math.round(row.tokens / row.users) : 0,
        minutesPerUser: row.users > 0
          ? Math.round(row.timeSpent / 60 / row.users)
          : 0,
      }))
      .sort((a, b) => b.tokens - a.tokens),
    goalTimeline: goalTimeline
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey) ||
        a.description.localeCompare(b.description)),
    showTimeline: showTimeline
      .sort((a, b) =>
        a.timestamp - b.timestamp || a.label.localeCompare(b.label)),
    heatmap: heatmap.map((cells, weekday) => ({
      name: WEEKDAY_NAMES[weekday],
      cells: cells.map((cell) => ({
        tokens: Math.round(cell.tokens),
        events: Math.round(cell.events),
        avgViewers: cell.viewerSamples > 0
          ? Math.round(cell.viewerSum / cell.viewerSamples)
          : 0,
      })),
    })),
    activityTimeline,
    engagementRows: Array.from(engagementTotals.values())
      .map((row) => ({
        ...row,
        engagementScore:
          row.tokens * 3 +
          row.messages +
          Math.floor(row.totalTimeSpent / 60),
      }))
      .sort((a, b) => b.engagementScore - a.engagementScore),
    liveSessionRows,
    bestLiveByTokens,
    bestLiveByPace,
    activeRatioPct,
  };
}

export function buildReportData(room, daily) {
  const modelName = room?.modelName || room?.modelId || "Modelo";
  const dateBr = formatHistoryDate(room);
  const dateKey = room?.dateKey || daily?.date || "";
  const manualEvents = getManualEarningEvents(daily);

  const peakViewers = Math.max(
    Number(daily?.peakViewersDay) || 0,
    Number(daily?.peakViewers) || 0,
    Number(room?.peakViewers) || 0
  );

  const avgViewers =
    (Number(daily?.viewerSamplesCount) || 0) > 0
      ? Math.round((Number(daily.viewerSum) || 0) / Number(daily.viewerSamplesCount))
      : Number(room?.avgViewers) || 0;

  const bruteSeconds = Number(daily?.bruteDaySeconds) || 0;
  const netSeconds = Number(daily?.netDaySeconds) || 0;

  const savedLiveSessions = Object.values(daily?.liveSessions || {})
    .filter((session) => session && typeof session === "object")
    .sort((a, b) => (Number(a.startedAtTs) || 0) - (Number(b.startedAtTs) || 0));
  const liveSessions = savedLiveSessions
    .map((session, index) => {
      const sessionManualEvents = manualEvents.filter((event) =>
        event.scope === "live" &&
        String(event.sessionId || "") === String(session.sessionId || ""),
      );
      const laterSessionStartedAfterEnd = savedLiveSessions
        .slice(index + 1)
        .some((laterSession) =>
          Number(laterSession.startedAtTs) > 0 &&
          Number(session.endedAtTs) > 0 &&
          Number(laterSession.startedAtTs) > Number(session.endedAtTs),
        );
      const sessionMinuteRows = normalizeMinuteBuckets(session.minuteBuckets);
      const sessionViewerSamples = Number(session.viewerSamples) || 0;
      const sessionEvents = getDailyCapturedEvents(session);
      const sessionEventIds = new Set(sessionEvents.map((event) => String(event?.id || "")));
      return {
        ...session,
        ...(laterSessionStartedAfterEnd ? { status: "ENCERRADA" } : {}),
        tokens: Math.max(0, Number(session.tokens) || 0) +
          getManualEarningTotal(sessionManualEvents),
        capturedEvents: [
          ...sessionEvents,
          ...sessionManualEvents.filter((event) => !sessionEventIds.has(String(event.id || ""))),
        ],
        eventSummaryTotals: addManualEarningSummary(
          session.eventSummaryTotals,
          sessionManualEvents,
        ),
        modelName,
        minuteRows: sessionMinuteRows,
        avgViewers:
          sessionViewerSamples > 0
            ? Math.round((Number(session.viewerSum) || 0) / sessionViewerSamples)
            : 0,
      };
    });

  const liveSessionTokens = savedLiveSessions.reduce(
    (sum, session) => sum + Math.max(0, Number(session?.tokens) || 0),
    0,
  );
  const totalTokens = Math.round(Math.max(
    getDailyTokenTotal(daily, room?.totalTokens),
    liveSessionTokens,
  )) + getManualEarningTotal(manualEvents);

  const suspectBots = Array.isArray(daily?.suspectBots)
    ? daily.suspectBots
    : Object.values(daily?.suspectBots || {});
  const behavioralAlerts = Array.isArray(daily?.behavioralAlerts)
    ? daily.behavioralAlerts
    : Object.values(daily?.behavioralAlerts || {});

  const minuteRows = normalizeMinuteBuckets(daily?.minuteBuckets);
  const capturedEvents = getDailyCapturedEvents(daily);
  const showStats = buildDailyShowStats(daily);
  const showCounts = {
    ticket: showStats.ticket.count,
    private: showStats.private.count,
    exclusive: showStats.exclusive.count,
    group: showStats.group.count,
  };
  const largestTip = getDailyLargestTip(daily);
  const topTipRows = buildDailyTopTipRows(capturedEvents, largestTip);

  const uPeak = daily?.userPeak || {};
  const uSamples = Number(daily?.userSamplesCount) || 0;
  const uSum = daily?.userSum || {};
  const uAvg = (key) => (uSamples > 0 ? Math.round((Number(uSum[key]) || 0) / uSamples) : 0);

  const lPeak = daily?.leaguePeak || {};
  const lSamples = Number(daily?.leagueSamplesCount) || 0;
  const lSum = daily?.leagueSum || {};
  const lAvg = (key) => (lSamples > 0 ? Math.round((Number(lSum[key]) || 0) / lSamples) : 0);
  const topUsersSnapshot = Array.isArray(daily?.topUsersSnapshot)
    ? daily.topUsersSnapshot
    : [];
  const dailyTotalTips = topUsersSnapshot.reduce(
    (sum, user) => sum + Math.max(0, Number(user?.tips) || 0),
    0,
  );
  const dailyTotalMessages = topUsersSnapshot.reduce(
    (sum, user) => sum + Math.max(0, Number(user?.messages) || 0),
    0,
  );

  return {
    modelId: room?.modelId || daily?.modelId || "",
    modelName,
    dateBr,
    dateKey,
    totalTokens,
    peakViewers,
    avgViewers,
    bruteSeconds,
    netSeconds,
    liveSessions,
    showCounts,
    showStats,
    suspectBots,
    behavioralAlerts,
    menuOptionTotals: daily?.menuOptionTotals || {},
    menuOptionRows: buildNamedTotalRows(daily?.menuOptionTotals),
    rouletteOutcomeTotals: daily?.rouletteOutcomeTotals || {},
    rouletteOutcomeRows: buildNamedTotalRows(daily?.rouletteOutcomeTotals),
    donorRows: addAssociatedShowEarningsToDonors(
      buildDonorRows(daily?.kingChatTotals),
      showStats,
    ),
    totalTips: dailyTotalTips,
    totalMessages: dailyTotalMessages,
    largestTip,
    topTipRows,
    mutedUsers: (Array.isArray(daily?.mutedUsers)
      ? daily.mutedUsers
      : Object.values(daily?.mutedUsers || {})).filter((muted) => {
        const username = String(muted?.username || "").trim().toLocaleLowerCase();
        const timestamp = Number(muted?.timestamp ?? muted?._timestamp) || 0;
        const deletedIds = Array.isArray(daily?.mutedUserDeletedIds)
          ? daily.mutedUserDeletedIds
          : [];
        return !deletedIds.includes(`${username}|${timestamp}`);
      }),
    moderationStats: daily?.moderationStats || null,
    moderationLogs: Array.isArray(daily?.moderationLogs) ? daily.moderationLogs : [],
    audienceStats: daily?.audienceStats || {},
    eventSummaryTotals: addManualEarningSummary(daily?.eventSummaryTotals, manualEvents),
    minuteRows,
    uPeak,
    uAvg,
    lPeak,
    lAvg,
    roomKingSnapshot: daily?.roomKingSnapshot || null,
  };
}

export function getRoomKingSourceLabel(valueSource) {
  if (valueSource === "chat") return "Chat capturado";
  if (valueSource === "threshold") return "Chat atingiu o limite do site";
  return "Valor exibido pelo site";
}
