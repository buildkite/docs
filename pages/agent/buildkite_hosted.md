# Buildkite hosted agents

Buildkite hosted agents provides a fully-managed platform on which you can run your pipeline jobs, so that you don't have to manage [Buildkite agents](/docs/agent) in your own self-hosted environment.

With hosted agents, Buildkite handles infrastructure management tasks, such as provisioning, scaling, and maintaining the servers that run your agents.

To see how hosted agents fit into small setups and larger mixed fleets, see [Buildkite agent reference architectures](/docs/agent/reference-architectures). The patterns cover queue layout, caching, and when workloads need persistent self-hosted agents instead.

## Why use Buildkite hosted agents

Buildkite hosted agents provides numerous benefits over similar hosted machine and runner features of other CI/CD providers.

The following cost benefits deliver enhanced value through accelerated build times, reduced operational overhead, and a lower total cost of ownership (TCO).

- **Superior performance**: Buildkite hosted agents uses the latest generation Mac and AMD Zen-based hardware, which deliver up to 3x faster performance compared to equivalent sized machines/runners from other CI/CD providers and cloud platforms, powered by dedicated quality hardware and a proprietary low-latency virtualization layer exclusive to Buildkite. The hosted agents also dynamically autoscale to operate concurrently to meet high demand.

- **Ephemeral, isolated environments that scale**: Hosted agents are provisioned on demand and destroyed after each job, providing clean, reproducible builds that dynamically scale and operate concurrently to meet high demand.

