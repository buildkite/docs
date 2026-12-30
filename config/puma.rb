# frozen_string_literal: true

bind "tcp://0.0.0.0:#{ENV.fetch("PORT", 3000)}"

threads 3
workers 0

if (port = ENV["PUMA_PROBE_PORT"])
  require_relative "../lib/puma_probe"

  # Keep probes off the request pool, but only answer once the app has booted.
  probes = nil
  after_booted { probes ||= PumaProbe.start(Integer(port)) }
  before_restart { probes&.stop(true) }
  after_stopped { probes&.stop(true) }
end
