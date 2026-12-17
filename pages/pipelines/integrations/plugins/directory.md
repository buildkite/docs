---
template: "landing_page"
description: "Find official Buildkite plugins for deployments, containers, secrets, testing, and more. Search by name or filter by category."
---

# Official Buildkite plugins

Browse official plugins maintained by Buildkite. Learn how to [write a plugin](/docs/pipelines/integrations/plugins/writing) and [publish it in the directory](/docs/pipelines/integrations/plugins/writing#publish-to-the-buildkite-plugins-directory).

<% catalog = PluginCatalog.load %>
<% if request.format.md? %>
For official and community plugins, [browse the full catalog](https://buildkite.com/resources/plugins/) or [view it in Markdown](https://buildkite.com/resources/plugins.md).
<% else %>
<div class="PluginCatalogLink">
  <div><strong>Full plugin catalog</strong><br>Find plugins maintained by Buildkite and the community.</div>
  <a class="Button Button--purple" href="https://buildkite.com/resources/plugins/">Browse all plugins <span aria-hidden="true">→</span></a>
</div>
<% end %>

<% if catalog %>
<% plugins = catalog.fetch("plugins").select { |_, plugin| plugin["official"] } %>
<% categories = catalog.fetch("categories") %>
<% links = categories.to_h { |category| [category.fetch("slug"), link_to(category.fetch("label"), category.fetch("url"), data: { group: category["group"] })] } %>
<% unless request.format.md? %>
<% counts = plugins.values.flat_map { |plugin| plugin.fetch("categories") }.tally %>
<% filters = categories.select { |category| category["slug"] != "official" && counts.key?(category["slug"]) } %>
<div class="PluginFilters" hidden>
  <label>Search official plugins<input type="search" placeholder="Search by name or description"></label>
  <label>Category<select>
    <option value="">All categories</option>
    <% filters.group_by { |category| category.fetch("group") }.each do |group, options| %>
    <optgroup label="<%= ERB::Util.h group %>">
      <% options.each do |category| %>
      <option value="<%= ERB::Util.h category["slug"] %>"><%= ERB::Util.h category["label"] %> (<%= counts.fetch(category["slug"]) %>)</option>
      <% end %>
    </optgroup>
    <% end %>
  </select></label>
  <output aria-live="polite"></output>
</div>

<div class="PluginDirectory">
  <% plugins.each do |identifier, plugin| %>
  <article class="Card PluginCard" data-categories="<%= ERB::Util.h plugin["categories"].join(' ') %>">
    <div class="PluginCard__body">
      <a class="Card__title-link" href="<%= ERB::Util.h plugin["url"] %>" title="<%= ERB::Util.h identifier %>"><%= ERB::Util.h plugin["name"] %></a>
      <div><%= ERB::Util.h plugin["description"] %></div>
    </div>
    <div class="PluginCard__categories"><%= links.fetch_values(*(plugin["categories"] - %w[official high-usage])).join(" ") %></div>
    <div class="PluginCard__footer">
      <%= image_tag vite_asset_path("images/logo.svg"), alt: "", width: 20, height: 20 %> Buildkite
      <% if plugin["categories"].include?("high-usage") %><%= links.fetch("high-usage") %><% end %>
    </div>
  </article>
  <% end %>
</div>
<% else %>

<table>
  <thead><tr><th>Plugin</th><th>Categories</th></tr></thead>
  <tbody>
  <% plugins.each do |identifier, plugin| %>
  <tr>
    <td><a href="<%= ERB::Util.h plugin["url"] %>"><%= ERB::Util.h plugin["name"] %></a><br><code><%= ERB::Util.h identifier %></code><br><%= ERB::Util.h plugin["description"] %></td>
    <td><%= links.fetch_values(*plugin["categories"]).join(", ").presence || "None" %></td>
  </tr>
  <% end %>
  </tbody>
</table>
<% end %>
<% else %>
Browse a category:

- [Official Buildkite plugins](https://buildkite.com/resources/plugins/category/official/)
- [Deploy](https://buildkite.com/resources/plugins/category/deploy/)
- [Notify](https://buildkite.com/resources/plugins/category/notify/)
- [Observability](https://buildkite.com/resources/plugins/category/observability/)
- [Security and compliance](https://buildkite.com/resources/plugins/category/security-compliance/)
- [Secrets](https://buildkite.com/resources/plugins/category/secrets/)
- [Artifacts](https://buildkite.com/resources/plugins/category/artifacts/)
- [Packages](https://buildkite.com/resources/plugins/category/packages/)
<% end %>

<% if request.format.md? %>
Plugins supported by the Buildkite team display the Buildkite logo in the directory, and can be found in the [Buildkite Plugins GitHub organization](https://github.com/buildkite-plugins).
<% else %>
<div class="PluginCatalogLink PluginCatalogLink--github">
  <div><strong>Official plugins on GitHub</strong><br>Plugins supported by the Buildkite team display the Buildkite logo in the directory, and can be found in the <a href="https://github.com/buildkite-plugins">Buildkite Plugins GitHub organization</a>.</div>
</div>
<% end %>
