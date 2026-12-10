# Pipeline feature compatibility

Some pipeline features require a minimum version of the [Buildkite agent](/docs/agent). The agent processes these features when it uploads a pipeline or runs a job. An agent older than the minimum version can ignore the feature or fail the job. This page lists these minimum versions in one place. Each feature's page has the full details.

Every Buildkite agent v4 release supports the features on this page that list a v3 minimum version. To check the version of a self-hosted agent, run `buildkite-agent --version`. Buildkite recommends the latest stable agent release. For how long each release line is supported, see the [agent version support policy](/docs/agent/version-support-policy).

Pipeline YAML attributes that this page doesn't list have no documented minimum agent version.

## Pipeline YAML attributes

The following pipeline YAML attributes and values require a minimum agent version.

Attribute | Minimum agent version | Details
--------- | --------------------- | -------
[`if_changed`](/docs/pipelines/configure/dynamic-pipelines/if-changed) with a single glob pattern | v3.103.0 | The agent applies `if_changed` only when it uploads the pipeline with `buildkite-agent pipeline upload`. Agents from v3.99.0 to v3.102.x apply `if_changed` only when you add the `--apply-if-changed` flag to this command.
[`if_changed`](/docs/pipelines/configure/dynamic-pipelines/if-changed) with a list of patterns, or with `include` and `exclude` attributes | v3.109.0 | Earlier agents accept only a single glob pattern.
[`secrets`](/docs/pipelines/security/secrets/buildkite-secrets#use-a-buildkite-secret-in-a-job) | v3.106.0 | Earlier agents fail the job.
[`checkout`](/docs/pipelines/configure/git-checkout) | v3.136.0 | Earlier agents don't support all `checkout` options. The `depth`, `flags`, and `commit_verification` attributes also require the agent to run in `none` [checkout-override mode](/docs/pipelines/configure/git-checkout#agent-checkout-override-mode), which requires v3.134.0 or later.
[`checkout.commit_verification`](/docs/pipelines/configure/git-checkout#commit-verification) | v3.136.0 | Accepted values differ between v3 and v4. In v3, use `strict` or `warn`. In v4, use `strict` or `off`.
[`plugins`](/docs/pipelines/integrations/plugins) that reference a [subdirectory of a repository](/docs/pipelines/integrations/plugins/writing#subdirectory-plugins) | v3.108.0 | The plugin URL ends with the path of the plugin's subdirectory.
[`image`](/docs/pipelines/configure/step-types/command-step#container-image-attributes) | No minimum agent version | Requires version 0.30.0 or later of the [Agent Stack for Kubernetes](/docs/agent/self-hosted/agent-stack-k8s/podspec#podspec-command-and-interpretation-of-arguments-custom-images) controller. Support on Buildkite hosted agents is experimental.
{: class="responsive-table"}

## Agent commands and flags

The following `buildkite-agent` commands and flags, which jobs run as part of a pipeline, require a minimum agent version.

Command or flag | Minimum agent version | Details
--------------- | --------------------- | -------
`buildkite-agent pipeline upload --changed-files-path` | v3.115.0 | Provides a [custom list of changed files](/docs/pipelines/configure/dynamic-pipelines/if-changed#advanced-use-cases-for-if-changed) to `if_changed`.
`buildkite-agent pipeline upload --fetch-diff-base` | v3.117.0 | Fetches the [diff base](/docs/pipelines/configure/dynamic-pipelines/if-changed#troubleshooting-steps-run-unexpectedly-after-merging-the-default-branch-into-a-feature-branch) before the agent applies `if_changed`.
`buildkite-agent annotate` with job-scoped annotations | v3.112.0 | See [Create a job-scoped annotation](/docs/pipelines/configure/annotations#create-a-job-scoped-annotation).
`buildkite-agent job update` to change a job's timeout | v3.118.0 | See [Updating timeouts during a job](/docs/pipelines/configure/build-timeouts#command-timeouts-updating-timeouts-during-a-job). Earlier agents fail the job.
`buildkite-agent job promise-failure` | v3.128.0 | See [Promise job failure](/docs/pipelines/configure/promise-job-failure).
`buildkite-agent cache` | v4.0.3 | See [Buildkite Cache](/docs/pipelines/configure/cache). The `cache exec` command requires v4.2.1 or later, and `cache restore --download-timeout` requires v4.9.0 or later.
{: class="responsive-table"}

## Agent, queue, and cluster settings

The following settings change how the agent checks out code and runs jobs. You set them in the [agent configuration](/docs/agent/self-hosted/configure), or on a queue or cluster, instead of in the pipeline YAML. They require a minimum agent version.

Setting | Minimum agent version | Details
------- | --------------------- | -------
[`checkout-override-mode`](/docs/agent/self-hosted/configure#checkout-override-mode) agent setting | v3.134.0 | Controls whether `checkout` attributes in the pipeline YAML can override the agent's own checkout configuration. See [Agent checkout-override mode](/docs/pipelines/configure/git-checkout#agent-checkout-override-mode).
[`git-commit-verification`](/docs/agent/self-hosted/configure#git-commit-verification) agent setting set to `fail-closed` | v4.7.0 | The `checkout.commit_verification` pipeline YAML key doesn't accept `fail-closed`. See [Fail-closed mode](/docs/pipelines/configure/git-checkout#commit-verification-fail-closed-mode).
[`git-fetch-base-branch`](/docs/agent/self-hosted/configure#git-fetch-base-branch) agent setting | v4.2.0 | Fetches the base branch during checkout. On Buildkite hosted agents, set `BUILDKITE_GIT_FETCH_BASE_BRANCH` in the pipeline or step `env` instead. See [Fetching the base branch](/docs/pipelines/configure/git-checkout#fetching-the-base-branch).
[`git-mirrors-lfs-cache`](/docs/agent/self-hosted/configure#git-mirrors-lfs-cache) agent setting | v4.3.0 | Caches Git LFS objects in Git mirrors. See [Caching Git LFS objects in mirrors](/docs/agent/self-hosted/configure/git-mirrors#caching-git-lfs-objects-in-mirrors).
[`protected-environment-variables`](/docs/agent/self-hosted/configure#protected-environment-variables) agent setting | v4.5.0 | Stops jobs from setting the listed environment variables. See [Protect environment variables from job overrides](/docs/agent/self-hosted/security#restrict-access-by-the-buildkite-agent-controller-protect-environment-variables-from-job-overrides).
GitHub App token checkout queue setting | v3.63.1 | See [Using a Buildkite-issued GitHub App token](/docs/agent/self-hosted/code-access#using-a-buildkite-issued-github-app-token).
OpenTelemetry tracing cluster setting | v3.136.1 | Earlier agents register normally but don't receive the tracing configuration. See [Automatically configure agent OpenTelemetry tracing for a cluster](/docs/pipelines/security/clusters/manage#automatically-configure-agent-opentelemetry-tracing-for-a-cluster).
{: class="responsive-table"}

## Signed pipelines

The agent signs steps when it uploads a pipeline and verifies the signature before it runs a job. The following [signed pipelines](/docs/agent/self-hosted/security/signed-pipelines) features require a minimum agent version.

Feature | Minimum agent version
------- | ---------------------
[AWS KMS](/docs/agent/self-hosted/security/signed-pipelines#aws-kms-managed-key-setup) keys with a key spec other than `ECC_NIST_P256` | v4.15.0
[GCP KMS](/docs/agent/self-hosted/security/signed-pipelines#gcp-kms-managed-key-setup) keys | v3.121.0
GCP KMS keys with an algorithm other than `EC_SIGN_P256_SHA256` | v3.136.0
{: class="two-column"}
