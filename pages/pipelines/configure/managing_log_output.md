---
description: "Find failures in Buildkite Pipelines logs and save the full output before filtering it. Read raw logs, report program status, redact secrets, archive logs privately, and export logs with OpenTelemetry."
---

# Managing log output

Organize Buildkite Pipelines logs to find failures faster. Save complete command output while filtering or truncating noisy logs.

- [Organize output](#grouping-log-output) into collapsible groups.
- [Manage large logs](#log-output-limits) without losing the original command output.
- [Read raw job logs](#pseudo-terminal-output) and understand why they differ from the build page.
- [Report program status](#program-status-reports) from your own scripts and tools.
- [Protect sensitive values](#log-redaction) with log redaction.
- [Export job logs](#exporting-job-logs-with-opentelemetry) to an OpenTelemetry backend.
- [Summarize failures with a build annotation](/docs/pipelines/configure/annotations#create-a-build-annotation-from-within-a-builds-job) so readers don't need to search the full log.

## Grouping log output

Print a grouping marker at the start of a line to create a log heading. Output belongs to that group until the next heading.

Marker | Behavior
------ | --------
`---` | Starts a collapsed group
`+++` | Starts an expanded group
`~~~` | Starts a collapsed, de-emphasized group
`^^^ +++` | Expands the previous group, optionally updating its title
{: class="two-column"}

> 🚧 Diff output can start groups
> Indent each line of a unified diff by at least one space so Buildkite Pipelines doesn't treat file headers as group markers. For example, use `diff -u expected.txt actual.txt | sed 's/^/ /'`.
> Without indentation, `--- expected` starts a collapsed group and `+++ actual` starts an expanded group. A later `^^^ +++` then targets `+++ actual` instead of the group you meant to expand.

### Collapsed groups

Use `---` for output that readers can expand when needed:

```bash
echo "--- A section of the build"
```

### Expanded groups

Use `+++` for output that should be open by default:

```bash
echo "+++ A section of the build"
```

If no group is explicitly expanded (`+++`), the last regular collapsed group (`---`) opens instead. To prevent that fallback, add this empty-looking expanded group at the end of your output:

```bash
echo -e "+++ \032"
# The \032 escape emits ASCII SUB (0x1A), not a space
```

### De-emphasized groups

Use `~~~` for less important output. These groups start collapsed and use non-bold titles:

```bash
echo "~~~ An unimportant section of the build"
```

> 📘 Availability
> The controls in this section are available to organizations where de-emphasized job log groups are enabled in the new build experience.

On the [Buildkite Pipelines build page](/docs/pipelines/build-page#core-actions-viewing-step-details), consecutive de-emphasized groups are folded into inline expander rows. Folding hides the group headings as well as their output. Expanding a group opens its output without revealing other folded groups.

- Select an expander row to reveal those groups temporarily.
- Select **Show system groups** in the log toolbar to reveal all folded groups. Its tooltip shows the hidden group count. Select **Hide system groups** to fold them again.
- Select **Configure view** > **Show all system groups** to keep de-emphasized groups visible on future visits. This menu also controls the log theme and timestamps.
- Select **Expand groups** or **Collapse groups** to open or close all visible groups without revealing folded groups.

The default group that reports the running script, commands, or [command hooks](/docs/agent/hooks#job-lifecycle-hooks), such as **Running commands**, stays visible. Groups explicitly expanded with `^^^ +++` also stay visible. While a job runs, its active group stays visible until the job finishes.

Opening a link to a line inside a folded group reveals that group temporarily. Other groups remain folded. These actions don't change your saved **Show all system groups** preference.

### Advanced grouping techniques

Use these techniques to highlight failures and separate stages in long logs.

#### Opening previous groups

Use `^^^ +++` to open the previous group, for example, when a command fails. Add a title after the marker to rename the group:

```bash
echo "--- Bundling"
if bundle; then
  echo "Bundling complete"
else
  status=$?
  echo "^^^ +++ Bundling failed"
  exit "$status"
fi
```

The guarded command allows failure handling even with Bash's `-e` option enabled. Save the original exit status before printing messages, then return it so the job still fails. See [Capturing exit status](/docs/pipelines/configure/writing-build-scripts#capturing-exit-status) for more examples.

If the previous group is de-emphasized (`~~~`), expanding it with `^^^ +++` keeps it visible even when other de-emphasized groups are hidden.

#### Creating section boundaries

Combine group types to mark stages. Only print completion headings when the corresponding command succeeds:

```bash
echo "--- Starting deployment"
if ./scripts/deployment.sh; then
  echo "~~~ Deployment complete"
else
  status=$?
  echo "^^^ +++ Deployment failed"
  exit "$status"
fi

echo "--- Running tests"
if ./scripts/tests.sh; then
  echo "~~~ Tests succeeded"
else
  status=$?
  echo "^^^ +++ Tests failed"
  exit "$status"
fi
```

Use ANSI escape codes (terminal control codes) for colors and emoji shortcode syntax for group titles:

```bash
echo -e "--- Running \033[33mspecs\033[0m \:cow\:\:bell\:"
```

<%= image "collapsing_example.png", width: 522/2, height: 254/2, alt: "Screenshot of colored, emoji build output" %>

> 🚧 Emoji shortcode
> Buildkite Pipelines converts `:emoji_name:` shortcode syntax into emojis only in step labels and group header lines (text following `---`, `+++`, `~~~`, or `^^^ +++`). Use the actual Unicode character in regular command output.

```yaml
steps:
  - label: "\:rocket\: Deploy"
    command: |
      echo "--- \:rocket\: Running pre-flight checks"
      echo "Checking environment..."

      echo "+++ \:rocket\: Running deploy script"
      if ./deploy.sh; then
        echo "Deployment complete"
      else
        status=$?
        echo "^^^ +++"
        echo "🚀 Deploy failed. Check the logs above."
        exit "$$status"
      fi
```

The failure message uses the literal 🚀 character because a shortcode there would print as plain text. In pipeline YAML, `$$status` [defers variable expansion until the step runs](/docs/agent/cli/reference/pipeline#environment-variable-substitution-escaping-the-dollars-character).

## Searching log output

To find text on the Buildkite Pipelines build page:

1. Select **Search logs** above the build log.
1. Enter a search term.
1. Select **Previous** or **Next** to move between matches.

Select **Match case sensitivity** (**Aa**) to require an exact-case match.

Search includes text inside folded de-emphasized groups. Matching groups appear for the duration of the search. Closing search folds them again unless they were already visible.

If the same tests fail intermittently, [collect their results in Test Engine](/docs/pipelines/configure/tests/test-collection) to track failures across builds instead of comparing individual logs.

## Log output limits

Buildkite Pipelines renders only the last two MB of output on the build page. This display limit is separate from the default 1,024 MiB per-job log size limit. Pipelines cancels jobs whose logs exceed the per-job limit. See [Pipelines limits](/docs/platform/limits#pipelines-limits) for quotas and how to request an increase.

To retrieve an existing job's stored output, [download the raw log using the REST API](/docs/apis/rest-api/jobs#get-a-jobs-log-output-download-the-full-job-log). This cannot recover output filtered out before upload. For future builds, reduce unnecessary tool output or save the original output before filtering or truncating it.

## Storing the original log

Use `tee` to save command output to a file while also sending it to the job log. Merge standard error into standard output with `2>&1` so the file includes both streams:

```bash
#!/bin/bash

set -euo pipefail

your_build_command 2>&1 | tee build.log
```
{: codeblock-file="build.sh"}

The `pipefail` option makes the Bash pipeline fail if any command fails, including the build command or `tee`. The `-e` option then stops the script on that failure. Without `pipefail`, a successful final command can hide an earlier failure.

Many tools turn off colors and progress indicators when they write to a pipe instead of the agent's [pseudo-terminal](#pseudo-terminal-output). This applies to the `tee`, `grep`, `tail`, and xcpretty examples on this page. To keep colors, use an option such as `--color=always` if your tool supports it.

To upload `build.log` as a [build artifact](/docs/pipelines/configure/artifacts#upload-artifacts-with-a-command-step), add `artifact_paths` to the [command step](/docs/pipelines/configure/step-types/command-step) that runs the script:

```yaml
steps:
  - command: bash ./build.sh
    artifact_paths: "build.log"
```
{: codeblock-file="pipeline.yml"}

After the command step finishes, the agent uploads `build.log`. Download it from the **Artifacts** tab on the build page.

<%= image "large_build_log.png", width: 1022/2, height: 482/2, alt: "Screenshot of build log available in the Artifacts tab" %>

> 🚧 Review raw logs before uploading
> `tee` saves output before job-log redaction. Do not assume that saved logs or uploaded artifacts are redacted. Avoid printing secrets, and review files before uploading or sharing them.

## Filtering with grep

Use `grep` to show only matching lines in the Buildkite Pipelines job log while saving both output streams in `build.log`:

```bash
#!/bin/bash

set -euo pipefail

your_build_command 2>&1 | tee build.log | (
  status=0
  grep 'some pattern' || status=$?
  if [[ "$status" -eq 1 ]]; then
    exit 0
  fi
  exit "$status"
)
```

`grep` returns `1` when no lines match. The parenthesized filter treats that result as success but preserves actual `grep` errors. With `pipefail`, failures from the build command or `tee` still fail the script, even if no lines match.

## Truncating with tail

Use `tail` to send only the last 100,000 bytes of command output to the Buildkite Pipelines job log while saving the full output in `build.log`:

```bash
#!/bin/bash

set -euo pipefail

your_build_command 2>&1 | tee build.log | tail -c 100000
```

This retains the end of the output, not a live rolling view. `tail` waits for the command's output to end before printing the retained bytes. Other job output still counts toward the per-job log limit.

## Improving Xcode logs with xcpretty

[xcpretty](https://github.com/xcpretty/xcpretty) reduces, formats, and color-codes [Xcode](https://developer.apple.com/xcode) build output. After installing it, pipe `xcodebuild` output through it. Replace `MyApp` with your scheme name:

```bash
#!/bin/bash

set -euo pipefail

xcodebuild -scheme MyApp build 2>&1 | tee build.log | xcpretty -c
```

Keep `pipefail` enabled so an `xcodebuild` failure fails the script even when xcpretty succeeds.

<%= image "xcpretty.png", width: 1640/2, height: 790/2, alt: "Screenshot of xcpretty output" %>

[xcbeautify](https://github.com/cpisciotta/xcbeautify) is an actively maintained alternative that works the same way. Replace `xcpretty -c` with `xcbeautify` in the previous example.

## Pseudo-terminal output

On Linux and macOS, the Buildkite agent runs commands in a pseudo-terminal (PTY) by default. Tools can display colors and redraw progress bars just as they would in a local terminal. The PTY is 160 columns wide and 100 rows high, and the agent sets `TERM=xterm-256color`. On Windows, the agent always runs jobs without a PTY.

The Buildkite Pipelines build page shows the result of each redraw. If you [download the raw log using the REST API](/docs/apis/rest-api/jobs#get-a-jobs-log-output), you'll see the instructions that produced that output:

- ANSI escape codes for colors and text styles
- Every frame of a progress bar or spinner, separated by carriage returns or cursor movement codes
- [ANSI timestamps](#ansi-timestamps) at the start of each line

You may also notice two different line endings. Each PTY adds a carriage return (`\r`) before a newline (`\n`):

- Commands and hooks run in a PTY inside the job's PTY. Their output passes through both, so lines usually end in `\r\r\n`.
- The agent writes headings such as **Running commands** directly to the job's PTY. These lines end in `\r\n`.

The [PTY raw experiment](/docs/agent/self-hosted/configure/experiments#available-experiments-pty-raw) turns off this conversion.

Before searching with `grep`, [convert the raw log to plain text](#ansi-timestamps-reading-raw-logs). Otherwise, control sequences can split a word that appears unbroken on the build page.

### Running jobs without a PTY

To run commands with pipes instead of a PTY, start the agent with [`--no-pty`](/docs/agent/self-hosted/configure#no-pty) or set `BUILDKITE_NO_PTY=true` in the agent's environment. Tools then detect that their output isn't a terminal, and many turn off colors, progress bars, and cursor redraws.

## ANSI timestamps

To show or hide the time each line was written, select **Configure view** on the build page. This setting doesn't change the raw log.

Buildkite agent v4 always adds ANSI timestamps to job output. You can no longer disable them or switch to plain-text timestamps as you could in v3. See [Changes to job logs](/docs/agent/v3-v4-upgrade-guide#breaking-changes-in-v4-changes-to-job-logs).

Each timestamp is an ANSI application program command (APC) sequence that holds the Unix time in milliseconds:

```text
ESC_bk;t=<unix-ms>BEL
```

`ESC` is the escape character (`0x1B`) and `BEL` is the bell character (`0x07`). For example, the raw bytes `\x1b_bk;t=1796774400000\x07` mark output written at 00:00 UTC on December 9, 2026.

The agent writes a timestamp at the start of every line. It also writes one within a line when:

- More than one second has passed since the previous timestamp, for example, while a command prints a line piece by piece.
- Output follows an erase-in-line sequence (`ESC[K`, `ESC[1K`, or `ESC[2K`), which tools use to redraw progress lines.

### Reading raw logs

Use [terminal-to-html](https://github.com/buildkite/terminal-to-html), the same renderer the build page uses, to convert a raw log to searchable text.

1. Install terminal-to-html using Go:

    ```bash
    go install github.com/buildkite/terminal-to-html/v3/cmd/terminal-to-html@latest
    ```

1. Save the raw log as `job.log` and run:

    ```bash
    terminal-to-html --format plain --no-timestamps job.log > job.txt
    ```

The renderer applies cursor movements and redraws, then writes the text to `job.txt` without colors or timestamps.

## Program status reports

Use program status reports to mark milestones in a long command. For example, a script can record when tests start and whether they pass or fail. With [OpenTelemetry tracing](/docs/agent/self-hosted/monitoring-and-observability/tracing) enabled, you can [see these events in the job's trace](#program-status-reports-program-status-in-traces) without adding an OpenTelemetry SDK to your script.

Programs write [OSC 7501 escape sequences](https://www.superlogical.com/rex/docs/build/program-status) to report whether they're working, blocked, done, or failed. Tools can read these reports directly from the raw log without parsing human-readable messages. The build page doesn't display the reports. See [A Terminal Protocol for Program Status (OSC 7501)](https://mitchellh.com/writing/program-status-osc7501) for an introduction to the protocol.

### Configuring program status

In Buildkite agent [v4.18.0](https://github.com/buildkite/agent/releases/tag/v4.18.0) and later, program status is on by default for the `exec` executor and off for `kubernetes` and `docker`. If you used the `program-status` [experiment](/docs/agent/self-hosted/configure/experiments) in v4.8.0 through v4.17, upgrade to v4.18.0 or later for the stable version.

The agent controls whether it processes reports. Each job can control whether tools send them.

Setting | Effect
------- | ------
`BUILDKITE_NO_PROGRAM_STATUS` on the agent | Set to `true` to stop processing reports or `false` to enable processing on any executor. You can also use `no-program-status` in the [agent configuration](/docs/agent/self-hosted/configure) or the `--no-program-status` flag.
`BUILDKITE_PROGRAM_STATUS` in the job | Set to `true` to send reports or `false` to stop sending them. When program status is on, the agent sets this variable to `true` unless the job already sets it.
{: class="two-column"}

The Buildkite CLI (`bk`), `buildkite-agent pipeline upload`, and `buildkite-agent artifact upload` send reports in CI only when `BUILDKITE_PROGRAM_STATUS` is `true`. This setting also controls the agent's own progress reports. A job can't turn report processing back on if the agent has disabled it.

The agent uses a separate `id` for each phase or hook so you can follow its progress:

- Job phases use `checkout`, `command`, or `artifacts`.
- Agent and repository hooks use `hook/<scope>/<hook>`, for example, `hook/agent/pre-command`.
- Plugin hooks use `hook/plugin/<plugin>/<hook>`, for example, `hook/plugin/docker/pre-command`.

### Sending reports from a script

Write an OSC 7501 escape sequence to standard output and encode the message (`msg`) in base64. This script uses the same `id` (`tests`) for both reports so tools can match the result to the start of the test run:

```bash
#!/bin/bash

set -euo pipefail

report() {
  printf '\033]7501;state=%s:id=%s:msg=%s\033\\' \
    "$1" "$2" "$(printf '%s' "$3" | base64 | tr -d '\n')"
}

report working tests "Running unit tests"
if ./scripts/unit-tests.sh; then
  report done tests "Unit tests passed"
else
  status=$?
  report error tests "Unit tests failed"
  exit "$status"
fi
```
{: codeblock-file="test.sh"}

With tracing and program status enabled, look for two `buildkite.program_status` events on the `default command hook` span. The first marks the start of the tests. The second records the result. If the tests fail, the script exits with the test command's exit status.

The script writes reports directly, so the agent still processes them even if the job sets `BUILDKITE_PROGRAM_STATUS=false`.

### Program status in job logs

The raw job log keeps reports as escape sequences. Starting with [v3.18.0](https://github.com/buildkite/terminal-to-html/releases/tag/v3.18.0), terminal-to-html renders each report as a `<program-status>` marker in its HTML output.

When program status is on, the agent decodes `title` and `msg`, redacts secrets, then encodes the values again before writing them to the log. The agent applies [log redaction](#log-redaction) directly to plain-text fields such as `id` and `app`. It discards reports it can't parse.

> 🚧 Encoded secrets can appear in logs
> When program status is off, the agent passes reports through without decoding them. Log redaction can't detect secrets in the base64-encoded `title` and `msg` fields.

### Program status in traces

With tracing and program status enabled, the agent adds a `buildkite.program_status` event to the active hook or phase span for each valid report. This includes repeated reports and progress updates. You don't need to enable [job log export](#exporting-job-logs-with-opentelemetry).

Event attribute | Value
--------------- | -----
`buildkite.program_status.id` | The record ID, or an empty string for the root record
`buildkite.program_status.state` | `idle`, `working`, `done`, `blocked`, `error`, or `clear`
`buildkite.program_status.message` | The decoded `msg`, or an empty string if omitted
{: class="two-column"}

The agent redacts secrets in the ID and message. It timestamps each event when it processes the report and exports events when the span ends, subject to the OpenTelemetry SDK's event limit. An `error` report doesn't change the span's status. The command can still exit successfully.

## Encryption and security

Buildkite-managed artifacts are stored in Amazon S3 with encryption at rest. See [Artifact storage, encryption, and retention](/docs/pipelines/configure/artifacts#storage-providers-encryption-and-retention) for key management and self-managed storage options.

Your organization controls the credentials and systems builds can access. Agent infrastructure responsibilities depend on whether agents are hosted or self-hosted. Review the [shared responsibility model](/docs/platform/security#shared-responsibility) for your setup.

<a id="redacted-environment-variables"></a>

## Log redaction

As the job runs, the Buildkite agent replaces secret values with `[REDACTED]` before sending output to the Buildkite Pipelines job log or [exporting it with OpenTelemetry](#exporting-job-logs-with-opentelemetry).

The agent doesn't redact files your commands write. For example, if you use `tee` to [save the original log](#storing-the-original-log), the file can still contain secrets.

The agent redacts:

- Values of [environment variables](/docs/pipelines/configure/environment-variables) whose names match the [redacted variable patterns](#log-redaction-redacted-environment-variables).
- Text that looks like a [Buildkite-issued token](#log-redaction-buildkite-tokens).
- [Secrets that the job fetches or registers](#log-redaction-secrets-fetched-during-a-job) while it runs.

<a id="setting-environment-variables"></a>

> 🚧 Secrets in pipeline definitions
> Log redaction does not hide secret values in uploaded pipeline definitions. Do not store secrets directly in `pipeline.yml` or substitute their values during upload. Follow the [guidance for referencing secrets in pipeline YAML](/docs/pipelines/security/secrets/risk-considerations#referencing-secrets-in-your-pipeline-yaml) to avoid exposing them outside the job log.

### Redacted environment variables

The agent redacts the values of environment variables whose names match a configured pattern.

Values shorter than six bytes are not redacted.

The default environment variable name patterns are:

<%= render_markdown partial: 'pipelines/configure/default_redacted_vars' %>

With these defaults, if you have an environment variable `MY_SECRET="topsecret"` and run a command that outputs `This is topsecret info`, the log output will be `This is [REDACTED] info`.

Setting [`redacted-vars`](/docs/agent/self-hosted/configure#redacted-vars) replaces the default patterns. To add `FOO` while keeping the defaults, include every default pattern you want to retain:

```sh
redacted-vars="*_PASSWORD, *_SECRET, *_TOKEN, *_PRIVATE_KEY, *_SSH_KEY, *_ACCESS_KEY, *_SECRET_KEY, *_CONNECTION_STRING, *_API_KEY, FOO"
```

Defaults differ between agent versions. Listing your patterns explicitly keeps the configuration consistent across your fleet.

### Buildkite tokens

Buildkite agent [v4.0.9](https://github.com/buildkite/agent/releases/tag/v4.0.9) and later redacts text that looks like a [token issued by Buildkite](/docs/platform/security/tokens#token-reference), even if no environment variable contains it. For example, a job acquisition token can appear in `ps` output.

The agent looks for a known prefix followed by at least 24 token characters. Examples include `bkua_` for API access tokens, `bkaa_` for agent access tokens, and `bkjat_` for job acquisition tokens. Shorter placeholders such as `bkua_xxxxx` stay readable.

### Secrets fetched during a job

When you retrieve a [Buildkite secret](/docs/pipelines/security/secrets/buildkite-secrets) with [`buildkite-agent secret get`](/docs/agent/cli/reference/secret), the agent automatically redacts its value unless you specify `--skip-redaction`.

For secrets from other sources, such as HashiCorp Vault or AWS Secrets Manager, pass the value to [`buildkite-agent redactor add`](/docs/agent/cli/reference/redactor) before anything can print it:

```bash
printf '%s' "$DEPLOY_KEY" | buildkite-agent redactor add
```

The agent redacts the value from output written after the command runs.

<a id="private-build-log-archive-storage"></a>

## Job log archive storage

By default, job logs are stored in encrypted form in Buildkite-managed Amazon S3 buckets. Customers on the [Enterprise](https://buildkite.com/pricing) plan can instead store archived job logs in their own private Amazon S3 bucket.

For setup instructions, including bucket requirements and the required bucket policy, see [Job log archiving](/docs/pipelines/governance/job-log-archiving).

## Exporting job logs with OpenTelemetry

To send job logs to an OpenTelemetry backend, start Buildkite agent [v3.135.0](https://github.com/buildkite/agent/releases/tag/v3.135.0) or later with [`--job-logs-otlp`](/docs/agent/self-hosted/configure#job-logs-otlp) or set `BUILDKITE_JOB_LOGS_OTLP=true` in the agent's environment. Exporting logs doesn't require tracing or change the Buildkite Pipelines job log.

See [Exporting job logs as OpenTelemetry logs](/docs/agent/self-hosted/monitoring-and-observability/tracing#exporting-job-logs-as-opentelemetry-logs) for endpoint configuration and the full list of record attributes.

The agent exports one record per line and splits lines longer than 64 KiB across records. The records contain the same `[REDACTED]` markers as the [job log](#log-redaction). Here's how the agent handles formatting during export:

- Each record has an OpenTelemetry timestamp instead of an [ANSI timestamp](#ansi-timestamps).
- The agent removes the trailing carriage return (`\r`) that the inner PTY adds. It exports the line before the outer PTY adds another one.
- Records keep ANSI codes for colors and cursor movement. Remove these codes in your collector or backend if you need plain text.

> 📘 Job ID attribute names
> To find a job, filter trace spans by `buildkite.job_id` and log records by `buildkite.job.id`. With tracing enabled, use the trace and span IDs on each record to find the corresponding hook or phase, or the job itself if no hook or phase is active.

## Next steps

- **Investigate slow builds**: Use the [waterfall view](/docs/pipelines/insights/waterfall) to distinguish time waiting for an agent from time running commands.
- **Open diagnostics directly**: [Add clickable links to log output](/docs/pipelines/configure/links-and-images-in-log-output#links) for reports and other saved artifacts.
