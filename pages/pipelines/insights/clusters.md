# Cluster insights

The _cluster insights_ dashboard provides real-time visibility into your build infrastructure's performance, helping you monitor and optimize your CI/CD workflows. This guide explains how to use and interpret the dashboard's metrics to improve your build system's efficiency.

To export metrics to external tools or compare cluster insights with other monitoring approaches, see the [monitoring and observability best practices](/docs/pipelines/best-practices/monitoring-and-observability#getting-metrics-out-of-buildkite-pipelines).

<%= image "cluster_insights_dashboard.png", alt: "Screenshot showing the cluster insights dashboard" %>

## Before you start

The dashboard is available to all users of organizations on a paid Buildkite Pipelines plan (Pro or Enterprise). Your build infrastructure must be managed through [clusters](/docs/pipelines/security/clusters). If you're using [unclustered agents](/docs/agent/self-hosted/tokens#working-with-unclustered-agent-tokens) and want to access these insights, contact Buildkite support at support@buildkite.com to discuss migrating your workloads to clusters.

The shortcut to the cluster insights dashboard is https://buildkite.com/organizations/~/clusters/insights.

## Access the cluster insights dashboard

To access the cluster insights dashboard:

1. Select **Agents** in the global navigation to access the **Clusters** page.
1. Select the **View Cluster Insights** button to access the cluster insights dashboard.

## Dashboard overview

The cluster insights dashboard displays the following primary metrics that help you understand your CI system:

- queue wait time
- queued jobs waiting
- agent utilization
- job pass rate

Each metric provides specific insights into your build infrastructure's health and efficiency.

<%= image "cards.png", alt: "Screenshot showing the cluster insights dashboard cards" %>

### View different cluster and queue scopes

The cluster insights dashboard allows you to monitor your build infrastructure at different levels of detail.

By default, the dashboard shows metrics across all clusters within your Buildkite organization. However, you can use the following dropdowns to filter these metrics:

- **All clusters** — select a cluster to show only performance metrics associated with that cluster.
- **All cluster queues** — if a specific cluster is selected, select its queue to show only the statistics and metrics associated with that cluster's queue.

### Time range analysis

The dashboard offers three time ranges for metric analysis. You can select between **1h** (the default), **24h**, or **7d** to restrict the historical data shown to one hour, 24 hours, or seven days, respectively.

The one-hour default view helps with immediate issue investigation, while the 24-hour and seven-day views enable analysis of daily patterns and longer-term trends.

## Understanding key metrics

### Queue wait time

<%= image "queue_wait_time.png", alt: "Screenshot showing queue wait time graph" %>

The queue wait time measures the interval from when a command job enters the `scheduled` state until it starts running. This includes time spent in the `reserved`, `assigned`, and `accepted` states. For example, reserving a job through the Agent Stack for Kubernetes does not stop the wait-time clock while the job waits for Kubernetes capacity.

A job contributes a wait-time sample when it starts running. Jobs that are still waiting, or that are canceled or expire before starting, do not contribute wait-time samples. Samples are grouped by job start time into one-minute buckets in the **1h** view and hourly buckets in the **24h** and **7d** views.

#### Why wait times differ from the queue details page

The [queue details page's **Current wait time**](/docs/pipelines/insights/queue-metrics#metrics-panels-current-wait-time) measures how long currently scheduled and starting jobs have been runnable (`now − runnable_at`). Cluster insights instead reports the waits experienced by jobs that have started running. A growing backlog can therefore have a high current wait time before those jobs contribute samples to cluster insights.

When comparing the views, select the same queue using the **All clusters** and **All cluster queues** filters, and compare the relevant job start times with the chart's time buckets. Broader dashboard scopes include other queues. For historical per-job analysis, use `started_at − runnable_at` to measure the elapsed wait from becoming runnable to starting.

For current capacity pressure, use **Current wait time** on the queue details page. Use cluster insights to investigate historical trends in the waits of jobs that started running.

When you notice sustained high wait times, investigate these areas:

- Check agent utilization rates.
- Review agent scaling configurations.
- Consider increasing your base agent count.

For recurring spikes, focus on:

- Analyzing peak usage patterns.
- Adjusting auto-scaling thresholds.
- Reviewing job scheduling strategies.

### Queued jobs waiting

<%= image "queued_jobs_waiting.png", alt: "Screenshot showing queued jobs waiting graph with normal and sustained spikes" %>

The queued jobs waiting metric shows historical counts of command jobs waiting to start running, including reserved, assigned, and accepted jobs. Counts increase when jobs enter the `scheduled` state and decrease when jobs start running or finish without starting.

Each chart point uses the last recorded count in its time bucket, not the peak or average count. The **1h** view uses one-minute buckets. The **24h** and **7d** views use hourly buckets. The **Min** and **Max** values are calculated from these chart samples, so a short-lived increase within a bucket might not appear.

When a bucket has no recorded count, the chart fills it using the count before the first event in the next bucket with data. If no later bucket has data, the chart uses zero. As new job events arrive, previously empty buckets can change retrospectively. An apparent drop therefore does not necessarily mean that jobs started or agent capacity became available.

Use the [queue details page](/docs/pipelines/insights/queue-metrics) to check the current backlog. Sustained high counts in cluster insights can help identify periods of agent capacity pressure, but the historical chart is not a live queue count.

For sustained high queue depths:

- Compare with agent utilization — High utilization with high queue depth indicates you need more agents.
- Check agent scaling configurations — Your scaling may be too slow or have insufficient maximum capacity.
- Review agent health — Agents may be online but unable to process jobs due to configuration issues.
- Analyze job distribution — Queue buildup might occur on specific queues while others remain idle.

For recurring patterns in queue depth:

- Identify peak usage times — Schedule non-urgent jobs outside these windows.
- Implement queue prioritization — Ensure critical jobs get processed first during high-demand periods.
- Adjust pre-scaling thresholds — Configure auto-scaling to anticipate known busy periods.
- Consider reserved capacity — Maintain a higher baseline agent count for predictable peak periods.

Effective queue management directly impacts developer productivity by reducing wait times and maintaining consistent build performance.

### Agent utilization

<%= image "agent_utilization.png", alt: "Screenshot showing agent utilization graph" %>

Agent utilization reveals the percentage of your agent fleet actively running jobs. Consistent utilization above 95% indicates potential capacity issues, and utilization below 70% suggests inefficient resource use.

When facing high utilization (>95%):

- Increase agent capacity.
- Review job distribution across clusters.
- Check for blocked or stalled agents.

For low utilization (<70%):

- Consider reducing agent capacity.
- Review agent scaling settings.
- Analyze job scheduling patterns.

### Active agents and running jobs

<%= image "active_agents_running_jobs.png", alt: "Screenshot showing active agents and running jobs graphs side by side" %>

These metrics provide insight into your build capacity and resource usage. Sudden drops in active agents or misalignment between running jobs and agent utilization often indicate potential issues that need investigation.

When investigating capacity issues, consider:

- Monitor scaling effectiveness.
- Check agent health when seeing unexpected drops.
- Balance job distribution across clusters.

### Job pass rate

<%= image "pass_rate.png", alt: "Screenshot showing Job pass rate graph showing success patterns and failure dips" %>

The job pass rate helps identify potential issues across your clusters. Sudden dips or sustained lower pass rates often indicate problems that require immediate attention.

For sudden dips in pass rate:

- Check affected clusters.
- Review recent changes.
- Investigate failed jobs.

When dealing with sustained lower pass rates:

- Analyze patterns by cluster.
- Review agent configurations.
- Check for infrastructure issues.

## Common scenarios and solutions

### High queue times with normal utilization

High queue times combined with normal utilization often point to inefficiencies in your build infrastructure. This pattern typically indicates agent capacity issues, job scheduling problems, or agent configuration mismatches.

To address these issues:

- Review agent scaling settings.
- Check job queue distribution.
- Analyze job resource requirements.

### Spiky utilization patterns

Spiky utilization patterns usually stem from scheduled job bunching or insufficient auto-scaling response. These patterns can impact build performance and resource efficiency.

To optimize your setup:

- Adjust job scheduling.
- Review auto-scaling configurations.
- Consider workload distribution changes.

## Getting help

The cluster insights dashboard helps identify potential issues, but sometimes you may need additional support. Buildkite offers several resources to help you optimize your build infrastructure:

- Review the [Buildkite agents documentation](/docs/agent).
- Contact Buildkite support at support@buildkite.com for personalized guidance.
- Join the [Buildkite community forum](https://forum.buildkite.community/) to discuss configurations with other users.
