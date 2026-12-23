import { Environment } from "@marcbachmann/cel-js";

const cel = new Environment({ limits: { maxDepth: 100, maxAstNodes: 1000 } });
const fields = {
  attempts: ["passed", "failed", "errored", "completed"],
  policy: ["max_attempts", "parallel_attempts", "initial_attempts"],
};
const decisions = new Map([
  ["PASS", "PASS (passed)"],
  ["FAIL", "FAIL (failed)"],
  ["CONTINUE", "CONTINUE"],
]);

function integer(value) {
  if (BigInt.asIntN(64, value) !== value) throw Error("Integer overflow.");
  return value;
}

const arithmetic = new Map([
  ["+", (a, b) => a + b],
  ["-", (a, b) => a - b],
  ["*", (a, b) => a * b],
]);
const comparisons = new Map([
  ["<", (a, b) => a < b],
  ["<=", (a, b) => a <= b],
  [">", (a, b) => a > b],
  [">=", (a, b) => a >= b],
  ["==", (a, b) => a === b],
  ["!=", (a, b) => a !== b],
]);

// Use the CEL parser, but compile only the scheduler's operators. Check both
// branches even when one is unreachable. The general evaluator accepts more
// types and doesn't check signed overflow on unary negation.
export function compile(source) {
  if (new TextEncoder().encode(source).length > 1024)
    throw Error("Use at most 1,024 bytes for the decision.");
  if (!source.trim()) throw Error("Enter a decision.");
  if (source.includes("\0")) throw Error("Remove the null character.");
  const code = source.replace(/\/\/[^\n]*/g, "");
  if (/\\|,\s*\)|\b0X/.test(code))
    throw Error(
      "Use plain literals and omit trailing commas in the simulator.",
    );
  const bindings = new Map();
  function visit({ op, args, start, end }, depth = 0) {
    if (depth >= 100) throw Error("Reduce the decision's nesting depth.");
    const child = (node) => visit(node, depth + 1);
    if (op === "value") {
      if (typeof args === "boolean") return { type: "bool", read: () => args };
      if (typeof args === "bigint") {
        integer(args);
        return { type: "int", read: () => args };
      }
    }
    if (op === "id") {
      if (decisions.has(args))
        return { type: "decision", read: () => decisions.get(args) };
      if (bindings.has(args)) return bindings.get(args);
      throw Error(`Unknown name: ${args}.`);
    }
    if (op === ".") {
      const [object, field] = args;
      if (
        object.op === "id" &&
        Object.hasOwn(fields, object.args) &&
        fields[object.args].includes(field)
      )
        return { type: "int", read: (ctx) => BigInt(ctx[object.args][field]) };
      throw Error(`Unknown field: ${code.slice(start, end)}.`);
    }
    if (op === "call" && ["pass", "fail"].includes(args[0])) {
      const [name, values] = args;
      const [reason] = values;
      if (
        values.length !== 1 ||
        reason.op !== "value" ||
        typeof reason.args !== "string" ||
        !/^[a-z][a-z0-9_]{0,63}$/.test(reason.args)
      )
        throw Error(`Use a literal reason such as ${name}("quorum").`);
      return {
        type: "decision",
        read: () => `${name.toUpperCase()} (${reason.args})`,
      };
    }
    if (
      op === "rcall" &&
      args[0] === "bind" &&
      args[1].op === "id" &&
      args[1].args === "cel"
    ) {
      const [name, value, body] = args[2];
      if (
        args[2].length !== 3 ||
        name.op !== "id" ||
        bindings.has(name.args) ||
        decisions.has(name.args) ||
        ["policy", "attempts", "cel"].includes(name.args)
      )
        throw Error("Use cel.bind(name, value, expression) with a new name.");
      const bound = child(value);
      const slot = Symbol();
      bindings.set(name.args, { type: bound.type, read: (ctx) => ctx[slot] });
      const result = child(body);
      bindings.delete(name.args);
      return {
        type: result.type,
        read(ctx) {
          ctx[slot] = bound.read(ctx);
          return result.read(ctx);
        },
      };
    }
    if (op === "!_" || op === "-_") {
      if (
        op === "-_" &&
        args.op === "value" &&
        args.args === 2n ** 63n &&
        !code.slice(start, args.start).includes("(")
      )
        return { type: "int", read: () => -(2n ** 63n) };
      const a = child(args);
      if (op === "!_" && a.type === "bool")
        return { type: "bool", read: (ctx) => !a.read(ctx) };
      if (op === "-_" && a.type === "int")
        return { type: "int", read: (ctx) => integer(-a.read(ctx)) };
    }
    if (op === "?:") {
      const [test, yes, no] = args.map(child);
      if (test.type === "bool" && yes.type === no.type)
        return {
          type: yes.type,
          read: (ctx) => (test.read(ctx) ? yes.read(ctx) : no.read(ctx)),
        };
    }
    if (
      arithmetic.has(op) ||
      comparisons.has(op) ||
      op === "&&" ||
      op === "||"
    ) {
      const [a, b] = args.map(child);
      if (a.type === b.type) {
        if (a.type === "bool" && op === "&&")
          return { type: "bool", read: (ctx) => a.read(ctx) && b.read(ctx) };
        if (a.type === "bool" && op === "||")
          return { type: "bool", read: (ctx) => a.read(ctx) || b.read(ctx) };
        if (a.type === "int" && arithmetic.has(op))
          return {
            type: "int",
            read: (ctx) =>
              integer(arithmetic.get(op)(a.read(ctx), b.read(ctx))),
          };
        if (
          comparisons.has(op) &&
          (a.type === "int" || op === "==" || op === "!=")
        )
          return {
            type: "bool",
            read: (ctx) => comparisons.get(op)(a.read(ctx), b.read(ctx)),
          };
      }
    }
    throw Error(
      `Unsupported expression or mismatched types: ${code.slice(start, end)}.`,
    );
  }
  // The parser accepts nested middle branches and gives ordering precedence
  // over equality. CEL requires parentheses in both cases.
  const questions = new Set();
  const equalities = new Set();
  let level = 0;
  for (const token of code.match(/==|!=|[()?:<>&|,]/g) ?? []) {
    if (token === "==" || token === "!=") equalities.add(level);
    if ((token === "<" || token === ">") && equalities.has(level))
      throw Error("Put parentheses around the comparison on the right.");
    if ("?:&|,)".includes(token)) equalities.delete(level);
    if (token === "(") level++;
    if (token === ")") level--;
    if (token === ":") questions.delete(level);
    if (token === "?") {
      if (questions.has(level))
        throw Error("Put parentheses around the nested decision after ?.");
      questions.add(level);
    }
  }
  const result = visit(cel.parse(code).ast);
  if (result.type !== "decision")
    throw Error("Return PASS, FAIL, CONTINUE, pass(reason), or fail(reason).");
  return (policy, passed, failed, errored) =>
    result.read({
      policy,
      attempts: {
        passed,
        failed,
        errored,
        completed: passed + failed + errored,
      },
    });
}

