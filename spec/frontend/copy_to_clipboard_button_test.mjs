import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { attachCopyToClipboardButton } from "../../app/frontend/components/copyToClipboardButton.js";

test("the code copy button has a name and announces a successful copy", async (t) => {
  const { window } = new JSDOM('<pre class="highlight">echo "hello"\n</pre>');
  const navigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  let copied;
  globalThis.document = window.document;
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { clipboard: { writeText: async (value) => (copied = value) } },
  });
  t.after(() => {
    delete globalThis.document;
    Object.defineProperty(globalThis, "navigator", navigator);
    window.close();
  });
  t.mock.timers.enable({ apis: ["setTimeout"] });

  attachCopyToClipboardButton();
  const code = document.querySelector("pre");
  const button = document.querySelector('button[aria-label="Copy code"]');
  assert.ok(button);
  button.click();
  await Promise.resolve();

  assert.equal(copied, 'echo "hello"\n');
  assert.equal(
    document.querySelector('[role="status"]').textContent,
    "Code copied",
  );
  assert.equal(button.getAttribute("aria-label"), "Copy code");
  assert.equal(button.hasAttribute("aria-checked"), false);
  assert.equal(code.hasAttribute("aria-copied"), false);
  t.mock.timers.runAll();
  assert.equal(document.querySelector('[role="status"]').textContent, "");
});
