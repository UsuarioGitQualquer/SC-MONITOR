import assert from "node:assert/strict";
import test from "node:test";
import {
  buildModerationLogRows,
  buildModerationTagsHtml,
  buildMutedUserRows,
  filterMutedUsersByDate,
  buildSuspectBotRows,
} from "../src/ui/moderation/moderation-view.js";

test("renders muted user details with at most two recent messages", () => {
  const html = buildMutedUserRows([
    {
      username: "<user>",
      mutedBy: "Moderator",
      time: "09:00",
      recentMessages: ["first", "second", "third"],
    },
  ]);

  assert.match(html, /&lt;user&gt;/);
  assert.match(html, /"first"/);
  assert.match(html, /"second"/);
  assert.doesNotMatch(html, /third/);
  assert.match(buildMutedUserRows([]), /Nenhum usuário silenciado/);
});

test("renders muted users newest-first and preserves original removal indexes", () => {
  const html = buildMutedUserRows([
    { username: "Older", mutedBy: "Moderator", timestamp: 100 },
    { username: "Newer", mutedBy: "Moderator", timestamp: 200 },
  ]);

  assert.ok(html.indexOf("Newer") < html.indexOf("Older"));
  assert.match(html, /data-index="1"/);
  assert.match(html, /data-index="0"/);
});

test("filters muted users to the selected current date and deleted records", () => {
  const deletedTimestamp = Date.parse("2026-11-27T13:00:00-03:00");
  const muted = filterMutedUsersByDate([
    { username: "Today", mutedBy: "Moderator", timestamp: Date.parse("2026-11-27T12:00:00-03:00") },
    { username: "Yesterday", mutedBy: "Moderator", timestamp: Date.parse("2026-11-26T12:00:00-03:00") },
    { username: "Deleted", mutedBy: "Moderator", timestamp: deletedTimestamp },
  ], "2026-11-27", [`deleted|${deletedTimestamp}`]);

  assert.equal(muted.length, 1);
  assert.equal(muted.some((item) => item.username === "Today"), true);
  assert.equal(muted.some((item) => item.username === "Yesterday"), false);
  assert.equal(muted.some((item) => item.username === "Deleted"), false);
});

test("renders moderation logs newest-first with stable removal IDs", () => {
  const html = buildModerationLogRows([
    { id: "older-log", user: "older", message: "old", status: "FALHA" },
    { id: "newer-log", user: "newer", message: "<unsafe>", status: "PENDENTE" },
  ]);

  assert.ok(html.indexOf("newer") < html.indexOf("older"));
  assert.match(html, /data-log-id="newer-log"/);
  assert.match(html, /data-log-id="older-log"/);
  assert.match(html, /&lt;unsafe&gt;/);
  assert.match(html, /color: #ff7b00/);
  assert.match(buildModerationLogRows([]), /Nenhuma mensagem moderada/);
});

test("escapes moderation keywords and suspect usernames", () => {
  const tags = buildModerationTagsHtml(["<spam>"]);
  const suspects = buildSuspectBotRows([
    {
      username: '"><script>',
      suspicionLevel: "Crítico",
      league: "Cinza",
      timeInRoomMinutes: 25,
      messages: 0,
      tokens: 0,
      consecutiveDays: 2,
    },
  ]);

  assert.match(tags, /&lt;spam&gt;/);
  assert.match(suspects, /data-username="&quot;&gt;&lt;script&gt;"/);
  assert.match(suspects, /color: #ff2a6d/);
  assert.match(suspects, /2 dias seguidos/);
  assert.doesNotMatch(suspects, /<script>/);
  assert.match(buildModerationTagsHtml([]), /Nenhuma palavra\/frase proibida/);
  assert.match(buildSuspectBotRows([]), /Nenhum espectador suspeito/);
});
