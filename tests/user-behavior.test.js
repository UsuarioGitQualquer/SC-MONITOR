import assert from "node:assert/strict";
import test from "node:test";
import { assessUserBehavior } from "../src/core/user-behavior.js";

const visitStart = 1_700_000_000_000;
const twentyMinutes = 20 * 60 * 1000;

test("flags long inactive visits with generic names using the grey-user score", () => {
  const assessment = assessUserBehavior(
    "user123",
    { _currentVisitStart: visitStart },
    visitStart + twentyMinutes,
  );

  assert.equal(assessment.suspicionScore, 40);
  assert.equal(assessment.suspicionLevel, "Alto (Nome genérico ou numérico)");
  assert.equal(assessment.timeInRoomMinutes, 20);
});

test("scores synchronized entries and exits after a long inactive visit", () => {
  const assessment = assessUserBehavior(
    "RegularViewer",
    { _currentVisitStart: visitStart, syncExits: 1, syncReturns: 1 },
    visitStart + twentyMinutes,
  );

  assert.equal(assessment.suspicionScore, 40);
  assert.equal(assessment.suspicionLevel, "Alto (Entradas/saídas sincronizadas)");
});

test("does not flag active users or inactivity without another suspicious signal", () => {
  const now = visitStart + twentyMinutes;

  assert.equal(
    assessUserBehavior(
      "RegularViewer",
      { _currentVisitStart: visitStart },
      now,
    ),
    null,
  );
  assert.equal(
    assessUserBehavior(
      "user123",
      { _currentVisitStart: visitStart, messages: 1 },
      now,
    ),
    null,
  );
  assert.equal(
    assessUserBehavior(
      "user123",
      { _currentVisitStart: visitStart + 1_000 },
      now,
    ),
    null,
  );
});
