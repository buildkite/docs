# frozen_string_literal: true

require "open-uri"

class PluginCatalog
  URL = "https://buildkite.com/resources/plugins.json"

  def self.load
    Rails.cache.fetch("plugin_catalog", expires_in: 1.hour) do |_, options|
      catalog = fetch
      options.expires_in = 1.minute unless catalog
      catalog
    end
  end

  def self.fetch
    body = if Rails.env.production?
      URI.open(URL, open_timeout: 2, read_timeout: 3, &:read)
    else
      snapshot = Rails.root.join("tmp/plugins.json")
      return unless snapshot.exist?
      snapshot.read
    end
    catalog = JSON.parse(body)
    catalog if catalog["version"] == 1
  rescue OpenURI::HTTPError, Timeout::Error, SocketError, SystemCallError, OpenSSL::SSL::SSLError, IOError, JSON::ParserError => error
    Rails.logger.warn("Could not load the plugin catalog: #{error.message}")
    nil
  end
  private_class_method :fetch
end
