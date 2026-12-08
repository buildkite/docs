({ helpers, $, url }) => {
  const tagsForUrl = (/** @type {string} */ u) => {
    if (u.includes("/resources/plugins/")) return ["plugin"];
    if (u.includes("/resources/changelog/")) return ["changelog"];
    if (u.includes("/resources/blog/")) return ["blog"];
    if (u.includes("/docs/pipelines")) return ["docs", "pipelines"];
    if (u.includes("/docs/agent")) return ["docs", "agent"];
    if (u.includes("/docs/test-engine")) return ["docs", "test-engine"];
    if (u.includes("/docs/package-registries"))
      return ["docs", "package-registries"];
    if (u.includes("/docs/platform")) return ["docs", "platform"];
    if (u.includes("/docs/apis")) return ["docs", "apis"];
    return ["docs"];
  };

  const lvl0ForUrl = (/** @type {string} */ u) => {
    if (u.includes("/resources/plugins/")) return "Plugins";
    if (u.includes("/resources/changelog/")) return "Changelog";
    if (u.includes("/resources/blog/")) return "Blog";
    if (u.includes("/docs/pipelines")) return "Pipelines";
    if (u.includes("/docs/agent")) return "Agent";
    if (u.includes("/docs/test-engine")) return "Test Engine";
    if (u.includes("/docs/package-registries")) return "Package Registries";
    if (u.includes("/docs/platform")) return "Platform";
    if (u.includes("/docs/apis")) return "APIs";
    return "Documentation";
  };

  // Read lvl0 from the active nav item before removing the header
  const lvl0 =
    $(".SiteHeader__nav .Nav__link.Nav__link--level1.Nav__link--current")
      .first()
      .text()
      .trim() || lvl0ForUrl(url.href);

  $("header.SiteHeader").remove(); // docs site header
  $("nav.Nav").remove(); // docs site left nav
  $("nav.Toc").remove(); // docs site right TOC
  $("footer").remove(); // docs site footer

  $("[data-algolia-exclude]").remove();
  $("section")
    .filter(function () {
      return $(this).find("h2").text().trim().toLowerCase() === "related posts";
    })
    .remove(); // blog related posts
  $(".Page__sidebar").remove();

  const records = helpers.docsearch({
    recordProps: {
      content: [
        'article p, article li, article td, article th[scope="row"]',
        'main p, main li, main td, main th[scope="row"]',
        "p, li, td",
      ],
      lvl0: {
        selectors: "",
        defaultValue: "Documentation",
      },
      lvl1: ["article h1", "h1"],
      lvl2: ["article h2", "h2"],
      lvl3: ["article h3", "h3"],
      lvl4: ["article h4", "h4"],
      lvl5: ["article h5", "h5"],
      lvl6: ["article h6", "h6"],
    },
    aggregateContent: true,
    recordVersion: "v3",
  });

  const tags = tagsForUrl(url.href);
  return records.map((record) => ({
    ...record,
    tags,
    hierarchy: { ...record.hierarchy, lvl0 },
    importance: Number(record.importance) || 0,
  }));
};
