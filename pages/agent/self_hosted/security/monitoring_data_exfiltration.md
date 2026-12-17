# Monitor jobs for data exfiltration

To detect possible data exfiltration from [self-hosted agents](/docs/agent/self-hosted), match outbound network traffic to the Buildkite Pipelines job that generated it. For example, a large upload to an artifact store might be routine for a release job but unexpected for a unit test.

Use your security information and event management (SIEM) system to combine DNS and proxy logs from your infrastructure with job events from Buildkite Pipelines.

## Restrict and log outbound traffic

1. List the destinations each workload needs. Start with the [agent network requirements](/docs/agent/self-hosted/security/network-requirements), then add services the jobs use, such as source control and package registries.
1. Route DNS queries through a resolver you monitor and web traffic through a [proxy](/docs/agent/self-hosted/security#run-the-agent-behind-a-proxy). Use firewall rules or network policies to block other outbound connections unless a workload explicitly requires them. Proxy environment variables alone don't enforce these rules.
1. Send DNS, proxy, and firewall logs to your SIEM. Include the event time, source, queried domain or destination, and whether the connection succeeded or the policy blocked it. Record bytes sent by the client when available. Exclude credentials, request bodies, and URL query strings.

## Match network events to jobs

Network logs rarely include a job ID. Record which machine or pod ran each job so you can match its network activity to the job in your SIEM.

1. Subscribe to the `job.started` and `job.finished` [webhook events](/docs/apis/webhooks/pipelines/job-events). [Verify the webhook signature](/docs/apis/webhooks/pipelines#webhook-signature) before accepting each event. For command jobs, record `job.id`, `job.web_url`, `pipeline.slug`, `job.started_at`, and `job.finished_at` when available.
1. Send the job ID and network source to your SIEM:

    * On a virtual machine that runs one job at a time, use an agent [environment hook](/docs/agent/hooks#job-lifecycle-hooks). Log the [`BUILDKITE_JOB_ID` environment variable](/docs/pipelines/configure/environment-variables), instance ID, and private IP address at the start of each job.
    * With the [Buildkite Agent Stack for Kubernetes](/docs/agent/self-hosted/agent-stack-k8s/troubleshooting), collect the pod IP address and `buildkite.com/job-id` label before the stack deletes the pod.

1. Match each network event to the machine or pod that held the source address at the event time. Use the job ID to find the corresponding webhook events. Check that the network event falls within the job's start and finish times.

If concurrent jobs share a public IP address, that address and a timestamp can't identify a single job. Collect logs before network address translation or use network logs that identify the source pod.

## Test and investigate alerts

1. Configure your SIEM to alert on connection attempts to domains the pipeline doesn't normally contact.
1. Block a test domain you control at the proxy. Run a job that requests that domain without sending sensitive data.
1. Confirm that the alert shows the blocked request and links to the correct job.

Also investigate unusual increases in outbound bytes to allowed destinations and spikes in DNS queries for unfamiliar domains. Compare the activity with previous runs of the same step. Check whether a change to the command or its dependencies explains the difference.

A DNS lookup or blocked connection alone doesn't prove that a job transferred sensitive data. If you suspect exposure, preserve the relevant logs and follow [Incident response](/docs/platform/security/incident-response).
