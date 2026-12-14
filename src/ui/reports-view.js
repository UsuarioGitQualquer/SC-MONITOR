import { clean } from "../utils/helpers.js";
import {
  getUserClassification,
  getUserClassificationEntries,
} from "../core/user-classifications.js";
import {
  buildAudienceLeagueChart,
  buildInteractiveBarsSvg,
  buildNeonDonutGauge,
  buildNeonWaveAreaChart,
  buildCombinedAudienceEarningsChart,
} from "./dashboard/basic-charts.js";
import {
  buildReportHorizontalChart,
  buildReportLeaguesChart,
  buildReportUsersChart,
} from "./report-charts.js";
import { buildTimeBucketBars } from "./chart-data.js";
import {
  buildDailyShowCounts,
  buildDailyShowStats,
  buildGainTypeRows,
  getPeriodBehaviorClassification,
  getLeakSites,
  getRoomKingSourceLabel,
  hasAudienceConversionStats,
  hasAudienceStats,
  WEEKDAY_NAMES,
} from "./report-data.js";

const RANKING_PODIUM_COLORS = [
  ["#fbbf24", "#f97316"],
  ["#cbd5e1", "#64748b"],
  ["#fb923c", "#c2410c"],
];

const SUMMARY_ICONS = {
  tokens: '<circle cx="12" cy="12" r="8.5"></circle><path d="M15 8.5c-.7-.7-1.6-1-2.8-1-1.4 0-2.4.7-2.4 1.8 0 2.8 5.2 1.2 5.2 4.2 0 1.2-1.1 2-2.7 2-1.2 0-2.2-.4-3-1.2M12 5.5v13"></path>',
  duration: '<circle cx="12" cy="12" r="8.5"></circle><path d="M12 7v5l3.5 2"></path>',
  pace: '<path d="M4.5 18.5a9 9 0 1 1 15 0"></path><path d="m12 13 4-4M7.5 18.5h9"></path><circle cx="12" cy="13" r="1"></circle>',
  audience: '<circle cx="9" cy="8" r="3"></circle><path d="M3.5 19v-1.5a5.5 5.5 0 0 1 11 0V19zM16 5.5a3 3 0 0 1 0 5.8M17 14a4.5 4.5 0 0 1 3.5 4.5V19h-4"></path>',
  tips: '<path d="M20 12v7H4v-7M2.5 7.5h19v4h-19zM12 7.5v11.5"></path><path d="M12 7.5H8.5a2 2 0 1 1 2-2c0 1.1 1.5 2 1.5 2ZM12 7.5h3.5a2 2 0 1 0-2-2c0 1.1-1.5 2-1.5 2Z"></path>',
  messages: '<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5a7.5 7.5 0 1 1 17-3Z"></path><path d="M7.5 11h.01M12 11h.01M16.5 11h.01"></path>',
};

const CHART_GROUP_ICONS = {
  audience: '<circle cx="9" cy="8" r="3"></circle><path d="M3.5 19v-1.5a5.5 5.5 0 0 1 11 0V19zM16 5.5a3 3 0 0 1 0 5.8M17 14a4.5 4.5 0 0 1 3.5 4.5V19h-4"></path>',
  gains: '<circle cx="12" cy="12" r="9"></circle><path d="M15 8.5c-.7-.7-1.6-1-2.8-1-1.4 0-2.4.7-2.4 1.8 0 2.8 5.2 1.2 5.2 4.2 0 1.2-1.1 2-2.7 2-1.2 0-2.2-.4-3-1.2M12 5.5v13"></path>',
  lives: '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3.5 2"></path>',
  events: '<path d="M12 3.5 14.5 9l6 1-4.5 4.2 1.1 6-5.1-2.9-5.1 2.9 1.1-6L3.5 10l6-1z"></path>',
  activity: '<rect x="4" y="5" width="16" height="15" rx="2"></rect><path d="M8 3v4m8-4v4M4 10h16M8 14h2m4 0h2m-8 3h2"></path>',
  comparison: '<path d="M4 19V5m0 14h16M7 15l4-4 3 2 5-6"></path><path d="M16 7h3v3"></path>',
  moderation: '<path d="M12 3 20 6v5c0 5-3.4 8.2-8 10-4.6-1.8-8-5-8-10V6z"></path><path d="m9 12 2 2 4-4"></path>',
};

function escapeAttribute(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getManualEntryEvents(events) {
  const asArray = (value) => Array.isArray(value)
    ? value
    : value && typeof value === "object"
      ? Object.values(value)
      : [];
  const entries = events && typeof events === "object" &&
    ("capturedEvents" in events || "manualEarnings" in events)
    ? [...asArray(events.capturedEvents), ...asArray(events.manualEarnings)]
    : asArray(events);
  const seen = new Set();
  return entries.filter((event, index) => {
    if (event?.manualEntry !== true) return false;
    const id = String(event.id || `manual-${index}`);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function getManualEntryTotal(events) {
  return getManualEntryEvents(events).reduce(
    (total, event) => total + Math.max(0, Number(event.manualAmount) || 0),
    0,
  );
}

function buildReportChartGroup(title, description, category, charts = []) {
  const chartMarkup = charts.filter((chart) => typeof chart === "string" && chart.trim()).join("");
  const icon = CHART_GROUP_ICONS[category];
  if (!chartMarkup || !icon) return "";
  return `
    <section class="report-chart-group report-chart-group--${category}">
      <header class="report-chart-group-heading">
        <span class="report-chart-group-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" focusable="false">${icon}</svg>
        </span>
        <div>
          <h2>${clean(title)}</h2>
          <p>${clean(description)}</p>
        </div>
      </header>
      <div class="chart-grid">${chartMarkup}</div>
    </section>
  `;
}

function buildReportFlowCharts(
  timeBars,
  timeStepMin,
  subtitle,
  audiencePoints = [],
  peakViewers = 0,
) {
  const intervalLabel = timeStepMin === 60 ? "1h" : `${timeStepMin} min`;
  const bars = Array.isArray(timeBars) ? timeBars : [];
  const tokenPoints = bars.map((bar) => ({
    label: bar.label,
    value: bar.value,
    tooltip: bar.tooltip,
  }));
  const userPoints = bars
    .filter((bar) => Number(bar.listedUsersSamples) > 0)
    .map((bar) => ({
      label: bar.label,
      value: bar.avgListedUsers,
      tooltip: `${bar.label}: ${bar.avgListedUsers} pessoas listadas (média)`,
    }));

  return buildReportChartGroup(
    "Fluxos ao longo do tempo",
    "Acompanhe os ganhos, as pessoas listadas e os usuários com tokens em cada bloco.",
    "lives",
    [
      buildNeonWaveAreaChart({
        title: `🌊 Fluxo de Tokens (Blocos de ${intervalLabel})`,
        subtitle,
        points: tokenPoints,
      }),
      buildNeonWaveAreaChart({
        title: "👥 Fluxo de Usuários (pessoas listadas)",
        subtitle: `Média em blocos de ${intervalLabel}`,
        points: userPoints,
        strokeColor: "#00e5ff",
        fillStart: "#00e5ff",
        fillEnd: "#2563eb",
        footerNote: "Usuários listados são aqueles cujo nome aparece na lista de usuários da sala.",
      }),
      buildNeonWaveAreaChart({
        title: "🪙 Fluxo de Usuários com Tokens",
        subtitle: `Média em blocos de ${intervalLabel}`,
        points: bars
          .filter((bar) => Number(bar.tokensUsersSamples) > 0)
          .map((bar) => ({
            label: bar.label,
            value: bar.avgTokensUsers,
            tooltip: `${bar.label}: ${bar.avgTokensUsers} usuários com tokens (média)`,
          })),
        strokeColor: "#fbbf24",
        fillStart: "#fbbf24",
        fillEnd: "#f97316",
      }),
      buildAudienceLeagueChart(
        audiencePoints,
        peakViewers,
        `Média por bloco de ${intervalLabel}`,
      ),
    ],
  );
}

function buildHourlyAxisBars(bars) {
  const barsByHour = new Map((Array.isArray(bars) ? bars : []).map((bar) => [bar.label, bar]));
  return Array.from({ length: 24 }, (_, hour) => {
    const label = `${String(hour).padStart(2, "0")}h`;
    const bar = barsByHour.get(label);
    return bar ? { ...bar, label } : { label, value: 0 };
  });
}

export function buildReportEmptyState(message) {
  return `
    <div class="empty-state">
      <svg class="empty-state-art" viewBox="0 0 64 48" aria-hidden="true">
        <rect x="5" y="5" width="54" height="38" rx="9"></rect>
        <path d="M14 34v-8h7v8m5 0V19h7v15m5 0v-5h7v5"></path>
        <path d="m14 21 9-5 8 3 12-9"></path>
        <circle cx="47" cy="10" r="2"></circle>
      </svg>
      <p>${clean(message)}</p>
    </div>
  `;
}

function buildSummaryStrip(cards = []) {
  const validCards = cards.filter((card) => card?.label);
  if (validCards.length === 0) return "";
  return `
    <div class="report-summary-strip">
      ${validCards.map((card) => `
        <div class="report-summary-item report-summary-item--${clean(card.tone || "cyan")}">
          ${SUMMARY_ICONS[card.icon] ? `<span class="report-summary-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false">${SUMMARY_ICONS[card.icon]}</svg></span>` : ""}
          <small>${clean(card.label)}</small>
          <strong>${clean(card.value)}</strong>
          ${card.note ? `<span>${clean(card.note)}</span>` : ""}
        </div>
      `).join("")}
    </div>
  `;
}

function formatShowTokens(value) {
  return String(Math.max(0, Math.round(Number(value) || 0)));
}

function buildTicketShowPriceLabel(ticketShow = {}) {
  if (Number(ticketShow.unpricedTicketsSold) > 0) return "Não registrado";
  const prices = Array.isArray(ticketShow.ticketPriceBreakdown)
    ? ticketShow.ticketPriceBreakdown
    : [];
  if (prices.length) {
    return prices
      .map((entry) => `${formatShowTokens(entry.quantity)} × ${formatShowTokens(entry.price)} tk`)
      .join(", ");
  }
  const ticketPrice = Number(ticketShow.ticketPrice) || 0;
  return ticketPrice > 0 ? `${formatShowTokens(ticketPrice)} tk` : "Não registrado";
}

function formatTicketShowEarnings(ticketStats = {}) {
  return Number(ticketStats.unpricedTicketsSold) > 0
    ? "Não registrado"
    : `${formatShowTokens(ticketStats.earnings)} tk`;
}

function formatShowDate(dateKey) {
  const key = String(dateKey || "");
  return /^\d{4}-\d{2}-\d{2}$/.test(key)
    ? `${key.slice(8, 10)}/${key.slice(5, 7)}/${key.slice(0, 4)}`
    : "";
}

function formatShowTime(timestamp) {
  const value = Number(timestamp);
  return Number.isFinite(value) && value > 0
    ? new Date(value).toLocaleTimeString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
    })
    : "Não registrado";
}

function formatReportDateTime(timestamp) {
  const value = Number(timestamp);
  return Number.isFinite(value) && value > 0
    ? new Date(value).toLocaleString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      dateStyle: "short",
      timeStyle: "short",
    })
    : "";
}

function formatBehaviorEvidence(details = []) {
  const signalLabels = {
    "generic-name-pattern": "padrão genérico no nome",
    "prolonged-inactivity": "permanência prolongada sem mensagens/tokens",
    "repeated-sync-transitions": "entradas/saídas sincronizadas repetidas",
  };
  return details.map((detail) => {
    const date = formatShowDate(detail.dateKey) || "Data não registrada";
    const currentScore = Number(detail.scoreVersion) === 2;
    const signals = (Array.isArray(detail.signals) ? detail.signals : [])
      .map((signal) =>
        `<span data-scm-i18n>${clean(signalLabels[signal] || String(signal))}</span>`,
      )
      .join(", ") || `<span data-scm-i18n>${clean(
        currentScore
          ? detail.suspicionLevel || "Sinal sem detalhes"
          : "Dados antigos sem evidência detalhada",
      )}</span>`;
    const observed = Number(detail.observedAt) > 0
      ? ` · observado ${formatShowTime(detail.observedAt)}`
      : "";
    let proximity = "";
    if (Number(detail.publishedAt) > 0 && Number(detail.observedAt) > 0) {
      const differenceMinutes = Math.round(
        (Number(detail.observedAt) - Number(detail.publishedAt)) / 60_000,
      );
      const direction = differenceMinutes < 0 ? "antes" : "depois";
      proximity = ` · alerta ${Math.abs(differenceMinutes)} min ${direction} do horário de publicação informado`;
    }
    const score = currentScore
      ? ` · <span data-scm-i18n>escala atual</span> ${Math.round(Number(detail.suspicionScore) || 0)}/45`
      : ` · <span data-scm-i18n>pontuação antiga não comparável</span>`;
    return `<div>${clean(date)}: ${signals}${clean(observed)}${clean(proximity)}${score}</div>`;
  }).join("");
}

function formatShowTimeInput(timestamp) {
  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(value));
  const hour = parts.find((part) => part.type === "hour")?.value || "00";
  const minute = parts.find((part) => part.type === "minute")?.value || "00";
  return `${hour}:${minute}`;
}

