require "rails_helper"

RSpec.describe "Plugins directory" do
  let(:path) { "/docs/pipelines/integrations/plugins/directory" }

  it "lists only official plugins and links to the full catalog in HTML and Markdown" do
    plugins = %w[buildkite-plugins example].to_h do |owner|
      id = "#{owner}/cache-buildkite-plugin"
      [id, { "name" => "Cache", "url" => "https://buildkite.com/resources/plugins/#{id}/",
             "description" => "Save <files>", "official" => owner == "buildkite-plugins",
             "categories" => owner == "example" ? %w[cache aws] : %w[official cache] }]
    end
    allow(PluginCatalog).to receive(:load).and_return({
      "categories" => %w[official cache aws].map do |slug|
        { "slug" => slug, "label" => slug.capitalize, "group" => "Task",
          "url" => "https://buildkite.com/resources/plugins/category/#{slug}/" }
      end,
      "plugins" => plugins
    })

    get path
    html = Nokogiri::HTML(response.body)
    expect(html.css("iframe, files")).to be_empty
    cards = html.css(".PluginDirectory article")
    official_url = plugins.fetch("buildkite-plugins/cache-buildkite-plugin").fetch("url")
    expect(cards.map { |card| card.at_css("a")["href"] }).to eq([official_url])
    expect(html.css(".PluginCard__categories a").map(&:text)).to eq(["Cache"])
    expect(html.css(".PluginFilters optgroup option").map(&:text)).to eq(["Cache (1)"])
    expect(html.at_css('a[href="https://buildkite.com/resources/plugins/"]').text).to include("Browse all plugins")
    expect(html.css('a[href="https://buildkite.com/resources/plugins.md"]')).to be_empty

    get "#{path}.md"
    expect(response.body).not_to include("<table", "<select", "<iframe")
    expect(response.body).to include(official_url, "[Official]", "Save &lt;files&gt;", "(https://buildkite.com/resources/plugins/)")
    expect(response.body).to include("(https://buildkite.com/resources/plugins.md)")
    expect(response.body).not_to include(plugins.fetch("example/cache-buildkite-plugin").fetch("url"))
  end
end
