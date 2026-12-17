export function initPluginFilters() {
  const filters = document.querySelector(".PluginFilters");
  if (!filters) return;

  const search = filters.querySelector("input");
  const category = filters.querySelector("select");
  const count = filters.querySelector("output");
  const cards = document.querySelectorAll(".PluginCard");

  function update() {
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    for (const card of cards) {
      const body = card.querySelector(".PluginCard__body");
      const text = `${body.querySelector("a").title} ${body.textContent}`;
      card.hidden =
        !text.toLowerCase().includes(query) ||
        (category.value !== "" &&
          !card.dataset.categories.split(" ").includes(category.value));
      if (!card.hidden) matches++;
    }
    count.hidden = matches === cards.length;
    count.textContent = matches
      ? `${matches} of ${cards.length} official plugins`
      : "No matching official plugins. Try another search or browse the full catalog above.";
  }

  filters.hidden = false;
  update();
  filters.addEventListener("input", update);
  return () => filters.removeEventListener("input", update);
}