export function validate(decide, policy) {
  const {
    max_attempts: max,
    parallel_attempts: parallel,
    initial_attempts: initial,
  } = policy;
  if (!Number.isInteger(max) || max < 1 || max > 20)
    return "Set max_attempts to an integer from 1 to 20.";
  if (!Number.isInteger(parallel) || parallel < 1 || parallel > max)
    return "Set parallel_attempts between 1 and max_attempts.";
  if (!Number.isInteger(initial) || initial < 1 || initial > parallel)
    return "Set initial_attempts between 1 and parallel_attempts.";

  // For each total, keep the largest number of outstanding results that
  // could still arrive together, even past an intermediate PASS or FAIL.
  let wave = new Map([[0, 0]]);
  const size = max + 1;
  let pass = false,
    fail = false,
    usesLast = false;
  for (let total = 0; total <= max; total++) {
    const next = new Map();
    for (const [key, pending] of wave) {
      const passed = Math.floor(key / size),
        failed = key % size,
        errored = total - passed - failed;
      const verdict = decide(policy, passed, failed, errored);
      let remaining = pending;
      if (verdict.startsWith("PASS")) pass = true;
      else if (verdict.startsWith("FAIL")) fail = true;
      else {
        if (total === max)
          return `Continues with no attempts left (${passed} passed, ${failed} failed, ${errored} errored).`;
        if (total === max - 1) usesLast = true;
        remaining = Math.max(
          pending,
          total < initial ? initial - total : parallel,
        );
      }
      if (remaining && total < max) {
        for (const outcome of [key, key + 1, key + size])
          next.set(outcome, Math.max(next.get(outcome) ?? 0, remaining - 1));
      }
    }
    wave = next;
  }
  if (!pass) return "The entry can never pass.";
  if (!fail) return "The entry can never fail.";
  if (!usesLast)
    return "The entry always finishes before max_attempts. Lower max_attempts.";
  return null;
}
