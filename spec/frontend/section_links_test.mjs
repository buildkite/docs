import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { initSectionLinks } from "../../app/frontend/components/sectionLinks.js";

test("scrolling updates shareable section links without adding a history entry", async (t) => {
  const dom = new JSDOM(
    `<style>
      html { scroll-padding-top: 80px }
      h2, h3 { scroll-margin-top: 40px }
    </style>
    <body id="top">
    <article class="Article">
      <h2 id="setup" class="Docs__heading"><a class="Docs__heading__anchor" href="#setup">Setup</a></h2>
      <h3 id="setup-options" class="Docs__heading"><a class="Docs__heading__anchor" href="#setup-options">Options</a></h3>
    </article>`,
    {
      url: "https://example.com/docs/guide?source=example",
      pretendToBeVisual: true,
    },
  );
  const { window } = dom;
  const { document } = window;
  const previous = { window: globalThis.window, document: globalThis.document };
  Object.assign(globalThis, { window, document });
  t.after(() => {
    Object.assign(globalThis, previous);
    window.close();
  });

  // JSDOM does not calculate layout. Model headings with a long section between them.
  Object.defineProperty(document.documentElement, "scrollHeight", {
    value: 3200,
  });
  Object.defineProperty(document.documentElement, "clientHeight", {
    value: 600,
  });
  for (const [id, top] of [
    ["setup", 400],
    ["setup-options", 1950],
  ]) {
    const heading = document.getElementById(id);
    heading.getClientRects = () => [{}];
    heading.getBoundingClientRect = () => ({ top: top - window.scrollY });
  }
  const nextFrame = () =>
    new Promise((resolve) => window.requestAnimationFrame(resolve));
  const scroll = (y) => {
    window.scrollY = y;
    window.dispatchEvent(new window.Event("scroll"));
    return nextFrame();
  };

  window.history.replaceState(
    { turbo: { restorationIdentifier: "original" } },
    "",
  );
  const cleanup = initSectionLinks();
  await scroll(270);
  assert.equal(window.location.hash, "");
  await scroll(279);
  assert.equal(window.location.hash, "#setup");
  await scroll(1300);
  assert.equal(
    window.location.hash,
    "#setup",
    "keep the link within a long section",
  );
  await scroll(1831);
  assert.equal(window.location.hash, "#setup-options");
  await scroll(400);
  assert.equal(window.location.hash, "#setup");
  await scroll(0);
  assert.equal(window.location.hash, "#top");
  assert.equal(window.location.search, "?source=example");
  assert.equal(window.history.length, 1);
  assert.deepEqual(window.history.state, {
    turbo: { restorationIdentifier: "original" },
  });

  window.history.pushState(null, "", "#explicit-target");
  await scroll(1831);
  assert.equal(
    window.location.hash,
    "#explicit-target",
    "do not rewrite a fragment jump",
  );
  const pending = scroll(400);
  cleanup();
  await pending;
  assert.equal(
    window.location.hash,
    "#explicit-target",
    "cancel updates on navigation",
  );
});
