import assert from "node:assert/strict";
import test from "node:test";
import { assessUserBehavior } from "../src/core/user-behavior.js";

const visitStart = 1_700_000_000_000;
const twentyMinutes = 20 * 60 * 1000;

test("requires a generic name plus very long inactivity before creating an alert", () => {
  const user = {
    _currentVisitStart: visitStart,
    _visitMessagesStart: 0,
    _visitTokensStart: 0,
    messages: 0,
    tokens: 0,
  };

  assert.equal(assessUserBehavior("user123", user, visitStart + twentyMinutes), null);
  assert.equal(assessUserBehavior("user123", user, visitStart + 60 * 60 * 1000), null);

  const assessment = assessUserBehavior(
    "user123",
    user,
    visitStart + 2 * 60 * 60 * 1000,
  );
  assert.equal(assessment.suspicionScore, 20);
  assert.equal(
    assessment.suspicionLevel,
    "Padrão de nome + permanência prolongada sem atividade",
  );
  assert.equal(assessment.timeInRoomMinutes, 120);
  assert.deepEqual(assessment.signals, [
    "generic-name-pattern",
    "prolonged-inactivity",
  ]);
  assert.equal(assessment.observedAt, visitStart + 2 * 60 * 60 * 1000);
});

test("does not treat a year-like suffix as a generic bot name", () => {
  assert.equal(
    assessUserBehavior(
      "RegularViewer1988",
      {
        _currentVisitStart: visitStart,
        _visitMessagesStart: 0,
        _visitTokensStart: 0,
        messages: 0,
        tokens: 0,
      },
      visitStart + 2 * 60 * 60 * 1000,
    ),
    null,
  );
});

test("requires repeated transitions and prolonged inactivity for a name without a pattern", () => {
  const user = {
    _currentVisitStart: visitStart,
    _visitMessagesStart: 0,
    _visitTokensStart: 0,
    messages: 0,
    tokens: 0,
    syncExits: 1,
    syncReturns: 1,
  };

  assert.equal(assessUserBehavior("RegularViewer", user, visitStart + twentyMinutes), null);

  const assessment = assessUserBehavior(
    "RegularViewer",
    user,
    visitStart + 60 * 60 * 1000,
  );

  assert.equal(assessment.suspicionScore, 25);
  assert.equal(
    assessment.suspicionLevel,
    "Permanência sem atividade + transições repetidas",
  );
  assert.deepEqual(assessment.signals, [
    "prolonged-inactivity",
    "repeated-sync-transitions",
  ]);
});

test("does not treat one synchronization transition as independent evidence", () => {
  assert.equal(
    assessUserBehavior(
      "RegularViewer",
      {
        _currentVisitStart: visitStart,
        _visitMessagesStart: 0,
        _visitTokensStart: 0,
        messages: 0,
        tokens: 0,
        syncExits: 1,
      },
      visitStart + 4 * 60 * 60 * 1000,
    ),
    null,
  );
});

test("does not flag active users or inactivity without another suspicious signal", () => {
  const now = visitStart + twentyMinutes;

  assert.equal(
    assessUserBehavior(
      "RegularViewer",
      {
        _currentVisitStart: visitStart,
        _visitMessagesStart: 0,
        _visitTokensStart: 0,
        messages: 0,
        tokens: 0,
      },
      now,
    ),
    null,
  );
  assert.equal(
    assessUserBehavior(
      "user123",
      {
        _currentVisitStart: visitStart,
        _visitMessagesStart: 0,
        _visitTokensStart: 0,
        messages: 1,
        tokens: 0,
      },
      now,
    ),
    null,
  );
  assert.equal(
    assessUserBehavior(
      "user123",
      {
        _currentVisitStart: visitStart + 1_000,
        _visitMessagesStart: 0,
        _visitTokensStart: 0,
        messages: 0,
        tokens: 0,
      },
      now,
    ),
    null,
  );
});

test("does not treat missing activity counters as zero", () => {
  assert.equal(
    assessUserBehavior(
      "user123",
      { _currentVisitStart: visitStart },
      visitStart + 60 * 60 * 1000,
    ),
    null,
  );
});
