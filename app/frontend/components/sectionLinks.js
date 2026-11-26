export function initSectionLinks() {
  if (document.documentElement.hasAttribute("data-turbo-preview")) return;

  const links = [
    ...document.querySelectorAll(
      '.Article .Docs__heading[id] > .Docs__heading__anchor[href^="#"]',
    ),
  ];
  if (!links.length) return;

  let currentHash = window.location.hash;
  let frame;

  function updateHash() {
    frame = undefined;
    const url = new URL(window.location.href);

    // Leave fragment jumps (including Back and Forward) to the browser.
    if (url.hash !== currentHash) {
      currentHash = url.hash;
      return;
    }

    const root = document.documentElement;
    const padding =
      parseFloat(window.getComputedStyle(root).scrollPaddingTop) || 0;
    const atBottom =
      window.scrollY > 0 &&
      root.scrollHeight - root.clientHeight - window.scrollY <= 1;
    const link = links.findLast(({ parentElement: heading }) => {
      if (!heading.getClientRects().length) return false;

      const margin =
        parseFloat(window.getComputedStyle(heading).scrollMarginTop) || 0;
      return (
        atBottom || heading.getBoundingClientRect().top <= padding + margin + 1
      );
    });
    // Datadog RUM treats clearing a fragment as a route change, but ignores real anchors.
    const hash = link?.hash ?? (currentHash ? "#top" : "");

    if (hash !== currentHash) {
      url.hash = hash;
      window.history.replaceState(window.history.state, "", url);
      currentHash = hash;
    }
  }

  function onScroll() {
    frame ??= window.requestAnimationFrame(updateHash);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  return () => {
    window.removeEventListener("scroll", onScroll);
    window.cancelAnimationFrame(frame);
  };
}
