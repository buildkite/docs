# frozen_string_literal: true

bind "tcp://0.0.0.0:#{ENV.fetch("PORT", 3000)}"

threads 3
workers 0
