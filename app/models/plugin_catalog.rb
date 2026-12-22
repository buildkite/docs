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
    catalog if catalog["version"] == 1
  rescue Net::ProtocolError, Net::HTTPBadResponse, Timeout::Error, SocketError, SystemCallError, OpenSSL::SSL::SSLError, IOError, JSON::ParserError => error
    Rails.logger.warn("Could not load the plugin catalog: #{error.message}")
    nil
  end
  private_class_method :fetch
end
