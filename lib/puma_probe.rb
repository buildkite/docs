# frozen_string_literal: true

class PumaProbe
  def self.start(port)
    server = Puma::Server.new(new, nil, {
      min_threads: 1,
      max_threads: 1,
      enable_keep_alives: false,
      http_content_length_limit: 0
    })
    server.add_tcp_listener("0.0.0.0", port)
    server.run(thread_name: "probes")
    server
  end

  def initialize
    @last_count = {}
  end

  def call(env)
    path = env["PATH_INFO"]
    return [404, {}, []] unless env["REQUEST_METHOD"] == "GET" && %w[/_live /_ready].include?(path)

    # Single-mode Puma reports the app pool directly. Compare each probe on its own cadence.
    stats = Puma.stats_hash
    count = stats.fetch(:requests_count)
    stalled = stats.fetch(:pool_capacity).zero? && @last_count[path] == count
    @last_count[path] = count

    [stalled ? 503 : 200, {}, []]
  end
end
