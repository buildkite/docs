import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { initSectionLinks } from "../../app/frontend/components/sectionLinks.js";

function setupPage(t, fragment = "") {
  const dom = new JSDOM(
    `<style>
      html { scroll-padding-top: 80px }
      h2, h3 { scroll-margin-top: 40px }
    </style>
    <body id="top">
    <main id="__main">
    <article class="Article">
      <h2 id="setup" class="Docs__heading"><a class="Docs__heading__anchor" href="#setup">Setup</a></h2>
      <table><tr id="timeout_in_minutes"><td>Timeout</td></tr></table>
      <h3 id="setup-options" class="Docs__heading"><a class="Docs__heading__anchor" href="#setup-options">Options</a></h3>
    </article>
    </main>`,
    {
      url: `https://example.com/docs/guide?source=example${fragment}`,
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

  // JSDOM does not calculate layout. Model a long section with an anchor in its table.
  Object.defineProperty(document.documentElement, "scrollHeight", {
    value: 3200,
  });
  Object.defineProperty(document.documentElement, "clientHeight", {
    value: 600,
  });
  const main = document.getElementById("__main");
  main.getClientRects = () => [{}];
  main.getBoundingClientRect = () => ({
    top: 0 - window.scrollY,
    bottom: 3200 - window.scrollY,
  });
  for (const [id, top] of [
    ["setup", 400],
    ["timeout_in_minutes", 960],
    ["setup-options", 1950],
  ]) {
    const element = document.getElementById(id);
    element.getClientRects = () => [{}];
    element.getBoundingClientRect = () => ({
      top: top - window.scrollY,
      bottom: top + 30 - window.scrollY,
    });
  }
  const nextFrame = () =>
    new Promise((resolve) => window.requestAnimationFrame(resolve));
  const scroll = (y) => {
    window.scrollY = y;
    window.dispatchEvent(new window.Event("scroll"));
    return nextFrame();
  };

  return { window, scroll };
}

test("scrolling updates shareable section links without adding a history entry", async (t) => {
  const { window, scroll } = setupPage(t);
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

test("an explicit table-row link survives the landing scroll", async (t) => {
  const { window, scroll } = setupPage(t, "#timeout_in_minutes");
  initSectionLinks();

  await scroll(880);
  assert.equal(window.location.hash, "#timeout_in_minutes");
  await scroll(890);
  assert.equal(window.location.hash, "#timeout_in_minutes");

  await scroll(1300);
  assert.equal(window.location.hash, "#setup");
  await scroll(1831);
  assert.equal(window.location.hash, "#setup-options");
});

test("scrolling after the skip link still updates the section link", async (t) => {
  const { window, scroll } = setupPage(t, "#__main");
  initSectionLinks();

  await scroll(1831);
  assert.equal(window.location.hash, "#setup-options");
});