function formatDateTimeLocalInput(timestamp) {
  const value = Number(timestamp);
  if (!Number.isFinite(value) || value <= 0) return "";
  const localDate = new Date(value - new Date(value).getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function buildShowEventMarkers(capturedEvents = [], liveSessions = []) {
  const events = Array.isArray(capturedEvents)
    ? capturedEvents
    : capturedEvents && typeof capturedEvents === "object"
      ? Object.values(capturedEvents)
      : [];
  const markers = events.reduce((markers, event) => {
    if (event?.manualEntry === true) return markers;
    const combined = `${String(event?.type || "")} ${String(event?.item || "")}`
      .toLocaleLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    if (/menu de gorjetas|menu|gorjeta avulsa|roleta|battleship|objetivo epico|compra de conteudo/.test(combined)) {
      return markers;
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
    if (!showType) return markers;
    const showBoundary = event?.showBoundary === "end" || /\bfim\b/.test(combined)
      ? "end"
      : event?.showBoundary === "start" || /\binicio\b/.test(combined)
        ? "start"
        : "";
    if (!showBoundary && /\b1 min\b/.test(combined)) return markers;
    const timestamp = Number(event?.timestamp ?? event?.time) || 0;
    if (timestamp <= 0) return markers;
    const label = new Date(timestamp).toLocaleTimeString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
    });
    markers.push({
      label,
      timestamp,
      showType,
      showBoundary,
      type: showBoundary === "end"
        ? "Fim do show"
        : showBoundary === "start"
          ? "Início do show"
          : "Show",
      tooltip: showType === "ticket"
        ? `${showBoundary === "end" ? "Fim" : "Início"} do Ticket show`
        : showBoundary === "end"
          ? `Fim do show: ${String(event?.item || event?.type || "Show").trim()}`
          : showBoundary === "start"
            ? `Início do show: ${String(event?.item || event?.type || "Show").trim()}`
            : `Show: ${String(event?.item || event?.type || "Show").trim()}`,
    });
    return markers;
  }, []);
  const ticketBoundaries = markers
    .filter((marker) => marker.showType === "ticket" && marker.showBoundary)
    .sort((left, right) => left.timestamp - right.timestamp);
  if (ticketBoundaries[0]?.showBoundary === "end") {
    const firstEnd = ticketBoundaries[0];
    const hasEarlierTicketStart = ticketBoundaries.some((marker) =>
      marker.showBoundary === "start" && marker.timestamp < firstEnd.timestamp
    );
    if (!hasEarlierTicketStart) {
      const firstSale = events
        .filter((event) => {
          const combined = `${String(event?.type || "")} ${String(event?.item || "")}`
            .toLocaleLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
          const timestamp = Number(event?.timestamp ?? event?.time) || 0;
          return (
            /ingresso ticket|compra de ingresso/.test(combined) ||
            event?.showParticipantType === "ticket"
          ) &&
            timestamp > 0 && timestamp < firstEnd.timestamp;
        })
        .reduce((first, event) => {
          const timestamp = Number(event?.timestamp ?? event?.time) || 0;
          return !first || timestamp < first.timestamp ? { event, timestamp } : first;
        }, null);
      if (firstSale) {
        markers.push({
          label: new Date(firstSale.timestamp).toLocaleTimeString("pt-BR", {
            timeZone: "America/Sao_Paulo",
            hour: "2-digit",
            minute: "2-digit",
          }),
          timestamp: firstSale.timestamp,
          showType: "ticket",
          showBoundary: "start",
          inferredStart: true,
          type: "Início estimado do show",
          tooltip: "Início estimado do Ticket show (marcador de abertura não retido)",
        });
      }
    }
  }

  const openShows = new Map();
  markers
    .filter((marker) => marker.showBoundary)
    .slice()
    .sort((left, right) => left.timestamp - right.timestamp)
    .forEach((marker) => {
      const open = openShows.get(marker.showType) || [];
      if (marker.showBoundary === "start") {
        open.push(marker);
        openShows.set(marker.showType, open);
      } else {
        open.shift();
        openShows.set(marker.showType, open);
      }
    });

  const closedSessions = (Array.isArray(liveSessions) ? liveSessions : [])
    .filter((session) =>
      String(session?.status || "").toUpperCase() === "ENCERRADA" &&
      Number(session?.startedAtTs) > 0 &&
      Number(session?.endedAtTs) > Number(session.startedAtTs),
    );
  openShows.forEach((open, showType) => {
    open.forEach((start) => {
      const endedSession = closedSessions
        .filter((session) =>
          Number(session.startedAtTs) <= start.timestamp &&
          Number(session.endedAtTs) > start.timestamp,
        )
        .sort((left, right) => Number(left.endedAtTs) - Number(right.endedAtTs))[0];
      if (!endedSession) return;

      const timestamp = Number(endedSession.endedAtTs);
      markers.push({
        label: formatShowTimeInput(timestamp),
        timestamp,
        showType,
        showBoundary: "end",
        inferredEnd: true,
        type: "Fim do show",
        tooltip: "Fim da live; encerramento do show não foi capturado",
      });
    });
  });

  return markers;
}

function buildShowParticipantsDetails(
  participants = [],
  participantEntries = [],
  { compact = false } = {},
) {
  const names = Array.isArray(participants) ? participants : [];
  const entries = Array.isArray(participantEntries) ? participantEntries : [];
  if (compact && names.length === 0) return "";
  return `
    <details class="daily-show-participants${compact ? " daily-show-participants--compact" : ""}">
      <summary><span>Ver participantes</span> <span>(${names.length})</span></summary>
      ${names.length
        ? `<ul>${names.map((name) => {
          const entry = entries.find((participant) =>
            String(participant?.name || "").toLocaleLowerCase() === String(name).toLocaleLowerCase()
          );
          const count = Math.max(1, Math.round(Number(entry?.count) || 1));
          return `<li><span>${clean(name)}</span><span class="daily-show-participant-count"><small>Entradas no show:</small> ${count}</span></li>`;
        }).join("")}</ul>`
        : `<p>Nenhum participante registrado</p>`}
    </details>
  `;
}

function buildTicketShowRow(ticketShow, index, compact = false, grouped = false) {
  return `
    <article class="daily-ticket-show${compact ? " daily-ticket-show--compact" : ""}">
      <h4>${grouped
        ? `<span>Show #${index + 1}</span>`
        : `<span>Ticket show</span> <span>#${index + 1}${formatShowDate(ticketShow.dateKey) ? ` · ${formatShowDate(ticketShow.dateKey)}` : ""}</span>`}</h4>
      ${compact
        ? `<span class="daily-ticket-show-summary"><small>Horário:</small> ${formatShowTime(ticketShow.startedAt)}–${formatShowTime(ticketShow.endedAt)} · <small>Ingressos:</small> ${formatShowTokens(ticketShow.ticketsSold)} · <small>Preço:</small> ${clean(buildTicketShowPriceLabel(ticketShow))} · <small>Ganho:</small> ${formatTicketShowEarnings(ticketShow)}</span>`
        : `
          <span><small>${ticketShow.inferredStart ? "Início estimado:" : "Início:"}</small> ${formatShowTime(ticketShow.startedAt)}</span>
          <span><small>Fim:</small> ${formatShowTime(ticketShow.endedAt)}</span>
          <span><small>Ingressos vendidos:</small> ${formatShowTokens(ticketShow.ticketsSold)}</span>
          <span><small>Preço por ingresso:</small> ${clean(buildTicketShowPriceLabel(ticketShow))}</span>
          <span><small>Ganho estimado:</small> ${formatTicketShowEarnings(ticketShow)}</span>
        `}
      ${buildShowParticipantsDetails(ticketShow.participants, ticketShow.participantEntries, { compact })}
    </article>
  `;
}

function buildTicketShowBreakdown(ticketShows = [], compact = false) {
  if (!ticketShows.length) return "";
  return `
    <div class="daily-ticket-show-breakdown">
      <h3>${compact ? "Ticket shows" : "Detalhamento dos Ticket shows"}</h3>
      <div class="daily-ticket-show-grid${compact ? " daily-ticket-show-grid--compact" : ""}">
        ${ticketShows.map((ticketShow, index) => buildTicketShowRow(ticketShow, index, compact)).join("")}
      </div>
    </div>
  `;
}

function buildShowParticipantAssociationForm(show, showName, context) {
  const showType = showName === "Show Privado"
    ? "private"
    : showName === "Show Exclusivo"
      ? "exclusive"
      : "";
  if (!showType || !show?.id || !context?.modelId || !context?.dateKey) return "";

  return `
    <form class="daily-show-association-form" data-show-participant-form
      data-model-id="${escapeAttribute(context.modelId)}"
      data-date-key="${escapeAttribute(context.dateKey)}"
      data-scope="${escapeAttribute(context.scope || "day")}"
      data-session-id="${escapeAttribute(context.sessionId || "")}"
      data-show-id="${escapeAttribute(show.id)}"
      data-show-type="${showType}"
      data-show-started-at="${escapeAttribute(show.startedAt || "")}">
      <label>Associar usuário
        <input type="text" name="username" maxlength="64" autocomplete="off"
          value="${escapeAttribute(show.associatedUser || "")}"
          placeholder="Nome de usuário">
      </label>
      <button type="submit">Salvar</button>
      <span data-show-participant-status aria-live="polite"></span>
    </form>
  `;
}

function buildTimedShowRow(
  show,
  index,
  showName,
  compact = false,
  grouped = false,
  participantAssociationContext = null,
) {
  return `
    <article class="daily-ticket-show${compact ? " daily-ticket-show--compact" : ""}">
      <h4>${grouped
        ? `<span>Show #${index + 1}</span>`
        : `<span>${showName}</span> <span>#${index + 1}${formatShowDate(show.dateKey) ? ` · ${formatShowDate(show.dateKey)}` : ""}</span>`}</h4>
      ${compact
        ? `<span class="daily-ticket-show-summary"><small>Horário:</small> ${formatShowTime(show.startedAt)}–${formatShowTime(show.endedAt)}${show.associatedUser ? ` · <small>Usuário:</small> ${clean(show.associatedUser)}` : ""} · <small>Ganho:</small> ${formatShowTokens(show.earnings)} tk</span>`
        : `
          <span><small>Início:</small> ${formatShowTime(show.startedAt)}</span>
          <span><small>Fim:</small> ${formatShowTime(show.endedAt)}</span>
          <span><small>Ganho estimado:</small> ${formatShowTokens(show.earnings)} tk</span>
        `}
      ${buildShowParticipantsDetails(show.participants, show.participantEntries, { compact })}
      ${buildShowParticipantAssociationForm(show, showName, participantAssociationContext)}
    </article>
  `;
}

function buildGroupShowBreakdown(groupShows = [], compact = false) {
  if (!groupShows.length) return "";
  return `
    <div class="daily-ticket-show-breakdown daily-group-show-breakdown">
      <h3>${compact ? "Shows em Grupo" : "Detalhamento dos Shows em Grupo"}</h3>
      <div class="daily-ticket-show-grid${compact ? " daily-ticket-show-grid--compact" : ""}">
        ${groupShows.map((groupShow, index) =>
          buildTimedShowRow(groupShow, index, "Show em Grupo", compact)
        ).join("")}
      </div>
    </div>
  `;
}

function buildTimedShowBreakdown(
  title,
  showName,
  shows = [],
  compact = false,
  participantAssociationContext = null,
) {
  if (!shows.length) return "";
  const compactTitle = title.replace("Detalhamento dos ", "");
  return `
    <div class="daily-ticket-show-breakdown">
      <h3>${compact ? compactTitle : title}</h3>
      <div class="daily-ticket-show-grid${compact ? " daily-ticket-show-grid--compact" : ""}">
        ${shows.map((show, index) =>
          buildTimedShowRow(show, index, showName, compact, false, participantAssociationContext)
        ).join("")}
      </div>
    </div>
  `;
}

function buildShowDateFolders(shows, renderShow) {
  const groupedByDate = new Map();
  shows.forEach((show, index) => {
    const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(String(show.dateKey || ""))
      ? String(show.dateKey)
      : "";
    if (!groupedByDate.has(dateKey)) groupedByDate.set(dateKey, []);
    groupedByDate.get(dateKey).push({ show, index });
  });

  return [...groupedByDate.entries()]
    .sort(([dateA], [dateB]) => {
      if (!dateA) return 1;
      if (!dateB) return -1;
      return dateB.localeCompare(dateA);
    })
    .map(([dateKey, entries]) => `
      <details class="period-show-date-folder">
        <summary>
          <span>${dateKey ? formatShowDate(dateKey) : "Data não registrada"}</span>
          <small>${entries.length} ${entries.length === 1 ? "show" : "shows"}</small>
        </summary>
        <div class="daily-ticket-show-grid daily-ticket-show-grid--compact">
          ${entries
            .sort((a, b) => (Number(a.show.startedAt) || 0) - (Number(b.show.startedAt) || 0))
            .map(({ show, index }) => renderShow(show, index, true, true))
            .join("")}
        </div>
      </details>
    `)
    .join("");
}

function buildPeriodShowTypeFolder(title, shows, count, earnings, renderShow) {
  if (!shows.length) return "";
  return `
    <details class="period-show-folder">
      <summary>
        <span>${title}</span>
        <small>${count} ${count === 1 ? "show" : "shows"}</small>
        <strong>${earnings}</strong>
      </summary>
      <div class="period-show-folder-content">
        ${buildShowDateFolders(shows, renderShow)}
      </div>
    </details>
  `;
}

function buildPeriodShowFolders(showCounts = {}, showStats = {}) {
  const ticketShows = showStats.ticket?.ticketShows || [];
  const privateShows = showStats.private?.privateShows || [];
  const exclusiveShows = showStats.exclusive?.exclusiveShows || [];
  const groupShows = showStats.group?.groupShows || [];
  return `
    <div class="period-show-folders">
      ${buildPeriodShowTypeFolder(
        "Ticket shows",
        ticketShows,
        Math.max(0, Math.round(Number(showCounts.ticket) || 0)),
        formatTicketShowEarnings(showStats.ticket),
        (show, index, compact, grouped) => buildTicketShowRow(show, index, compact, grouped),
      )}
      ${buildPeriodShowTypeFolder(
        "Shows Privados",
        privateShows,
        Math.max(0, Math.round(Number(showCounts.private) || 0)),
        `${formatShowTokens(showStats.private?.earnings)} tk`,
        (show, index, compact, grouped) => buildTimedShowRow(show, index, "Show Privado", compact, grouped),
      )}
      ${buildPeriodShowTypeFolder(
        "Shows Exclusivos",
        exclusiveShows,
        Math.max(0, Math.round(Number(showCounts.exclusive) || 0)),
        `${formatShowTokens(showStats.exclusive?.earnings)} tk`,
        (show, index, compact, grouped) => buildTimedShowRow(show, index, "Show Exclusivo", compact, grouped),
      )}
      ${buildPeriodShowTypeFolder(
        "Shows em Grupo",
        groupShows,
        Math.max(0, Math.round(Number(showCounts.group) || 0)),
        `${formatShowTokens(showStats.group?.earnings)} tk`,
        (show, index, compact, grouped) => buildTimedShowRow(show, index, "Show em Grupo", compact, grouped),
      )}
    </div>
  `;
}

function buildDailyShowCountsCard(
  showCounts = {},
  showStats = {},
  title = "Shows realizados no dia",
  {
    compact = false,
    groupByDate = false,
    participantAssociationContext = null,
  } = {},
) {
  const counts = [
    ["Ticket show", "ticket"],
    ["Show Privado", "private"],
    ["Show Exclusivo", "exclusive"],
    ["Show em Grupo", "group"],
  ];
  return `
    <section class="report-card report-card--show-counts${compact ? " report-card--show-counts-compact" : ""}${groupByDate ? " report-card--show-counts-period" : ""}">
      <h2>${clean(title)}</h2>
      <div class="daily-show-count-grid">
        ${counts.map(([label, key]) => `
          <div class="daily-show-count daily-show-count--${key}">
            <small>${label}</small>
            <strong>${Math.max(0, Math.round(Number(showCounts[key]) || 0))}</strong>
            <span><small>Ganho estimado:</small> ${key === "ticket"
              ? formatTicketShowEarnings(showStats.ticket)
              : `${formatShowTokens(showStats[key]?.earnings)} tk`}</span>
            ${key === "ticket" ? `<span><small>Ingressos vendidos:</small> ${formatShowTokens(showStats.ticket?.ticketsSold)}</span>` : ""}
          </div>
        `).join("")}
      </div>
      <p class="daily-show-capture-note">As contagens e os valores são estimados e podem variar. Dependendo do momento em que a extensão é iniciada, alguns anúncios, compras ou gorjetas podem não ser capturados ou podem ser lidos em momentos diferentes.</p>
      ${groupByDate
        ? buildPeriodShowFolders(showCounts, showStats)
        : `
          ${buildTicketShowBreakdown(showStats.ticket?.ticketShows, compact)}
          ${buildTimedShowBreakdown(
            "Detalhamento dos Shows Privados",
            "Show Privado",
            showStats.private?.privateShows,
            compact,
            participantAssociationContext,
          )}
          ${buildTimedShowBreakdown(
            "Detalhamento dos Shows Exclusivos",
            "Show Exclusivo",
            showStats.exclusive?.exclusiveShows,
            compact,
            participantAssociationContext,
          )}
          ${buildGroupShowBreakdown(showStats.group?.groupShows, compact)}
        `}
    </section>
  `;
}

function buildManualEarningsForm({
  dayShowStats = {},
  liveShowStats = {},
  manualEntries = [],
  liveAvailable = false,
  defaultScope = "day",
  modelId = "",
  dateKey = "",
} = {}) {
  const showOptions = [
    ["day", "private", dayShowStats.private?.privateShows, "Show privado"],
    ["day", "exclusive", dayShowStats.exclusive?.exclusiveShows, "Show exclusivo"],
    ["live", "private", liveShowStats.private?.privateShows, "Show privado"],
    ["live", "exclusive", liveShowStats.exclusive?.exclusiveShows, "Show exclusivo"],
  ].flatMap(([scope, type, shows, label]) =>
    (shows || []).map((show, index) => {
      const showId = String(show.id || "");
      if (!showId) return "";
      const when = formatShowTime(show.startedAt);
      return `<option value="${escapeAttribute(showId)}" data-show-scope="${scope}" data-show-type="${type}" data-show-start-time="${escapeAttribute(formatShowTimeInput(show.startedAt))}" data-show-end-time="${escapeAttribute(formatShowTimeInput(show.endedAt))}" data-show-earnings="${Math.max(0, Number(show.earnings) || 0)}">${scope === "day" ? "Dia" : "Live"} · ${label} #${index + 1} · ${when}</option>`;
    }),
  ).join("");
  const manualEntryRows = manualEntries.map((entry) => `
    <li>
      <span class="manual-entry-description">${clean(entry.type || "Ganho manual")} · ${Math.max(0, Number(entry.manualAmount) || 0)} tk</span>
      <small>${entry.scope === "live" ? "Live" : "Dia"}${entry.manualShowLabel ? ` · ${clean(entry.manualShowLabel)}` : ""}${entry.user ? ` · ${clean(entry.user)}` : ""}</small>
      ${entry.id && modelId && dateKey
        ? `<button type="button" class="report-delete-manual-entry" data-model-id="${escapeAttribute(modelId)}" data-entry-date="${escapeAttribute(dateKey)}" data-entry-id="${escapeAttribute(entry.id)}" aria-label="Apagar ganho manual: ${clean(entry.type || "Ganho manual")}">Apagar</button>`
        : ""}
    </li>
  `).join("");

  return `
    <section class="report-card report-card--manual-entry">
      <h2>Adicionar ganho manual</h2>
      <form data-manual-entry-form>
        <div class="manual-entry-grid">
          <label>Registrar em
            <select name="scope">
              <option value="day" ${defaultScope === "day" ? "selected" : ""}>Dia selecionado</option>
              <option value="live" ${defaultScope === "live" ? "selected" : ""} ${liveAvailable ? "" : "disabled"}>Live selecionada</option>
            </select>
          </label>
          <label>Tipo de ganho
            <select name="kind">
              <option value="chat_private">Gorjeta no chat privado</option>
              <option value="private_tip">Gorjeta no show privado</option>
              <option value="exclusive_tip">Gorjeta no Show Exclusivo</option>
              <option value="private">Show privado</option>
              <option value="exclusive">Show exclusivo</option>
            </select>
          </label>
          <label>
            <span data-manual-amount-label>Valor em tokens</span>
            <input name="amount" type="number" min="1" step="1" required>
          </label>
          <label>Nick do usuário (opcional)
            <input name="username" type="text" maxlength="64" autocomplete="off">
          </label>
          <label class="manual-entry-show-control" data-manual-show-control hidden>Show relacionado
            <select name="showId">
              <option value="" data-manual-show-placeholder>Criar um novo show manual</option>
              ${showOptions}
            </select>
          </label>
          <div class="manual-entry-show-times" data-manual-show-times hidden>
            <label>Início do show
              <input name="showStartTime" type="time">
            </label>
            <label>Fim do show
              <input name="showEndTime" type="time">
            </label>
          </div>
        </div>
        <div class="manual-entry-actions">
          <button type="submit" data-manual-entry-submit>Adicionar ao relatório</button>
          <span data-manual-entry-status aria-live="polite"></span>
        </div>
      </form>
      ${manualEntries.length
        ? `<div class="manual-entry-history"><h3>Ganhos manuais registrados</h3><ul>${manualEntryRows}</ul></div>`
        : ""}
    </section>
  `;
}

function buildShowsSection(
  showCounts,
  showStats,
  summaryTitle,
  description,
  options = {},
) {
  return buildReportChartGroup(
    "Shows",
    description,
    "events",
    [buildDailyShowCountsCard(showCounts, showStats, summaryTitle, options)],
  );
}

function buildReportHero({
  name,
  eyebrow,
  subtitle,
  badges = [],
}) {
  const safeName = clean(name || "Modelo");
  const badgesHtml = badges
    .filter((badge) => badge?.label)
    .map((badge) =>
      `<span class="report-hero-badge ${clean(badge.className || "")}">${clean(badge.label)}</span>`,
    )
    .join("");

  return `
    <section class="report-hero">
      <div class="report-hero-avatar" aria-hidden="true">
        <svg viewBox="0 0 40 40" focusable="false" style="width:38px;height:38px;fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.6">
          <rect x="5" y="6" width="30" height="23" rx="4"></rect>
          <path d="M12 34h16m-8-5v5M10 23v-5h4v5m4 0v-9h4v9m4 0v-6h4v6"></path>
          <path d="m10 15 6-4 5 2 7-5"></path>
          <circle cx="28" cy="8" r="1.5"></circle>
        </svg>
      </div>
      <div class="report-hero-copy">
        <span class="report-hero-eyebrow">${clean(eyebrow)}</span>
        <h2>${safeName}</h2>
        ${subtitle ? `<p>${clean(subtitle)}</p>` : ""}
      </div>
      ${badgesHtml ? `<div class="report-hero-badges">${badgesHtml}</div>` : ""}
    </section>
  `;
}


export function formatReportDuration(totalSeconds) {
  const total = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function formatCompactReportDuration(totalSeconds) {
  const total = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}m ${seconds}s`;
}

function formatVisitEventList(events, type, includeDate = false) {
  const matchingEvents = (Array.isArray(events) ? events : [])
    .filter((event) =>
      event?.type === type && Number.isFinite(Number(event.timestamp)) && Number(event.timestamp) > 0,
    )
    .sort((a, b) => Number(a.timestamp) - Number(b.timestamp));
  if (!matchingEvents.length) return "";
  const formattedEvents = matchingEvents.map((event, index) => {
    const timestamp = Number(event.timestamp);
    const timeLabel = new Date(timestamp).toLocaleTimeString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
    });
    const dateKey = String(event.dateKey || "");
    const dateLabel = includeDate && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)
      ? `${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)} `
      : "";
    return `<div>${index + 1}. ${dateLabel}${timeLabel}</div>`;
  });
  if (!includeDate) return formattedEvents.join("");

  const dates = Array.from(new Set(matchingEvents
    .map((event) => String(event.dateKey || ""))
    .filter((dateKey) => /^\d{4}-\d{2}-\d{2}$/.test(dateKey))
    .map((dateKey) => `${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)}/${dateKey.slice(0, 4)}`)))
    .reverse();
  const summary = dates.length
    ? `${dates[0]}${dates.length > 1 ? ` (+${dates.length - 1} dia(s))` : ""}`
    : `${matchingEvents.length} registro(s)`;
  return `<details class="report-visit-event-details"><summary>${clean(summary)}</summary>${formattedEvents.join("")}</details>`;
}

function formatTimeBucketRange(label, stepMinutes) {
  const match = String(label || "").match(/^(\d{1,2})(?::(\d{2})|h)$/i);
  if (!match) return String(label || "");

  const hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  if (hour > 23 || minute > 59) return String(label);

  const start = hour * 60 + minute;
  const step = Math.max(1, Number(stepMinutes) || 60);
  const end = Math.min(1439, start + step - 1);
  const formatTime = (minutes) =>
    `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  return `${formatTime(start)}–${formatTime(end)}`;
}

function buildGainTypeChart(eventSummaryTotals, daysWithData = 0) {
  const rows = buildGainTypeRows(eventSummaryTotals);
  if (rows.length === 0) return "";

  const colorByType = {
    "Gorjeta avulsa": ["#22d3ee", "#2563eb"],
    "Compra de Conteúdo": ["#34d399", "#0f766e"],
    Menu: ["#fb923c", "#e11d48"],
    Roleta: ["#f472b6", "#8b5cf6"],
    "Chat privado": ["#38bdf8", "#2563eb"],
    "Gorjeta no show privado": ["#2dd4bf", "#0f766e"],
    "Gorjeta no Show Exclusivo": ["#f472b6", "#9333ea"],
    "Show exclusivo": ["#c084fc", "#7c3aed"],
    "Show privado": ["#a78bfa", "#ec4899"],
    Ticket: ["#facc15", "#f97316"],
    Battleship: ["#34d399", "#0f766e"],
    "Objetivo Épico": ["#60a5fa", "#8b5cf6"],
    Outros: ["#94a3b8", "#475569"],
  };
  const coloredRows = rows.map((row) => {
    const [color, secondaryColor] = colorByType[row.label] || colorByType.Outros;
    return { ...row, color, secondaryColor };
  });
  const eventCount = rows.reduce((sum, row) => sum + row.count, 0);
  const totalTokens = rows.reduce((sum, row) => sum + row.value, 0);
  const eventLabel = eventCount === 1 ? "evento" : "eventos";
  const dayLabel = daysWithData > 0
    ? ` · ${daysWithData} ${daysWithData === 1 ? "dia" : "dias"} com dados`
    : "";

  return buildReportHorizontalChart({
    title: "💎 Ganhos por tipo",
    subtitle: `${eventCount} ${eventLabel} · ${totalTokens} tk${dayLabel}`,
    accentColor: coloredRows[0].color,
    rows: coloredRows.map((row) => ({
      label: `${row.label} (${row.count} ${row.count === 1 ? "evento" : "eventos"})`,
      value: row.value,
      color: row.color,
      secondaryColor: row.secondaryColor,
    })),
  });
}

function formatTopTipLabel(tip, index, dateBr = "") {
  const type = String(tip?.type || "").trim();
  const item = String(tip?.item || "").trim();
  const detail = item &&
    !/^(?:menu|roleta|gorjeta(?: avulsa)?|roulette|wheel|spin)$/i.test(item) &&
    item.toLocaleLowerCase() !== type.toLocaleLowerCase()
      ? item
          .replace(/^(?:menu(?: de gorjetas)?|roleta|roulette|wheel|spin)\s*[:>›»→\-–—]\s*/i, "")
          .trim()
      : "";
  const category = type && /^(?:menu|roleta)$/i.test(type)
    ? type
    : "";
  const parts = [
    `#${index + 1} ${tip?.username || ""}`.trim(),
    category || type,
    detail,
    dateBr,
  ].filter(Boolean);
  return parts.join(" · ");
}

function buildPopularItemsChart(
  title,
  rows = [],
  { accentColor = "#00e5ff", colorStart = "#00e5ff", colorEnd = "#8a2be2" } = {},
) {
  if (!Array.isArray(rows)) rows = [];
  if (!rows.length) return "";
  const totalCount = rows.reduce((sum, row) => sum + row.count, 0);
  return buildReportHorizontalChart({
    title,
    subtitle: `${totalCount} registro(s)`,
    accentColor,
    unit: "x",
    rows: rows.map((row, index) => {
      const [color, secondaryColor] = RANKING_PODIUM_COLORS[index] || [colorStart, colorEnd];
      return {
        label: `#${index + 1} ${row.label} (${row.count}x)`,
        value: row.count,
        color,
        secondaryColor,
      };
    }),
    maxVisibleRows: 10,
  });
}

