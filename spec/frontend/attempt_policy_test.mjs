import assert from "node:assert/strict";
import { test } from "node:test";
import {
  compile,
  validate,
} from "../../app/frontend/components/attemptPolicy.js";

const policy = { max_attempts: 3, parallel_attempts: 1, initial_attempts: 1 };

test("a pass after a failure has a different reason from a clean pass", () => {
  const decide =
    compile(`cel.bind(done, attempts.completed >= policy.max_attempts,
    attempts.passed >= 1 ? (attempts.failed >= 1 ? pass("flaky") : PASS) : done ? FAIL : CONTINUE)`);
  assert.equal(validate(decide, policy), null);
  assert.equal(decide(policy, 1, 1, 0), "PASS (flaky)");
  assert.equal(decide(policy, 1, 0, 1), "PASS (passed)");
  assert.equal(decide(policy, 0, 1, 1), "CONTINUE");
  assert.equal(decide(policy, 0, 1, 2), "FAIL (failed)");
});

test("parallel completions can skip a decision in the initial wave or on retry", () => {
  const decide = compile(
    "attempts.passed == 1 ? PASS : attempts.failed + attempts.errored == policy.max_attempts ? FAIL : CONTINUE",
  );
  const two = { ...policy, max_attempts: 2, parallel_attempts: 2 };
  assert.equal(validate(decide, two), null);
  assert.match(validate(decide, { ...two, initial_attempts: 2 }), /2 passed/);
  assert.equal(validate(decide, policy), null);
  assert.match(
    validate(decide, { ...policy, parallel_attempts: 2 }),
    /2 passed/,
  );
});

test("a verdict for one input doesn't guarantee a usable policy", () => {
  for (const [expression, problem, verdict] of [
    ["PASS", /never fail/, "PASS (passed)"],
    ["FAIL", /never pass/, "FAIL (failed)"],
    ["CONTINUE", /no attempts left/, "CONTINUE"],
    [
      "attempts.passed > 0 ? PASS : attempts.completed > 0 ? FAIL : CONTINUE",
      /always finishes/,
      "PASS (passed)",
    ],
  ]) {
    const decide = compile(expression);
    assert.match(validate(decide, policy), problem);
    assert.equal(decide(policy, 1, 0, 0), verdict);
  }
});

test("rejects unsupported CEL even inside unused branches", () => {
  for (const value of [
    'pass("Bad")',
    'fail(true ? "a" : "b")',
    'pass("' + "a".repeat(65) + '")',
    "false ? PASS : FAIL",
  ]) {
    assert.throws(() => compile(`false ? ${value} : PASS`), value);
  }
  for (const condition of [
    "attempts.waiting > 0",
    "policy.max_failed == 1",
    "1 / 2 == 0",
    "1 % 2 == 1",
    "[1] == [1]",
    "{1: 2} == {1: 2}",
    "true == (1) < 2",
    "-(9223372036854775808) < 0",
    "0X1 == 1",
  ]) {
    assert.throws(
      () => compile(`false ? (${condition} ? PASS : FAIL) : PASS`),
      condition,
    );
  }
  assert.throws(() => compile("PASS //" + "é".repeat(510)), /bytes/);
});

test("checks signed 64-bit arithmetic at every reachable count", () => {
  const decide = compile(
    "attempts.failed * 9223372036854775807 * 2 > 1 ? PASS : CONTINUE",
  );
  assert.equal(decide(policy, 0, 0, 0), "CONTINUE");
  assert.throws(() => validate(decide, policy), /overflow/);
});
