require 'spec_helper'
require 'open3'

RSpec.describe 'Agent experiments documentation generator' do
  it 'renders hook experiment headings and resolves agent repository documentation links' do
    experiments_go = <<~GO
      const Example = "pre-bootstrap-hook-timeout"
      var (
        Available = map[string]struct{}{
          Example: {},
        }
      )
    GO
    experiments_md = <<~MARKDOWN
      ### `pre-bootstrap-hook-timeout`

      See [bootstrap hooks](docs/agent-start.md#agent-side-bootstrap-hooks),
      [another guide](docs/nested/guide.md),
      [configuration](/docs/agent/self-hosted/configure), and
      [external documentation](https://example.com/docs/guide).
    MARKDOWN
    status = instance_double(Process::Status, success?: true)
    allow(Open3).to receive(:capture3) do |*args|
      source = args.last.end_with?('experiments.go') ? experiments_go : experiments_md
      [source, '', status]
    end

    expect do
      load File.expand_path('../../scripts/agent_experiments2md/agent_experiments2md.rb', __dir__)
    end.to output(a_string_including(
      '### Pre-bootstrap hook timeout',
      '[bootstrap hooks](https://github.com/buildkite/agent/blob/main/docs/agent-start.md#agent-side-bootstrap-hooks)',
      '[another guide](https://github.com/buildkite/agent/blob/main/docs/nested/guide.md)',
      '[configuration](/docs/agent/self-hosted/configure)',
      '[external documentation](https://example.com/docs/guide)'
    )).to_stdout
  end
end
