---
description: "Configure Buildkite Cache to save and restore keyed files and directories across Buildkite Pipelines jobs and builds."
---

# Buildkite Cache

Buildkite Cache saves files and directories from Buildkite Pipelines jobs, then restores them in later jobs and builds. Each cache entry has an ordered cache key. A cache store holds the archived data, while a cache registry associated with a [cluster](/docs/pipelines/security/clusters) tracks entries and controls access.

Use Buildkite Cache for data that can be regenerated, such as package manager download caches and compiled dependencies. Use [build artifacts](/docs/pipelines/configure/artifacts) for build outputs that must be retained or passed between specific jobs. [Cache volumes](/docs/agent/buildkite-hosted/cache-volumes) are a separate Buildkite hosted agent feature that provides best-effort attached storage instead of key-based cache entries. To compare all of the caching approaches available in Buildkite Pipelines, see [Caching](/docs/pipelines/best-practices/caching#choosing-a-caching-approach).

## Set up Buildkite Cache

Each cluster has a cache registry named **Default**. Jobs use this registry unless you [select another registry](#manage-cache-registries-select-a-cache-registry).

Your jobs must run on clustered agents with Buildkite agent version 4.0.3 or later.

### Buildkite hosted agents

Jobs running on [Buildkite hosted agents](/docs/agent/buildkite-hosted) receive a default cache store automatically. You don't need to configure a cache store URL or storage credentials.

### Self-hosted agents

For [self-hosted agents](/docs/agent/self-hosted), provide an Amazon S3 or S3-compatible cache store URL using the `BUILDKITE_AGENT_CACHE_STORE_URL` [environment variable](/docs/pipelines/configure/environment-variables). Configure the same store for every agent that uses the registry. The Buildkite agent uses ambient AWS credentials to access the bucket. Grant the agent runtime read and write access to the cache store using an instance role, workload identity, or temporary credentials such as [Buildkite OIDC with AWS](/docs/pipelines/security/oidc/aws).

The following pipeline-level environment variable configures an S3 bucket in `us-west-2`, using `buildkite` as an optional object key prefix:

```yaml
env:
  BUILDKITE_AGENT_CACHE_STORE_URL: "s3://example-build-cache/buildkite?region=us-west-2"

steps:
  - label: "Test"
    command: "buildkite-agent cache restore"
```
{: codeblock-file="pipeline.yml"}

Set `region` to the bucket's region. If you omit it, the agent uses `us-east-1`. You can also set the store URL using `--cache-store-url`.

Configure your storage provider to expire cache objects. For Amazon S3, add a lifecycle rule scoped to the cache object prefix (`buildkite` in the example) that expires current object versions a set number of days after their last modification. Set the number of days to your organization's [cache retention](/docs/platform/limits#pipelines-limits) period (three days by default), and update the rule if that period changes. Also configure cleanup for incomplete multipart uploads and, if bucket versioning is enabled, noncurrent object versions. Configure an equivalent expiration policy for an S3-compatible store.

Buildkite Cache expires cache registry metadata after the cache retention period but can't delete objects from your agent-managed store. A restore that matches the exact cache key refreshes an Amazon S3 object's `LastModified` value at most once every 12 hours on a best-effort basis. On Buildkite agent v4.0.2 or later, a fallback restore doesn't refresh `LastModified`, since the restored entry was saved under a different key than the one requested. In v3 and earlier v4 releases, fallback restores still attempt this refresh. The storage lifecycle rule removes objects that are no longer used.

## Define and use a cache

Create `.buildkite/cache.yml` in your repository. The following cache definition uses the operating system, architecture, and `package-lock.json` checksum to identify an npm download cache:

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

The `name` identifies the cache definition for `--name` selection. Cache names can contain only ASCII letters, numbers, and underscores.

Restore the cache before the command that uses it, then save it after the command has populated the target path:

```yaml
steps:
  - label: "Test"
    command:
      - "buildkite-agent cache restore --name npm"
      - "npm ci"
      - "buildkite-agent cache save --name npm"
      - "npm test"
```
{: codeblock-file="pipeline.yml"}

A normal cache miss exits successfully, so the job continues to `npm ci`. A per-cache save or restore error is logged and skipped, so it doesn't fail the job, unless you pass `--cache-fail-on-error`. That applies only when the restore has not yet changed `target_paths`. Loading the cache configuration still fails the command. So does a restore that fails after it has started cleaning or extracting into `target_paths`, because those paths may be only partially restored. In the example, the save command doesn't overwrite an entry that already exists at the same address.

The following illustrations use a `frontend_build` cache for `dist/`. Save follows `vite build`; restore brings the files into a later job. Restore alone doesn't skip subsequent commands. Playback illustrates the sequence, not measured performance.

<%= video_tag image_path("buildkite-cache-save.mp4"), controls: true, playsinline: true, preload: "none", poster: image_path("buildkite-cache-save.png"), width: 1920, height: 1284, style: "max-width: 100%; height: auto;", "aria-label": "Run vite build, then save dist/ for a later job using cache save" %>

<%= video_tag image_path("buildkite-cache-restore.mp4"), controls: true, playsinline: true, preload: "none", poster: image_path("buildkite-cache-restore.png"), width: 1920, height: 1284, style: "max-width: 100%; height: auto;", "aria-label": "Restore the saved dist/ files into a later job using cache restore" %>

To save updated cache contents without changing the cache key, add `--force`. This option requires Buildkite agent v4.0.2 or later and is not available in v3:

```bash
buildkite-agent cache save --name npm --force
```

The `--force` option replaces the entire entry at the same save address. The cache key, target paths, and registry save scopes still determine that address. Force saving doesn't merge files with the existing entry or bypass registry access policies. If concurrent jobs save to the same address, the last commit determines which entry is retained.

If you omit `--name`, the command processes every cache in the configuration file. Repeat `--name` to select multiple caches. Set `BUILDKITE_CACHE_NAMES` to provide the same selection using an environment variable.

By default, both commands discover `.buildkite/cache.yml` or `.buildkite/cache.yaml`. If both files exist, discovery fails. Use `--cache-config-file` or `BUILDKITE_CACHE_CONFIG_FILE` to select a different file.

When `buildkite-agent cache save` processes more than one cache, it saves them concurrently. Use `--concurrency` or `BUILDKITE_CACHE_CONCURRENCY` to change how many run at once. The default is `2`, and setting `0` or a negative value uses the number of processors available to the agent.

### Limit cache restore download time

Add `--download-timeout` to set a shared time limit on `buildkite-agent cache restore` downloads, for cases where a slow download costs more time than rebuilding the cached data from scratch. This option requires Buildkite agent v4.9.0 or later:

```bash
buildkite-agent cache restore --download-timeout 10m
```

The limit applies only while an archive download is active. When a restore selects more than one cache, concurrent downloads count against the limit once, and time between downloads doesn't count at all. Key calculation, registry lookup, archive verification, target cleanup, extraction, and confirmation aren't subject to this limit.

If the limit is reached, Buildkite Cache stops any unfinished downloads and removes their temporary files, leaving existing targets and remote caches unchanged. Downloads that completed before the limit was reached can still be verified and extracted. By default, reaching the limit is treated as a cache miss; add `--cache-fail-on-error` to fail the command instead.

Set `BUILDKITE_CACHE_RESTORE_DOWNLOAD_TIMEOUT` to configure the same limit using an environment variable. An explicit `--download-timeout` flag overrides the environment variable. The limit is disabled by default; set it to `0` to disable it explicitly.

### Skip a command using its cached result

`buildkite-agent cache exec` requires Buildkite agent v4.2.1 or later. The command combines restore and save and skips running the wrapped command when its cached result is already available.

The following cache definition uses the checksum of the source files, `index.html`, static assets in `public`, lockfile, and Vite configuration to identify the build output in `dist`:

```yaml
caches:
  - name: "frontend_build"
    cache_key:
      - "frontend_build"
      - checksum:
          - "src/**"
          - "index.html"
          - "public/**"
          - "package-lock.json"
          - "vite.config.ts"
    target_paths:
      - "dist"
```
{: codeblock-file=".buildkite/cache.yml"}

With this definition, the following step skips `vite build` whenever none of these inputs have changed:

```yaml
steps:
  - label: "Build"
    command: "buildkite-agent cache exec --name frontend_build -- vite build"
```
{: codeblock-file="pipeline.yml"}

This replaces the following three-step pattern:

```yaml
steps:
  - label: "Build"
    command:
      - "buildkite-agent cache restore --name frontend_build"
      - "vite build"
      - "buildkite-agent cache save --name frontend_build"
```
{: codeblock-file="pipeline.yml"}

On a cache hit, `vite build` doesn't run. Instead, `buildkite-agent cache exec`:

- Restores `target_paths`, replacing their existing contents, the same way `buildkite-agent cache restore` does.
- Replays the command's previous combined stdout and stderr to the build log, in a group whose title shows how much time the replay saved and makes clear the command wasn't run.

On a cache miss, `buildkite-agent cache exec` runs the command. If the command exits successfully, `target_paths` and its combined output are saved together as one cache entry, under the cache key resolved before the command ran. If the command exits with a non-zero status, nothing is saved, and `buildkite-agent cache exec` returns the same exit status.

<%= video_tag image_path("buildkite-cache-exec.mp4"), controls: true, playsinline: true, preload: "none", poster: image_path("buildkite-cache-exec.png"), width: 1920, height: 1080, style: "max-width: 100%; height: auto;", "aria-label": "Cache exec builds once, then reuses the cached result in later jobs" %>

In this example, the first job runs `vite build` and saves `dist/` and the build log. Two later jobs use the same `frontend_build` cache definition with matching input keys. Each restores the files and replays the log without running `vite build` again. The keys cover all relevant inputs. Playback illustrates the sequence, not measured performance.

Only an exact cache key match counts as a hit. If a key part in your cache configuration has `fallback_limit` set, `buildkite-agent cache exec` ignores it when deciding whether to run the command, since replaying a fallback entry's output would misrepresent what actually ran.

An entry created by `buildkite-agent cache exec` has its own address in the cache registry, separate from entries that `buildkite-agent cache save` creates for the same `name`, `cache_key`, and `target_paths`. The two commands don't restore each other's entries.

`buildkite-agent cache exec` only takes one `--name`, and accepts the same `--registry` and `--cache-config-file` options as `buildkite-agent cache save` and `buildkite-agent cache restore`. Cache errors, including a missing cache configuration or an unknown `--name`, don't fail the build: the command runs without caching unless you pass `--cache-fail-on-error`. The exception is a restore that fails after it has started cleaning or extracting into `target_paths`. Since the target paths may then be only partially restored, `buildkite-agent cache exec` fails without running the command, even without `--cache-fail-on-error`.

Because the replayed output is written to stdout, use `buildkite-agent cache exec` only for commands whose output belongs in the build log. Don't capture or pipe its output, for example using `$(buildkite-agent cache exec ...)`, since a cache hit replays the command's stderr output on stdout as well. Saved output is capped at 10 MiB; larger output isn't saved, though the build still continues. The command's output is also redacted the same way the rest of the job's log is, including secrets retrieved with [`secret get`](/docs/agent/cli/reference/secret) or registered with [`redactor add`](/docs/agent/cli/reference/redactor) while the command ran.

### Configure caches in a monorepo

In a [monorepo](/docs/pipelines/best-practices/working-with-monorepos), give each subproject its own `subproject/.buildkite/cache.yml` instead of a single top-level `cache.yml` for the whole repository. This keeps cache definitions independently configurable for each subproject, and lets Buildkite Cache discover them automatically without selecting entries out of a larger shared file.

Cache configuration file discovery is relative to the job's working directory, so a job that runs its cache commands from `subproject/` finds `subproject/.buildkite/cache.yml` automatically, with no extra configuration. If a job's working directory doesn't match the subproject layout, select the file explicitly with `--cache-config-file subproject/.buildkite/cache.yml` or `BUILDKITE_CACHE_CONFIG_FILE`.

## Configure cache keys

The `cache_key` attribute is an ordered array. Buildkite Cache resolves each part and combines the results to address a cache entry. Key order affects the address.

Each key part can use one of the following sources:

- **Literal string**: Adds a fixed value, such as `npm` or a cache format version.
- `agent`: Adds `os`, `arch`, `branch`, `pipeline`, or `step`. A step uses the step key when one is configured, or the step ID otherwise.
- `env`: Adds the value of an environment variable. The variable must resolve to a non-empty value. Otherwise, the cache command fails.
- `checksum`: Adds a SHA-256 checksum of one file, or a combined checksum of an array of files and [glob patterns](/docs/pipelines/configure/glob-pattern-syntax). Paths and patterns are relative to the job working directory. Unlike general Buildkite glob patterns, checksum paths and patterns don't expand `~` to the agent user's home directory.

All literal checksum files must exist. An array can contain unmatched glob patterns when at least one other pattern matches. Buildkite Cache sorts and deduplicates matched paths before calculating the checksum, so pattern order doesn't affect the result.

### Restore from a fallback key

By default, every cache key part must match. Add `fallback_limit: true` to one part to make every following part optional during restore. The marked part remains required.

In the npm example, Buildkite Cache looks for an exact match that includes the lockfile checksum. If no exact entry exists, Buildkite Cache restores the newest entry that matches `npm`, the operating system, and the architecture. The subsequent `npm ci` command updates the restored data, and the save command creates an entry for the new exact key.

You can add `fallback_limit` to at most one key part.

## Configure target paths

The `target_paths` attribute is a non-empty array of unique files or directories to save and restore. Each target must exist when you run `buildkite-agent cache save`. The set of target paths is part of the cache address, but the order of the paths doesn't affect it.

Target paths use the following anchors:

- **Relative paths**: Resolve from the job working directory.
- **Home-relative paths**: Start with `~/` and resolve from the home directory of the user running the agent.
- **Absolute paths**: Use platform-native path syntax and restore to the same absolute location. For example, use `/opt/cache` on POSIX systems or `C:\cache` on Windows.

When a cache entry is restored, Buildkite Cache removes each existing target before extracting the cached data. Restoration replaces the target instead of merging with its contents.

You can't cache an entire working directory, home directory, filesystem root, drive root, or volume root. Target paths must not overlap or resolve to the same location.

## Manage cache registries

A cache registry holds cache entry metadata and controls which jobs can save and restore entries. Registries are scoped to a cluster. Organization administrators and cluster maintainers can manage them using the Buildkite interface, or list, create, update, and delete them using the [GraphQL API](/docs/apis/graphql/cookbooks/clusters#list-cache-registries).

To open the registries for a cluster, select **Agents** > the cluster > **Cache Registries**.

The **Entries** tab lists cache entries and lets you remove entries that are no longer needed from the registry. Use the **Cache Store**, **Policy**, and **Settings** tabs to manage the registry.

### Create a cache registry

Create another registry when jobs in the cluster need a different access policy or cache store:

1. On the cluster's **Cache Registries** page, select **New cache registry**.
1. Enter a **Name** and optional **Description**.
1. Select **Agent managed storage** as the **Cache Store**.
1. Configure the cache policy.
1. Select **Create cache registry**.

> 🚧 Renaming a registry changes its slug
> Buildkite generates the registry slug from its name. Renaming a registry can break commands that select the old slug explicitly.

To make a registry the cluster default, select **Settings** > **Set as default**, or set `default_cache_registry_uuid` using the REST API's [Update a cluster](/docs/apis/rest-api/clusters#clusters-update-a-cluster) endpoint. You can't delete the default registry until you select another default.

You can also create, update, and delete cache registries using the [REST API](/docs/apis/rest-api/clusters/cache-registries) or the [GraphQL API](/docs/apis/graphql/cookbooks/clusters#create-a-cache-registry). The REST API accepts the cache policy as a JSON object, and the GraphQL API accepts it as a JSON-encoded string of a structured policy document. Neither API accepts authored YAML. Use the web interface to configure cache stores.

> 🚧 Changing a cache store removes cache keys
> Changing a registry's cache store removes its existing cache keys. Subsequent restores miss until jobs save new entries.

### Select a cache registry

The cache commands use the cluster default registry when no registry is specified. Select another registry by its slug using either method:

```bash
buildkite-agent cache restore --registry dependency-cache
buildkite-agent cache save --registry dependency-cache
```

```yaml
env:
  BUILDKITE_AGENT_CACHE_REGISTRY: "dependency-cache"
```
{: codeblock-file="pipeline.yml"}

The registry value `~` also selects the cluster default.

### Configure a cache policy

Cache policies control how entries are scoped and which jobs can save or restore them. The default unrestricted policy allows jobs in the cluster to share entries with matching cache keys and target paths.

The following policy scopes saved entries by pipeline and branch. Restore first searches the current branch, then the `master` branch in the same pipeline. The CEL conditions allow a job to restore entries from its own branch or the `master` branch. A separate rule allows all jobs to save entries under their resolved scopes:

> 🚧 Use this policy only with trusted builds
> This example is suitable only for cache registries used exclusively by trusted builds. Branch names aren't trust boundaries. Unless your [GitHub settings](/docs/pipelines/source-control/github#running-builds-on-pull-requests) enable **Prefix third-party fork branch names**, a third-party fork branch named `master` has the same branch scope as the `master` branch of the pipeline. Don't allow untrusted builds to save caches that trusted builds can restore.

```yaml
save:
  scopes:
    branch: true
    pipeline: true
restore:
  scopes:
    - branch: "$current"
      pipeline: "$current"
    - branch: "master"
      pipeline: "$current"
rules:
  - name: "restore-own"
    effect: "allow"
    action: "restore"
    when: >-
      entry.pipeline == claims.pipeline_slug &&
      entry.branch == claims.build_branch
  - name: "restore-master"
    effect: "allow"
    action: "restore"
    when: >-
      entry.pipeline == claims.pipeline_slug &&
      entry.branch == 'master'
  - name: "allow-save"
    effect: "allow"
    action: "save"
```

Available scope dimensions are `branch`, `build`, and `pipeline`. Restore scopes are searched in order. The `$current` value resolves from the authenticated job.

Rules are evaluated from top to bottom, and the first rule that matches the requested action and optional `when` condition determines access. If no rule matches, access is denied. Conditions use [Common Expression Language (CEL)](https://cel.dev/) expressions and can inspect verified job claims and cache entry scopes.

#### Available CEL attributes

Each `when` expression can access the `entry` and `claims` maps. Buildkite derives both maps from stored cache scopes and the authenticated job. Values aren't taken from the cache command request.

The `entry` map contains all cache scope dimensions. A dimension is `null` when the saved entry doesn't use that scope:

Attribute | Type | Description
--- | --- | ---
`entry.pipeline` | String or `null` | Pipeline slug associated with the entry.
`entry.branch` | String or `null` | Build branch associated with the entry.
`entry.build` | String or `null` | Build UUID associated with the entry.
{: class="responsive-table"}

The `claims` map contains the following verified job identity values:

Attribute | Type | Description
--- | --- | ---
`claims.organization_slug` | String | Organization slug.
`claims.pipeline_slug` | String | Pipeline slug.
`claims.build_number` | Integer | Build number, which is unique within the pipeline.
`claims.build_branch` | String | Build branch.
`claims.build_tag` | String or `null` | Build tag, or `null` for a build that isn't for a tag.
`claims.build_commit` | String | Build commit.
`claims.step_key` | String or `null` | Step key, or `null` when the step doesn't have a key.
`claims.job_id` | String | Job UUID.
`claims.agent_id` | String | Agent UUID.
`claims.build_source` | String | Build source, such as `webhook` or `ui`.
`claims.runner_environment` | String | Runner environment, either `buildkite-hosted` or `self-hosted`.
{: class="responsive-table"}

Compare matching values. For example, compare `entry.pipeline` with `claims.pipeline_slug`, and compare `entry.branch` with `claims.build_branch`.

Guard nullable entry values before calling string functions. For example, `entry.branch != null && entry.branch.startsWith("release/")` safely checks a branch-scoped entry.

> 🚧 Protect caches from untrusted builds
> Configure registry scopes and rules before sharing a registry with untrusted builds. Don't cache secrets, credentials, or untrusted executable output.

## Cache entry lifecycle

Buildkite Cache uses the following save and restore behavior:

- Saves normally detect an existing entry at the same address and skip uploading. On Buildkite agent v4.0.2 or later, use `--force` to replace the entry. Concurrent saves to the same address can race, and the last commit determines which entry is retained.
- Restore checks the exact key first, then progressively removes optional trailing key parts up to the configured fallback limit. The newest matching entry is restored.
- A miss leaves existing target paths unchanged and exits successfully.
- A missing, corrupted, or unrecognized stored archive is treated as a miss and isn't extracted.
- Cache registry entries expire one cache retention period after their creation or latest exact restore. The default period is three days, and Buildkite support can increase it to a maximum of 60 days. A change to the period applies to an existing entry only when it's next restored on an exact key match. A fallback restore doesn't extend an entry's expiration. On Buildkite agent v4.0.2 or later, it also doesn't refresh the retention of the underlying object in the cache store. In v3 and earlier v4 releases, fallback restores still attempt to refresh object retention. Buildkite Cache doesn't delete stored objects when registry entries expire. For agent-managed stores, the storage provider lifecycle policy controls object deletion.

Treat caches as temporary performance optimizations. Build and test commands must continue to work after a cache miss.
