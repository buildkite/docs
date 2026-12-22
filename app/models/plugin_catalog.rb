# frozen_string_literal: true

require "net/http"

class PluginCatalog
  URL = "https://buildkite.com/resources/plugins.json"

  def self.load
    Rails.cache.fetch("plugin_catalog", expires_in: 1.hour) do |_, options|
      catalog = fetch
      options.expires_in = 1.minute unless catalog
      catalog
    end
  rescue StandardError => error
    Rails.logger.warn("Could not cache the plugin catalog: #{error.message}")
    nil
  end

  def self.fetch
    body = if Rails.env.production?
      # open-uri spills large catalogs to disk, but the app may have no usable temporary directory.
      uri = URI(URL)
      Net::HTTP.start(uri.host, uri.port, use_ssl: uri.scheme == "https", open_timeout: 2, read_timeout: 3) do |http|
        response = http.get(uri.request_uri)
        response.value
        response.body.to_s
      end
    else
      snapshot = Rails.root.join("tmp/plugins.json")
      return unless snapshot.exist?
      snapshot.read
    end
    catalog = JSON.parse(body)
    return catalog if valid?(catalog)

    Rails.logger.warn("Ignoring invalid plugin catalog")
    nil
  rescue StandardError => error
    Rails.logger.warn("Could not load the plugin catalog: #{error.message}")
    nil
  end

  def self.valid?(catalog)
    return false unless catalog.is_a?(Hash) && catalog["version"] == 1

    categories = catalog["categories"]
    plugins = catalog["plugins"]
    return false unless categories.is_a?(Array) && plugins.is_a?(Hash)

    slugs = categories.map do |category|
      return false unless category.is_a?(Hash) && %w[slug label url group].all? { |key| category[key].is_a?(String) }
      category["slug"]
    end

    plugins.each_value.all? do |plugin|
      next false unless plugin.is_a?(Hash)
      next true unless plugin["official"]

      plugin["name"].is_a?(String) && plugin["url"].is_a?(String) &&
        plugin["categories"].is_a?(Array) && (plugin["categories"] - slugs).empty?
    end
  end
  private_class_method :fetch, :valid?
end
