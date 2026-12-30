# frozen_string_literal: true

require "puma"
require "rack/mock"
require_relative "../lib/puma_probe"

RSpec.describe PumaProbe do
  subject(:request) { Rack::MockRequest.new(described_class.new) }

  it "distinguishes a busy pool from a stalled one on each probe's schedule" do
    stats = { pool_capacity: 0, requests_count: 3 }
    allow(Puma).to receive(:stats_hash).and_return(stats)

    expect(request.get("/_ready").status).to eq(200)
    expect(request.get("/_live").status).to eq(200)
    expect(request.get("/_ready").status).to eq(503)

    stats[:requests_count] += 1
    expect(request.get("/_ready").status).to eq(200)
    expect(request.get("/_live").status).to eq(200)

    stats[:pool_capacity] = 1
    expect(request.get("/_ready").status).to eq(200)
  end
end