function buildSafetyTables({
  suspectRows = [],
  behavioralRows = [],
  userClassifications = {},
  leakPresenceHtml = "",
  mutedRows = [],
  mutedLogRows = [],
  moderationLogCount = 0,
  moderationSuccessCount = 0,
  moderationFailureCount = 0,
  moderationPendingCount = 0,
  moderationLogs = [],
  modelId = "",
  enableSuspectRemoval = false,
  enableUserClassificationEdit = false,
  enableMutedRemoval = false,
  enableModerationRemoval = false,
  scope = "no per\u00edodo",
  start = "",
  end = "",
}) {
  const suspectHtml = suspectRows.length
    ? `
      <section class="report-card report-card--suspects">
        <h2>Suspeitas de bots ${scope}</h2>
        <div class="report-table-wrap">
          <table>
            <thead><tr><th>Usu\u00e1rio</th><th>Classifica\u00e7\u00e3o no per\u00edodo</th><th>Sinal mais forte</th><th>Lista manual</th><th style="text-align:right;">Dias</th><th style="text-align:right;">Maior pontua\u00e7\u00e3o di\u00e1ria</th>${enableSuspectRemoval ? "<th>Ação</th>" : ""}</tr></thead>
            <tbody>${suspectRows.slice(0, 20).map((suspect) => `
              <tr>
                <td>${clean(suspect.username)}</td>
                <td>${clean(suspect.periodClassification ||
                  getPeriodBehaviorClassification(suspect.days, suspect.suspicionScore))}</td>
                <td>${clean(suspect.suspicionLevel || "Sinal legado sem detalhes")}
                  ${suspect.dateDetails?.length
                    ? `<details class="report-visit-event-details"><summary>Datas e evidências</summary>${formatBehaviorEvidence(suspect.dateDetails)}</details>`
                    : ""}</td>
                <td>${suspect.manualClassification === "blacklist"
                  ? '<span data-scm-i18n>Blacklist · revisar</span>'
                  : suspect.manualClassification === "whitelist"
                    ? '<span data-scm-i18n>Whitelist · no final</span>'
                    : "—"}</td>
                <td style="text-align:right;">${suspect.days}</td>
                <td style="text-align:right;">${suspect.scoreVersion === 2
                  ? Math.round(Number(suspect.suspicionScore) || 0)
                  : suspect.legacySuspicionScore > 0 ? "Antiga" : "—"}</td>
                ${enableSuspectRemoval ? `<td><button type="button" class="report-dismiss-suspect" data-username="${escapeAttribute(suspect.username)}" title="Dispensar usuário das suspeitas" aria-label="Dispensar ${clean(suspect.username)}">×</button></td>` : ""}
              </tr>
            `).join("")}</tbody>
          </table>
        </div>
      </section>
    `
    : "";
  const classificationOptions = (selected) => `
    <option value="" ${selected === "" ? "selected" : ""}>Sem classificação</option>
    <option value="whitelist" ${selected === "whitelist" ? "selected" : ""}>Whitelist</option>
    <option value="blacklist" ${selected === "blacklist" ? "selected" : ""}>Blacklist</option>
  `;
  const classificationSelect = (username, selected, className = "report-user-classification") => `
    <select class="${className}" data-scm-i18n data-model-id="${escapeAttribute(modelId)}" data-username="${escapeAttribute(username)}" aria-label="Classificação manual do usuário">
      ${classificationOptions(selected)}
    </select>
  `;
  const behavioralHtml = behavioralRows.length
    ? `
      <section class="report-card report-card--behavior">
        <h2>Comportamento atípico — usuários fora das contas cinzas</h2>
        <p><span data-scm-i18n>Este painel mostra sinais comportamentais, separado da presença em dias marcados com vazamento. São indícios para revisão, não prova de gravação ou publicação. A escala atual vai de 0 a 45 e exige combinação de sinais; pontuações antigas não são comparáveis. A recorrência usa dias distintos: 2 = repetido, 3–4 = recorrente, 5 ou mais = recorrência alta.</span> <span data-scm-i18n>Usuários na whitelist permanecem na lista, mas aparecem no final; a blacklist é priorizada para revisão, sem aumentar a pontuação.</span></p>
        <div class="report-table-wrap">
          <table>
            <thead><tr><th>Usuário</th><th>Liga</th><th style="text-align:right;">Tempo</th><th>Sinais</th><th style="text-align:right;">Dias</th><th>Classificação no período</th><th style="text-align:right;">Maior pontuação diária</th>${enableUserClassificationEdit ? "<th>Classificação manual</th>" : ""}</tr></thead>
            <tbody>${behavioralRows.slice(0, 50).map((user) => {
              const classification = getUserClassification(userClassifications, user.username);
              return `
                <tr>
                  <td>${clean(user.username)}</td>
                  <td>${clean(user.league || "—")}</td>
                  <td style="text-align:right;">${Number(user.timeInRoomMinutes) || 0} min</td>
                  <td>${clean(user.suspicionLevel || "Sinal legado sem detalhes")} · ${Number(user.messages) || 0} msgs / ${Number(user.tokens) || 0} tk
                    ${user.dateDetails?.length
                      ? `<details class="report-visit-event-details"><summary>Datas e evidências (${user.dateDetails.length})</summary>${formatBehaviorEvidence(user.dateDetails)}</details>`
                      : ""}</td>
                  <td style="text-align:right;">${Number(user.days) || 1}</td>
                  <td>${clean(user.periodClassification ||
                    getPeriodBehaviorClassification(user.days, user.suspicionScore))}</td>
                  <td style="text-align:right;">${user.scoreVersion === 2
                    ? Math.round(Number(user.suspicionScore) || 0)
                    : user.legacySuspicionScore > 0 ? "Antiga" : "—"}</td>
                  ${enableUserClassificationEdit
                    ? `<td>${classificationSelect(user.username, classification)}${classification === "blacklist"
                    ? "<small data-scm-i18n>Revisão manual; pontuação automática inalterada.</small>"
                    : ""}</td>`
                    : ""}
                </tr>
              `;
            }).join("")}</tbody>
          </table>
        </div>
      </section>
    `
    : "";
  const classificationEntries = getUserClassificationEntries(userClassifications);
  const classificationHtml = enableUserClassificationEdit || classificationEntries.length
    ? `
      <section class="report-card report-card--classifications">
        <h2>Classificações manuais</h2>
        <p><strong>Whitelist e blacklist</strong></p>
        <p>Marcações manuais para organização e revisão; não indicam nem comprovam gravação.</p>
        ${enableUserClassificationEdit ? `
          <form data-user-classification-form data-model-id="${escapeAttribute(modelId)}" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
            <input name="username" type="text" required maxlength="100" placeholder="Nick do usuário" aria-label="Nick do usuário">
            <select name="classification" aria-label="Lista de classificação">
              <option value="whitelist">Whitelist</option>
              <option value="blacklist">Blacklist</option>
            </select>
            <button type="submit">Adicionar</button>
          </form>
          <p data-user-classification-status role="status" aria-live="polite"></p>
        ` : ""}
        ${classificationEntries.length ? `
          <div class="report-table-wrap">
            <table>
              <thead><tr><th>Usuário</th><th>Lista</th>${enableUserClassificationEdit ? "<th>Ação</th>" : ""}</tr></thead>
              <tbody>${classificationEntries.slice(0, 100).map(({ username, classification }) => `
                <tr>
                  <td>${clean(username)}</td>
                  <td>${enableUserClassificationEdit
                    ? classificationSelect(username, classification, "report-user-classification")
                    : classification === "whitelist" ? "Whitelist" : "Blacklist"}</td>
                  ${enableUserClassificationEdit ? "<td>Selecione “Sem classificação” para remover.</td>" : ""}
                </tr>
              `).join("")}</tbody>
            </table>
          </div>
          ${classificationEntries.length > 100 ? "<p>Exibindo os primeiros 100 usuários classificados.</p>" : ""}
        ` : "<p>Nenhum usuário classificado ainda.</p>"}
      </section>
    `
    : "";
  const mutedHistoryRows = mutedLogRows
    .slice()
    .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
  const visibleMutedHistoryRows = mutedHistoryRows.slice(0, 200);
  const moderationLogsByUser = new Map();
  moderationLogs.forEach((log) => {
    const username = String(log.user || "").trim();
    const normalized = username.toLocaleLowerCase();
    if (!normalized) return;
    const userLogs = moderationLogsByUser.get(normalized) || [];
    userLogs.push(log);
    moderationLogsByUser.set(normalized, userLogs);
  });
  const mutedHistoryByUser = new Map();
  visibleMutedHistoryRows.forEach((muted) => {
    const username = String(muted.username || "").trim();
    const normalized = username.toLocaleLowerCase();
    if (!normalized) return;
    const userHistory = mutedHistoryByUser.get(normalized) || [];
    userHistory.push(muted);
    mutedHistoryByUser.set(normalized, userHistory);
  });
  const displayedMutedRows = mutedRows.slice(0, 20).map((muted) => ({
    ...muted,
    hasMutedRecord: true,
  }));
  const displayedMutedUsers = new Set(
    displayedMutedRows.map((muted) => String(muted.username || "").trim().toLocaleLowerCase()),
  );
  visibleMutedHistoryRows.forEach((muted) => {
    const username = String(muted.username || "").trim();
    const normalized = username.toLocaleLowerCase();
    if (!normalized || displayedMutedUsers.has(normalized)) return;
    displayedMutedUsers.add(normalized);
    displayedMutedRows.push({
      username,
      mutedBy: muted.mutedBy || "",
      dateKey: muted.dateKey || "",
      timestamp: Number(muted.timestamp) || 0,
      lastMessage: muted.lastMessage || "",
      hasMutedRecord: true,
    });
  });
  moderationLogs.forEach((log) => {
    const username = String(log.user || "").trim();
    const normalized = username.toLocaleLowerCase();
    if (!normalized || displayedMutedUsers.has(normalized)) return;
    displayedMutedUsers.add(normalized);
    displayedMutedRows.push({
      username,
      mutedBy: "",
      dateKey: String(log.dateKey || ""),
      timestamp: Number(log.timestamp) || 0,
      lastMessage: String(log.message || ""),
      hasMutedRecord: false,
    });
  });
  const buildMutedMessageDetails = (muted) => {
    const normalized = String(muted.username || "").trim().toLocaleLowerCase();
    const userHistory = mutedHistoryByUser.get(normalized) || [];
    const userModerationLogs = moderationLogsByUser.get(normalized) || [];
    const messages = userHistory.map((entry) => ({
      dateKey: entry.dateKey || "",
      timestamp: Number(entry.timestamp) || 0,
      time: entry.time || "",
      mutedBy: entry.mutedBy || muted.mutedBy || "",
      message: entry.lastMessage ||
        (Array.isArray(entry.recentMessages) ? entry.recentMessages.join(" · ") : "") ||
        "—",
      moderationLog: null,
    }));
    userModerationLogs.forEach((log) => {
      const logMessage = String(log.message || "").replace(/\s+/g, " ").trim().toLocaleLowerCase();
      const logDateKey = String(log.dateKey || "");
      const duplicate = messages.find((entry) =>
        !entry.moderationLog &&
        entry.dateKey === logDateKey &&
        entry.message.replace(/\s+/g, " ").trim().toLocaleLowerCase() === logMessage,
      );
      if (duplicate) {
        duplicate.moderationLog = log;
      } else {
        messages.push({
          dateKey: logDateKey,
          timestamp: Number(log.timestamp) || 0,
          time: String(log.time || ""),
          mutedBy: "",
          message: String(log.message || log.detail || "—"),
          moderationLog: log,
        });
      }
    });
    if (!userHistory.length && !userModerationLogs.length) {
      (Array.isArray(muted.recentMessages) ? muted.recentMessages : [])
        .map((message) => String(message || "").trim())
        .filter(Boolean)
        .slice(0, 2)
        .forEach((message) => messages.push({
          dateKey: muted.dateKey || "",
          timestamp: Number(muted.timestamp) || 0,
          time: String(muted.time || ""),
          mutedBy: muted.mutedBy || "",
          message,
          moderationLog: null,
        }));
    }
    if (!messages.length && muted.lastMessage) {
      messages.push({
        dateKey: muted.dateKey || "",
        timestamp: Number(muted.timestamp) || 0,
        time: String(muted.time || ""),
        mutedBy: muted.mutedBy || "",
        message: String(muted.lastMessage),
        moderationLog: null,
      });
    }
    messages.sort((a, b) => b.timestamp - a.timestamp);
    if (!messages.length) return "—";
    return `
      <details class="muted-user-messages">
        <summary>Ver registros (${messages.length})</summary>
        <div class="muted-user-message-list">
          ${messages.map((entry) => {
            const log = entry.moderationLog;
            const autoConfirmed = String(log?.status || "").toUpperCase() === "SUCESSO" &&
              /silenciamento confirmado pelo stripchat/i.test(String(log?.detail || ""));
            const status = log
              ? `${clean(log.status || "Registro")} · ${autoConfirmed ? "Silenciado automaticamente" : clean(log.detail || "Ação registrada")}`
              : "";
            const time = entry.timestamp
              ? new Date(entry.timestamp).toLocaleTimeString("pt-BR", {
                timeZone: "America/Sao_Paulo",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })
              : String(entry.time || "");
            const deleteButton = enableModerationRemoval && log?.id && /^\d{4}-\d{2}-\d{2}$/.test(entry.dateKey)
              ? `<button type="button" class="report-delete-moderation-log" data-model-id="${escapeAttribute(modelId)}" data-entry-date="${escapeAttribute(entry.dateKey)}" data-log-id="${escapeAttribute(log.id)}" data-log-user="${escapeAttribute(log.user || "")}" title="Apagar registro de moderação" aria-label="Apagar registro de ${escapeAttribute(log.user || "usuário")}">×</button>`
              : "";
            return `
              <div class="muted-user-message">
                <small>${entry.dateKey
                  ? `${entry.dateKey.slice(8, 10)}/${entry.dateKey.slice(5, 7)}/${entry.dateKey.slice(0, 4)}`
                  : "Data indispon\u00edvel"}${time ? ` · ${clean(time)}` : ""}${entry.mutedBy ? ` · Por: ${clean(entry.mutedBy)}` : ""}</small>
                ${status ? `<small>${status}</small>` : ""}
                <span>${clean(entry.message)} ${deleteButton}</span>
              </div>
            `;
          }).join("")}
        </div>
      </details>
    `;
  };
  const getMuteOrigin = (muted) => {
    const normalized = String(muted.username || "").trim().toLocaleLowerCase();
    const logs = moderationLogsByUser.get(normalized) || [];
    if (logs.some((log) =>
      String(log.status || "").toUpperCase() === "SUCESSO" &&
      /silenciamento confirmado pelo stripchat/i.test(String(log.detail || "")),
    )) return "Silenciado automaticamente";
    if (logs.some((log) =>
      String(log.status || "").toUpperCase() === "SUCESSO" &&
      /j\u00e1 aparecia como silenciado/i.test(String(log.detail || "")),
    )) return "Já estava silenciado";
    if (logs.some((log) => String(log.status || "").toUpperCase() === "FALHA")) {
      return "Tentativa não confirmada";
    }
    if (logs.some((log) => String(log.status || "").toUpperCase() === "PENDENTE")) {
      return "Pendente";
    }
    if (logs.length) return "Ação registrada";
    return "Manual";
  };
  const mutedHistoryLimitNote = mutedHistoryRows.length > visibleMutedHistoryRows.length
    ? `<p>Mostrando as 200 mensagens mais recentes de ${mutedHistoryRows.length} registros.</p>`
    : "";
  const mutedRowsHtml = displayedMutedRows.length
    ? `
      <div class="report-table-wrap">
        <table>
          <thead><tr><th>Usu\u00e1rio</th><th>Por</th><th>Data da \u00faltima mensagem</th><th>Silenciamento</th><th>Registros</th>${enableMutedRemoval ? "<th>A\u00e7\u00e3o</th>" : ""}</tr></thead>
          <tbody>${displayedMutedRows.map((muted) => `
            <tr>
              <td>${clean(muted.username)}</td>
              <td>${clean(muted.mutedBy || "—")}</td>
              <td>${muted.dateKey
                ? `${muted.dateKey.slice(8, 10)}/${muted.dateKey.slice(5, 7)}/${muted.dateKey.slice(0, 4)}`
                : "—"}</td>
              <td>${clean(getMuteOrigin(muted))}</td>
              <td>${buildMutedMessageDetails(muted)}</td>
              ${enableMutedRemoval && muted.hasMutedRecord
                ? `<td><button type="button" class="report-delete-muted-user" data-model-id="${escapeAttribute(modelId)}" data-username="${escapeAttribute(muted.username)}" data-start-date="${escapeAttribute(start)}" data-end-date="${escapeAttribute(end)}" title="Apagar registros deste usuário no período" aria-label="Apagar registros de ${escapeAttribute(muted.username)} neste período">×</button></td>`
                : enableMutedRemoval ? "<td>—</td>" : ""}
            </tr>
          `).join("")}</tbody>
        </table>
      </div>
    `
    : "";
  const moderationSummary = moderationLogCount > 0 || moderationLogs.length > 0
    ? `<p>Modera\u00e7\u00e3o autom\u00e1tica: ${moderationLogCount} tentativa(s), ${moderationSuccessCount} confirmada(s), ${moderationFailureCount} falha(s) e ${moderationPendingCount} pendente(s).</p>`
    : "";
  const moderationDeleteNote = enableModerationRemoval && moderationLogs.length
    ? '<p class="timeline-delete-status" role="status" aria-live="polite"></p><small>Apagar um registro remove apenas o detalhe; os totais agregados permanecem iguais.</small>'
    : "";
  const mutedHtml = displayedMutedRows.length || moderationLogCount > 0 || moderationLogs.length > 0
    ? `
      <section class="report-card report-card--moderation">
        <h2>Silenciamentos e moderação</h2>
        <p>Usuários silenciados, origem da ação e registros relacionados.</p>
        ${moderationSummary}
        ${mutedHistoryLimitNote}
        ${mutedRowsHtml}
        ${enableMutedRemoval && mutedRows.length ? '<p class="muted-delete-status" role="status" aria-live="polite"></p>' : ""}
        ${moderationDeleteNote}
      </section>
    `
    : "";
  return `${suspectHtml}${behavioralHtml}${leakPresenceHtml}${classificationHtml}${mutedHtml}`;
}

export function buildDailyAdditionalMetricsHtml(
  report,
  daily = {},
  showAudienceStats = true,
  enableSuspectRemoval = false,
  activityRankings = {},
  leadingChart = "",
  {
    showSafetyTables = true,
    enableUserClassificationEdit = false,
    topDonorsTable = "",
  } = {},
) {
  const showMenuRanking = activityRankings.menu ?? true;
  const showRouletteRanking = activityRankings.roulette ?? true;
  const showTipRanking = activityRankings.tips ?? true;
  const menuChart = showMenuRanking
    ? buildPopularItemsChart("Op\u00e7\u00f5es mais pedidas do menu", report.menuOptionRows, {
      accentColor: "#fb7185",
      colorStart: "#fb7185",
      colorEnd: "#e11d48",
    })
    : "";
  const rouletteChart = showRouletteRanking
    ? buildPopularItemsChart("Resultados mais frequentes na roleta", report.rouletteOutcomeRows, {
      accentColor: "#38bdf8",
      colorStart: "#38bdf8",
      colorEnd: "#4f46e5",
    })
    : "";
  const topTipRows = report.topTipRows?.length
    ? report.topTipRows
    : report.largestTip
      ? [report.largestTip]
      : [];
  const topTipsChart = showTipRanking && topTipRows.length ? buildReportHorizontalChart({
    title: "Maiores gorjetas individuais",
    subtitle: "Top 10 do dia",
    accentColor: "#fbbf24",
    rows: topTipRows.map((tip, index) => {
      const [color, secondaryColor] = RANKING_PODIUM_COLORS[index] || ["#fbbf24", "#f97316"];
      return {
        label: formatTopTipLabel(tip, index),
        value: tip.tokens,
        color,
        secondaryColor,
      };
    }),
  }) : "";
  const suspectRows = (Array.isArray(report.suspectBots) ? report.suspectBots : []).map((suspect) => ({
    ...suspect,
    days: 1,
  }));
  const behavioralRows = Array.isArray(report.behavioralAlerts)
    ? report.behavioralAlerts.map((alert) => ({ ...alert, days: 1 }))
    : [];
  const mutedRows = (Array.isArray(report.mutedUsers) ? report.mutedUsers : []).map((muted) => ({
    ...muted,
    days: 1,
  }));
  const logs = Array.isArray(report.moderationLogs) ? report.moderationLogs : [];
  const moderationStats = report.moderationStats && typeof report.moderationStats === "object"
    ? report.moderationStats
    : null;
  const moderationLogCount = moderationStats
    ? Number(moderationStats.attempts) || 0
    : logs.length;
  const successCount = moderationStats
    ? Number(moderationStats.successes) || 0
    : logs.filter((log) => String(log.status || "").toUpperCase() === "SUCESSO").length;
  const failureCount = moderationStats
    ? Number(moderationStats.failures) || 0
    : logs.filter((log) => String(log.status || "").toUpperCase() === "FALHA").length;
  const safetyTables = showSafetyTables
    ? buildSafetyTables({
      suspectRows,
      behavioralRows,
      userClassifications: report.userClassifications,
      modelId: report.modelId,
      enableUserClassificationEdit,
      mutedRows,
      moderationLogs: logs,
      moderationLogCount,
      moderationSuccessCount: successCount,
      moderationFailureCount: failureCount,
      moderationPendingCount: moderationStats
        ? Number(moderationStats.pending) || 0
        : logs.filter((log) => String(log.status || "").toUpperCase() === "PENDENTE").length,
      enableSuspectRemoval,
      scope: "no dia",
    })
    : "";
  const audience = daily.audienceStats || {};
  const audienceStats = showAudienceStats &&
    (Number(audience.newUsers) || 0) + (Number(audience.returningUsers) || 0) > 0
    ? `
      <section class="report-card">
        <h2>Audi\u00eancia e doadores</h2>
          <p>Novos: ${Number(audience.newUsers) || 0} (${Number(audience.newTippers) || 0} doadores) \u00b7
          Recorrentes: ${Number(audience.returningUsers) || 0} (${Number(audience.returningTippers) || 0} doadores)</p>
      </section>
    `
    : "";
  const leagueChartHtml = buildReportChartGroup(
    "Engajamento por liga",
    "Distribuição de usuários por nível de atividade.",
    "audience",
    [leadingChart],
  );
  const activityRankingsHtml = buildReportChartGroup(
    "Gorjetas e eventos",
    "Principais doadores e itens mais frequentes entre gorjetas, menu e roleta.",
    "events",
    [
      showTipRanking ? topTipsChart : "",
      showRouletteRanking ? rouletteChart : "",
      showMenuRanking ? menuChart : "",
      topDonorsTable,
    ],
  );
  const safetySection = buildReportChartGroup(
    "Segurança",
    "Indicadores, usuários para revisar, incidentes, listas e moderação.",
    "moderation",
    [safetyTables],
  );
  return `${leagueChartHtml}${activityRankingsHtml}${audienceStats}${safetySection}`;
}

