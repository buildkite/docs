#!/usr/bin/env node
// Checks the rendered docs app. Each check prints its failures and the script
// exits with status 1 if any check fails. See README.md.
import { globSync } from "node:fs";
import { parseArgs } from "node:util";
import { HtmlValidate, Rule } from "html-validate";

const { values: options } = parseArgs({
  options: {
    "base-url": { type: "string", default: "http://localhost:3000" },
    full: { type: "boolean" },
  },
});
const baseUrl = options["base-url"].replace(/\/$/, "");
const repoRoot = new URL("../../", import.meta.url).pathname;
const failures = [];
const fail = (check, path, message) => failures.push({ check, path, message });

const required = [
  "/docs",
  "/docs/pipelines",
  "/docs/pipelines/configure/step-types/command-step",
  "/docs/apis/graphql/schemas/object/agent",
  "/docs/platform/cli/reference/build",
  "/docs/pipelines/integrations/plugins/directory",
];

function pagePaths() {
  if (!options.full) return required;
  const files = globSync("pages/**/*.md", { cwd: repoRoot }).filter(
    // The setup prompt is published only as Markdown.
    (file) => !file.includes("/_") && file !== "pages/agent_setup/prompt.md",
  );
  const paths = files.map(
    (file) =>
      `/docs/${file.slice("pages/".length, -".md".length).replaceAll("_", "-")}`,
  );
  return [...new Set([...required, ...paths.sort()])];
}

async function eachConcurrently(items, worker, concurrency = 8) {
  let next = 0;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (next < items.length) await worker(items[next++]);
    }),
  );
}

// Screen readers need header cells to tie a value to its row or column.
// html-validate allows tables without them, and axe only checks tables with
// three or more columns.
class TableHeaders extends Rule {
  setup() {
    this.on("dom:ready", ({ document }) => {
      for (const table of document.querySelectorAll("table")) {
        const rows = table
          .querySelectorAll("tr")
          .filter((row) => row.closest("table") === table);
        const cells = (row) =>
          row.childElements.filter((cell) => cell.is("td") || cell.is("th"));
        if (rows.some((row) => cells(row).some((cell) => cell.is("th"))))
          continue;
        if (rows.some((row) => cells(row).length > 1))
          this.report(
            table,
            "Table with more than one column has no header cells",
          );
      }
    });
  }
}

async function checkTarget(path, source) {
  const response = await fetch(baseUrl + path, { redirect: "manual" });
  const body = await response.text();
  const type = response.headers.get("content-type")?.split(";")[0];
  if (response.status !== 200)
    fail(source, path, `returned ${response.status}`);
  else if (!body.trim()) fail(source, path, "empty response");
  else if (path.endsWith(".md") && type !== "text/markdown")
    fail(source, path, `expected text/markdown, got ${type}`);
  else return body;
}

// Topic guides link to each other. Visit each file once, always on this build.
async function checkIndex(pages) {
  const indexes = new Set(["/docs/llms.txt"]);
  const targets = new Set();
  for (const index of indexes) {
    const body = await checkTarget(index, "llms");
    if (!body) continue;
    const links = [
      ...body.matchAll(
        /\]\(https:\/\/buildkite\.com(\/docs\/[^\s)#]+)(?:#[^)]*)?\)/g,
      ),
    ].map((match) => match[1]);
    const topics = links.filter((path) => path.endsWith(".txt"));
    const docs = links.filter((path) => !path.endsWith(".txt"));
    if (!docs.length) fail("llms", index, "no docs links");
    if (index === "/docs/llms.txt" && !topics.length)
      fail("llms", index, "no topic guides");
    for (const path of topics) indexes.add(path);
    for (const path of options.full ? docs : docs.slice(0, 1))
      targets.add(path);
  }
  const checked = new Set(pages.map((path) => `${path}.md`));
  for (const path of targets) {
    if (!checked.has(path)) await checkTarget(path, "llms");
  }
  console.log(
    `llms: checked ${indexes.size} indexes and ${targets.size} targets`,
  );
}

// Ignore inline formatting, heading anchors, and punctuation when comparing text.
function words(text) {
  return text
    .replace(/<[^>\n]+>/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/&(?:amp|quot|#39|rsquo);/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toLowerCase();
}

async function checkPages() {
  const validator = new HtmlValidate({
    extends: ["html-validate:standard"],
    plugins: [{ name: "docs", rules: { "docs/table-headers": TableHeaders } }],
    rules: { "docs/table-headers": "error" },
  });
  const pages = [];
  for (const path of pagePaths()) {
    const response = await fetch(baseUrl + path, { redirect: "manual" });
    const html = await response.text();
    if (response.status !== 200) {
      if (required.includes(path) || response.status >= 400)
        fail("render", path, `returned ${response.status}`);
      continue;
    }
    pages.push(path);
    const markdown = await checkTarget(`${path}.md`, "markdown");
    const text = options.full && markdown && words(markdown);
    const report = await validator.validateString(html, {
      processElement(node) {
        // The homepage uses a marketing headline instead of the Markdown title.
        if (!text || (!node.is("h1") && !node.is("h2"))) return;
        if (path === "/docs" && node.is("h1")) return;
        if (node.closest("main") && !text.includes(words(node.textContent)))
          fail(
            "markdown",
            `${path}.md`,
            `missing heading text: ${node.textContent.trim()}`,
          );
      },
    });
    for (const message of report.results.flatMap((result) => result.messages)) {
      fail(
        "html",
        path,
        `line ${message.line}: ${message.message} (${message.ruleId}) at ${message.selector}`,
      );
    }
  }
  console.log(`HTML and Markdown: checked ${pages.length} pages`);
  return pages;
}

// I-220: axe finds no WCAG 2.2 AA violations in either theme. Checking every
// page in a browser takes too long, so check an even spread that includes
// each page template.
async function checkAxe(pages) {
  const { chromium } = await import("playwright");
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const step = Math.max(1, Math.floor(pages.length / 60));
  const sample = pages.filter(
    (path, i) => required.includes(path) || i % step === 0,
  );

  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  });
  try {
    for (const colorScheme of ["light", "dark"]) {
      const context = await browser.newContext({ colorScheme });
      await eachConcurrently(
        sample,
        async (path) => {
          const page = await context.newPage();
          await page.goto(baseUrl + path, { waitUntil: "load" });
          // Don't scan just the server-rendered HTML if the app failed to load.
          try {
            await page.locator(".DocSearch-Button").waitFor({ timeout: 5000 });
          } catch (cause) {
            throw new Error(`${path} (${colorScheme}): DocSearch didn't load`, {
              cause,
            });
          }
          const results = await new AxeBuilder({ page })
            .withTags([
              "wcag2a",
              "wcag2aa",
              "wcag21a",
              "wcag21aa",
              "wcag22aa",
              "best-practice",
            ])
            .analyze();
          for (const violation of results.violations) {
            const targets = violation.nodes
              .slice(0, 3)
              .map((node) => node.target.join(" "));
            fail(
              "axe",
              path,
              `${colorScheme}: ${violation.id} (${violation.impact}) at ${targets.join(", ")}`,
            );
          }
          await page.close();
        },
        4,
      );
      await context.close();
    }
  } finally {
    await browser.close();
  }
  console.log(`axe: checked ${sample.length} pages in light and dark themes`);
}

const pages = await checkPages();
await checkIndex(pages);
await checkAxe(pages);

for (const { check, path, message } of failures)
  console.log(`[${check}] ${path} ${message}`);
process.exit(failures.length ? 1 : 0);
