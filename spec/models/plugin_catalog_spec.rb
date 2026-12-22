require "rails_helper"
require "socket"

RSpec.describe PluginCatalog do
  it "caches a failed download briefly and retries after a minute" do
    allow(Rails.env).to receive(:production?).and_return(true)
    allow(Rails).to receive(:cache).and_return(ActiveSupport::Cache::MemoryStore.new)
    expect(Net::HTTP).to receive(:start).twice.and_raise(ArgumentError, "unavailable temporary directory")

    expect(described_class.load).to be_nil
    expect(described_class.load).to be_nil
    travel 61.seconds do
      expect(described_class.load).to be_nil
    end
  end

  it "loads a catalog larger than open-uri's 10 KiB memory buffer without a temporary directory" do
    catalog = { "version" => 1, "categories" => [], "plugins" => { "example" => { "description" => "x" * 12_000 } } }
    body = catalog.to_json
    allow(Rails.env).to receive(:production?).and_return(true)
    allow(Rails).to receive(:cache).and_return(ActiveSupport::Cache::MemoryStore.new)
    allow(Dir).to receive(:tmpdir).and_raise(ArgumentError, "could not find a temporary directory")

    TCPServer.open("127.0.0.1", 0) do |server|
      stub_const("PluginCatalog::URL", "http://127.0.0.1:#{server.addr[1]}/plugins.json")
      worker = Thread.new do
        client = server.accept
        client.gets("\r\n\r\n")
        client.write("HTTP/1.1 200 OK\r\nContent-Length: #{body.bytesize}\r\nConnection: close\r\n\r\n#{body}")
      ensure
        client&.close
      end
      expect(described_class.load).to eq(catalog)
      worker.value
    end
  end
end
