# Migrate from GitHub Actions

This guide helps [GitHub Actions](https://github.com/features/actions) users migrate to Buildkite Pipelines, and covers key differences between the platforms.

To keep supported GitHub Actions workflows running while you migrate incrementally, use [GitHub Actions Compatibility](/docs/pipelines/migration/run-github-actions-workflows).

## Understand the differences

Most concepts will feel familiar, but there are some differences to understand about the approaches.

### System architecture

GitHub Actions is fully hosted by GitHub.

Buildkite Pipelines offers a hybrid model, consisting of the following components:

- A SaaS platform (the _Buildkite dashboard_) for visualization and pipeline management.
- [Buildkite agents](/docs/agent) for executing jobs—through [Buildkite hosted agents](/docs/agent/buildkite-hosted) as a fully-managed service, or [self-hosted](/docs/agent/self-hosted) agents (hybrid model architecture) that you manage in your own infrastructure. The [Buildkite agent](https://github.com/buildkite/agent) is open source and can run on local machines, cloud servers, or containers.

See [Buildkite Pipelines architecture](/docs/pipelines/architecture) for more details.

### The difference in default checkout behaviors

The checkout process in Buildkite Pipelines is fundamentally different from GitHub Actions due to different default checkout strategies.

GitHub Actions' `actions/checkout@v4` uses a shallow clone (`--depth=1`) and skips Git LFS by default.

In Buildkite Pipelines:

- Git LFS is enabled by default. You can disable it with `GIT_LFS_SKIP_SMUDGE=1`.
- Agents check out the full repository. However, you can configure shallow clones using the [Custom Checkout plugin](https://buildkite.com/resources/plugins/buildkite-plugins/custom-checkout-buildkite-plugin/) or an agent checkout hook with `--depth=1`, `--single-branch`, and `--no-recurse-submodules`.

For further checkout optimization in Buildkite Pipelines, you can use additional plugins: [Sparse Checkout](https://buildkite.com/resources/plugins/buildkite-plugins/sparse-checkout-buildkite-plugin/) and [Custom Checkout](https://buildkite.com/resources/plugins/buildkite-plugins/custom-checkout-buildkite-plugin/).

Learn more in [Git checkout optimization](/docs/pipelines/best-practices/git-checkout-optimization).

### Security

The hybrid architecture of Buildkite Pipelines, which combines the centralized Buildkite SaaS platform with your own Buildkite agents, provides a unique approach to security. Buildkite takes care of the security of the SaaS platform, including user authentication, pipeline management, and the web interface. The Buildkite agents, which run on your infrastructure, allow you to maintain control over the environment, security, and other build-related resources.

While Buildkite Pipelines provides its own secrets management capabilities, you are also able to configure Buildkite Pipelines so that it doesn't store your secrets. Buildkite Pipelines does not have or need access to your source code. Only the agents you host within your infrastructure would need access to clone your repositories, and your secrets that provide this access can also be managed through secrets management tools hosted within your infrastructure.

See the [Security](/docs/pipelines/security) and [Secrets](/docs/pipelines/security/secrets) to learn more.

To move GitHub Actions repository secrets into Buildkite secrets, see [Migrate GitHub Actions secrets](/docs/pipelines/migration/github-actions-secrets).

### Pipeline configuration concepts

Like GitHub Actions, Buildkite Pipelines lets you define pipelines in the web interface or in files checked into a repository. The equivalent of `.github/workflows/*.yml` is a `pipeline.yml` (typically in `.buildkite/`). See [Files and syntax](#pipeline-translation-fundamentals-files-and-syntax) for details.

In GitHub Actions, the core description of work is a _workflow_ containing _jobs_, each with multiple _steps_. In Buildkite Pipelines, a [_pipeline_](/docs/pipelines/glossary#pipeline) is the core description of work. A Buildkite Pipelines step is equivalent to a GitHub Actions job, not a GitHub Actions step. Each Buildkite Pipelines step gets its own agent and workspace, potentially on a different machine. Routing is per-step, not per-job.

The following table maps key concepts between the two platforms:

| Buildkite Pipelines | What it means | GitHub Actions equivalent |
|-----------|---------------|----------------|
| Pipeline | Named workflow tied to a repository | Workflow YAML file |
| Step | Single unit of work, runs on its own agent | A GitHub Actions **job** (not a step) |
| Agent | Build runner, polls for work | Runner |
| Queue | Named group of agents for routing | Runner labels (`runs-on:`) |
| `pipeline upload` | Injects new steps into a running build | No equivalent—GitHub Actions workflows are static once triggered. |
| Trigger step | Starts a build on a different pipeline | `workflow_dispatch` / `repository_dispatch` |
| Build metadata | Key-value pairs any step can read/write | Job outputs, but global across the build |
| Plugin | Reusable hook package | Action from the marketplace |

A Buildkite pipeline contains different types of [_steps_](/docs/pipelines/configure/step-types) for different tasks:

- [Command step](/docs/pipelines/configure/step-types/command-step): Runs one or more shell commands on one or more agents.
- [Wait step](/docs/pipelines/configure/step-types/wait-step): Pauses a build until all previous jobs have completed.
- [Block step](/docs/pipelines/configure/step-types/block-step): Pauses a build until unblocked.
- [Input step](/docs/pipelines/configure/step-types/input-step): Collects information from a user.
- [Trigger step](/docs/pipelines/configure/step-types/trigger-step): Creates a build on another pipeline.
- [Group step](/docs/pipelines/configure/step-types/group-step): Displays a group of sub-steps as one parent step.

Triggering a Buildkite pipeline creates a [_build_](/docs/pipelines/glossary#build), and any command steps are dispatched as [_jobs_](/docs/pipelines/glossary#job) to run on agents. A common practice is to define a pipeline with a single step that uploads the `pipeline.yml` file in the code repository. The `pipeline.yml` contains the full pipeline definition and can be generated [dynamically](/docs/pipelines/configure/dynamic-pipelines).

## Provision agent infrastructure

Buildkite agents run your builds, tests, and deployments. They can run as [Buildkite hosted agents](/docs/agent/buildkite-hosted) where the infrastructure is provided for you, or on your own infrastructure ([self-hosted](/docs/agent/self-hosted)), similar to self-hosted runners in GitHub Actions.

For self-hosted agents, consider:

- **Infrastructure type:** On-premises, cloud ([AWS](/docs/agent/self-hosted/aws), [GCP](/docs/agent/self-hosted/gcp)), or container platforms ([Docker](/docs/agent/self-hosted/install/docker), [Kubernetes](/docs/agent/self-hosted/agent-stack-k8s)).
- **Resource usage:** Evaluate CPU, memory, and disk requirements based on your current runner usage.
- **Platform dependencies:** Ensure agents have required tools and libraries (note dependencies from `actions/setup-*` actions).
- **Network:** Agents poll Buildkite's [agent API](/docs/apis/agent-api) over HTTPS so no incoming firewall access is needed.
- **Scaling:** Scale agents independently based on concurrent job requirements.
- **Build isolation:** Use [agent tags](/docs/agent/cli/reference/start#setting-tags) and [clusters](/docs/pipelines/security/clusters) to target specific agents.

See the [Getting started](/docs/agent/buildkite-hosted#getting-started-with-buildkite-hosted-agents) guide for Buildkite hosted agents or [Installation](/docs/agent/self-hosted/install/) guides for your infrastructure type for self-hosted agents.

## Pipeline translation fundamentals

Before translating workflows, understand these key differences:

### Files and syntax

| Pipeline aspect | GitHub Actions | Buildkite Pipelines |
|-----------------|----------------|-----------|
| **Configuration file** | `.github/workflows/*.yml` | `pipeline.yml` (typically in `.buildkite/`) |
| **Syntax** | YAML with GitHub-specific expressions | YAML |
| **Expressions** | `${{ expression }}` syntax | Shell variables and Buildkite interpolation |
| **Triggers** | Defined in workflow file (`on:` block) | Configured in Buildkite UI or API |

The syntax used in Buildkite Pipelines is simpler. You can also generate pipeline definitions at build-time with [dynamic pipelines](/docs/pipelines/configure/dynamic-pipelines).

### Step execution

By default, GitHub Actions runs jobs in parallel (unless you specify `needs`), while steps within a job run sequentially. Buildkite Pipelines runs all steps in parallel by default, on any available agents that can run them.

To make a Buildkite pipeline run its steps in a specific order, use the [`depends_on` attribute](/docs/pipelines/configure/depends-on#defining-explicit-dependencies) or a [`wait` step](/docs/pipelines/configure/depends-on#implicit-dependencies-with-wait-and-block).

For instance, in the following Buildkite pipeline example, the `Lint` and `Test` steps are run in parallel (by default) first, whereas the `Build` step is run after the `Lint` and `Test` steps have completed.

```yaml
# Buildkite Pipelines: Explicit sequencing is required to make steps run in sequence
steps:
  - label: "Lint"
    key: lint
    command: npm run lint

  - label: "Test"
    key: test
    command: npm test

  - label: "Build"
    depends_on: [lint, test] # Explicit dependency
    command: npm run build
```

### Workspace state

In GitHub Actions, all steps within a job share the same workspace.

In Buildkite Pipelines, each step runs in a fresh workspace on potentially different agents. Artifacts from previous steps aren't automatically available.

Options for sharing state between steps:

- **[Build metadata](/docs/pipelines/configure/build-meta-data):** Key-value pairs using `buildkite-agent meta-data set/get`. Use metadata for small values that later steps need to read, such as a version string, a commit hash, or a feature flag.
- **[Buildkite artifacts](/docs/pipelines/configure/artifacts):** Upload build artifacts from one step for use in subsequent steps. Use artifacts for files like test results, generated configs, or build outputs.
- **Reinstall per step:** Simple for fast-installing dependencies like `npm ci`.
- **[Buildkite Cache](/docs/pipelines/configure/cache):** Similar to `actions/cache`, save and restore dependency caches by cache key across jobs and builds. See [Step 7: Add caching](#translate-an-example-github-actions-workflow-step-7-add-caching).
- **External storage:** Custom solutions for complex state management.

If you need to pass data to a build in a _different_ pipeline, use environment variables on a [trigger step](/docs/pipelines/configure/step-types/trigger-step), since metadata and artifacts are scoped to a single build.

### Agent targeting

GitHub Actions uses `runs-on` to select runners by labels:

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
  deploy:
    runs-on: [self-hosted, linux, production]
```

Buildkite Pipelines uses a pull-based model where agents poll queues for work using the `agents` attribute. This provides better security (no incoming connections), easier scaling with [ephemeral agents](/docs/pipelines/glossary#ephemeral-agent), and more resilient networking:

```yaml
steps:
  - label: "Build"
    command: "make build"
    agents:
      queue: "default"
  - label: "Deploy"
    command: "make deploy"
    agents:
      queue: "production"
```

## Translate an example GitHub Actions workflow

This section translates a GitHub Actions workflow (building a Node.js app) into a Buildkite pipeline.

### Step 1: Understand the source workflow

Consider the following GitHub Actions workflow:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint

  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [18, 20, 22]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ matrix.node-version }}
          cache: 'npm'
      - run: npm ci
      - run: npm test
      # ... artifact upload

  build:
    needs: [lint, test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      # ... artifact upload
```

### Step 2: Create a basic Buildkite pipeline structure

Create a `.buildkite/pipeline.yml` file in your repository. Start with a basic structure that maps each GitHub Actions job to a Buildkite Pipelines step:

```yaml
steps:
  - label: "\:eslint\: Lint"
    key: lint
    command:
      - echo "Lint step placeholder"

  - label: "\:test_tube\: Test"
    key: test
    command:
      - echo "Test step placeholder"

  - label: "\:package\: Build"
    key: build
    command:
      - echo "Build step placeholder"
```

Notice the immediate differences in this pipeline syntax from GitHub Actions:

- No `on:` block—triggers are configured in the Buildkite UI or API.
- No `actions/checkout` — Buildkite Pipelines checks out code automatically.
- Emoji support in labels using [emoji syntax](/docs/pipelines/emojis).
- Key assignment for dependency references.

### Step 3: Configure the step dependencies

The build step should run only after lint and test complete successfully. Configure explicit dependencies on the build step:

```yaml
  - label: "\:package\: Build"
    key: build
    depends_on:
      - lint
      - test
    command:
      - echo "Build step placeholder"
```

Without this [`depends_on` attribute](/docs/pipelines/configure/depends-on#defining-explicit-dependencies), all three steps would run simultaneously, due to [Buildkite Pipelines parallel-by-default behavior](#pipeline-translation-fundamentals-step-execution).

### Step 4: Add the actual commands

Replace the placeholder commands with real commands. Since Buildkite Pipelines assumes tools are pre-installed on agents (or you use Docker), there's no equivalent to `actions/setup-node`:

```yaml
  - label: "\:eslint\: Lint"
    key: lint
    command:
      - npm ci
      - npm run lint
```

> 📘
> Buildkite agents should be pre-configured with required tools. Alternatively, use the [Docker plugin](https://github.com/buildkite-plugins/docker-buildkite-plugin) with an appropriate image like `node:20`.

### Step 5: Implement a build matrix

Now, implement the [build matrix](/docs/pipelines/configure/workflows/build-matrix) for Node.js 18, 20, and 22:

```yaml
  - label: "\:test_tube\: Test (Node {{matrix.node_version}})"
    key: test
    matrix:
      setup:
        node_version:
          - "18"
          - "20"
          - "22"
    command:
      - npm ci
      - npm test
```

The `{{matrix.node_version}}` template variable gets replaced at runtime, creating separate jobs for each Node.js version.

### Step 6: Implement artifact collection

Add [artifact collection](/docs/pipelines/configure/artifacts) using the `artifact_paths` attribute:

```yaml
    artifact_paths:
      - coverage/**/* # Collect test coverage
```

No separate upload action is required—just specify glob patterns.

### Step 7: Add caching

Replace `actions/cache`, or the `cache` option of `actions/setup-node`, with [Buildkite Cache](/docs/pipelines/configure/cache). The two work in a similar way. Each saves files under a cache key, restores them in later jobs, and can fall back to an older entry when no exact match exists. The main difference is where the configuration lives. Buildkite Cache defines caches in a `.buildkite/cache.yml` file, and each step runs `buildkite-agent cache restore` and `buildkite-agent cache save` commands where it needs them.

The `cache: 'npm'` option in the source workflow caches the npm download directory, keyed on the operating system, CPU architecture, and a hash of `package-lock.json`. Written out as `actions/cache`, with a restore key added so that a changed lockfile can still start from an older cache, that's similar to:

```yaml
- uses: actions/cache@v4
  with:
    path: ~/.npm
    key: ${{ runner.os }}-${{ runner.arch }}-npm-${{ hashFiles('package-lock.json') }}
    restore-keys: |
      ${{ runner.os }}-${{ runner.arch }}-npm-
```

The equivalent Buildkite Cache definition is:

```yaml
caches:
  - name: "npm"
    cache_key:
      - "npm"
      - agent: "os"
      - agent: "arch"
        fallback_limit: true
      - checksum: "package-lock.json"
    target_paths:
      - "~/.npm"
```
{: codeblock-file=".buildkite/cache.yml"}

Then restore the cache before `npm ci`, and save it once `npm ci` has populated `~/.npm`:

```yaml
  - label: "\:eslint\: Lint"
    key: lint
    command:
      - buildkite-agent cache restore --name npm
      - npm ci
      - buildkite-agent cache save --name npm
      - npm run lint
```

This table maps each part of `actions/cache` to Buildkite Cache:

| `actions/cache` | Buildkite Cache |
|-----------------|-----------------|
| `path` | `target_paths` |
| `key` | `cache_key`, an ordered array of key parts |
| Literal text in `key`, such as `npm` | A literal string key part, such as `"npm"` |
| `${{ runner.os }}` and `${{ runner.arch }}` | `agent: "os"` and `agent: "arch"` key parts |
| `${{ hashFiles('package-lock.json') }}` | `checksum: "package-lock.json"` key part. A checksum part also accepts an array of files and glob patterns. |
| `${{ env.NAME }}` | `env: "NAME"` key part |
| `restore-keys` | `fallback_limit: true` on a key part. The key parts after it become optional when restoring. |
| Restore when the `actions/cache` step runs | `buildkite-agent cache restore` |
| Save in the post-job step | `buildkite-agent cache save` |
| `actions/cache/restore` and `actions/cache/save` | `buildkite-agent cache restore` and `buildkite-agent cache save` |
{: class="responsive-table"}

A few behaviors differ from `actions/cache`:

- **Saving is explicit:** `actions/cache` saves in a post-job step, and only when the job succeeds. `buildkite-agent cache save` runs wherever you place it. In the example, the save runs before `npm run lint`. As a result, the cache is saved even if linting fails.
- **Branch scoping is configurable:** `actions/cache` restricts restores to caches from the current branch and the default or base branch. By default, Buildkite Cache shares entries with matching cache keys across every job in the [cluster](/docs/pipelines/security/clusters). To scope entries by pipeline or branch, [configure a cache policy](/docs/pipelines/configure/cache#manage-cache-registries-configure-a-cache-policy).
- **Target paths must be private to the job:** Restore replaces the contents of each target path instead of merging with them. A GitHub-hosted runner runs one job at a time, but a self-hosted host running several agents (for example, using [`--spawn`](/docs/agent/self-hosted/configure#spawn)) shares `~/.npm` between concurrent jobs. A restore in one job can then delete files that another job's `npm ci` is using. On these hosts, give each agent its own home directory, or point the npm cache and `target_paths` at a directory inside the checkout.
- **Entries expire sooner:** Buildkite Cache expires entries three days after they were saved or last restored with an exact key match. GitHub removes caches that haven't been accessed in seven days.

Like `actions/cache`, a cache miss doesn't fail the job, and saving doesn't overwrite an existing entry with the same key.

Buildkite Cache requires clustered agents running Buildkite agent version 4.0.3 or later. [Buildkite hosted agents](/docs/agent/buildkite-hosted) include a cache store automatically. [Self-hosted agents](/docs/agent/self-hosted) need an Amazon S3 or S3-compatible cache store. To configure one, see [Set up Buildkite Cache](/docs/pipelines/configure/cache#set-up-buildkite-cache).

### Step 8: Review the complete pipeline

Here's the complete translated pipeline. It uses the `.buildkite/cache.yml` file from [Step 7](#translate-an-example-github-actions-workflow-step-7-add-caching):

```yaml
steps:
  - label: "\:eslint\: Lint"
    key: lint
    command:
      - buildkite-agent cache restore --name npm
      - npm ci
      - buildkite-agent cache save --name npm
      - npm run lint

  - label: "\:test_tube\: Test (Node {{matrix.node_version}})"
    key: test
    matrix:
      setup:
        node_version:
          - "18"
          - "20"
          - "22"
    command:
      - buildkite-agent cache restore --name npm
      - npm ci
      - buildkite-agent cache save --name npm
      - npm test
    artifact_paths:
      - coverage/**/*

  - label: "\:package\: Build"
    depends_on:
      - lint
      - test
    command:
      - buildkite-agent cache restore --name npm
      - npm ci
      - buildkite-agent cache save --name npm
      - npm run build
    artifact_paths:
      - dist/**/*
```
{: codeblock-file=".buildkite/pipeline.yml"}

Every step shares the single `npm` cache definition in `.buildkite/cache.yml`, so the cache key and paths are defined in one place. Changing the definition updates every step that restores or saves the `npm` cache.

## Key mappings reference

This table provides quick mappings between common GitHub Actions concepts and their Buildkite Pipelines equivalents:

| GitHub Actions | Buildkite Pipelines |
|----------------|-----------|
| `jobs.<id>` | `steps` array item with `key: "<id>"` |
| `jobs.<id>.name` | `label` |
| `jobs.<id>.runs-on` | `agents: { queue: "..." }` |
| `jobs.<id>.env` | `env` |
| `jobs.<id>.timeout-minutes` | `timeout_in_minutes` |
| `needs` | `depends_on` |
| `continue-on-error: true` | `soft_fail: true` |
| `${{ secrets.NAME }}` | `secrets` on the step. To move existing secrets, see [Migrate GitHub Actions secrets](/docs/pipelines/migration/github-actions-secrets). |
| `working-directory: ./dir` | Prepend `cd dir &&` to commands |
| `actions/upload-artifact` | `artifact_paths` on the step |
| `actions/download-artifact` | `buildkite-agent artifact download` command |
| `actions/cache` | [Buildkite Cache](/docs/pipelines/configure/cache), using `.buildkite/cache.yml` with `buildkite-agent cache restore` and `buildkite-agent cache save` |
| `strategy.matrix` | `matrix` attribute |
| `${{ github.sha }}` | `${BUILDKITE_COMMIT}` |
| `${{ github.ref }}` | `${BUILDKITE_BRANCH}` |
| `${{ github.event.pull_request.number }}` | `${BUILDKITE_PULL_REQUEST}` |

## Translating triggers

GitHub Actions supports many webhook event triggers through the `on:` block.

Buildkite Pipelines natively supports:

- `push` (branches)
- `pull_request`
- `issue_comment` (comments on pull requests)
- `issues` (issue activity, private preview)
- `tag` (using "Build tags" setting)
- `schedule` (cron)

These are configured in the Buildkite UI under Pipeline Settings, not in the YAML file.

| GitHub Actions trigger | Buildkite Pipelines configuration |
|------------------------|------------------------|
| `push` | UI → Pipeline Settings → GitHub |
| `pull_request` | UI → Pipeline Settings → GitHub |
| `issue_comment` | UI → Pipeline Settings → GitHub → Additional Webhooks |
| `issues` | UI → Pipeline Settings → GitHub → Additional Webhooks |
| `schedule` | UI → Pipeline Settings → Schedules |
| `workflow_dispatch` | `input` step + "New Build" button/API |
| `release` / `create` (tags) | UI → Build tags setting |

For `issue_comment` setup requirements, see [Running builds on additional GitHub events](/docs/pipelines/source-control/github#running-builds-on-additional-github-events).

For `issues` setup requirements, see [Running builds on issue activity](/docs/pipelines/source-control/github#running-builds-on-additional-github-events-running-builds-on-issue-activity).

For triggers not natively supported by Buildkite Pipelines, such as `workflow_run` and `discussion`, you can:

1. **Keep in GitHub Actions:** Best for GitHub-specific automation.
2. **Configure webhook:** Set up an endpoint to call the Buildkite API.
3. **Use trigger step:** Chain from another pipeline.

## Translating context variables

GitHub Actions provides context objects (`github.*`, `runner.*`, `env.*`).

Buildkite Pipelines provides [environment variables](/docs/pipelines/configure/environment-variables):

| GitHub Actions context | Buildkite Pipelines environment variable |
|------------------------|-------------------------------|
| `github.repository` | `BUILDKITE_REPO` or `BUILDKITE_PIPELINE_SLUG` |
| `github.sha` | `BUILDKITE_COMMIT` |
| `github.ref` | `BUILDKITE_BRANCH` |
| `github.ref_name` | `BUILDKITE_BRANCH` |
| `github.actor` | `BUILDKITE_BUILD_CREATOR` |
| `github.run_id` | `BUILDKITE_BUILD_ID` |
| `github.run_number` | `BUILDKITE_BUILD_NUMBER` |
| `github.job` | `BUILDKITE_STEP_KEY` |
| `github.workflow` | `BUILDKITE_PIPELINE_SLUG` |
| `github.event.pull_request.number` | `BUILDKITE_PULL_REQUEST` |

## Translating conditionals

GitHub Actions conditionals use the `if:` attribute with expressions.

Buildkite Pipelines also supports `if:` but with different syntax:

| GitHub Actions | Buildkite Pipelines |
|----------------|-------------------|
| `if: github.ref == 'refs/heads/main'` | `if: build.branch == "main"` |
| `if: github.event_name == 'push'` | `if: build.source == "webhook"` |
| `if: github.event_name == 'pull_request'` | `if: build.pull_request.id != null` |
| `if: contains(github.ref, 'release')` | `if: build.branch =~ /release/` |

For complex conditionals that can't be expressed using `if:` syntax in Buildkite Pipelines, use shell conditionals in your commands or [dynamic pipeline uploads](/docs/pipelines/configure/dynamic-pipelines).

## Translating matrix builds

Buildkite has native matrix support that maps directly to GitHub Actions' `strategy.matrix`:

| GitHub Actions | Buildkite Pipelines |
|----------------|-------------------|
| `strategy.matrix` | `matrix.setup` |
| `strategy.matrix.include` | `matrix.adjustments` (add combinations) |
| `strategy.matrix.exclude` | `matrix.adjustments` with `skip: true` |
| `${{ matrix.<name> }}` | `{{matrix.<name>}}` |
| `continue-on-error` per matrix combo | `soft_fail` in `adjustments` |
| `fail-fast: false` | Default behavior (sibling jobs aren't cancelled) |

An example of multi-dimensional matrix in GitHub Actions:

```yaml
# GitHub Actions
strategy:
  matrix:
    os: [ubuntu-latest, macos-latest]
    node: [18, 20]
```
This is how it translates to Buildkite Pipelines:

```yaml
#Buildkite Pipelines
steps:
  - label: "test {{matrix.os}} node-{{matrix.node}}"
    command: npm test
    agents:
      queue: "{{matrix.os}}"
    matrix:
      setup:
        os:
          - "linux"
          - "macos"
        node:
          - "18"
          - "20"
```

## Translating services

GitHub Actions provides a `services` key that allows you to run containerized services (such as databases, caches, or message queues) alongside your job. These service containers are automatically started before your job runs and are accessible using their service name as a hostname.

Buildkite Pipelines handles service containers differently. Instead of a built-in `services` key, Buildkite Pipelines uses the [Docker Compose plugin](https://buildkite.com/resources/plugins/buildkite-plugins/docker-compose-buildkite-plugin/) to manage multi-container environments. This approach gives you full control over container orchestration using standard Docker Compose configuration files.

To migrate your GitHub Actions services:

1. Create a `docker-compose.ci.yml` file that defines your application and service containers.
1. Configure dependencies and health checks to ensure services are ready before your tests run.
1. Reference this configuration file in your Buildkite pipeline using the Docker Compose plugin.

The following example shows a Docker Compose configuration with a PostgreSQL service:

```yaml
# docker-compose.ci.yml
services:
  app:
    build: .
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      DATABASE_URL: postgres://postgres:postgres@postgres:5432/test

  postgres:
    image: postgres:15
    environment:
      POSTGRES_PASSWORD: postgres
    healthcheck:
      test: ["CMD", "pg_isready"]
      interval: 10s
      timeout: 5s
      retries: 5
```

The following Buildkite pipeline configuration uses the Docker Compose plugin to run your tests. The `run` attribute specifies which service container to execute your commands in, while `config` points to your Docker Compose file. The plugin automatically starts all dependent services (in this case, PostgreSQL) and waits for health checks to pass before running your commands:

```yaml
# Buildkite Pipelines
steps:
  - label: "test"
    plugins:
      - docker-compose#v5.12.1:
          run: app
          config: docker-compose.ci.yml
    command:
      - npm test
```

## Translating job outputs

GitHub Actions uses `$GITHUB_OUTPUT` and `jobs.<id>.outputs` to pass data between jobs:

```yaml
# GitHub Actions
jobs:
  setup:
    outputs:
      version: ${{ steps.get-version.outputs.version }}
    steps:
      - id: get-version
        run: echo "version=1.2.3" >> $GITHUB_OUTPUT
```

Buildkite Pipelines uses [meta-data](/docs/pipelines/configure/build-meta-data):

```yaml
# Buildkite Pipelines
steps:
  - label: "setup"
    key: "setup"
    command:
      - buildkite-agent meta-data set "version" "1.2.3"

  - label: "build"
    depends_on: "setup"
    command:
      - VERSION=$(buildkite-agent meta-data get "version")
      - echo "Building version $VERSION"
```

## Translating step summaries

GitHub Actions uses `$GITHUB_STEP_SUMMARY` to add content to the workflow summary:

```yaml
# GitHub Actions
- run: echo "## Build Complete" >> $GITHUB_STEP_SUMMARY
```

Buildkite Pipelines uses [annotations](/docs/agent/cli/reference/annotate):

```yaml
# Buildkite Pipelines
- command:
    - echo "## Build Complete" | buildkite-agent annotate --style "success"
```

## Key differences and benefits of migrating to Buildkite Pipelines

This [example pipeline translation](#translate-an-example-github-actions-workflow) demonstrates several important advantages of Buildkite's approach:

- **Simpler pipeline configuration:** Buildkite YAML is straightforward with fewer special syntax rules.
- **Execution model:** Buildkite Pipelines steps are parallel by default with explicit sequencing, similar to GitHub Actions jobs but applied at the step level.
- **Native features:** Buildkite Pipelines provides native artifact handling and build visualization without additional actions.
- **Agent flexibility:** Full control over your build environment with self-hosted agents.

For larger deployments, these differences become more significant:

- The fresh workspace model avoids state leakage between builds.
- The pull-based agent model simplifies scaling and security.
- Pipeline-specific plugin versioning eliminates dependency conflicts.

Be aware of common pipeline-translation mistakes, which might include:

- Forgetting about fresh workspaces (leading to missing dependencies).
- Assuming tools are installed (when you need Docker or pre-configured agents).
- Over-parallelizing interdependent steps.

## Next steps

Explore these resources to enhance your migrated pipelines:

- [GitHub Actions Compatibility](/docs/pipelines/migration/run-github-actions-workflows)
- [Migrate GitHub Actions secrets](/docs/pipelines/migration/github-actions-secrets)
- [Defining your pipeline steps](/docs/pipelines/defining-steps)
- [Buildkite agent overview](/docs/agent)
- [Plugins directory](https://buildkite.com/resources/plugins/)
- [Dynamic pipelines](/docs/pipelines/configure/dynamic-pipelines) and the [Buildkite SDK](/docs/pipelines/configure/dynamic-pipelines/sdk)
- [Buildkite agent hooks](/docs/agent/hooks)
- [Using conditions](/docs/pipelines/configure/conditionals)
- [Annotations](/docs/agent/cli/reference/annotate)
- [Security](/docs/pipelines/security), [Secrets](/docs/pipelines/security/secrets), and [permissions](/docs/pipelines/security/permissions)
- [Integrations](/docs/pipelines/integrations)
- [Test Engine](/docs/pipelines/configure/tests) for test insights

For hands-on practice, try the [Buildkite pipeline converter](/docs/pipelines/migration/converter/github-actions).

For migration assistance, contact support@buildkite.com.
