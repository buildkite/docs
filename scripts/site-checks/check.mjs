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

// I-220: rendered HTML follows the HTML standard, and data tables have
// header cells.
async function checkHtml() {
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
      if (required.includes(path) || response.status >= 500)
        fail("render", path, `returned ${response.status}`);
      continue;
    }
    pages.push(path);
    const report = await validator.validateString(html);
    for (const message of report.results.flatMap((result) => result.messages)) {
      fail(
        "html",
        path,
        `line ${message.line}: ${message.message} (${message.ruleId}) at ${message.selector}`,
      );
    }
  }
  console.log(`HTML: checked ${pages.length} pages`);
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

const pages = await checkHtml();
await checkAxe(pages);

for (const { check, path, message } of failures)
  console.log(`[${check}] ${path} ${message}`);
process.exit(failures.length ? 1 : 0);