function buildSessionComparisonTable(sessionA, sessionB, dateBr, timeStepMin = 60) {
  if (!sessionA || !sessionB || sessionA.sessionId === sessionB.sessionId) return "";

  const tokensA = Math.round(Number(sessionA.tokens) || 0);
  const tokensB = Math.round(Number(sessionB.tokens) || 0);
  const durationA = Math.max(0, Number(sessionA.durationSeconds) || 0);
  const durationB = Math.max(0, Number(sessionB.durationSeconds) || 0);
  const paceA = durationA > 0 ? Math.round((tokensA / durationA) * 3600) : 0;
  const paceB = durationB > 0 ? Math.round((tokensB / durationB) * 3600) : 0;
  const tokenDelta = tokensA - tokensB;
  const sessionBarsA = buildTimeBucketBars(sessionA.minuteRows || [], timeStepMin);
  const sessionBarsB = buildTimeBucketBars(sessionB.minuteRows || [], timeStepMin);
  const bestSessionBar = sessionBarsA
    .filter((bar) => Number(bar.value) > 0)
    .reduce((best, bar) => !best || bar.value > best.value ? bar : best, null);
  const comparisonBar = bestSessionBar
    ? sessionBarsB.find((bar) => bar.label === bestSessionBar.label)
    : null;
  const insightMetrics = [
    { label: "Ganhos em tokens", current: tokensA, previous: tokensB, unit: "tk" },
    { label: "Ritmo de ganhos", current: paceA, previous: paceB, unit: "tk/h" },
    {
      label: "Média de espectadores",
      current: Number(sessionA.avgViewers) || 0,
      previous: Number(sessionB.avgViewers) || 0,
      unit: "espectadores",
    },
    {
      label: "Pico de espectadores",
      current: Number(sessionA.peakViewers) || 0,
      previous: Number(sessionB.peakViewers) || 0,
      unit: "espectadores",
    },
  ];
  if (bestSessionBar && comparisonBar) {
    insightMetrics.push({
      label: `Ganhos no melhor horário (${bestSessionBar.label})`,
      current: Number(bestSessionBar.value) || 0,
      previous: Number(comparisonBar.value) || 0,
      unit: "tk",
    });
  }

  return `
    <section class="report-card">
      <h2>Comparação entre lives · ${clean(dateBr)}</h2>
      <div class="report-table-wrap">
        <table>
          <thead><tr><th>Métrica</th><th>Live A · ${clean(sessionA.startedAt || "--:--")}</th><th>Live B · ${clean(sessionB.startedAt || "--:--")}</th></tr></thead>
          <tbody>
            <tr><td>Tokens</td><td>${tokensA} tk</td><td>${tokensB} tk</td></tr>
            <tr><td>Ritmo</td><td>${paceA} tk/h</td><td>${paceB} tk/h</td></tr>
            <tr><td>Duração</td><td>${formatReportDuration(durationA)}</td><td>${formatReportDuration(durationB)}</td></tr>
            <tr><td>Pico de espectadores</td><td>${Number(sessionA.peakViewers) || 0}</td><td>${Number(sessionB.peakViewers) || 0}</td></tr>
            <tr><td>Média de espectadores</td><td>${Number(sessionA.avgViewers) || 0}</td><td>${Number(sessionB.avgViewers) || 0}</td></tr>
          </tbody>
        </table>
      </div>
      <p class="comparison-delta">Live A ${tokenDelta >= 0 ? "+" : ""}${tokenDelta} tk em relação à Live B</p>
    </section>
    ${buildComparisonInsights(insightMetrics, "Insights da comparação entre lives")}
  `;
}

function buildComparisonInsights(metrics, title) {
  const cards = metrics
    .filter((metric) => Number.isFinite(Number(metric.current)) && Number.isFinite(Number(metric.previous)))
    .map((metric) => {
      const current = Math.round(Number(metric.current));
      const previous = Math.round(Number(metric.previous));
      const delta = current - previous;
      const trend = delta > 0 ? "up" : delta < 0 ? "down" : "same";
      const percent = previous !== 0
        ? `${delta > 0 ? "+" : ""}${Math.round((delta / Math.abs(previous)) * 100)}%`
        : current === 0
          ? "Sem variação"
          : "Sem base anterior";
      const deltaValue = `${delta > 0 ? "+" : ""}${delta} ${metric.unit}`;
      return `
        <div class="comparison-insight comparison-insight--${trend}">
          <small>${clean(metric.label)}</small>
          <strong>${percent}</strong>
          <span>${deltaValue} · ${current} vs. ${previous} ${clean(metric.unit)}</span>
        </div>
      `;
    })
    .join("");
  if (!cards) return "";
  return `
    <section class="report-card comparison-insights">
      <h2>${clean(title)}</h2>
      <p class="comparison-insights-note">Variação baseada nos tokens registrados; não representa receita monetária.</p>
      <div class="comparison-insights-grid">${cards}</div>
    </section>
  `;
}

function getPercentDifference(current, baseline) {
  const value = Number(current);
  const reference = Number(baseline);
  if (!Number.isFinite(value) || !Number.isFinite(reference) || reference <= 0) return null;
  return Math.round(((value - reference) / reference) * 100);
}

function getConversionRate(tippers, users) {
  const totalUsers = Math.max(0, Number(users) || 0);
  return totalUsers > 0
    ? Math.round((Math.max(0, Number(tippers) || 0) / totalUsers) * 100)
    : null;
}

function formatConversionRate(tippers, users) {
  const rate = getConversionRate(tippers, users);
  return rate === null ? "—" : `${rate}%`;
}