- **Usage is billed in vCPU minutes**: Each instance shape has a vCPU count, and usage is calculated as that count multiplied by job runtime in minutes, measured to the second. Startup and shutdown periods are excluded, with no minimum charges. You can view your vCPU minute consumption on the [**Usage** page](https://buildkite.com/organizations/~/usage) in your Buildkite organization, which shows vCPU minutes by default with a toggle to switch to job minutes by instance shape.

- **Caching is available by default at no additional cost**: There are no supplementary charges for storage or cache usage. Jobs receive a [Buildkite Cache](/docs/pipelines/configure/cache) store automatically, so they can save and restore files and directories by cache key without configuring any storage. [Cache volumes](/docs/agent/buildkite-hosted/cache-volumes) operate on high-speed, local NVMe-attached disks, substantially accelerating caching and disk operations. This results in faster job completion, reduced minute consumption, and lower overall costs. Use Buildkite Cache when a job needs to restore a known set of dependencies, and cache volumes for large working data, where local disk speed matters more than knowing exactly what a job will find. Learn more in [Buildkite Cache compared with cache volumes](/docs/pipelines/best-practices/caching#choosing-a-caching-approach-buildkite-cache-compared-with-cache-volumes).

- **Transparent Git mirroring**: This significantly accelerates git clone operations by caching repositories locally on the agent at startup—particularly beneficial for large repositories and monorepos.

- **Transparent remote Docker builders at no additional cost**: Offloading Docker build commands to [dedicated, pre-configured machines](/docs/agent/buildkite-hosted/linux/remote-docker-builders) equipped with Docker layer caching and additional performance optimizations. This feature operates without any additional configuration, and is available to [Enterprise](https://buildkite.com/pricing/) plan customers only.

- **An internal container registry**: Speed up your pipeline build times by managing your jobs' container images through your [internal container registry](/docs/agent/buildkite-hosted/internal-container-registry), which provides deterministic storage for Open Container Initiative (OCI) images.

- **Consistently rapid queue times**: Jobs are dispatched to hosted agents within a matter of seconds, providing consistently low queue times.

Buildkite hosted agents also provides the following assurances:

- The platform:

    * Runs in a private cloud, which is purpose built and optimized for CI/CD workloads.
    * Is exclusively hosted in US East Coast data centers, operated by a trusted infrastructure provider, strategically selected to provide optimal performance, reliability and low-latency connectivity to major cloud regions.

- Buildkite manages and runs hosted agents to ensure consistency under load for all customers.

## How Buildkite hosted agents work

When a pipeline's job is scheduled on a [Buildkite hosted queue](/docs/agent/queues/managing#create-a-buildkite-hosted-queue), this action begins the process of starting the job's execution on a new [ephemeral agent](/docs/pipelines/glossary#ephemeral-agent).

Buildkite Pipelines supports [job priority](/docs/pipelines/configure/workflows/job-priority) for hosted agents. Set the `priority` key on a command step or at the top level of your pipeline to prioritize jobs waiting for hosted compute capacity. The scheduler prefers higher-priority jobs on a best-effort basis. Available capacity can affect job start order.

The hosted queue's ephemeral agent begins its lifecycle with the initiation of a virtualized environment.

- For [Linux hosted agents](/docs/agent/buildkite-hosted/linux), this environment includes a base image for containerization, which is either the hosted queue's [configured agent image](/docs/agent/buildkite-hosted/linux#agent-images), or one that you've configured to use in your pipeline, to which custom layers are added, including the Buildkite agent, and Buildkite-specific configurations.

- For [macOS hosted agents](/docs/agent/buildkite-hosted/macos), this environment is a virtual machine, based on the macOS and Xcode version configured in your queue settings, running on dedicated Mac hardware.

- For [Windows hosted agents](/docs/agent/buildkite-hosted/windows), this environment is a Windows Server 2022 virtual machine running on AMD64 hardware.

For Linux and macOS hosted agents, any configured [cache volumes](/docs/agent/buildkite-hosted/cache-volumes) are attached as part of this initiation process. The entire virtualized environment is then started. This process can take a few seconds to complete (appearing as job wait time), and varies depending on the size and recency of the cache volumes and the base image being used.

Once started, the Buildkite agent running in the virtualized environment acquires the job and proceeds to run the job through to its completion. Once the job is complete, regardless of its exit status, the virtualized environment and all of its associated data, including data it generated during job execution, is removed and destroyed. For Linux and macOS hosted agents, any cache volume data is persisted.

> 📘 Cluster isolation
> Every Buildkite hosted queue and its agents are configured within a [Buildkite cluster](/docs/pipelines/security/clusters), which benefits from hypervisor-level isolation, ensuring robust separation between each instance. Each cluster also has its own [cache volumes](/docs/agent/buildkite-hosted/cache-volumes), [remote Docker builders](/docs/agent/buildkite-hosted/linux/remote-docker-builders) and [internal container registry](/docs/agent/buildkite-hosted/internal-container-registry), as well as [Buildkite secrets](/docs/pipelines/security/secrets/buildkite-secrets), which are not available to any other cluster.

The ephemeral nature of Buildkite hosted agents' virtualized environments also offers the following benefits:

- Each Buildkite hosted agent begins with a clean state, with no residual data from previous builds that could introduce vulnerabilities or cross-contamination between projects. Job dependencies are also pulled cleanly each time.

- Short-lived hosted agents mitigate the window of opportunity for attackers to compromise the build environment, and any data generated or used during job execution, such as secrets or credentials, are destroyed after job completion or failure.

> 📘 Signed pipelines
> [Signed pipeline validation](/docs/agent/self-hosted/security/signed-pipelines) is not supported for Buildkite hosted agents.

## Getting started with Buildkite hosted agents

Buildkite offers [Linux](/docs/agent/buildkite-hosted/linux), [macOS](/docs/agent/buildkite-hosted/macos), and [Windows](/docs/agent/buildkite-hosted/windows) hosted agents. Their respective pages explain how to start setting them up.

Buildkite hosted agent services support both public and private repositories. Learn more about setting up code access in [Hosted agent code access](/docs/agent/buildkite-hosted/code-access).

If you need to migrate your existing Buildkite pipelines from using Buildkite agents in a [self-hosted architecture](/docs/pipelines/architecture#self-hosted-hybrid-architecture) to those using Buildkite hosted agents, see [Hosted agent pipeline migration](/docs/agent/buildkite-hosted/pipeline-migration) for details.

When a Linux or macOS hosted agent machine is running during a pipeline build, you can use [terminal access](/docs/agent/buildkite-hosted/terminal-access) to open an interactive shell. Running macOS hosted jobs also support browser-based [desktop access](/docs/agent/buildkite-hosted/desktop-access). Windows hosted agents don't support terminal or desktop access.

Last, learn more about how to secure your network when using Buildkite hosted agents in [Network security](/docs/agent/buildkite-hosted/network-security).

## Buildkite agent version updates

As part of the hosted agents service, Buildkite aims to keep [Buildkite agents](/docs/agent) in your hosted agents up to date and to the latest version.

If you find that your hosted agent queues are not on the latest version of the Buildkite agent, contact Buildkite support at support@buildkite.com and we'd be happy to get them updated for you.
