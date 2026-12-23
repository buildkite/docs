---
description: Compare Linux hosted agent sizes, architectures, images, and concurrency limits in Buildkite Pipelines.
---

# Linux hosted agents

Buildkite's Linux hosted agents are:

- [Buildkite agents](/docs/agent) hosted by Buildkite that run in a Linux environment.

- Configured as part of a _Buildkite hosted queue_, where the Buildkite hosted agent's machine type is Linux, has a particular [size](#sizes) to efficiently manage jobs with varying requirements, and comes pre-installed with software in the form of [agent images](#agent-images), which can be [customized with other software](/docs/agent/buildkite-hosted/linux/custom-base-images).

Learn more about:

- Best practices for configuring queues in [How should I structure my queues](/docs/pipelines/security/clusters#clusters-and-queues-best-practices-how-should-i-structure-my-queues) of the [Clusters overview](/docs/pipelines/security/clusters), as well as [Manage queues](/docs/agent/queues/managing).

- How to configure a Linux hosted agent in [Create a Buildkite hosted queue](/docs/agent/queues/managing#create-a-buildkite-hosted-queue).

- The [concurrency](#concurrency) and [security](#security) of Linux hosted agents.

- How to [run commands as a non-root user](#running-commands-as-a-non-root-user) when tests or tools cannot run as `root`.

## Sizes

Buildkite offers a selection of Linux instance types (each based on a different combination of size and architecture, known as an _instance shape_), allowing you to tailor your hosted agent resources to the demands of your jobs. The architectures supported include AMD64 (x86_64) and ARM64 (AArch64).

<%= render_markdown partial: 'shared/buildkite_hosted_agents/instance_shape_table_linux' %>

> 📘 ARM64 availability
> ARM64 instance shapes are available to customers on [Trial, Pro, and Enterprise](https://buildkite.com/pricing/) plans, but not on the Free plan.

Note the following about Linux hosted agent instances.

- The [Free plan](https://buildkite.com/pricing/) only provides access to the small-sized AMD64 instance shape.

- The Extra Large (XL), Extra Extra Large (XXL), and 3XL instance shapes are available on Enterprise plans. These shapes are hidden in the queue creation UI for organizations that don't have access. Contact [Buildkite Support](mailto:support@buildkite.com) to request access.

- To accommodate different workloads, instances are capable of running up to 8 hours.

If you need longer running hosted agents (over 8 hours), please contact Support at support@buildkite.com.

## Concurrency

Linux hosted agents can operate concurrently when running your Buildkite pipeline jobs.

<%= render_markdown partial: 'agent/buildkite_hosted/hosted_agents_concurrency_explanation' %>

The number of Linux hosted agents (of a [Buildkite hosted queue](/docs/agent/queues/managing#create-a-buildkite-hosted-queue)) that can process your pipeline jobs concurrently is calculated by your Buildkite plan's _maximum combined vCPU_ value divided by your [instance shape's](#sizes) _vCPU_ value. See the [Buildkite pricing](https://buildkite.com/pricing/) page for details on the **Linux Concurrency** that applies to your plan.

For example, if your Buildkite plan provides you with a maximum combined vCPU value of up to 48, and you've configured a Buildkite hosted queue with the `LINUX_AMD64_4X16` (Medium AMD64) [instance shape](#sizes), whose vCPU value is 4, then the number of concurrent hosted agents that can run jobs on this queue is 12 (that is, 48 / 4 = 12).

When concurrency limits are exceeded, additional jobs will be queued until sufficient capacity becomes available.

## Security

<%= render_markdown partial: 'agent/buildkite_hosted/hosted_agents_security_explanation' %>

## Agent images

Buildkite provides a Linux agent image pre-configured with common tools and utilities to help you get started quickly. This image also provides tools required for running jobs on hosted agents.

The image is based on Ubuntu 22.04 and includes the following tools:

- docker
- docker-compose
- docker-buildx
- git-lfs
- node
- aws-cli

For production workloads, [create a custom agent image](/docs/agent/buildkite-hosted/linux/custom-agent-images#create-an-agent-image) to control installed packages, security updates, and dependencies. After pushing it to your cluster's internal container registry, you can run [`buildkite-agent image optimize`](/docs/agent/cli/reference/image) to reduce job startup time.

## Running commands as a non-root user

Linux hosted agents start every job container and run pipeline step commands as the `root` user, including steps that use a custom agent image or a step-level `image` attribute. Buildkite hosted agents require `root` permissions to initialize runtime build directories. Setting a non-root user with a `USER` instruction in a custom Dockerfile causes the agent to fail on startup.

Most builds run as `root` without issue. Some test suites or tools require a non-root user. For example, file-permission tests may expect writes to a `0400` or `chmod 0` file to fail, and some tools refuse to run as `root`. For these cases, use one of the following patterns inside your step command:

- [Switch to a non-root user](#running-commands-as-a-non-root-user-switch-to-a-non-root-user-inside-a-step) with `su`.
- [Run a child Docker container](#running-commands-as-a-non-root-user-run-a-child-docker-container-as-a-non-root-user) with `--user`.

Both patterns keep the agent container starting as `root` and change ownership of the checkout directory first. The Buildkite agent checks out the repository as `root`, so a non-root user cannot write to the checkout until its ownership changes.

After the ownership changes, Git refuses to run commands as `root` in the checkout and reports `detected dubious ownership in repository`. Git only trusts repositories that the current user owns. If a later command, hook, or plugin in the same step runs Git as `root`, mark the checkout as safe first:

```bash
git config --global --add safe.directory "$(pwd)"
```

[Cache volumes](/docs/agent/buildkite-hosted/cache-volumes) are also owned by `root` by default. Run `chown` on any mounted cache paths that a non-root user needs to write to.

### Switch to a non-root user inside a step

Create a non-root user with a Bash shell, transfer ownership of the checkout directory, and run your test command using `su`. This approach works on both the default Linux hosted agent image and inside a step-level `image` attribute (such as `ruby:3.4` or `golang:1.24`), without starting a second Docker container.

```yaml
steps:
  - label: "Run tests as non-root"
    image: "ruby:3.4"
    command: |
      id -u builder >/dev/null 2>&1 || useradd -m -s /bin/bash builder
      chown -R builder:builder .
      su -s /bin/bash builder -c 'export HOME=/home/builder && bundle install && bundle exec rake'
```
{: codeblock-file="pipeline.yml"}

> 🚧 Set shell and home directory explicitly
> On Debian and Ubuntu, `useradd` assigns `/bin/sh` (`dash`) as the default shell for new users unless you pass `-s /bin/bash`. Scripts that use Bash features such as `set -o pipefail` fail under `dash`.
> If you use `su --preserve-environment` (or `su -m`), the `HOME` environment variable remains set to `/root`, which a non-root user cannot write to. Set `HOME` explicitly inside the `su -c` command so that tools write configuration and cache files to the non-root user's home directory.

### Run a child Docker container as a non-root user

If your step already launches a child container using `docker run` or `docker compose`, or if the runtime image is too minimal to include `useradd` and `su`, pass `--user` to `docker run` (or `docker compose run`) inside the `command` attribute. For services that Docker Compose starts, set the `user` key in the Compose file instead. The step-level `image` attribute has no setting for the container user. Because the Buildkite agent runs outside the child container, running the child container as a non-root user does not affect agent startup. Pass `-e HOME=/tmp` when using a numeric user ID with no `/etc/passwd` entry so tools have a writable home directory instead of `/`.

```yaml
steps:
  - label: "Run tests in a non-root container"
    command: |
      chown -R 1000:1000 .
      docker run --rm --user 1000:1000 -e HOME=/tmp -v "$(pwd):/work" -w /work ruby:3.4 sh -c 'bundle install && bundle exec rake'
```
{: codeblock-file="pipeline.yml"}
