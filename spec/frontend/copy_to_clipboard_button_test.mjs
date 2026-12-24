import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { attachCopyToClipboardButton } from "../../app/frontend/components/copyToClipboardButton.js";

test("Copy code removes terminal line breaks and preserves file examples", async (t) => {
  const { window } = new JSDOM(`
    <pre class="highlight shell"><code><span>echo</span> "hello"\n</code></pre>
    <pre class="highlight console">  first\n    second  \n\n</pre>
    <pre class="highlight yaml">steps:\n  - command: test\n</pre>
    <pre class="highlight plaintext">curl example.com\n</pre>
    <pre class="highlight json">{}\n</pre>
    <figure class="highlight-figure">
      <figcaption>config.txt</figcaption>
      <pre class="highlight plaintext">one\ntwo\n</pre>
    </figure>
  `);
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

  assert.equal(copied, 'echo "hello"');
  assert.equal(
    document.querySelector('[role="status"]').textContent,
    "Code copied",
  );
  assert.equal(button.getAttribute("aria-label"), "Copy code");
  assert.equal(button.hasAttribute("aria-checked"), false);
  assert.equal(code.hasAttribute("aria-copied"), false);
  t.mock.timers.runAll();
  assert.equal(document.querySelector('[role="status"]').textContent, "");

  const warning = document.querySelector('.console ~ [role="status"]');
  document.querySelector(".console + button").click();
  await Promise.resolve();
  assert.equal(copied, "  first\n    second  ");
  assert.match(warning.textContent, /run on paste/);
  assert.equal(warning.classList.contains("sr-only"), false);

  for (const file of document.querySelectorAll(".yaml, .json, figure pre")) {
    file.nextElementSibling.click();
    await Promise.resolve();
    assert.equal(copied, file.textContent);
    assert.equal(warning.textContent, "");
    assert.equal(document.querySelector(".CopyToClipboardWarning"), null);
  }

  const plain = document.querySelector(".plaintext");
  plain.textContent = "echo hello\r\n";
  plain.nextElementSibling.click();
  await Promise.resolve();
  assert.equal(copied, "echo hello");

  plain.textContent = "curl \\\n  https://example.com\n";
  plain.nextElementSibling.click();
  await Promise.resolve();
  assert.equal(copied, "curl \\\n  https://example.com");
  t.mock.timers.runAll();
  assert.equal(document.querySelector(".CopyToClipboardWarning"), null);

  plain.textContent = "Build output\nTests passed\n";
  plain.nextElementSibling.click();
  await Promise.resolve();
  assert.equal(copied, plain.textContent);
  t.mock.timers.runAll();
});
