import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { initPageCopyDropdown } from "../../app/frontend/components/pageCopyDropdown.js";

test("AI actions share the Markdown page without query parameters or a section fragment", (t) => {
  const { window } = new JSDOM(
    `<div class="page-copy-dropdown">
      <button class="page-copy-dropdown__button">Copy page</button>
      <div class="page-copy-dropdown__menu">
        <button data-action="open-chatgpt">Open in ChatGPT</button>
        <button data-action="open-claude">Open in Claude</button>
      </div>
    </div>`,
    { url: "http://localhost:3818/docs/guide?source=example" },
  );
  const { document, AbortController } = window;
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    AbortController: globalThis.AbortController,
  };
  Object.assign(globalThis, { window, document, AbortController });
  t.after(() => {
    Object.assign(globalThis, previous);
    window.close();
  });

  const opened = [];
  window.open = (url) => opened.push(new URL(url));
  initPageCopyDropdown();
  window.history.replaceState(null, "", "#setup-options");

  document.querySelector('[data-action="open-chatgpt"]').click();
  document.querySelector('[data-action="open-claude"]').click();

  assert.deepEqual(
    opened.map((url) => url.hostname),
    ["chat.openai.com", "claude.ai"],
  );
  for (const url of opened) {
    const prompt = url.searchParams.get("q");
    assert.equal(
      prompt.match(/https?:\/\/\S+/)?.[0],
      "https://buildkite.com/docs/guide.md",
    );
  }
});
