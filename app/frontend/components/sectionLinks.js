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

    // Keep explicit anchors such as table rows until the reader scrolls away.
    // Turbo can set the fragment before rendering and scroll to it afterward.
    // Containers of the headings, such as the skip link's <main>, don't count.
    const target = currentHash && document.getElementById(currentHash.slice(1));
    if (
      target &&
      !target.contains(links[0]) &&
      !links.some((link) => link.parentElement === target) &&
      target.getClientRects().length
    ) {
      const { top, bottom } = target.getBoundingClientRect();
      if (bottom >= padding - 1 && top < root.clientHeight) return;
    }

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
