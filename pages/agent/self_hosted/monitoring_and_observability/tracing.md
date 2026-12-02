# Tracing in the Buildkite agent

Distributed tracing with [OpenTelemetry](https://opentelemetry.io/) lets you gain more insight into the performance of your CI runs - what's fast, what's slow, what could be optimized, and how these things change over time. You can forward OpenTelemetry traces to observability platforms such as Datadog and Honeycomb.

## Using OpenTelemetry tracing

Before starting the Buildkite agent, install and configure an OpenTelemetry Collector. Learn more about this from OpenTelemetry's [Install the Collector](https://opentelemetry.io/docs/collector/installation/) page of their documentation.

The agent defaults to OTLP over gRPC with TLS at `localhost:4317`. If you're using a local Collector without TLS, set its endpoint before starting the agent:

```bash
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317
```

Once the Collector is running, start the Buildkite agent with the command for your version. For v4:

```bash
buildkite-agent start --opentelemetry-tracing
```

For v3:

```bash
buildkite-agent start --tracing-backend=opentelemetry
```

For a different Collector, set `OTEL_EXPORTER_OTLP_ENDPOINT` to its URL. If your Collector uses OTLP/HTTP, set `OTEL_EXPORTER_OTLP_PROTOCOL` to `http/protobuf` and use the HTTP endpoint. See [endpoint and transport troubleshooting](/docs/pipelines/integrations/observability/opentelemetry#verify-your-first-build-trace-troubleshoot-missing-spans) for the difference between the generic and traces-specific endpoint variables.

If your collector has the `zpages` extension enabled on the default port, you can inspect its internal traces at:

`http://localhost:55679/debug/tracez`

This interface shows active and sampled spans and is helpful for troubleshooting your OpenTelemetry trace pipeline.

<%= image "open-telemetry.png", size: "2202x444", alt: "Open telemetry dashboard with spans" %>

The default OpenTelemetry service name is `buildkite-agent`. To change it, use `--telemetry-service-name` on v4 or `--tracing-service-name` on v3.

When the Buildkite Pipelines control plane sends a job's trace context, v4 agents use it to join the same trace. For manually configured v3 agents, also pass `--tracing-propagate-traceparent`. See [Verify your first build trace](/docs/pipelines/integrations/observability/opentelemetry#verify-your-first-build-trace) to view agent and control-plane spans together.

### Agent job spans

The top-level agent span for a job is named `organization/pipeline/step-key`, using the organization and pipeline slugs. If the step has no key, the span name uses the step label instead. If neither is set, the name ends in `/job`. Use `buildkite.job_id` to find the span for a specific job.

Child spans cover phases such as `checkout`, `command`, and `artifacts`. For example, `checkout` includes checkout hooks. Its `repo-checkout` child isolates the agent's Git operations. The spans you see depend on what the job runs.

Starting with Buildkite agent version [v3.135.0](https://github.com/buildkite/agent/releases/tag/v3.135.0), you can inspect individual Git operations under `repo-checkout`. The `git.fetch` span measures the fetch operation, including retries. The `git.mirror.lock_wait.update` span measures time spent waiting to lock a shared Git mirror for an update. See [Git checkout optimization](/docs/pipelines/best-practices/git-checkout-optimization#how-to-monitor-git-operations-opentelemetry-tracing) for more on diagnosing checkout performance.

### Pull request attributes

When a job's build is associated with a pull request, the agent's spans include the pull request number as the `buildkite.pull_request` attribute. From Buildkite agent version [v4.11.0](https://github.com/buildkite/agent/releases/tag/v4.11.0), spans also include `buildkite.pull_request_draft`, set to `true` or `false` depending on whether the pull request was a draft. Both attributes are `n/a` for builds that aren't associated with a pull request.

### Trace context propagation

Starting from Buildkite agent version [v3.100](https://github.com/buildkite/agent/releases/tag/v3.100.0), when a Buildkite agent executes a command (build script, hook, plugin, and so on), the current trace context is automatically propagated to the child process using [environment variables](/docs/pipelines/configure/environment-variables). This enables distributed tracing across job boundaries, and your build scripts can continue the trace started by the agent or the Buildkite Pipelines backend.

The agent serializes the trace context into multiple formats for compatibility with various tracing libraries:


| Environment Variable | Format |
|---------------------|--------|
| TRACEPARENT, TRACESTATE | W3C Trace Context |
| UBER_TRACE_ID | Jaeger |
| X_B3_TRACEID, X_B3_SPANID, X_B3_SAMPLED | Zipkin B3 |
| X_AMZN_TRACE_ID | AWS X-Ray |

The environment variable names follow the [OpenTelemetry Environment Variable Carriers specification](https://opentelemetry.io/docs/specs/otel/context/env-carriers/).

To continue the trace in your build script, configure your tracing library to extract context from the environment variables. For example, with the OpenTelemetry SDK, you can read the `TRACEPARENT` variable and create a child span that links back to the agent's span.

<%= image "context-propagation.png", alt: "OpenTelemetry context propagation" %>

### Sending OpenTelemetry traces to Honeycomb

To send traces to [Honeycomb](https://www.honeycomb.io/), set the following environment variables before starting the agent with tracing enabled. Replace the API token in `OTEL_EXPORTER_OTLP_HEADERS` with the token provided by Honeycomb.

```bash
# use the gRPC transport
export OTEL_EXPORTER_OTLP_PROTOCOL="grpc"
# the gRPC transport requires a port to be specified in the URL
export OTEL_EXPORTER_OTLP_ENDPOINT="https://api.honeycomb.io:443"
# authentication of traces is done via the API key in this header
export OTEL_EXPORTER_OTLP_HEADERS="x-honeycomb-team=xxxxx"
```

## Exporting job logs as OpenTelemetry logs

From Buildkite agent version [v3.135.0](https://github.com/buildkite/agent/releases/tag/v3.135.0), the agent can export job log output as [OpenTelemetry log records](https://opentelemetry.io/docs/concepts/signals/logs/), in addition to the regular Buildkite job log. Job log export is opt-in. When enabled, job output is emitted as OpenTelemetry log records, and the normal Buildkite job log stream that appears in the Buildkite dashboard is unchanged.

Exported records reuse the OTLP exporter configuration that the agent already reads for OpenTelemetry tracing. You can send job logs to the same collector or backend that receives agent traces.

### Enabling job log export

Job log export is independent of tracing. Start the agent with the `--job-logs-otlp` flag:

```bash
buildkite-agent start --job-logs-otlp
```

You can also enable it with the `BUILDKITE_JOB_LOGS_OTLP` environment variable:

```bash
export BUILDKITE_JOB_LOGS_OTLP=true
```

> 📘 Job log export is an operator setting
> A pipeline cannot turn job log export on or off. The agent overwrites `BUILDKITE_JOB_LOGS_OTLP` in each job environment with the value configured when the agent started, so the setting is controlled by whoever operates the agent.

### Configuring the endpoint

Job log records are sent using the standard OpenTelemetry OTLP exporter environment variables. The agent reads the log-specific `OTEL_EXPORTER_OTLP_LOGS_*` variables first, then falls back to the generic `OTEL_EXPORTER_OTLP_*` variables, matching the [OpenTelemetry SDK environment variable specification](https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/).

| Environment variable | Description |
|---------------------|-------------|
| `OTEL_EXPORTER_OTLP_LOGS_ENDPOINT` or `OTEL_EXPORTER_OTLP_ENDPOINT` | Endpoint of the OTLP collector or backend that receives the log records. For `http/protobuf`, set the log-specific variable to the complete logs endpoint (for example, `http://otel-collector:4318/v1/logs`). The exporter appends `/v1/logs` to the generic endpoint. |
| `OTEL_EXPORTER_OTLP_LOGS_HEADERS` or `OTEL_EXPORTER_OTLP_HEADERS` | Headers sent with each export request, for example, an authentication token. |
| `OTEL_EXPORTER_OTLP_LOGS_PROTOCOL` or `OTEL_EXPORTER_OTLP_PROTOCOL` | Transport protocol: `grpc` (default) or `http/protobuf`. |

The service name defaults to `buildkite-agent`. When OpenTelemetry tracing is also enabled, it follows the `--telemetry-service-name` flag.

The following example sends job logs to a local collector over HTTP, using the `http/protobuf` protocol recommended by the OpenTelemetry specification:

```bash
export BUILDKITE_JOB_LOGS_OTLP=true
export OTEL_EXPORTER_OTLP_ENDPOINT="http://otel-collector:4318"
export OTEL_EXPORTER_OTLP_PROTOCOL="http/protobuf"
buildkite-agent start
```

### Sending job logs to Datadog

Configure the Buildkite agent to export job logs directly to the Datadog OTLP logs intake endpoint:

```bash
export BUILDKITE_JOB_LOGS_OTLP=true
export OTEL_EXPORTER_OTLP_LOGS_PROTOCOL="http/protobuf"
export OTEL_EXPORTER_OTLP_LOGS_ENDPOINT="<DATADOG_OTLP_LOGS_ENDPOINT>"
export OTEL_EXPORTER_OTLP_LOGS_HEADERS="dd-api-key=<DATADOG_API_KEY>"
buildkite-agent start
```

Use the [Datadog OTLP Logs Intake Endpoint documentation](https://docs.datadoghq.com/opentelemetry/setup/otlp_ingest/logs/) to find the endpoint for your Datadog site and review the authentication details. Logs sent this way are available in [Datadog Log Management](https://docs.datadoghq.com/logs/). To correlate the logs with pipeline and job executions in Datadog CI Pipeline Visibility, also configure the [Datadog Pipeline Visibility notification service](/docs/pipelines/integrations/observability/datadog#configuring-the-datadog-integration-in-buildkite).

### What each record contains

Each record carries a line of job output as its body, with the same `[REDACTED]` markers as the Buildkite job log. Records are built from the already-redacted job log stream, so they inherit the [job log redaction](/docs/pipelines/configure/managing-log-output#redacted-environment-variables) automatically, including secrets split across separate writes and secrets added mid-job through the [Job API](/docs/agent/self-hosted/configure/experiments#promoted-experiments-job-api). Lines longer than the maximum record size of 64 KiB are split across multiple records. Both child-process output and the bootstrap control output, such as section headers, prompts, comments, and warnings, are exported, so the records match the downloadable Buildkite job log.

Each record is emitted at `INFO` severity and is timestamped with the arrival of the line's first byte, matching the start-of-line semantics of the Buildkite job log. The following resource attributes are set on every record:

| Attribute | Description |
|-----------|-------------|
| `service.name` | Service name (default: `buildkite-agent`). |
| `service.version` | Buildkite agent version. |
| `deployment.environment` | Always `ci`. |

The following attributes identify the source job on every record:

| Attribute | Description |
|-----------|-------------|
| `source` | Always `job`. |
| `buildkite.organization.slug` | Organization slug. |
| `buildkite.pipeline.slug` | Pipeline slug. |
| `buildkite.branch` | Build branch. |
| `buildkite.queue` | Agent queue. |
| `buildkite.agent` | Agent name. |
| `buildkite.agent.id` | Agent ID. |
| `buildkite.build.id` | Build ID. |
| `buildkite.build.number` | Build number. |
| `buildkite.job.id` | Job ID. |
| `buildkite.job.label` | Job label. |
| `buildkite.job.key` | Step key. |

> 🚧 Job output is exported in full
> Redaction only masks values the agent recognizes as secrets, such as redacted environment variables and secrets registered through the Job API. Any other sensitive content that a build prints is exported to the configured OTLP endpoint. Treat that endpoint as handling sensitive data, and prefer an encrypted transport for anything beyond a trusted local collector.

### Correlating logs with traces

When the agent also runs with OpenTelemetry tracing enabled, each log record is correlated with the trace of the job that produced it. Every record carries the trace ID and the span ID of the nearest enclosing phase or hook span at the time the line is emitted, falling back to the root job span. This lets you pivot from a trace span to the log lines it produced in a backend that supports log-to-trace correlation.

Records carry the enclosing phase or hook span rather than a more specific child operation span. When tracing is disabled, records are still exported, but without trace correlation.
