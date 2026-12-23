import { compile, validate } from "./attemptPolicy.js";
import "../css/components/attemptPolicy.scss";

const examples = [
  "attempts.passed >= 1 ? PASS : attempts.completed >= policy.max_attempts ? FAIL : CONTINUE",
  'attempts.passed >= 2 ? pass("quorum") : attempts.failed >= 2 || attempts.completed >= policy.max_attempts ? FAIL : CONTINUE',
  'attempts.passed >= 1 ? (attempts.failed >= 1 ? pass("flaky") : PASS) : attempts.completed >= policy.max_attempts ? FAIL : CONTINUE',
];

export function init(root) {
  root.innerHTML = `
    <label>Example
      <select>
        <option>First pass wins (default)</option>
        <option>Require two passes</option>
        <option>Flag a pass after a failure</option>
        <option disabled>Custom decision</option>
      </select>
    </label>
    <label>Decision (CEL)<textarea rows="4" spellcheck="false" autocapitalize="off"></textarea></label>
    <fieldset><legend>Policy limits</legend>
      <label>max_attempts<input type="number" min="1" max="20" value="3"></label>
      <label>parallel_attempts<input type="number" min="1" max="20" value="1"></label>
      <label>initial_attempts<input type="number" min="1" max="20" value="1"></label>
    </fieldset>
    <fieldset><legend>Completed attempts</legend>
      <label>Passed<input type="number" min="0" value="1"></label>
      <label>Failed<input type="number" min="0" value="0"></label>
      <label>Errored<input type="number" min="0" value="0"></label>
    </fieldset>
    <div role="status" aria-atomic="true">
      <div><strong>Policy:</strong> <span></span></div>
      <div><strong>Verdict:</strong> <span></span></div>
    </div>`;
  const select = root.querySelector("select");
  const decision = root.querySelector("textarea");
  const inputs = [...root.querySelectorAll("input")];
  const [status, verdict] = root.querySelectorAll("span");
  decision.value = examples[0];
  function update() {
    const [max_attempts, parallel_attempts, initial_attempts, ...counts] =
      inputs.map((input) => input.valueAsNumber);
    const policy = { max_attempts, parallel_attempts, initial_attempts };
    let decide;
    verdict.textContent = "Unavailable";
    try {
      decide = compile(decision.value);
      const problem = validate(decide, policy);
      status.textContent = problem
        ? `Invalid. ${problem}`
        : "Passed local checks";
    } catch (error) {
      status.textContent = error.message;
    }
    if (!decide) return;
    if (
      counts.some((n) => !Number.isInteger(n) || n < 0) ||
      counts.reduce((a, b) => a + b) > max_attempts
    ) {
      verdict.textContent =
        "Use nonnegative whole counts totaling at most max_attempts.";
      return;
    }
    if (!Object.values(policy).every(Number.isInteger)) return;
    try {
      verdict.textContent = decide(policy, ...counts);
    } catch (error) {
      verdict.textContent = error.message;
    }
  }
  root.oninput = ({ target }) => {
    if (target === select) {
      decision.value = examples[select.selectedIndex];
      for (const input of inputs) input.value = input.defaultValue;
      if (select.selectedIndex === 2) inputs[4].value = "1";
    } else if (target === decision) {
      select.selectedIndex = examples.includes(decision.value)
        ? examples.indexOf(decision.value)
        : examples.length;
    }
    update();
  };
  update();
}