function getOptionalReportNumber(value) {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function buildReportInsights(title, insights) {
  const items = insights.filter(Boolean);
  if (items.length === 0) return "";
  return `
    <section class="report-card report-insights">
      <h2>${clean(title)}</h2>
      <div class="report-insight-list">
        ${items.map((insight) => `<p class="report-insight">${clean(insight)}</p>`).join("")}
      </div>
    </section>
  `;
}

export function buildSessionReportHtml({
  dateBr,
  dateKey = "",
  modelId = "",
  modelName = "",
  session,
  userClassifications = {},
  enableUserClassificationEdit = false,
  dayShowStats = {},
  comparisonSession = null,
  timeBars = [],
  audiencePoints = [],
  timeStepMin = 60,
}) {
  if (!session) return buildReportEmptyState("Não há lives registradas para esta data.");

  const tokens = Math.round(Number(session.tokens) || 0);
  const sessionShowData = { capturedEvents: session.capturedEvents };
  const sessionShowStats = buildDailyShowStats(sessionShowData);
  const sessionShowCounts = buildDailyShowCounts(sessionShowData);
  const sessionManualTokens = getManualEntryTotal(session.capturedEvents);
  const sessionEventMarkers = buildShowEventMarkers(session.capturedEvents, [session]);
  const durationSeconds = Math.max(0, Number(session.durationSeconds) || 0);
  const tokensPerHour = durationSeconds > 0
    ? Math.round((tokens / durationSeconds) * 3600)
    : 0;
  const bestInterval = timeBars
    .filter((bar) => Number(bar.value) > 0)
    .reduce((best, bar) => !best || bar.value > best.value ? bar : best, null);
  const sessionGainTypes = buildGainTypeRows(session.eventSummaryTotals);
  const sessionClassifiedTokens = sessionGainTypes.reduce((sum, row) => sum + row.value, 0);
  const leadingGainType = sessionGainTypes[0];
  const peakViewers = Math.max(0, Number(session.peakViewers) || 0);
  const avgViewers = Math.max(0, Number(session.avgViewers) || 0);
  const audiencePeakRatio = peakViewers > 0
    ? Math.round((avgViewers / peakViewers) * 100)
    : null;
  const sessionInsights = buildReportInsights("Insights da live", [
    bestInterval && tokens > 0 && bestInterval.value <= tokens
      ? `${bestInterval.label} foi o intervalo mais forte, com ${Math.round(bestInterval.value)} tk (${Math.round((bestInterval.value / tokens) * 100)}% dos tokens da live).`
      : "",
    leadingGainType && sessionClassifiedTokens > 0
      ? `${leadingGainType.label} liderou os ganhos classificados, com ${Math.round((leadingGainType.value / sessionClassifiedTokens) * 100)}% do total categorizado.`
      : "",
    audiencePeakRatio !== null && avgViewers <= peakViewers
      ? `A média de ${avgViewers} espectadores equivaleu a ${audiencePeakRatio}% do pico de ${peakViewers}.`
      : "",
  ]);
  const intervalLabel = timeStepMin === 60 ? "1h" : `${timeStepMin} min`;
  const sessionHero = buildReportHero({
    name: modelName || session.modelName || "Modelo",
    eyebrow: "Resumo da live",
    subtitle: `${clean(dateBr)} · ${clean(session.startedAt || "--:--")} → ${clean(session.endedAt || "ativa")}`,
    badges: [
      { label: clean(session.status || "Live registrada"), className: "report-hero-badge--status" },
      { label: `${tokens} tk`, className: "report-hero-badge--tokens" },
      { label: `${tokensPerHour} tk/h`, className: "report-hero-badge--pace" },
    ],
  });

  return `
    ${sessionHero}
    ${buildSummaryStrip([
      { label: "Tokens", value: `${tokens} tk`, tone: "cyan", icon: "tokens" },
      { label: "Duração", value: formatReportDuration(durationSeconds), tone: "purple", icon: "duration" },
      { label: "Tokens/hora", value: `${tokensPerHour} tk/h`, tone: "orange", icon: "pace" },
      { label: "Público", value: `${peakViewers} / ${avgViewers}`, note: "pico / média", tone: "pink", icon: "audience" },
    ])}
    <div class="combined-report-chart">
      ${buildCombinedAudienceEarningsChart({
        title: "Público e ganhos da live · Ganhos por intervalo da live",
        subtitle: `${clean(session.startedAt || "--:--")} · blocos de ${intervalLabel}`,
        peakViewers: session.peakViewers,
        audiencePoints: audiencePoints.map((point) => ({
          label: point.label,
          value: point.viewers,
          tooltip: point.tooltip,
        })),
        earningsBars: timeBars,
        eventMarkers: sessionEventMarkers,
        timeStepMin,
      })}
    </div>
    ${sessionManualTokens > 0
      ? `<p class="manual-chart-note">${Math.round(sessionManualTokens)} tk registrados manualmente não são distribuídos nos intervalos do gráfico.</p>`
      : ""}
    ${buildReportFlowCharts(
      timeBars,
      timeStepMin,
      `${dateBr} · ${session.startedAt || "--:--"}–${session.endedAt || "ativa"}`,
      audiencePoints,
      session.peakViewers,
    )}
    ${buildManualEarningsForm({
      dayShowStats,
      liveShowStats: sessionShowStats,
      manualEntries: getManualEntryEvents(session.capturedEvents),
      liveAvailable: Boolean(session.sessionId),
      defaultScope: "live",
      modelId,
      dateKey,
    })}
    ${buildShowsSection(
      sessionShowCounts,
      sessionShowStats,
      "Shows registrados nesta live",
      "Quantidade, ganhos estimados e participantes dos shows desta live.",
      {
        participantAssociationContext: {
          modelId,
          dateKey,
          scope: "live",
          sessionId: session.sessionId,
        },
      },
    )}
    ${sessionInsights}
    ${buildSessionComparisonTable(session, comparisonSession, dateBr, timeStepMin)}
    <div class="chart-grid">
      ${buildGainTypeChart(session.eventSummaryTotals)}
    </div>
    ${buildReportChartGroup(
      "Segurança",
      "Indicadores, usuários para revisar, incidentes, listas e moderação.",
      "moderation",
      [buildSafetyTables({
        modelId,
        userClassifications,
        enableUserClassificationEdit,
      })],
    )}
  `;
}

export function buildPeriodAdditionalMetricsHtml(
  summary,
  enableSuspectRemoval = false,
  showMenuRanking = true,
  showRouletteRanking = true,
  leadingChart = "",
  enableModerationRemoval = false,
  enableMutedRemoval = false,
  enableUserClassificationEdit = false,
) {
  const groupedTimeLabel = summary.isWeekly ? "por semana" : summary.isMonthly ? "por mês" : "por dia";
  const menuChart = showMenuRanking
    ? buildPopularItemsChart("Op\u00e7\u00f5es mais pedidas do menu", summary.menuOptionRows, {
      accentColor: "#fb7185",
      colorStart: "#fb7185",
      colorEnd: "#e11d48",
    })
    : "";
  const rouletteChart = showRouletteRanking
    ? buildPopularItemsChart("Resultados mais frequentes na roleta", summary.rouletteOutcomeRows, {
      accentColor: "#38bdf8",
      colorStart: "#38bdf8",
      colorEnd: "#4f46e5",
    })
    : "";
  const suspectRows = Array.isArray(summary.suspectRows) ? summary.suspectRows : [];
  const mutedRows = Array.isArray(summary.mutedRows) ? summary.mutedRows : [];
  const safetyCharts = `
    ${buildInteractiveBarsSvg({
      title: `Suspeitas de bots ${groupedTimeLabel}`,
      subtitle: "Usu\u00e1rios distintos registrados em cada intervalo",
      bars: summary.suspectBars || [],
      showCumulative: false,
      variant: "amber",
    })}
    ${buildInteractiveBarsSvg({
      title: `Comportamento at\u00edpico ${groupedTimeLabel}`,
      subtitle: "Usu\u00e1rios fora das contas cinzas registrados em cada intervalo",
      bars: summary.behavioralBars || [],
      showCumulative: false,
      variant: "rose",
    })}
    ${buildInteractiveBarsSvg({
      title: `Silenciados ${groupedTimeLabel}`,
      subtitle: "Usu\u00e1rios distintos registrados em cada intervalo",
      bars: summary.mutedBars || [],
      showCumulative: false,
      variant: "rose",
    })}
  `;
  const safetyTables = buildSafetyTables({
    ...summary,
    behavioralRows: summary.behavioralRows || [],
    userClassifications: summary.userClassifications,
    leakPresenceHtml: (
      Array.isArray(summary.leakFlaggedDays) && summary.leakFlaggedDays.length
    ) || summary.leakSiteOptions?.length
      ? buildLeakPresencePeriodHtml(summary)
      : "",
    modelId: summary.modelId,
    enableUserClassificationEdit,
    enableSuspectRemoval,
    enableMutedRemoval,
    enableModerationRemoval,
  });
  return `
    ${buildReportChartGroup(
      "Ligas e comunidade",
      "Distribuição de usuários por nível de atividade.",
      "audience",
      [leadingChart],
    )}
    ${buildReportChartGroup(
      "Eventos e rankings",
      "Itens mais frequentes do menu e da roleta.",
      "events",
      [rouletteChart, menuChart],
    )}
    ${buildReportChartGroup(
      "Segurança",
      "Indicadores, usuários para revisar, incidentes, listas e moderação.",
      "moderation",
      [safetyCharts, safetyTables],
    )}
  `;
}

function buildLeakDayCard(report, daily) {
  const modelId = escapeAttribute(report?.modelId || "");
  const dateKey = escapeAttribute(report?.dateKey || "");
  const flagged = daily?.leakFlagged === true;
  const leakNote = String(daily?.leakNote || "").slice(0, 2000);
  const leakPublishedAt = Number(daily?.leakPublishedAt) || 0;
  const snapshotStatus = ["complete", "partial"].includes(daily?.presenceSnapshotStatus)
    ? daily.presenceSnapshotStatus
    : Array.isArray(daily?.presentUsersSnapshot) || Array.isArray(daily?.topUsersSnapshot)
      ? "unknown"
      : "missing";
  const snapshotStatusLabel = {
    complete: "sem limite/ocultos registrados no momento da coleta",
    partial: "coleta parcial (há usuários ocultos ou não capturados)",
    unknown: "cobertura não verificada",
    missing: "sem snapshot",
  }[snapshotStatus];
  const leakSites = getLeakSites(daily);
  const classifications = report?.userClassifications || {};
  const presentUsers = Array.isArray(daily?.presentUsersSnapshot)
    ? daily.presentUsersSnapshot
    : Array.isArray(daily?.topUsersSnapshot)
      ? daily.topUsersSnapshot
      : [];
  const behavioralAlerts = Array.isArray(daily?.behavioralAlerts)
    ? daily.behavioralAlerts
    : Object.values(daily?.behavioralAlerts || {});
  const graySuspects = Array.isArray(daily?.suspectBots)
    ? daily.suspectBots
    : Object.values(daily?.suspectBots || {});
  const behavioralNames = new Set(behavioralAlerts
    .map((alert) => String(alert?.username || "").trim().toLocaleLowerCase())
    .filter(Boolean));
  const graySuspectNames = new Set(graySuspects
    .map((suspect) => String(suspect?.username || "").trim().toLocaleLowerCase())
    .filter(Boolean));
  const visitEventsByUser = new Map();
  (Array.isArray(daily?.userVisitEvents) ? daily.userVisitEvents : []).forEach((event) => {
    const key = String(event?.username || "").trim().toLocaleLowerCase();
    if (!key) return;
    const events = visitEventsByUser.get(key) || [];
    events.push(event);
    visitEventsByUser.set(key, events);
  });
  const rows = presentUsers
    .filter((user) => String(user?.name || "").trim())
    .sort((a, b) => String(a.name).localeCompare(String(b.name), "pt-BR"))
    .slice(0, 200)
    .map((user) => {
      const classification = getUserClassification(classifications, user.name);
      const classificationLabel = classification === "blacklist"
        ? "Blacklist"
        : classification === "whitelist"
          ? "Whitelist"
          : "Sem classificação";
      const league = String(user.league || "").trim();
      const level = Math.max(0, Number(user.level) || 0);
      const usernameKey = String(user.name).trim().toLocaleLowerCase();
      const visitEvents = visitEventsByUser.get(usernameKey) || [];
      const enteredLabel = formatVisitEventList(visitEvents, "entry") || "—";
      const endedLabel = formatVisitEventList(visitEvents, "exit") ||
        (user.isListed ? "Presente" : "—");
      const visitCountLabel = user.dailyVisitCount !== undefined &&
        user.dailyVisitCount !== null &&
        Number.isFinite(Number(user.dailyVisitCount))
        ? `${Math.max(0, Number(user.dailyVisitCount) || 0)}x`
        : "—";
      const hasDailyTimeSpent = user.dailyTimeSpent !== undefined &&
        user.dailyTimeSpent !== null &&
        Number.isFinite(Number(user.dailyTimeSpent));
      const seenLabel = hasDailyTimeSpent
        ? `<strong>${formatCompactReportDuration(user.dailyTimeSpent)}</strong>`
        : "—";
      const leagueLabel = league
        ? `${clean(league)}${level > 0 ? ` · Nv. ${level}` : ""}`
        : "Não registrada";
      const behaviorLabels = [];
      if (behavioralNames.has(usernameKey)) behaviorLabels.push("Comportamento atípico");
      if (graySuspectNames.has(usernameKey)) behaviorLabels.push("Suspeita cinza");
      if (
        behaviorLabels.length === 0 &&
        /grey|gray|cinza/i.test(league)
      ) {
        behaviorLabels.push("Conta cinza");
      }
      const behaviorLabel = behaviorLabels.length
        ? behaviorLabels.map((label) => `<div>${label}</div>`).join("")
        : "—";

      return `
        <tr>
          <td><strong>${clean(user.name)}</strong></td>
          <td>${classificationLabel}</td>
          <td>${leagueLabel}</td>
          <td>${enteredLabel}</td>
          <td>${endedLabel}</td>
          <td>${behaviorLabel}</td>
          <td style="font-size:11px;line-height:1.3;">${seenLabel}</td>
          <td style="text-align:right;">${visitCountLabel}</td>
          <td style="text-align:right;">${Math.max(0, Number(user.tokens) || 0)} tk</td>
          <td style="text-align:right;">${Math.max(0, Number(user.tips) || 0)}</td>
          <td style="text-align:right;">${Math.max(0, Number(user.messages) || 0)}</td>
        </tr>
      `;
    }).join("");

  return `
    <section class="report-card report-card--king report-card--leak${flagged ? " report-card--leak-marked" : ""}">
      <h2>Dia marcado com vazamento</h2>
      <p><strong>${flagged ? "Dia marcado" : "Dia não marcado"}</strong></p>
      <small>Esta marcação identifica usuários presentes no dia; não indica autores do vazamento.</small>
      <small>Visitas são do dia; históricos sem esses dados registrados aparecem como —.</small>
      <small><span data-scm-i18n>Snapshot de presença:</span> <span data-scm-i18n>${clean(snapshotStatusLabel)}</span>.</small>
      ${modelId && dateKey
        ? `<div style="margin-top:10px;">
            <button type="button" class="report-toggle-leak-day ${flagged ? "secondary" : "primary"}"
              data-model-id="${modelId}" data-date-key="${dateKey}" data-leak-flagged="${flagged ? "true" : "false"}">
              ${flagged ? "Desmarcar dia" : "Marcar dia"}
            </button>
          </div>`
        : ""}
      ${flagged && modelId && dateKey
        ? `<div class="report-leak-note">
            <label id="report-leak-sites-label">Sites</label>
            <div class="report-leak-sites" data-leak-sites role="group"
              aria-labelledby="report-leak-sites-label">
              ${(leakSites.length ? leakSites : [""]).map((site, index) => `
                <div class="report-leak-site-entry">
                  <input id="report-leak-site-${index + 1}" class="report-leak-note__input report-leak-note__site"
                    data-leak-site maxlength="120" value="${clean(site)}"
                    placeholder="Ex.: Onscreens" aria-label="Site ${index + 1}">
                  ${index > 0
                    ? `<button type="button" class="secondary report-remove-leak-site"
                        aria-label="Remover site ${index + 1}">Remover</button>`
                    : ""}
                </div>
              `).join("")}
            </div>
            <button type="button" class="secondary report-add-leak-site"
              ${leakSites.length >= 10 ? "disabled" : ""}>Adicionar site</button>
            <small>Adicione cada site em um campo separado (até 10 sites).</small>
            <label for="report-leak-published-at" data-scm-i18n>Horário original da publicação (se conhecido)</label>
            <input id="report-leak-published-at" type="datetime-local" class="report-leak-note__input"
              data-leak-published-at value="${escapeAttribute(formatDateTimeLocalInput(leakPublishedAt))}">
            <small data-scm-i18n>É diferente do horário em que você marcou o dia. Será usado apenas para contextualizar os registros, não para acusar usuários.</small>
            <label for="report-leak-note">Observações</label>
            <textarea id="report-leak-note" class="report-leak-note__input"
              data-leak-note maxlength="2000"
              placeholder="Anote informações relevantes sobre este dia."
              aria-describedby="report-leak-note-help">${clean(leakNote)}</textarea>
            <small id="report-leak-note-help">Até 2.000 caracteres. A observação é salva neste dia marcado.</small>
            <button type="button" class="secondary report-save-leak-note"
              data-model-id="${modelId}" data-date-key="${dateKey}">Salvar sites e observação</button>
          </div>`
        : ""}
      ${rows
        ? `<div class="report-table-wrap report-leak-table-wrap" style="margin-top:10px;height:320px;resize:vertical;">
            <table>
              <thead><tr><th>Usuário</th><th>Classificação</th><th>Liga / nível</th><th>Entrou</th><th>Saiu</th><th>Alertas</th><th>Tempo no dia</th><th style="text-align:right;">Visitas no dia</th><th style="text-align:right;">Tokens</th><th style="text-align:right;">Gorjetas</th><th style="text-align:right;">Mensagens</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>`
        : `<small>Nenhum usuário presente foi salvo para este dia.</small>`}
    </section>
  `;
}

export function buildDailyReportHtml({
  report,
  daily,
  comparisonReport = null,
  comparisonDaily = null,
  timeBars = [],
  comparisonTimeBars = [],
  tokensWithoutTime: suppliedTokensWithoutTime = null,
  timeStepMin = 60,
  audiencePoints = [],
  sessionComparison = null,
  enableSuspectRemoval = false,
  enableUserClassificationEdit = false,
}) {
  const audienceStatsAvailable = hasAudienceStats(daily?.audienceStats);
  const audienceConversionAvailable = hasAudienceConversionStats(daily?.audienceStats);
  const comparisonAudienceStatsAvailable = hasAudienceStats(comparisonDaily?.audienceStats);
  const audience = audienceStatsAvailable ? daily.audienceStats : {};
  const newTippers = Number(audience.newTippers) || 0;
  const returningTippers = Number(audience.returningTippers) || 0;
  const newTippersLabel =
    `${newTippers} ${newTippers === 1 ? "novo doador" : "novos doadores"}` +
    (audienceConversionAvailable
      ? ` · conversão ${formatConversionRate(newTippers, audience.newUsers)}`
      : "");
  const returningTippersLabel =
    `${returningTippers} ${returningTippers === 1 ? "doador recorrente" : "doadores recorrentes"}` +
    (audienceConversionAvailable
      ? ` · conversão ${formatConversionRate(returningTippers, audience.returningUsers)}`
      : "");
  const totalAudience = (Number(audience.newUsers) || 0) + (Number(audience.returningUsers) || 0);
  const returnRate = totalAudience > 0
    ? Math.round(((Number(audience.returningUsers) || 0) / totalAudience) * 100)
    : 0;
  const efficiency = report.bruteSeconds > 0
    ? Math.round((report.netSeconds / report.bruteSeconds) * 100)
    : 0;
  const tokensPerHour = report.netSeconds > 0
    ? Math.round((report.totalTokens / report.netSeconds) * 3600)
    : 0;
  const topUsers = Array.isArray(report.donorRows) ? report.donorRows : [];
  const roomKing = daily?.roomKingSnapshot;
  const topUsersRows = topUsers.slice(0, 10).map((user, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${clean(user?.name)}</td>
      <td style="text-align:right;">${Number(user?.tips) || 0}</td>
      <td style="text-align:right;">${Number(user?.tokens) || 0} tk</td>
    </tr>
  `).join("") || `<tr><td colspan="4" class="empty-cell">Sem doadores salvos para esta data.</td></tr>`;
  const sessionRows = report.liveSessions.map((session, index) => {
    const tokens = Math.round(Number(session.tokens) || 0);
    const durationSeconds = Number(session.durationSeconds) || 0;
    const tokensPerHour = durationSeconds > 0
      ? Math.round((tokens / durationSeconds) * 3600)
      : 0;
    return `
      <tr>
        <td>${index + 1}</td>
        <td>${clean(session.startedAt || "--:--")}</td>
        <td>${clean(session.endedAt || "ativa")}</td>
        <td>${formatReportDuration(durationSeconds)}</td>
        <td>${tokens} tk</td>
        <td>${tokensPerHour} tk/h</td>
        <td>${Number(session.peakViewers) || 0}</td>
        <td>${Number(session.avgViewers) || 0}</td>
      </tr>
    `;
  }).join("") || `<tr><td colspan="8" class="empty-cell">Nenhuma live registrada.</td></tr>`;
  const liveSessionsTable = `
    <section class="report-card">
      <h2>Lives registradas</h2>
      <div class="report-table-wrap">
        <table>
          <thead><tr><th>#</th><th>Início</th><th>Fim</th><th>Duração</th><th>Tokens</th><th>Ritmo</th><th>Pico</th><th>Média viewers</th></tr></thead>
          <tbody>${sessionRows}</tbody>
        </table>
      </div>
    </section>
  `;
  const topDonorsTable = `
    <section class="report-card report-card--top-donors">
      <h2>Top doadores</h2>
      <div class="report-table-wrap">
        <table>
          <thead><tr><th>#</th><th>Usuário</th><th>Gorjetas</th><th>Tokens</th></tr></thead>
          <tbody>${topUsersRows}</tbody>
        </table>
      </div>
    </section>
  `;
  const bestTimeBar = timeBars
    .filter((bar) => Number(bar.value) > 0)
    .reduce((best, bar) => !best || bar.value > best.value ? bar : best, null);
  const comparisonPace = comparisonReport?.netSeconds > 0
    ? Math.round((comparisonReport.totalTokens / comparisonReport.netSeconds) * 3600)
    : 0;
  const paceSessions = report.liveSessions
    .map((session, index) => {
      const durationSeconds = Number(session.durationSeconds) || 0;
      const tokens = Math.round(Number(session.tokens) || 0);
      return {
        index: index + 1,
        startedAt: session.startedAt || "--:--",
        durationSeconds,
        tokensPerHour: durationSeconds > 0 ? Math.round((tokens / durationSeconds) * 3600) : 0,
      };
    });
  const timedPaceSessions = paceSessions.filter((session) => session.durationSeconds > 0);
  const validPaceSessions = timedPaceSessions.filter((session) => session.tokensPerHour > 0);
  const bestPaceSession = validPaceSessions.reduce(
    (best, session) => !best || session.tokensPerHour > best.tokensPerHour ? session : best,
    null,
  );
  const averageSessionPace = timedPaceSessions.length > 0
    ? timedPaceSessions.reduce((sum, session) => sum + session.tokensPerHour, 0) / timedPaceSessions.length
    : 0;
  const sessionBars = buildInteractiveBarsSvg({
    title: "Tokens por live",
    subtitle: report.liveSessions.length > 1
      ? "Comparação entre lives do dia"
      : report.liveSessions.length === 1
        ? "Uma live registrada · comparação disponível ao registrar outra"
        : "Nenhuma live registrada neste dia",
    bars: report.liveSessions.map((session, index) => {
      const tokens = Math.round(Number(session.tokens) || 0);
      const durationSeconds = Number(session.durationSeconds) || 0;
      const pace = durationSeconds > 0 ? Math.round((tokens / durationSeconds) * 3600) : 0;
      return {
        label: `Live ${index + 1}`,
        value: tokens,
        tooltip: `Live ${index + 1} · ${session.startedAt || "--:--"}: ${tokens} tk · ${pace} tk/h`,
      };
    }),
    showCumulative: false,
    variant: "rose",
  });
  const sessionDurationBars = report.liveSessions.length > 0
    ? buildInteractiveBarsSvg({
      title: "Duração das lives do dia",
      subtitle: "Tempo líquido registrado por live",
      bars: report.liveSessions.map((session, index) => {
        const durationSeconds = Math.max(0, Number(session.durationSeconds) || 0);
        return {
          label: `Live ${index + 1}`,
          value: Math.round(durationSeconds / 60),
          displayValue: formatReportDuration(durationSeconds),
          tooltip: `Live ${index + 1} · início ${session.startedAt || "--:--"} · duração ${formatReportDuration(durationSeconds)}`,
        };
      }),
      showCumulative: false,
      variant: "violet",
      unitLabel: "min",
    })
    : "";
  const largestTip = report.largestTip || report.topTipRows?.[0] || null;
  const largestTipCard = largestTip
    ? `<section class="report-card report-card--tip"><h2>Maior gorjeta do dia</h2><p><strong>${clean(largestTip.username)}</strong> · ${Math.round(Number(largestTip.tokens) || 0)} tk · ${clean(largestTip.type || "Outros")}</p>${largestTip.item ? `<small>${clean(largestTip.item)}</small>` : ""}</section>`
    : `<section class="report-card report-card--tip"><h2>Maior gorjeta do dia</h2><p>Não há gorjetas individuais salvas para esta data.</p></section>`;
  const totalDayTokens = Math.max(0, Number(report.totalTokens) || 0);
  const timeBucketTokens = timeBars.reduce(
    (sum, bar) => sum + Math.max(0, Number(bar.value) || 0),
    0,
  );
  const computedTokensWithoutTime = Math.max(0, totalDayTokens - timeBucketTokens);
  const tokensWithoutTime = suppliedTokensWithoutTime === null
    ? computedTokensWithoutTime
    : Math.max(0, Number(suppliedTokensWithoutTime) || 0);
  const dayGainTypes = buildGainTypeRows(report.eventSummaryTotals || daily?.eventSummaryTotals);
  const dayClassifiedTokens = dayGainTypes.reduce((sum, row) => sum + row.value, 0);
  const dailyManualTokens = getManualEntryTotal(daily);
  const leadingDayGainType = dayGainTypes[0];
  const largestTipTokens = Math.max(0, Number(largestTip?.tokens) || 0);
  const dailyInsights = buildReportInsights("Insights do dia", [
    bestTimeBar && totalDayTokens > 0 && bestTimeBar.value <= totalDayTokens
      ? `${formatTimeBucketRange(bestTimeBar.label, timeStepMin)} foi o melhor intervalo, concentrando ${Math.round((bestTimeBar.value / totalDayTokens) * 100)}% dos tokens do dia.`
      : "",
    dailyManualTokens > 0
      ? `${Math.round(dailyManualTokens)} tk registrados manualmente não são distribuídos no gráfico por intervalo.`
      : "",
    tokensWithoutTime > dailyManualTokens
      ? `${Math.round(tokensWithoutTime - dailyManualTokens)} tk do total diário não têm horário registrado e não aparecem no gráfico por intervalo.`
      : "",
    leadingDayGainType && dayClassifiedTokens > 0
      ? `${leadingDayGainType.label} foi a principal fonte entre os ganhos classificados (${Math.round((leadingDayGainType.value / dayClassifiedTokens) * 100)}% do total categorizado).`
      : "",
    largestTip && largestTipTokens > 0 && totalDayTokens > 0 && largestTipTokens <= totalDayTokens
      ? `A maior gorjeta representou ${Math.round((largestTipTokens / totalDayTokens) * 100)}% dos tokens do dia.`
      : "",
    bestPaceSession && timedPaceSessions.length > 1
      ? (() => {
        const difference = getPercentDifference(bestPaceSession.tokensPerHour, averageSessionPace);
        return difference === null
          ? ""
          : `A live ${bestPaceSession.index} teve ritmo ${Math.abs(difference)}% ${difference >= 0 ? "acima" : "abaixo"} da média das lives com duração registrada.`;
      })()
      : "",
  ]);

  const comparisonMetrics = comparisonReport
    ? [
      { label: "Ganhos em tokens", current: report.totalTokens, previous: comparisonReport.totalTokens, unit: "tk" },
      { label: "Ritmo de ganhos", current: tokensPerHour, previous: comparisonPace, unit: "tk/h" },
    ]
    : [];
  if (
    comparisonReport &&
    Number(report.avgViewers) > 0 &&
    Number(comparisonReport.avgViewers) > 0
  ) {
    comparisonMetrics.push({
      label: "Média de espectadores",
      current: report.avgViewers,
      previous: comparisonReport.avgViewers,
      unit: "espectadores",
    });
  }
  if (
    comparisonReport &&
    Number(report.peakViewers) > 0 &&
    Number(comparisonReport.peakViewers) > 0
  ) {
    comparisonMetrics.push({
      label: "Pico de espectadores",
      current: report.peakViewers,
      previous: comparisonReport.peakViewers,
      unit: "espectadores",
    });
  }
  const previousBestTimeBar = bestTimeBar
    ? comparisonTimeBars.find((bar) => bar.label === bestTimeBar.label)
    : null;
  if (bestTimeBar && previousBestTimeBar) {
    comparisonMetrics.push({
      label: `Ganhos no melhor intervalo (${bestTimeBar.label})`,
      current: Number(bestTimeBar.value) || 0,
      previous: Number(previousBestTimeBar.value) || 0,
      unit: "tk",
    });
  }
  if (comparisonAudienceStatsAvailable && audienceStatsAvailable) {
    [
      ["newUsers", "Novos usuários"],
      ["returningUsers", "Usuários recorrentes"],
    ].forEach(([key, label]) => {
      const current = audience[key];
      const previous = comparisonDaily.audienceStats[key];
      if (current === undefined || current === null || previous === undefined || previous === null) return;
      comparisonMetrics.push({
        label,
        current,
        previous,
        unit: "usuários",
      });
    });
  }
  const comparisonInsights = comparisonReport
    ? buildComparisonInsights(
      comparisonMetrics,
      `Insights · ${report.dateBr} vs. ${comparisonReport.dateBr}`,
    )
    : "";
  const comparisonRows = comparisonReport
    ? `
      <section class="report-card">
        <h2>Comparação com ${clean(comparisonReport.dateBr)}</h2>
        <div class="report-table-wrap">
          <table>
            <thead><tr><th>Métrica</th><th>${clean(report.dateBr)}</th><th>${clean(comparisonReport.dateBr)}</th><th>Diferença</th></tr></thead>
            <tbody>
              ${[
                ["Tokens", report.totalTokens, comparisonReport.totalTokens, " tk"],
                ["Pico de espectadores", report.peakViewers, comparisonReport.peakViewers, ""],
                ["Média de espectadores", report.avgViewers, comparisonReport.avgViewers, ""],
                [
                  "Novos usuários",
                  audienceStatsAvailable ? audience.newUsers : null,
                  comparisonAudienceStatsAvailable
                    ? comparisonDaily.audienceStats.newUsers
                    : null,
                  "",
                ],
                [
                  "Usuários recorrentes",
                  audienceStatsAvailable ? audience.returningUsers : null,
                  comparisonAudienceStatsAvailable
                    ? comparisonDaily.audienceStats.returningUsers
                    : null,
                  "",
                ],
              ].map(([label, current, previous, suffix]) => {
                const currentValue = getOptionalReportNumber(current);
                const previousValue = getOptionalReportNumber(previous);
                const difference = currentValue !== null && previousValue !== null
                  ? currentValue - previousValue
                  : null;
                const currentText = currentValue === null ? "—" : `${currentValue}${suffix}`;
                const previousText = previousValue === null ? "—" : `${previousValue}${suffix}`;
                const differenceText = difference === null
                  ? "—"
                  : `${difference > 0 ? "+" : ""}${difference}${suffix}`;
                return `<tr><td>${label}</td><td>${currentText}</td><td>${previousText}</td><td>${differenceText}</td></tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `
    : "";
  const dailyEventMarkers = buildShowEventMarkers(daily?.capturedEvents, report.liveSessions);
  const dailyHero = buildReportHero({
    name: report.modelName || "Modelo",
    eyebrow: "Resumo diário",
    subtitle: report.dateBr,
    badges: [
      { label: `${report.liveSessions.length} ${report.liveSessions.length === 1 ? "live" : "lives"}`, className: "report-hero-badge--status" },
      { label: `${Math.round(Number(report.totalTokens) || 0)} tk`, className: "report-hero-badge--tokens" },
      { label: `${topUsers.length} doadores`, className: "report-hero-badge--pace" },
    ],
  });

  return `
    ${dailyHero}
    ${buildSummaryStrip([
      { label: "Tokens", value: `${Math.round(Number(report.totalTokens) || 0)} tk`, tone: "cyan", icon: "tokens" },
      { label: "Horas", value: formatReportDuration(report.netSeconds), note: `bruto ${formatReportDuration(report.bruteSeconds)}`, tone: "purple", icon: "duration" },
      { label: "Tokens/hora", value: `${tokensPerHour} tk/h`, tone: "orange", icon: "pace" },
      { label: "Doadores", value: String(topUsers.length), note: "usuários únicos", tone: "pink", icon: "audience" },
      { label: "Gorjetas", value: String(Math.round(Number(report.totalTips) || 0)), note: "registradas", tone: "amber", icon: "tips" },
      { label: "Mensagens", value: String(Math.round(Number(report.totalMessages) || 0)), tone: "blue", icon: "messages" },
    ])}
    <div class="combined-report-chart">
      ${buildCombinedAudienceEarningsChart({
        title: "Público e ganhos no dia · Ganhos por intervalo",
        subtitle: `${report.dateBr} · Blocos de ${timeStepMin === 60 ? "1h" : `${timeStepMin} minutos`}`,
        peakViewers: report.peakViewers,
        audiencePoints: audiencePoints.map((point) => ({
          label: point.label,
          value: point.viewers,
          tooltip: point.tooltip,
        })),
        earningsBars: timeBars,
        eventMarkers: dailyEventMarkers,
        timeStepMin,
      })}
    </div>
    ${buildReportFlowCharts(
      timeBars,
      timeStepMin,
      report.dateBr,
      audiencePoints,
      report.peakViewers,
    )}
    <div class="metric-grid">
      <div class="metric-card metric-card--audience"><small>Pico / média de espectadores</small><strong>${report.peakViewers} / ${report.avgViewers}</strong></div>
      <div class="metric-card metric-card--highlight"><small>Melhor intervalo</small><strong>${bestTimeBar ? `${clean(bestTimeBar.label)} · ${Math.round(bestTimeBar.value)} tk` : "—"}</strong></div>
      <div class="metric-card metric-card--new"><small>Novos usuários</small><strong>${audienceStatsAvailable ? Number(audience.newUsers) || 0 : "—"}</strong><small class="metric-note">${audienceStatsAvailable ? newTippersLabel : "Sem dados de público"}</small></div>
      <div class="metric-card metric-card--returning"><small>Usuários recorrentes</small><strong>${audienceStatsAvailable ? Number(audience.returningUsers) || 0 : "—"}</strong><small class="metric-note">${audienceStatsAvailable ? returningTippersLabel : "Sem dados de público"}</small></div>
      ${bestPaceSession ? `<div class="metric-card metric-card--pace"><small>Live com melhor ritmo</small><strong>Live ${bestPaceSession.index} · ${bestPaceSession.tokensPerHour} tk/h</strong><small class="metric-note">Início ${clean(bestPaceSession.startedAt)}</small></div>` : ""}
    </div>

    ${comparisonRows}
    ${dailyInsights}
    ${comparisonInsights}

    ${buildSessionComparisonTable(
      sessionComparison?.sessionA,
      sessionComparison?.sessionB,
      report.dateBr,
      timeStepMin,
    )}

    <div class="daily-highlight-grid">
      ${largestTipCard}
      <section class="report-card report-card--king">
        <h2>Rei da sala neste dia</h2>
        ${
          roomKing?.name
            ? (() => {
                const chatTokens = Math.max(0, Number(roomKing.chatTokens) || 0);
                const storedTokens = Math.max(0, Number(roomKing.tokens) || 0);
                const effectiveTokens = storedTokens > 0 ? storedTokens : chatTokens;
                const effectiveSource = storedTokens > 0
                  ? roomKing.valueSource
                  : chatTokens > 0
                    ? "chat"
                    : roomKing.valueSource;
                if (effectiveTokens <= 0) {
                  return `<p><strong>${clean(roomKing.name)}</strong></p>
                    <small>Sem valor capturado no site nem no chat.</small>`;
                }
                return `<p><strong>${clean(roomKing.name)}</strong> · ${effectiveTokens} tk</p>
                  <small>${clean(getRoomKingSourceLabel(effectiveSource))}${
                    effectiveSource !== "chat" && chatTokens > 0
                      ? ` · Chat capturado: ${chatTokens} tk`
                      : ""
                  }</small>`;
              })()
            : `<p>Sem registro de rei para este dia. O histórico começa a ser coletado a partir desta versão.</p>`
        }
      </section>
      ${buildLeakDayCard(report, daily)}
    </div>

    ${buildReportChartGroup(
      "Público e usuários",
      "Retenção, pico e média de usuários registrados no dia.",
      "audience",
      [
        audienceStatsAvailable
          ? buildNeonDonutGauge({
            label: "Retenção de público",
            sublabel: `${Number(audience.returningUsers) || 0} recorrentes`,
            percent: returnRate,
            colorStart: "#ff2a6d",
            colorEnd: "#8a2be2",
          })
          : "",
        buildReportUsersChart(report.uPeak, report.uAvg, report.dateBr),
      ],
    )}
    ${buildShowsSection(
      report.showCounts,
      report.showStats,
      "Shows realizados no dia",
      "Quantidade, ganhos estimados e participantes dos shows registrados no dia.",
      {
        participantAssociationContext: {
          modelId: report.modelId,
          dateKey: report.dateKey,
          scope: "day",
        },
      },
    )}
    ${buildManualEarningsForm({
      dayShowStats: report.showStats,
      liveShowStats: buildDailyShowStats({
        capturedEvents: sessionComparison?.sessionA?.capturedEvents,
      }),
      manualEntries: getManualEntryEvents(daily),
      liveAvailable: Boolean(sessionComparison?.sessionA?.sessionId),
      defaultScope: "day",
      modelId: report.modelId,
      dateKey: report.dateKey,
    })}
    ${buildReportChartGroup(
      "Ganhos por categoria",
      "Composição dos ganhos classificados no dia.",
      "gains",
      [buildGainTypeChart(report.eventSummaryTotals || daily?.eventSummaryTotals)],
    )}
    ${buildReportChartGroup(
      "Desempenho das lives",
      "Duração, ganhos e aproveitamento do tempo ao vivo.",
      "lives",
      [
        buildNeonDonutGauge({
          label: "Aproveitamento da live",
          sublabel: "Tempo líquido vs. bruto",
          percent: efficiency,
          colorStart: "#00e5ff",
          colorEnd: "#2563eb",
        }),
        sessionDurationBars,
        sessionBars,
        liveSessionsTable,
      ],
    )}

    ${buildDailyAdditionalMetricsHtml(report, daily, false, enableSuspectRemoval, {
      menu: true,
      roulette: true,
      tips: true,
    }, buildReportLeaguesChart(report.lPeak, report.lAvg, report.dateBr), {
      enableUserClassificationEdit,
      topDonorsTable,
    })}
  `;
}

function buildHeatmapHtml(heatmap = []) {
  if (!Array.isArray(heatmap) || heatmap.length === 0) return "";
  const maxTokens = Math.max(1, ...heatmap.flatMap((row) =>
    row.cells.map((cell) => Number(cell.tokens) || 0),
  ));
  const header = Array.from({ length: 24 }, (_, hour) =>
    `<span>${String(hour).padStart(2, "0")}h</span>`,
  ).join("");
  const rows = heatmap.map((row) => {
    const cells = row.cells.map((cell) => {
      const value = Number(cell.tokens) || 0;
      const level = value <= 0 ? 0 : Math.max(1, Math.ceil((value / maxTokens) * 4));
      const label = `${row.name} ${String(row.cells.indexOf(cell)).padStart(2, "0")}h: ${value} tk, ${cell.events || 0} evento(s), média ${cell.avgViewers || 0} espectadores`;
      return `<span class="activity-heatmap-cell heat-level-${level}" title="${clean(label)}" aria-label="${clean(label)}"></span>`;
    }).join("");
    return `<div class="activity-heatmap-row"><strong>${clean(row.name.slice(0, 3))}</strong><div class="activity-heatmap-cells">${cells}</div></div>`;
  }).join("");
  return `
    <section class="report-card activity-heatmap-card">
      <h2>Mapa de calor por dia e horário</h2>
      <p class="section-note">Intensidade pela soma de tokens por hora. Passe o mouse sobre uma célula para ver tokens, eventos e público médio.</p>
      <div class="activity-heatmap-scroll">
        <div class="activity-heatmap-header"><span></span><div>${header}</div></div>
        ${rows}
      </div>
    </section>
  `;
}

function buildActivityTimelineHtml(timeline = []) {
  if (!Array.isArray(timeline) || timeline.length === 0) return "";
  const maxCount = Math.max(
    1,
    ...timeline.flatMap((bucket) => [
      Number(bucket.events) || 0,
      Number(bucket.moderation) || 0,
    ]),
  );
  const bars = timeline.map((bucket, hour) => {
    const eventHeight = Math.round(((Number(bucket.events) || 0) / maxCount) * 100);
    const moderationHeight = Math.round(((Number(bucket.moderation) || 0) / maxCount) * 100);
    const label = `${String(hour).padStart(2, "0")}h: ${bucket.events || 0} evento(s), ${bucket.moderation || 0} moderação(ões)`;
    return `
      <div class="activity-timeline-hour" title="${clean(label)}" aria-label="${clean(label)}">
        <div class="activity-timeline-bars">
          <span class="activity-timeline-event" style="height:${eventHeight}%"></span>
          <span class="activity-timeline-moderation" style="height:${moderationHeight}%"></span>
        </div>
        <small>${String(hour).padStart(2, "0")}h</small>
      </div>
    `;
  }).join("");
  return `
    <section class="report-card activity-timeline-card">
      <h2>Atividade e moderação por horário</h2>
      <div class="activity-timeline-legend">
        <span><i class="activity-timeline-key-event"></i>Eventos</span>
        <span><i class="activity-timeline-key-moderation"></i>Moderação</span>
      </div>
      <div class="activity-timeline">${bars}</div>
    </section>
  `;
}

function buildEngagementTableHtml(summary) {
  const rows = Array.isArray(summary.engagementRows) ? summary.engagementRows : [];
  if (rows.length === 0) return "";
  const start = String(summary.start || "");
  const body = rows.slice(0, 20).map((row, index) => {
    const isNew = start && row.firstSeenDate >= start;
    const visitCount = Math.max(1, Number(row.visitCount) || 1);
    const minutes = Math.floor(Math.max(0, Number(row.totalTimeSpent) || 0) / 60);
    return `
      <tr>
        <td>${index + 1}</td>
        <td>${clean(row.name)}</td>
        <td><span class="engagement-kind ${isNew ? "engagement-kind--new" : "engagement-kind--returning"}">${isNew ? "Novo" : "Recorrente"}</span></td>
        <td style="text-align:right;">${Number(row.tokens) || 0} tk</td>
        <td style="text-align:right;">${Number(row.messages) || 0}</td>
        <td style="text-align:right;">${minutes} min</td>
        <td style="text-align:right;">${visitCount}x</td>
      </tr>
    `;
  }).join("");
  return `
    <section class="report-card">
      <h2>Engajamento por usuário</h2>
      <p class="section-note">Ranking combinado por tokens, mensagens e tempo acumulado no período. Tempo e visitas são os maiores valores conhecidos no snapshot diário.</p>
      <div class="report-table-wrap">
        <table>
          <thead><tr><th>#</th><th>Usuário</th><th>Perfil</th><th style="text-align:right;">Tokens</th><th style="text-align:right;">Mensagens</th><th style="text-align:right;">Tempo</th><th style="text-align:right;">Visitas</th></tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>
    </section>
  `;
}

function buildAudienceEfficiencyHtml(summary) {
  const efficiency = summary.audienceEfficiency || {};
  return `
    <section class="report-card">
      <h2>Eficiência da audiência</h2>
      <div class="metric-grid metric-grid--compact">
        <div class="metric-card"><small>Tokens por espectador médio</small><strong>${Number(efficiency.tokensPerAverageViewer) || 0} tk</strong></div>
        <div class="metric-card"><small>Tokens por hora líquida</small><strong>${Number(efficiency.tokensPerNetHour) || 0} tk/h</strong></div>
        <div class="metric-card"><small>Público médio no período</small><strong>${Number(efficiency.averageViewers) || 0}</strong></div>
      </div>
      <p class="section-note">Tokens por espectador médio = tokens do período dividido pela média ponderada de espectadores. A relação é indicativa, não receita líquida.</p>
    </section>
  `;
}

function buildAudienceConversionHtml(conversion) {
  if (!conversion || Number(conversion.days) <= 0) return "";
  const newUsers = Math.max(0, Number(conversion.newUsers) || 0);
  const newTippers = Math.max(0, Number(conversion.newTippers) || 0);
  const returningUsers = Math.max(0, Number(conversion.returningUsers) || 0);
  const returningTippers = Math.max(0, Number(conversion.returningTippers) || 0);

  return `
    <section class="report-card">
      <h2>Conversão em doadores</h2>
      <div class="metric-grid metric-grid--compact">
        <div class="metric-card">
          <small>Novos usuários</small>
          <strong>${formatConversionRate(newTippers, newUsers)}</strong>
          <small class="metric-note">${newTippers} de ${newUsers} doaram</small>
        </div>
        <div class="metric-card">
          <small>Presenças recorrentes por dia</small>
          <strong>${formatConversionRate(returningTippers, returningUsers)}</strong>
          <small class="metric-note">${returningTippers} de ${returningUsers} presenças doaram</small>
        </div>
      </div>
      <p class="section-note">
        Calculado com dados completos de ${Number(conversion.days)} dia(s).
        Novos usuários são únicos no período e descontam recorrências; nos dias sem lista completa,
        é usado o total registrado pelo relatório diário.
      </p>
    </section>
  `;
}

function buildLeagueEngagementHtml(rows = []) {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  return `
    <section class="report-card">
      <h2>Engajamento por liga</h2>
      <div class="report-table-wrap">
        <table>
          <thead><tr><th>Liga</th><th style="text-align:right;">Usuários</th><th style="text-align:right;">Tokens</th><th style="text-align:right;">Tk/usuário</th><th style="text-align:right;">Mensagens</th><th style="text-align:right;">Min/usuário</th></tr></thead>
          <tbody>${rows.map((row) => `
            <tr>
              <td>${clean(row.label)}</td>
              <td style="text-align:right;">${Number(row.users) || 0}</td>
              <td style="text-align:right;">${Number(row.tokens) || 0} tk</td>
              <td style="text-align:right;">${Number(row.tokensPerUser) || 0}</td>
              <td style="text-align:right;">${Number(row.messages) || 0}</td>
              <td style="text-align:right;">${Number(row.minutesPerUser) || 0}</td>
            </tr>
          `).join("")}</tbody>
        </table>
      </div>
    </section>
  `;
}

function buildLeakPresencePeriodHtml(summary) {
  const days = Array.isArray(summary?.leakFlaggedDays) ? summary.leakFlaggedDays : [];
  const users = Array.isArray(summary?.leakPresenceUsers) ? summary.leakPresenceUsers : [];
  const classifications = summary?.userClassifications || {};
  const siteOptions = Array.isArray(summary?.leakSiteOptions)
    ? summary.leakSiteOptions
    : [];
  const selectedSite = String(summary?.selectedLeakSite || "");
  const presenceFilterOptions = [
    ["all", "Todos os usuários"],
    ["zero-tokens", "Sem tokens registrados"],
    ["zero-messages", "Sem mensagens registradas"],
    ["zero-interactions", "Sem tokens nem mensagens"],
    ["only-leak-days", "Só aparece nos registros dos dias com vazamento"],
    ["zero-interactions-only-leak-days", "Sem tokens/mensagens e só nos dias com vazamento"],
  ];
  const selectedPresenceFilter = presenceFilterOptions.some(
    ([value]) => value === summary?.leakPresenceFilter,
  )
    ? summary.leakPresenceFilter
    : "all";
  const siteFilter = siteOptions.length
    ? `<label class="report-leak-site-filter">
        <span>Filtrar por site</span>
        <select data-leak-site-filter aria-label="Filtrar por site">
          <option value="">Todos os sites</option>
          ${siteOptions.map((site) => `<option value="${escapeAttribute(site)}"${site === selectedSite ? " selected" : ""}>${clean(site)}</option>`).join("")}
        </select>
      </label>`
    : "";
  const presenceFilter = `
    <label class="report-leak-site-filter">
      <span>Filtrar usuários</span>
      <select data-leak-presence-filter aria-label="Filtrar usuários">
        ${presenceFilterOptions.map(([value, label]) =>
          `<option value="${value}"${value === selectedPresenceFilter ? " selected" : ""}>${label}</option>`
        ).join("")}
      </select>
    </label>`;
  if (days.length === 0) {
    const emptyMessage = selectedSite
      ? "Nenhum dia marcado para este site neste período."
      : "Nenhum dia com incidente neste período.";
    return `
      <section class="report-card report-card--incident-presence">
        <h2>Usuários presentes em dias com incidente</h2>
        ${siteFilter}
        ${presenceFilter}
        <p>${emptyMessage}</p>
      </section>
    `;
  }
  const siteByDate = new Map(days.map((day) => [
    day.dateKey,
    getLeakSites({ leakSite: day.site }),
  ]));
  const dayLabels = days
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .map((day) => {
      const dateLabel = day.dateKey
        ? `${day.dateKey.slice(8, 10)}/${day.dateKey.slice(5, 7)}/${day.dateKey.slice(0, 4)}`
        : day.label;
      return clean(day.site ? `${dateLabel} (${day.site})` : dateLabel);
    })
    .join(", ");
  const dayNotes = days
    .filter((day) =>
      String(day.note || "").trim() || Number(day.publishedAt) > 0)
    .map((day) => {
      const dateLabel = day.dateKey
        ? `${day.dateKey.slice(8, 10)}/${day.dateKey.slice(5, 7)}/${day.dateKey.slice(0, 4)}`
        : day.label;
      const siteLabel = day.site ? ` · ${clean(day.site)}` : "";
      const noteLabel = String(day.note || "").trim();
      const publishedLabel = Number(day.publishedAt) > 0
        ? ` · publicação informada: ${clean(formatReportDateTime(day.publishedAt))}`
        : "";
      return `<li><strong>${clean(dateLabel)}${siteLabel}:</strong> ${noteLabel ? clean(noteLabel) : ""}${publishedLabel}</li>`;
    })
    .join("");
  const hasNoRecordedTokens = (user) =>
    user.markedDays.length > 0 &&
    user.tokensDaysRecorded === user.markedDays.length &&
    Number(user.tokens) <= 0;
  const hasNoRecordedMessages = (user) =>
    user.markedDays.length > 0 &&
    user.messagesDaysRecorded === user.markedDays.length &&
    Number(user.messages) <= 0;
  const hasNoPresenceOutsideLeakDays = (user) =>
    (user.unmarkedDays?.length || 0) === 0 &&
    Number.isFinite(Number(user.unmarkedDayCount)) &&
    Number(user.unmarkedDayCount) ===
      Number(user.unmarkedDaysWithCompletePresence);
  const visibleUsers = users.filter((user) => {
    if (selectedPresenceFilter === "zero-tokens") return hasNoRecordedTokens(user);
    if (selectedPresenceFilter === "zero-messages") return hasNoRecordedMessages(user);
    if (selectedPresenceFilter === "zero-interactions") {
      return hasNoRecordedTokens(user) && hasNoRecordedMessages(user);
    }
    if (selectedPresenceFilter === "only-leak-days") {
      return hasNoPresenceOutsideLeakDays(user);
    }
    if (selectedPresenceFilter === "zero-interactions-only-leak-days") {
      return hasNoRecordedTokens(user) &&
        hasNoRecordedMessages(user) &&
        hasNoPresenceOutsideLeakDays(user);
    }
    return true;
  });
  const usersPresentEveryIncidentDay = users.filter(
    (user) => user.markedDays.length === days.length,
  ).length;
  const usersWithLeakOnlyPresence = users.filter(
    hasNoPresenceOutsideLeakDays,
  ).length;
  const usersPresentOnNonLeakDays = users.filter((user) =>
    (user.unmarkedDays?.length || 0) > 0,
  ).length;
  const usersWithIncompleteNonLeakData = users.filter((user) =>
    (user.unmarkedDays?.length || 0) === 0 &&
    Number.isFinite(Number(user.unmarkedDayCount)) &&
    Number.isFinite(Number(user.unmarkedDaysWithCompletePresence)) &&
    Number(user.unmarkedDayCount) > Number(user.unmarkedDaysWithCompletePresence),
  ).length;
  const unmarkedCoverage = summary?.unmarkedDayCoverage || {};
  const coverageHtml = Number(unmarkedCoverage.total) > 0
    ? `<small><span data-scm-i18n>Cobertura dos dias sem vazamento:</span>
        ${Number(unmarkedCoverage.complete) || 0}/${Number(unmarkedCoverage.total) || 0}
        <span data-scm-i18n>completos</span>,
        ${Number(unmarkedCoverage.partial) || 0} <span data-scm-i18n>parciais</span>,
        ${Number(unmarkedCoverage.unknown) || 0} <span data-scm-i18n>não verificados</span>,
        ${Number(unmarkedCoverage.missing) || 0} <span data-scm-i18n>sem snapshot</span>.</small>`
    : `<small data-scm-i18n>Não há dias sem vazamento no período para comparar.</small>`;
  const manualClassificationPriority = (user) => {
    const classification = getUserClassification(classifications, user.name);
    if (classification === "blacklist") return 2;
    if (classification === "whitelist") return 0;
    return 1;
  };
  const rows = [...visibleUsers]
    .sort((a, b) =>
      manualClassificationPriority(b) - manualClassificationPriority(a) ||
      b.markedDays.length - a.markedDays.length ||
      b.messages - a.messages ||
      a.name.localeCompare(b.name, "pt-BR"),
    )
    .map((user) => {
    const formattedMarkedDays = user.markedDays
      .sort((a, b) => b.localeCompare(a))
      .map((dateKey) =>
        `${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)}/${dateKey.slice(0, 4)}`,
      );
    const markedDaysLabel = formattedMarkedDays.length > 1
      ? `<details class="report-visit-event-details"><summary>${formattedMarkedDays.length} <span data-scm-i18n>dias</span></summary>${formattedMarkedDays
        .map((date) => `<div>${clean(date)}</div>`)
        .join("")}</details>`
      : clean(formattedMarkedDays[0] || "—");
    const userSiteDates = user.markedDays.map((dateKey) => ({
      dateKey,
      sites: siteByDate.get(dateKey) || [],
    }));
    const userSites = Array.from(new Set(userSiteDates.flatMap(({ sites }) => sites)));
    const otherSitesByDate = selectedSite
      ? userSiteDates.map(({ dateKey, sites }) => ({
        dateKey,
        sites: sites.filter(
          (site) => site.toLocaleLowerCase() !== selectedSite.toLocaleLowerCase(),
        ),
      })).filter(({ sites }) => sites.length > 0)
      : [];
    const sitesLabel = selectedSite
      ? `${clean(selectedSite)}${otherSitesByDate.length > 0
        ? `<details class="report-visit-event-details"><summary>+${new Set(
          otherSitesByDate.flatMap(({ sites }) => sites),
        ).size} outro(s) site(s)</summary>${otherSitesByDate.map(({ dateKey, sites }) => `
          <div>${clean(`${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)}/${dateKey.slice(0, 4)} · ${sites.join(", ")}`)}</div>
        `).join("")}</details>`
        : ""}`
      : clean(userSites.join(", ") || "—");
    const unmarkedDays = Array.isArray(user.unmarkedDays) ? user.unmarkedDays : [];
    const otherSiteIncidentDays = Array.isArray(user.otherSiteIncidentDays)
      ? user.otherSiteIncidentDays
      : [];
    const otherSiteIncidentSitesByDate = user.otherSiteIncidentSitesByDate || {};
    const outsidePresenceDates = [
      ...otherSiteIncidentDays.map((dateKey) => {
        const otherSites = Array.isArray(otherSiteIncidentSitesByDate[dateKey])
          ? otherSiteIncidentSitesByDate[dateKey]
          : [];
        return {
          dateKey,
          context: otherSites.length
            ? `outro site: ${otherSites.join(", ")}`
            : "outro vazamento (site não identificado)",
        };
      }),
      ...unmarkedDays.map((dateKey) => ({ dateKey, context: "sem vazamento marcado" })),
    ].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    const outsidePresenceLabel = outsidePresenceDates.length > 0
      ? `<details class="report-visit-event-details"><summary>Sim — ${outsidePresenceDates.length} dia(s) fora</summary>${outsidePresenceDates
        .map(({ dateKey, context }) => `
          <div>${clean(`${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)}/${dateKey.slice(0, 4)} · ${context}`)}</div>
        `).join("")}</details>`
      : !user.outsideSelectedLeakDayCount
        ? "—"
        : user.outsideSelectedLeakDaysWithCompletePresence === user.outsideSelectedLeakDayCount
          ? selectedSite
            ? `Não — só nos dias com vazamento de ${clean(selectedSite)}`
            : "Não — só nos dias com vazamento marcado"
          : "Sem dados";
    const outsidePresenceTitle = outsidePresenceDates.length > 0
      ? escapeAttribute(`Presença registrada fora dos dias exibidos: ${outsidePresenceDates
        .map(({ dateKey, context }) =>
          `${dateKey.slice(8, 10)}/${dateKey.slice(5, 7)}/${dateKey.slice(0, 4)} (${context})`,
        ).join(", ")}`)
      : "";
    const classification = getUserClassification(classifications, user.name);
    const classificationLabel = classification === "blacklist"
      ? "Blacklist"
      : classification === "whitelist"
        ? "Whitelist"
        : "Sem classificação";
    const league = String(user.league || "").trim();
    const level = Math.max(0, Number(user.level) || 0);
    const leagueLabel = league
      ? `${clean(league)}${level > 0 ? ` · Nv. ${level}` : ""}`
      : "Não registrada";
    const behaviorLabels = [];
    const behavioralAlertDays = Array.isArray(user.behavioralAlertDays)
      ? user.behavioralAlertDays
      : [];
    const graySuspectDays = Array.isArray(user.graySuspectDays)
      ? user.graySuspectDays
      : [];
    const behavioralEvidenceDays = Array.isArray(user.behavioralEvidenceDays)
      ? user.behavioralEvidenceDays
      : [];
    const graySuspectEvidenceDays = Array.isArray(user.graySuspectEvidenceDays)
      ? user.graySuspectEvidenceDays
      : [];
    if (behavioralAlertDays.length) {
      behaviorLabels.push(`<details class="report-visit-event-details"><summary>Comportamento atípico (${behavioralAlertDays.length} dia(s))</summary>${formatBehaviorEvidence(behavioralEvidenceDays)}</details>`);
    }
    if (graySuspectDays.length) {
      behaviorLabels.push(`<details class="report-visit-event-details"><summary>Sinal automático em conta cinza (${graySuspectDays.length} dia(s))</summary>${formatBehaviorEvidence(graySuspectEvidenceDays)}</details>`);
    }
    if (
      behaviorLabels.length === 0 &&
      /grey|gray|cinza/i.test(league)
    ) {
      behaviorLabels.push("Conta cinza");
    }
    const behaviorLabel = behaviorLabels.length
      ? behaviorLabels.map((label) => `<div>${label}</div>`).join("")
      : "—";
    const visitEvents = Array.isArray(user.visitEvents) ? user.visitEvents : [];
    const enteredLabel = formatVisitEventList(visitEvents, "entry", true) || "—";
    const endedLabel = formatVisitEventList(visitEvents, "exit", true) ||
      (user.isListed ? "Presente" : "—");
    const visitCountLabel = user.visitCountDaysRecorded === user.markedDays.length
      ? `${Math.max(0, Number(user.markedDayVisitCount) || 0)}x`
      : `${Math.max(0, Number(user.visitCount) || 0)}x`;
    const totalSeconds = Math.max(
      0,
      Number(user.markedDayTimeSpent) || 0,
    );
    const seenLabel = totalSeconds > 0
      ? `<strong>${formatCompactReportDuration(totalSeconds)}</strong>`
      : "—";
    const tokensLabel = user.tokensDaysRecorded > 0
      ? `${Math.max(0, Number(user.tokens) || 0)} tk${user.tokensDaysRecorded < user.markedDays.length ? " (parcial)" : ""}`
      : "—";
    const messagesLabel = user.messagesDaysRecorded > 0
      ? `${Math.max(0, Number(user.messages) || 0)}${user.messagesDaysRecorded < user.markedDays.length ? " (parcial)" : ""}`
      : "—";
    const incidentDayPercent = days.length > 0
      ? Math.round((user.markedDays.length / days.length) * 100)
      : 0;
    return `
      <tr>
        <td>${clean(user.name)}</td>
        <td>${classificationLabel}</td>
        <td>${leagueLabel}</td>
        <td>${enteredLabel}</td>
        <td>${endedLabel}</td>
        <td>${behaviorLabel}</td>
        <td style="font-size:11px;line-height:1.3;">${seenLabel}</td>
        <td style="text-align:right;">${visitCountLabel}</td>
        <td>${markedDaysLabel}</td>
        <td>${sitesLabel}</td>
        <td${outsidePresenceTitle ? ` title="${outsidePresenceTitle}"` : ""}>${outsidePresenceLabel}</td>
        <td style="text-align:right;">${user.markedDays.length}/${days.length} (${incidentDayPercent}%)</td>
        <td style="text-align:right;">${tokensLabel}</td>
        <td style="text-align:right;">${messagesLabel}</td>
      </tr>
    `;
    }).join("");
  return `
    <section class="report-card report-card--incident-presence">
      <h2>Usuários presentes em dias com incidente</h2>
      ${siteFilter}
      ${presenceFilter}
      <p><strong>${days.length} dia(s) com incidente:</strong> ${dayLabels}</p>
      ${dayNotes ? `<ul class="report-leak-note-list">${dayNotes}</ul>` : ""}
      <small>Lista de presença registrada; não identifica autores do vazamento.</small>
      <small>Visitas somam apenas os dias com esses dados registrados.</small>
      <p class="report-incident-presence-summary"><strong>Resumo:</strong> exibindo ${visibleUsers.length} de ${users.length}; ${usersPresentEveryIncidentDay} presente(s) em todos os ${days.length} dia(s) com vazamento; ${usersWithLeakOnlyPresence} só nos registros dos dias com vazamento e cobertura completa; ${usersPresentOnNonLeakDays} também em dias sem vazamento; ${usersWithIncompleteNonLeakData} inconclusivas por cobertura insuficiente.</p>
      ${coverageHtml}
      <small data-scm-i18n>O site selecionado inclui o dia mesmo quando há vários sites. Para confirmar presença exclusiva em dias com vazamento, todos os outros dias precisam de snapshot marcado como completo. Snapshots parciais, antigos sem metadados ou ausentes deixam o resultado inconclusivo; isso não comprova ausência real.</small>
      <small data-scm-i18n>“Sim” indica presença fora do recorte selecionado — pode ser em outro dia com vazamento. “Não” indica ausência nos snapshots completos, não ausência real. “Sem dados” significa que há dias sem snapshot ou com cobertura parcial/não verificada. A comparação é por dia; não identifica em qual site a pessoa esteve quando vários foram marcados na mesma data.</small>
      <small data-scm-i18n>Filtros sem tokens ou mensagens exigem dados completos em todos os dias selecionados; dados ausentes não são tratados como zero.</small>
      <div class="report-table-wrap" style="margin-top:10px;">
        <table>
          <thead><tr><th>Usuário</th><th>Classificação</th><th>Liga / nível</th><th>Entrou</th><th>Saiu</th><th>Sinais / evidências</th><th>Tempo nos dias</th><th style="text-align:right;">Visitas nos dias</th><th>Dias presentes</th><th>${selectedSite ? "Site filtrado / outros" : "Sites"}</th><th>Presença fora do recorte?</th><th style="text-align:right;">Dias com vazamento</th><th style="text-align:right;">Tokens máximos</th><th style="text-align:right;">Mensagens máximas</th></tr></thead>
          <tbody>${rows || `<tr><td colspan="14" class="empty-cell">${selectedPresenceFilter === "all" ? "Nenhum usuário registrado nos dias com incidente." : "Nenhum usuário corresponde ao filtro selecionado."}</td></tr>`}</tbody>
        </table>
      </div>
    </section>
  `;
}

function buildGoalShowTimelineHtml(summary) {
  const goals = Array.isArray(summary.goalTimeline) ? summary.goalTimeline : [];
  if (goals.length === 0) return "";
  const modelId = clean(summary.modelId || "");
  const goalRows = goals.slice(0, 30).map((goal, index) => {
    const time = goal.timestamp
      ? new Date(goal.timestamp).toLocaleTimeString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        hour: "2-digit",
        minute: "2-digit",
      })
      : "--:--";
    const sourceIndex = Number.isInteger(goal.sourceIndex) ? goal.sourceIndex : index;
    return `<tr><td>${clean(goal.dateKey)} ${clean(time)}</td><td>Meta</td><td>${clean(goal.description)}</td><td>${clean(goal.status)}</td><td style="text-align:right;">${Number(goal.amount) || 0} tk</td><td><button type="button" class="report-delete-timeline" data-model-id="${modelId}" data-entry-date="${clean(goal.dateKey)}" data-entry-kind="goal" data-entry-index="${sourceIndex}" data-entry-description="${clean(goal.description)}" data-entry-status="${clean(goal.status)}" data-entry-amount="${Number(goal.amount) || 0}" data-entry-timestamp="${Number(goal.timestamp) || 0}" aria-label="Apagar meta: ${clean(goal.description)}">Apagar</button></td></tr>`;
  }).join("");
  return `
    <section class="report-card">
      <h2>Linha do tempo de metas</h2>
      <div class="report-table-wrap">
        <table>
          <thead><tr><th>Data/hora</th><th>Tipo</th><th>Descrição</th><th>Status</th><th style="text-align:right;">Valor</th><th>Ação</th></tr></thead>
          <tbody>${goalRows}</tbody>
        </table>
      </div>
      <p class="timeline-delete-status" role="status" aria-live="polite"></p>
    </section>
  `;
}

export function buildPeriodReportHtml(
  summary,
  {
    enableSuspectRemoval = false,
    enableMutedRemoval = false,
    enableModerationRemoval = false,
    enableUserClassificationEdit = false,
    comparisonSummary = null,
  } = {},
) {
  const audienceInterval = summary.isWeekly ? "por semana" : summary.isMonthly ? "por mês" : "por dia";
  const audienceCharts = summary.audienceDays > 0
    ? `
      ${buildInteractiveBarsSvg({
        title: `Novos usuários ${audienceInterval}`,
        subtitle: `${summary.audienceDays} dia(s) com dados`,
        bars: summary.newUserBars,
        showCumulative: false,
        variant: "mint",
        horizontalScroll: true,
      })}
      ${buildInteractiveBarsSvg({
        title: `Usuários recorrentes ${audienceInterval}`,
        subtitle: `${summary.audienceDays} dia(s) com dados`,
        bars: summary.returningUserBars,
        showCumulative: false,
        variant: "violet",
        horizontalScroll: true,
      })}
    `
    : "";
  const tipperCharts = summary.audienceDays > 0
    ? `
      ${buildInteractiveBarsSvg({
        title: `Novos doadores ${audienceInterval}`,
        subtitle: "Contagem diária; a mesma pessoa pode aparecer em dias diferentes",
        bars: summary.newTipperBars || [],
        showCumulative: false,
        variant: "amber",
        horizontalScroll: true,
      })}
      ${buildInteractiveBarsSvg({
        title: `Doadores recorrentes ${audienceInterval}`,
        subtitle: "Contagem diária; a mesma pessoa pode aparecer em dias diferentes",
        bars: summary.returningTipperBars || [],
        showCumulative: false,
        variant: "rose",
        horizontalScroll: true,
      })}
    `
    : "";
  const donors = Array.isArray(summary.donorRows) ? summary.donorRows : [];
  const donorTable = donors.length
    ? `
      <section class="report-card report-card--top-donors">
        <h2>Principais doadores no per\u00edodo</h2>
        <div class="report-table-wrap">
          <table>
            <thead><tr><th>Usu\u00e1rio</th><th style="text-align:right;">Gorjetas</th><th style="text-align:right;">Dias</th><th style="text-align:right;">Tokens</th></tr></thead>
            <tbody>${donors.slice(0, 20).map((donor) => `
              <tr>
                <td>${clean(donor.name)}</td>
                <td style="text-align:right;">${donor.tips || "—"}</td>
                <td style="text-align:right;">${donor.days}</td>
                <td style="text-align:right;">${Math.round(donor.tokens)} tk</td>
              </tr>
            `).join("")}</tbody>
          </table>
        </div>
      </section>
    `
    : "";
  const weekdayStatsByName = new Map(
    (Array.isArray(summary.weekdayStats) ? summary.weekdayStats : [])
      .map((day) => [day.name, day]),
  );
  const hasWeekdayRecords = [...weekdayStatsByName.values()].some((day) => day.days > 0);
  const weekdayTokenBars = hasWeekdayRecords
    ? WEEKDAY_NAMES.map((name) => {
      const day = weekdayStatsByName.get(name);
      const days = day?.days || 0;
      const average = days > 0 ? Math.round(day.tokens / days) : 0;
      return {
        label: name,
        value: average,
        tooltip: days > 0
          ? `${name}: média de ${average} tk/dia em ${days} dia(s)`
          : `${name}: sem registros no período`,
      };
    })
    : [];
  const weekdayTokenChart = weekdayTokenBars.length > 0
    ? buildInteractiveBarsSvg({
      title: "Média de tokens por dia da semana",
      subtitle: "Domingo a sábado · vazios = sem registro",
      bars: weekdayTokenBars,
      showCumulative: false,
      variant: "sunset",
    })
    : "";
  const weekdayPaceChart = (summary.weekdayPaceBars || []).length > 1
    ? buildInteractiveBarsSvg({
      title: "Ritmo médio por dia da semana",
      subtitle: "Tokens por hora líquida acumulada",
      bars: summary.weekdayPaceBars,
      showCumulative: false,
      unitLabel: " tk/h",
      variant: "mint",
    })
    : "";
  const dailyAudienceBars = Array.isArray(summary.dailyAudienceBars)
    ? summary.dailyAudienceBars
    : [];
  const maxDailyPeakViewers = dailyAudienceBars.reduce(
    (max, bar) => Math.max(max, Math.max(0, Number(bar.peakViewers) || 0)),
    0,
  );
  const maxDailyEarnings = dailyAudienceBars.reduce(
    (max, bar) => Math.max(max, Math.max(0, Number(bar.tokens) || 0)),
    0,
  );
  const dailyAudienceComparisonChart = dailyAudienceBars.length > 1
    ? buildCombinedAudienceEarningsChart({
      title: "Público médio e ganhos por dia",
      subtitle: "Linha: público médio • barras: ganhos diários",
      cardClassName: "scm-cyber-card--full-row",
      peakViewers: maxDailyPeakViewers,
      maxEarnings: maxDailyEarnings,
      audiencePoints: dailyAudienceBars.map((bar) => ({
        label: bar.label,
        value: bar.avgViewers,
        tooltip: bar.tooltip,
      })),
      earningsBars: dailyAudienceBars.map((bar) => ({
        label: bar.label,
        value: bar.tokens,
        tooltip: `${bar.label}: ${bar.tokens} tk em ganhos`,
      })),
      horizontalScroll: true,
    })
    : "";
  const dailyPeakAudienceChart = dailyAudienceBars.length > 0
    ? buildInteractiveBarsSvg({
      title: "Picos de espectadores por dia",
      subtitle: `${dailyAudienceBars.length} dia(s) com dados`,
      bars: dailyAudienceBars.map((bar) => ({
        label: bar.label,
        value: bar.peakViewers,
        tooltip: `${bar.label}: pico de ${bar.peakViewers} espectadores`,
      })),
      showCumulative: false,
      unitLabel: " espectadores",
      variant: "rose",
      horizontalScroll: true,
    })
    : "";
  const dailyPaceChart = (summary.dailyPaceBars || []).length > 0
    ? buildInteractiveBarsSvg({
      title: "Ritmo de ganhos por dia",
      subtitle: "Tk/h normalizados pelo tempo líquido",
      bars: summary.dailyPaceBars,
      showCumulative: false,
      unitLabel: " tk/h",
      variant: "sunset",
      horizontalScroll: true,
    })
    : "";
  const hourlyPaceChart = (summary.hourlyPaceBars || []).length > 0
    ? buildInteractiveBarsSvg({
      title: "Ritmo de ganhos por horário",
      subtitle: "Média de tk/h por hora ativa",
      bars: buildHourlyAxisBars(summary.hourlyPaceBars),
      showCumulative: false,
      unitLabel: " tk/h",
      variant: "default",
      showAllLabels: true,
    })
    : "";
  const activeDaysForHourlyAverage = Math.max(0, Number(summary.activeDays) || 0);
  const hourlyTokenBars = Array.isArray(summary.hourlyBars) ? summary.hourlyBars : [];
  const hourlyAverageBars = activeDaysForHourlyAverage > 0
    ? hourlyTokenBars.map((hour) => {
      const tokens = Math.max(0, Number(hour.value) || 0);
      const average = Math.round(tokens / activeDaysForHourlyAverage);
      return {
        label: hour.label,
        value: average,
        tooltip: `${hour.label}: média de ${average} tk por dia ativo (${tokens} tk em ${activeDaysForHourlyAverage} dias)`,
      };
    })
    : [];
  const hourlyAverageChart = hourlyAverageBars.some((bar) => bar.value > 0)
    ? buildInteractiveBarsSvg({
      title: "Média de tokens por horário",
      subtitle: `Média por dia ativo · ${activeDaysForHourlyAverage} dias`,
      bars: hourlyAverageBars,
      showCumulative: false,
      unitLabel: " tk/dia",
      variant: "mint",
      showAllLabels: true,
    })
    : "";
  const weekdayRows = summary.weekdayStats.map((day) => `
    <tr>
      <td>${clean(day.name)}</td>
      <td style="text-align:right;">${day.days > 0 ? `${Math.round(day.tokens / day.days)} tk` : "—"}</td>
      <td style="text-align:right;">${day.viewerSamples > 0 ? Math.round(day.viewerSum / day.viewerSamples) : "—"}</td>
      <td style="text-align:right;">${day.days > 0 ? day.peakViewers : "—"}</td>
      <td style="text-align:right;">${day.days}</td>
    </tr>
  `).join("");
  const kingRows = (summary.roomKingRows || []).map((king) => `
    <tr>
      <td>${clean(king.dateBr)}</td>
      <td>${clean(king.name)}</td>
      <td style="text-align:right;">${Math.round(Number(king.tokens) || 0) > 0 ? `${Math.round(Number(king.tokens) || 0)} tk` : "Sem valor"}</td>
      <td>${clean(getRoomKingSourceLabel(king.valueSource))}</td>
    </tr>
  `).join("") || `<tr><td colspan="4" class="empty-cell">Sem registros de rei neste período.</td></tr>`;
  const bestTip = summary.bestTip;
  const largestTipChart = summary.largestTipBars?.length
    ? buildInteractiveBarsSvg({
      title: `Maior gorjeta ${summary.isWeekly ? "por semana" : summary.isMonthly ? "por mês" : "por dia"}`,
      subtitle: "Valor máximo registrado em cada intervalo",
      bars: summary.largestTipBars,
      showCumulative: false,
      variant: "amber",
      horizontalScroll: true,
    })
    : "";
  const topTipsChart = summary.topTipRows?.length
    ? buildReportHorizontalChart({
      title: "Maiores gorjetas individuais",
      subtitle: "Top 10 do período",
      accentColor: "#fbbf24",
      rows: summary.topTipRows.map((tip, index) => {
        const [color, secondaryColor] = RANKING_PODIUM_COLORS[index] || ["#fbbf24", "#f97316"];
        return {
          label: formatTopTipLabel(tip, index, tip.dateBr),
          value: tip.tokens,
          color,
          secondaryColor,
        };
      }),
    })
    : "";
  const audienceHourChart = summary.audienceHourBars?.length
    ? buildInteractiveBarsSvg({
      title: "Média de espectadores por horário",
      subtitle: "Média ponderada pelas amostras do período",
      bars: buildHourlyAxisBars(summary.audienceHourBars),
      showCumulative: false,
      variant: "default",
      showAllLabels: true,
    })
    : "";
  const listedUsersHourChart = summary.listedUsersHourBars?.length
    ? buildInteractiveBarsSvg({
      title: "Média de usuários listados por horário",
      subtitle: "Média ponderada pelas amostras do período",
      bars: buildHourlyAxisBars(summary.listedUsersHourBars),
      showCumulative: false,
      variant: "mint",
      showAllLabels: true,
    })
    : "";
  const tokensUsersHourChart = summary.tokensUsersHourBars?.length
    ? buildInteractiveBarsSvg({
      title: "Média de usuários com tokens por horário",
      subtitle: "Média ponderada pelas amostras do período",
      bars: buildHourlyAxisBars(summary.tokensUsersHourBars),
      showCumulative: false,
      unitLabel: " usuários",
      variant: "rose",
      showAllLabels: true,
    })
    : "";
  const tokensUsersDayChart = summary.tokensUsersDayBars?.length
    ? buildInteractiveBarsSvg({
      title: "Média de usuários com tokens por dia",
      subtitle: "Média das amostras registradas em cada data",
      bars: summary.tokensUsersDayBars,
      showCumulative: false,
      unitLabel: " usuários",
      variant: "violet",
      horizontalScroll: true,
    })
    : "";
  const tokensUsersWeekdayChart = summary.tokensUsersWeekdayBars?.length
    ? buildInteractiveBarsSvg({
      title: "Média de usuários com tokens por dia da semana",
      subtitle: "Domingo a sábado · vazios = sem registro",
      bars: summary.tokensUsersWeekdayBars,
      showCumulative: false,
      unitLabel: " usuários",
      variant: "rose",
      showAllLabels: true,
    })
    : "";
  const tokensUsersPeakHourChart = summary.tokensUsersPeakHourBars?.length
    ? buildInteractiveBarsSvg({
      title: "Pico de usuários com tokens por horário",
      subtitle: "Maior contagem registrada em cada hora",
      bars: buildHourlyAxisBars(summary.tokensUsersPeakHourBars),
      showCumulative: false,
      unitLabel: " usuários",
      variant: "amber",
      showAllLabels: true,
    })
    : "";
  const liveSessionRows = Array.isArray(summary.liveSessionRows)
    ? summary.liveSessionRows
    : [];
  const liveSessionCount = liveSessionRows.length;
  const topGainLives = liveSessionRows
    .filter((session) => session.tokens > 0)
    .sort((a, b) => b.tokens - a.tokens)
    .slice(0, 20);
  const liveGainChart = topGainLives.length > 1
    ? buildReportHorizontalChart({
      title: "Ganhos por live",
      subtitle: `Top ${topGainLives.length} · ganhos totais`,
      accentColor: "#38bdf8",
      unit: " tk",
      maxVisibleRows: 10,
      rows: topGainLives.map((session, index) => ({
        label: session.label,
        value: session.tokens,
        color: index === 0 ? "#38bdf8" : "#818cf8",
        tooltip: `${session.label}: ${session.tokens} tk em ganhos`,
      })),
    })
    : "";
  const bruteDurationDayChart = buildInteractiveBarsSvg({
    title: summary.isWeekly
      ? "Tempo bruto de live por semana"
      : summary.isMonthly
        ? "Tempo bruto de live por mês"
        : "Tempo bruto de live por dia",
    subtitle: `${summary.bruteDurationDayBars?.length || 0} intervalo(s)`,
    bars: (summary.bruteDurationDayBars || []).map((bar) => ({
      ...bar,
      displayValue: formatReportDuration(Math.round(Number(bar.value) || 0) * 60),
    })),
    showCumulative: false,
    unitLabel: "min",
    variant: "amber",
    horizontalScroll: true,
    scrollableHeight: 220,
  });
  const durationDayChart = buildInteractiveBarsSvg({
    title: summary.isWeekly
      ? "Tempo líquido de live por semana"
      : summary.isMonthly
        ? "Tempo líquido de live por mês"
        : "Tempo líquido de live por dia",
    subtitle: `${summary.durationDayBars?.length || 0} intervalo(s)`,
    bars: (summary.durationDayBars || []).map((bar) => ({
      ...bar,
      displayValue: formatReportDuration(Math.round(Number(bar.value) || 0) * 60),
    })),
    showCumulative: false,
    unitLabel: "min",
    variant: "violet",
    horizontalScroll: true,
    scrollableHeight: 220,
  });
  const liveDurationChart = liveSessionCount > 1
    ? buildInteractiveBarsSvg({
      title: "Duração por live no período",
      subtitle: `Top ${Math.min(20, liveSessionCount)} lives por duração registrada`,
      bars: [...liveSessionRows]
        .sort((a, b) => b.durationSeconds - a.durationSeconds)
        .slice(0, 20)
        .map((session) => ({
          label: session.startedAt,
          value: Math.round(session.durationSeconds / 60),
          displayValue: formatReportDuration(session.durationSeconds),
          tooltip: `${session.tooltip} · duração ${formatReportDuration(session.durationSeconds)}`,
        })),
      showCumulative: false,
      unitLabel: "min",
      variant: "amber",
      horizontalScroll: true,
      scrollableHeight: 220,
    })
    : "";
  const periodComparisonMetrics = comparisonSummary
    ? [
      {
        label: "Ganhos em tokens",
        current: summary.totalPeriodTokens,
        previous: comparisonSummary.totalPeriodTokens,
        unit: "tk",
      },
      {
        label: "Média por dia ativo",
        current: summary.avgPerActiveDay,
        previous: comparisonSummary.avgPerActiveDay,
        unit: "tk/dia",
      },
      {
        label: "Dias ativos",
        current: summary.activeDays,
        previous: comparisonSummary.activeDays,
        unit: "dias",
      },
    ]
    : [];
  if (
    comparisonSummary &&
    Number(summary.periodAvgViewers) > 0 &&
    Number(comparisonSummary.periodAvgViewers) > 0
  ) {
    periodComparisonMetrics.push({
      label: "Média de espectadores",
      current: summary.periodAvgViewers,
      previous: comparisonSummary.periodAvgViewers,
      unit: "espectadores",
    });
  }
  if (
    comparisonSummary &&
    Number(summary.maxPeak) > 0 &&
    Number(comparisonSummary.maxPeak) > 0
  ) {
    periodComparisonMetrics.push({
      label: "Pico de espectadores",
      current: summary.maxPeak,
      previous: comparisonSummary.maxPeak,
      unit: "espectadores",
    });
  }
  if (summary.bestTokenHour && comparisonSummary?.hourlyBars) {
    const previousHour = comparisonSummary.hourlyBars.find(
      (hour) => hour.label === summary.bestTokenHour.label,
    );
    if (previousHour && summary.activeDays > 0 && comparisonSummary.activeDays > 0) {
      periodComparisonMetrics.push({
        label: `Média no melhor horário (${summary.bestTokenHour.label})`,
        current: summary.bestTokenHour.tokens / summary.activeDays,
        previous: previousHour.value / comparisonSummary.activeDays,
        unit: "tk/dia",
      });
    }
  }
  if (summary.bestLiveByPace && comparisonSummary?.bestLiveByPace) {
    periodComparisonMetrics.push({
      label: "Melhor ritmo entre lives",
      current: summary.bestLiveByPace.tokensPerHour,
      previous: comparisonSummary.bestLiveByPace.tokensPerHour,
      unit: "tk/h",
    });
  }
  const periodComparisonInsights = comparisonSummary
    ? buildComparisonInsights(
      periodComparisonMetrics,
      `Insights · ${summary.start}–${summary.end} vs. ${comparisonSummary.start}–${comparisonSummary.end}`,
    )
    : "";
  const periodComparisonCharts = comparisonSummary
    ? `
      ${buildInteractiveBarsSvg({
        title: "Comparação da média diária de tokens",
        subtitle: "Média por dia ativo em cada período",
        bars: [
          {
            label: "Período A",
            value: summary.avgPerActiveDay,
            tooltip: `${summary.start} a ${summary.end}: média ${summary.avgPerActiveDay} tk por dia ativo`,
          },
          {
            label: "Período B",
            value: comparisonSummary.avgPerActiveDay,
            tooltip: `${comparisonSummary.start} a ${comparisonSummary.end}: média ${comparisonSummary.avgPerActiveDay} tk por dia ativo`,
          },
        ],
        showCumulative: false,
        variant: "sunset",
      })}
      ${Number(summary.periodAvgViewers) > 0 && Number(comparisonSummary.periodAvgViewers) > 0
        ? buildInteractiveBarsSvg({
          title: "Comparação da média de espectadores",
          subtitle: "Média ponderada pelas amostras",
          bars: [
            {
              label: "Período A",
              value: summary.periodAvgViewers,
              tooltip: `${summary.start} a ${summary.end}: média de ${summary.periodAvgViewers} espectadores`,
            },
            {
              label: "Período B",
              value: comparisonSummary.periodAvgViewers,
              tooltip: `${comparisonSummary.start} a ${comparisonSummary.end}: média de ${comparisonSummary.periodAvgViewers} espectadores`,
            },
          ],
          showCumulative: false,
          variant: "mint",
        })
        : ""}
    `
    : "";
  const weekdayTokenDifference = summary.bestTokenWeekday
    ? getPercentDifference(summary.bestTokenWeekday.avg, summary.avgPerActiveDay)
    : null;
  const weekdayAudienceDifference = summary.busiestWeekday
    ? getPercentDifference(summary.busiestWeekday.avg, summary.periodAvgViewers)
    : null;
  const timedLiveSessions = liveSessionRows.filter((session) => session.durationSeconds > 0);
  const livePaceAverage = timedLiveSessions
    .reduce((sum, session) => sum + session.tokensPerHour, 0);
  const livePaceCount = timedLiveSessions.length;
  const livePaceDifference = summary.bestLiveByPace && livePaceCount > 1
    ? getPercentDifference(
      summary.bestLiveByPace.tokensPerHour,
      livePaceAverage / livePaceCount,
    )
    : null;
  const periodDayCount = Array.isArray(summary.dayBars) ? summary.dayBars.length : 0;
  const activeDayCount = Math.min(
    periodDayCount,
    Math.max(0, Number(summary.activeDays) || 0),
  );
  const activeDayPct = periodDayCount > 0
    ? Math.round((activeDayCount / periodDayCount) * 100)
    : null;
  const activeDateLabels = Array.isArray(summary.activeDayDates)
    ? summary.activeDayDates.slice(0, 4).map(clean)
    : [];
  const activeDateList = activeDateLabels.length <= 1
    ? activeDateLabels[0] || ""
    : activeDateLabels.length === 2
      ? `${activeDateLabels[0]} e ${activeDateLabels[1]}`
      : `${activeDateLabels.slice(0, -1).join(", ")} e ${activeDateLabels[activeDateLabels.length - 1]}`;
  const remainingActiveDays = Math.max(0, activeDayCount - activeDateLabels.length);
  const activeDaysInsight = activeDayPct === null
    ? ""
    : activeDayCount === 0
      ? `Nenhum dia do período teve registros (0 de ${periodDayCount}; 0%).`
      : activeDayCount === 1 && activeDateLabels.length === 1
        ? `Houve registros em ${activeDateLabels[0]} (1 de ${periodDayCount} dias do período; ${activeDayPct}%).`
        : `Houve registros em ${activeDayCount} de ${periodDayCount} dias do período (${activeDayPct}%)${activeDateList ? `: ${activeDateList}${remainingActiveDays > 0 ? ` e mais ${remainingActiveDays} dias` : ""}` : ""}.`;
  const totalPeriodTokens = Math.max(0, Number(summary.totalPeriodTokens) || 0);
  const bestDayTokens = Math.max(0, Number(summary.bestDay?.tokens) || 0);
  const bestDayShare = totalPeriodTokens > 0 && bestDayTokens <= totalPeriodTokens
    ? Math.round((bestDayTokens / totalPeriodTokens) * 100)
    : null;
  const hourlyTokenTotal = (Array.isArray(summary.hourlyBars) ? summary.hourlyBars : [])
    .reduce((sum, hour) => sum + Math.max(0, Number(hour.value) || 0), 0);
  const bestHourTokens = Math.max(0, Number(summary.bestTokenHour?.tokens) || 0);
  const bestHourShare = summary.bestTokenHour &&
    hourlyTokenTotal > 0 &&
    bestHourTokens <= hourlyTokenTotal
    ? Math.round((bestHourTokens / hourlyTokenTotal) * 100)
    : null;
  const audienceDayCount = Math.min(
    periodDayCount,
    Math.max(0, Number(summary.audienceDays) || 0),
  );
  const periodInsights = buildReportInsights("Insights do período", [
    activeDaysInsight,
    bestDayShare !== null && bestDayTokens > 0
      ? `O melhor dia foi ${clean(summary.bestDay.dateBr)}, concentrando ${bestDayShare}% dos tokens do período.`
      : "",
    periodDayCount > 0 && audienceDayCount < periodDayCount
      ? `Dados de público foram registrados em ${audienceDayCount} de ${periodDayCount} dias; as métricas de audiência usam esse recorte.`
      : "",
    bestHourShare !== null && bestHourShare > 0
      ? `Entre os registros por horário, ${summary.bestTokenHour.label} concentrou ${bestHourShare}% dos tokens contabilizados por hora.`
      : "",
    weekdayTokenDifference !== null && weekdayTokenDifference !== 0
      ? `${summary.bestTokenWeekday.name} teve média diária ${Math.abs(weekdayTokenDifference)}% ${weekdayTokenDifference >= 0 ? "acima" : "abaixo"} da média de dias ativos.`
      : "",
    weekdayAudienceDifference !== null && weekdayAudienceDifference !== 0
      ? `${summary.busiestWeekday.name} teve público médio ${Math.abs(weekdayAudienceDifference)}% ${weekdayAudienceDifference >= 0 ? "acima" : "abaixo"} da média do período.`
      : "",
    livePaceDifference !== null && livePaceDifference > 0
      ? `${summary.bestLiveByPace.label} teve ritmo ${livePaceDifference}% acima da média de todas as lives com duração registrada.`
      : "",
  ]);
  const periodHero = buildReportHero({
    name: summary.modelName || "Modelo",
    eyebrow: "Resumo do período",
    subtitle: `${summary.start}–${summary.end}`,
    badges: [
      { label: `${Math.round(Number(summary.totalPeriodTokens) || 0)} tk`, className: "report-hero-badge--tokens" },
      { label: `${summary.activeDays} dias ativos`, className: "report-hero-badge--status" },
      { label: `${Math.round(Number(summary.periodAvgViewers) || 0)} espectadores médios`, className: "report-hero-badge--pace" },
    ],
  });

  return `
    ${periodHero}
    ${buildSummaryStrip([
      { label: "Tokens", value: `${Math.round(summary.totalPeriodTokens)} tk`, tone: "cyan", icon: "tokens" },
      { label: "Horas líquidas", value: formatReportDuration(summary.periodNetSeconds), note: `${summary.activeDays} dias ativos`, tone: "purple", icon: "duration" },
      { label: "Tokens/hora", value: `${summary.audienceEfficiency?.tokensPerNetHour || 0} tk/h`, tone: "orange", icon: "pace" },
      { label: "Doadores", value: String(Array.isArray(summary.donorRows) ? summary.donorRows.length : 0), note: "usuários únicos", tone: "pink", icon: "audience" },
      { label: "Gorjetas", value: String(Math.round(Number(summary.totalTips) || 0)), note: "registradas", tone: "amber", icon: "tips" },
      { label: "Mensagens", value: String(Math.round(Number(summary.totalMessages) || 0)), tone: "blue", icon: "messages" },
    ])}
    <div class="metric-grid">
      <div class="metric-card metric-card--highlight"><small>Melhor dia</small><strong>${clean(summary.bestDay.dateBr)} · ${summary.bestDay.tokens} tk</strong></div>
      <div class="metric-card metric-card--audience"><small>Maior pico de espectadores</small><strong>${summary.maxPeak}</strong></div>
      <div class="metric-card metric-card--audience"><small>Dia com maior público médio</small><strong>${summary.busiestWeekday ? `${clean(summary.busiestWeekday.name)} · ${Math.round(summary.busiestWeekday.avg)} espectadores` : "—"}</strong></div>
      <div class="metric-card metric-card--highlight"><small>Melhor dia da semana</small><strong>${summary.bestTokenWeekday ? `${clean(summary.bestTokenWeekday.name)} · ${Math.round(summary.bestTokenWeekday.avg)} tk/dia` : "—"}</strong></div>
      <div class="metric-card metric-card--pace"><small>Melhor horário</small><strong>${summary.bestTokenHour ? `${clean(summary.bestTokenHour.label)} · ${summary.bestTokenHour.tokens} tk` : "—"}</strong></div>
      <div class="metric-card metric-card--audience"><small>Horário com maior média de espectadores</small><strong>${summary.bestAudienceHour ? `${clean(summary.bestAudienceHour.label)} · ${summary.bestAudienceHour.viewers}` : "—"}</strong></div>
      <div class="metric-card metric-card--highlight"><small>Maior gorjeta no período</small><strong>${bestTip ? `${clean(bestTip.username)} · ${Math.round(bestTip.tokens)} tk` : "—"}</strong>${bestTip ? `<small>${clean(bestTip.type)} · ${clean(bestTip.dateBr)}</small>` : ""}</div>
      ${summary.bestLiveByTokens ? `<div class="metric-card metric-card--income"><small>Live com mais tokens</small><strong>${clean(summary.bestLiveByTokens.label)} · ${Math.round(summary.bestLiveByTokens.tokens)} tk</strong></div>` : ""}
      ${summary.bestLiveByPace ? `<div class="metric-card metric-card--pace"><small>Live com melhor ritmo</small><strong>${clean(summary.bestLiveByPace.label)} · ${Math.round(summary.bestLiveByPace.tokensPerHour)} tk/h</strong></div>` : ""}
    </div>

    ${periodInsights}
    ${periodComparisonInsights}
    ${buildAudienceConversionHtml(summary.audienceConversion)}
    ${buildAudienceEfficiencyHtml(summary)}

    ${buildShowsSection(
      summary.showCounts,
      summary.showStats,
      "Resumo dos Shows no período",
      "Quantidade, ganhos estimados e participantes dos shows registrados no período.",
      { compact: true, groupByDate: true },
    )}
    ${buildReportChartGroup(
      "Tendências e ganhos",
      "Tokens e ritmo por período, horário e categoria.",
      "gains",
      [
        buildInteractiveBarsSvg({
          title: summary.isWeekly ? "Ganhos por semana" : summary.isMonthly ? "Ganhos por mês" : "Ganhos por data",
          subtitle: `${summary.chartBars.length} intervalo(s)`,
          bars: summary.chartBars,
          variant: "sunset",
          showAllValueLabels: true,
          horizontalScroll: true,
          scrollableHeight: 220,
        }),
        weekdayTokenChart,
        dailyPaceChart,
        weekdayPaceChart,
        hourlyPaceChart,
        buildInteractiveBarsSvg({
          title: "Tokens por horário",
          subtitle: "Acumulado no período",
          bars: summary.hourlyBars,
          showCumulative: false,
          variant: "amber",
          showAllLabels: true,
        }),
        hourlyAverageChart,
        largestTipChart,
        buildGainTypeChart(summary.eventSummaryTotals, summary.eventSummaryDays),
      ],
    )}
    ${buildReportChartGroup(
      "Público e usuários",
      "Evolução de espectadores, usuários e recorrência.",
      "audience",
      [
        dailyAudienceComparisonChart,
        dailyPeakAudienceChart,
        audienceHourChart,
        listedUsersHourChart,
        tokensUsersHourChart,
        tokensUsersDayChart,
        tokensUsersWeekdayChart,
        tokensUsersPeakHourChart,
        audienceCharts,
        buildReportUsersChart(summary.periodUserPeak, summary.periodUserAvg, "Pico / média no período"),
      ],
    )}
    ${buildReportChartGroup(
      "Lives e duração",
      "Frequência, tempo ao vivo, ganhos e ritmo por live.",
      "lives",
      [
        buildNeonDonutGauge({
          label: "Frequência de lives",
          sublabel: `${summary.activeDays} de ${summary.dayBars.length} dias`,
          percent: summary.activeRatioPct,
        }),
        bruteDurationDayChart,
        durationDayChart,
        liveDurationChart,
        liveGainChart,
      ],
    )}
    ${buildReportChartGroup(
      "Doadores e recorrência",
      "Maiores gorjetas individuais e principais contribuições do período.",
      "events",
      [topTipsChart, tipperCharts, donorTable],
    )}
    ${buildReportChartGroup(
      "Comparação entre períodos",
      "Variação das principais métricas em relação ao período anterior.",
      "comparison",
      [periodComparisonCharts],
    )}

    ${buildPeriodAdditionalMetricsHtml(
      summary,
      enableSuspectRemoval,
      true,
      true,
      buildReportLeaguesChart(summary.periodLeaguePeak, summary.periodLeagueAvg, "Pico / média no período"),
      enableModerationRemoval,
      enableMutedRemoval,
      enableUserClassificationEdit,
    )}
    ${buildReportChartGroup(
      "Padrões de atividade",
      "Distribuição de tokens, eventos e moderação por dia e horário.",
      "activity",
      [
        buildHeatmapHtml(summary.heatmap),
        buildActivityTimelineHtml(summary.activityTimeline),
      ],
    )}
    ${buildEngagementTableHtml(summary)}
    ${buildLeagueEngagementHtml(summary.leagueEngagementRows)}
    ${buildGoalShowTimelineHtml(summary)}

    <section class="report-card">
      <h2>Comparação por dia da semana</h2>
      <div class="report-table-wrap">
        <table>
          <thead><tr><th>Dia</th><th style="text-align:right;">Média tokens/dia</th><th style="text-align:right;">Média espectadores</th><th style="text-align:right;">Pico</th><th style="text-align:right;">Dias</th></tr></thead>
          <tbody>${weekdayRows}</tbody>
        </table>
      </div>
    </section>

    <section class="report-card">
      <h2>Rei da sala por dia</h2>
      <div class="report-table-wrap">
        <table>
          <thead><tr><th>Data</th><th>Rei</th><th style="text-align:right;">Tokens</th><th>Origem do valor</th></tr></thead>
          <tbody>${kingRows}</tbody>
        </table>
      </div>
    </section>
  `;
}
