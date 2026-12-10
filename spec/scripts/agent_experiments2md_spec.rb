require 'spec_helper'
require 'open3'

RSpec.describe 'Agent experiments documentation generator' do
  it 'renders released experiments and resolves agent repository documentation links' do
    experiments_go = <<~GO
      const Example = "pre-bootstrap-hook-timeout"
      const ProgramStatus = "program-status"
      var (
        Available = map[string]struct{}{
          Example: {},
        }
        Promoted = map[string]string{
          ProgramStatus: "The program-status experiment has been promoted to a stable feature in agent version v4.18.0, and is on by default. You can safely remove the `--experiment program-status` flag to silence this message. To turn it off, use `--no-program-status`",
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
    unreleased_go = <<~GO
      const ProgramStatus = "program-status"
      var (
        Promoted = map[string]string{
          ProgramStatus: "An unrecognized lifecycle message from an unreleased agent version",
        }
      )
    GO
    status = instance_double(Process::Status, success?: true)
    allow(Open3).to receive(:capture3) do |*args|
      source = case args.last
      when 'https://api.github.com/repos/buildkite/agent/releases/latest'
        '{"tag_name":"v4.18.0"}'
      when 'https://raw.githubusercontent.com/buildkite/agent/v4.18.0/internal/experiments/experiments.go'
        experiments_go
      when 'https://raw.githubusercontent.com/buildkite/agent/v4.18.0/EXPERIMENTS.md',
           'https://raw.githubusercontent.com/buildkite/agent/main/EXPERIMENTS.md'
        experiments_md
      when 'https://raw.githubusercontent.com/buildkite/agent/main/internal/experiments/experiments.go'
        unreleased_go
      else
        raise "Unexpected source: #{args.last}"
      end
      [source, '', status]
    end

    expect do
      load File.expand_path('../../scripts/agent_experiments2md/agent_experiments2md.rb', __dir__)
    end.to output(a_string_including(
      '### Pre-bootstrap hook timeout',
      "### Program status\n\nPromoted in [v4.18.0](https://github.com/buildkite/agent/releases/tag/v4.18.0).",
      '[bootstrap hooks](https://github.com/buildkite/agent/blob/main/docs/agent-start.md#agent-side-bootstrap-hooks)',
      '[another guide](https://github.com/buildkite/agent/blob/main/docs/nested/guide.md)',
      '[configuration](/docs/agent/self-hosted/configure)',
      '[external documentation](https://example.com/docs/guide)'
    )).to_stdout
  end
end
