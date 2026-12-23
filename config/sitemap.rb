# Set the host name for URL creation
SitemapGenerator::Sitemap.default_host = "https://buildkite.com"
SitemapGenerator::Sitemap.sitemaps_path = "docs/"
SitemapGenerator::Sitemap.include_root = false

SitemapGenerator::Sitemap.create do
  add "/docs", :changefreq => "weekly", :priority => 0.9

  routes = Rails.application.config.default_nav.route_map
  Page.all.each do |page|
    next unless routes.key?(page.path.delete_prefix("/docs/"))

    add page.path, :lastmod => page.updated_at, :changefreq => "monthly", :priority => 0.5
  end
end
