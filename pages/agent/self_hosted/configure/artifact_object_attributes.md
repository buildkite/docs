# Artifact object attributes

When the Buildkite agent [uploads artifacts](/docs/agent/cli/reference/artifact#uploading-artifacts) to your own storage, it can attach a map of attributes to each uploaded object. The upload destination determines how the agent stores the attributes:

- **Amazon S3**: As object tags.
- **Google Cloud Storage (GCS)**: As object contexts.
- **Azure Blob Storage**: As blob index tags.

Artifact object attributes require Buildkite agent v4.24.0 or later.

Attributes are disabled by default. To enable them, set a nonempty map using the `object-attributes` setting. There is no separate switch to turn the feature on, and no provider-specific setting.

You can use attributes to trace artifacts back to teams, pipelines, builds, or jobs, and as input to your own cost-allocation reports. Cloud providers don't treat attributes as billing dimensions. Also, an attribute describes the build that uploaded the object. To attribute download costs to the pipelines that download an artifact, you also need access logs or other activity data from your provider.

## Upload artifacts with attributes

Pass the map to `buildkite-agent artifact upload` as a JSON object with string values:

```bash
buildkite-agent artifact upload \
  --object-attributes '{"team":"payments","component":"api"}' \
  "dist/**/*" "s3://my-artifacts"
```

The same command works with a `gs://` destination or an Azure Blob Storage destination, such as `https://<account>.blob.core.windows.net/<container>/`. The values must meet the [limits of the destination provider](#provider-limits-and-permissions).

The map applies to every file that the command uploads. To upload files with different attributes, run a separate command for each set of files.

The map must follow these rules:

- The map must be a JSON object, and every value must be a string. The agent rejects `null` values, values of other types, and extra content after the JSON object.
- If a key appears more than once, the agent uses the last value.
- Keys and values are case-sensitive.
- An empty string is not valid. Use `{}` for no attributes.

### Set attributes in a pipeline step

Set the `BUILDKITE_ARTIFACT_UPLOAD_OBJECT_ATTRIBUTES` [environment variable](/docs/pipelines/configure/environment-variables) on a step. The agent then applies the map to the step's automatic `artifact_paths` uploads and to any `buildkite-agent artifact upload` command in the step:

```yaml
steps:
  - label: "Build"
    command: "./build.sh"
    artifact_paths: "dist/**/*"
    env:
      BUILDKITE_ARTIFACT_UPLOAD_OBJECT_ATTRIBUTES: '{"team":"payments"}'
```

This example assumes that the agent already uploads artifacts to your own bucket or container, and has the credentials to do so. The same variable works for S3, GCS, and Azure destinations.

### Add build and job IDs at runtime

To include runtime values such as the pipeline slug, build ID, or job ID, build the JSON in a command or [hook](/docs/agent/hooks) with a JSON encoder. Don't build the JSON by joining strings, because values that contain quotes or backslashes then produce invalid JSON. This example uses `jq`, but the agent doesn't require it:

```bash
attributes=$(jq -cn \
  --arg pipeline "$BUILDKITE_PIPELINE_SLUG" \
  --arg build "$BUILDKITE_BUILD_ID" \
  --arg job "$BUILDKITE_JOB_ID" \
  '{pipeline:$pipeline,build:$build,job:$job}')

buildkite-agent artifact upload --object-attributes "$attributes" "dist/**/*" \
  "s3://my-artifacts/$BUILDKITE_JOB_ID"
```

For automatic `artifact_paths` uploads, export `BUILDKITE_ARTIFACT_UPLOAD_OBJECT_ATTRIBUTES` from an `environment` or `pre-artifact` hook. A variable that the step's command exports doesn't reach the automatic upload, because the command runs in its own process.

If you write these commands in pipeline YAML, escape `$` as `$$` so that the shell expands the variables when the job runs. For details, see [Runtime variable interpolation](/docs/pipelines/configure/environment-variables#runtime-variable-interpolation).

Choose values that meet the provider limits. For example, GCS context values can't contain `/`, so use IDs or slugs instead of URLs or branch names that contain slashes.

## Set default attributes for an agent

Set `object-attributes` in the [agent configuration file](/docs/agent/self-hosted/configure) to apply a default map to the jobs that the agent runs:

```ini
object-attributes='{"team":"payments","cost_center":"platform"}'
```

You can also set the default with the `--object-attributes` flag of `buildkite-agent start`.

The agent reads the value as literal JSON. It doesn't run shell commands, expand variables, or add pipeline, build, or job values. To add runtime values, see [Add build and job IDs at runtime](#upload-artifacts-with-attributes-add-build-and-job-ids-at-runtime).

The value can be in single quotes, in double quotes, or unquoted. The quotes belong to the configuration file syntax and are not part of the JSON. The agent keeps JSON escapes and `#` characters inside JSON strings. Don't add extra escaping for the configuration file.

The agent passes the default to each job in the `BUILDKITE_ARTIFACT_UPLOAD_OBJECT_ATTRIBUTES` environment variable, unless the job already sets this variable. Automatic `artifact_paths` uploads and `buildkite-agent artifact upload` commands in the job use this value.

The `buildkite-agent artifact upload` command doesn't read agent configuration files or `BUILDKITE_AGENT_CONFIG`. If you run the command outside a job, set the attributes with `--object-attributes` or `BUILDKITE_ARTIFACT_UPLOAD_OBJECT_ATTRIBUTES`. The command still needs its usual authentication and job settings.

### Containers and plugins

If a job uploads artifacts from inside a container, the container must receive `BUILDKITE_ARTIFACT_UPLOAD_OBJECT_ATTRIBUTES`. The agent lists this variable name in the file at `BUILDKITE_ENV_FILE`, together with other agent configuration variables, so that plugins that read this file can pass the variable into the container. If a plugin uses its own list of variables to pass through, add `BUILDKITE_ARTIFACT_UPLOAD_OBJECT_ATTRIBUTES` to that list.

The file at `BUILDKITE_ENV_JSON_FILE` contains only the values set on the job. The file doesn't contain the agent default.

## How the agent chooses the map

The agent uses the first map that it finds, in this order:

1. The `--object-attributes` flag of `buildkite-agent artifact upload`.
1. The `BUILDKITE_ARTIFACT_UPLOAD_OBJECT_ATTRIBUTES` environment variable in the job, including changes that hooks make.
1. The agent default, which the agent copies to the job environment when the job doesn't set the variable.
1. The built-in default, `{}`.

A map from a higher level replaces the whole map from a lower level. The agent doesn't merge keys from different levels. To remove inherited attributes, set the map to `{}`. This also replaces an inherited value that isn't valid JSON.

Agent defaults are not an enforcement policy. `BUILDKITE_ARTIFACT_UPLOAD_OBJECT_ATTRIBUTES` is not a protected variable, so any job or hook can replace the agent default. Don't use attributes as proof of where an artifact came from.

## When the agent checks the map

At startup, the agent checks that its default is a valid JSON object with string values. If the default is malformed, the agent fails before registering with Buildkite. The agent doesn't check provider limits at startup because jobs can upload to different destinations.

For uploads to private S3, GCS, or Azure storage, the agent checks the resolved map against the limits of the destination provider before it uploads any files or registers any artifacts with Buildkite. If the map isn't valid, the upload fails. This includes malformed values supplied by jobs, hooks, or the upload command. If no files match the upload paths, the upload succeeds without checking the map.

Buildkite-managed artifact storage and Artifactory don't support attributes. The agent warns and skips attributes for these destinations, including malformed job or command values. The upload continues without attributes. Unset attributes and `{}` don't produce a warning.

## Provider limits and permissions

For destinations that support attributes, the agent checks the following limits before it uploads. The provider checks permissions and account features. If the provider rejects an upload, the upload fails. The agent doesn't retry without the attributes or drop them. The agent sets the attributes when it creates each object, not in a separate request after the upload.

- **S3**: Up to 10 object tags. Keys are 1–128 UTF-16 code units long, and values are 0–256. Keys and values can contain Unicode letters, numbers, and separators, and the characters `_ . : / = + - @`. Keys can't start with `aws:`. Uploads need the `s3:PutObjectTagging` permission in addition to the usual upload permissions, including for multipart uploads. S3-compatible services must support object tags on uploads.
- **GCS**: Up to 50 object contexts. Keys and values are 1–256 bytes in UTF-8, and all keys and values together can't exceed 25 KiB. Keys and values must start with a letter or number, and can't contain single quotes, double quotes, forward slashes, or backslashes. Keys can't start with `google:`. Uploads need the `storage.objects.createContext` permission in addition to the usual object create permissions. GCS charges for object contexts on a recurring basis.
- **Azure**: Up to 10 blob index tags. Keys are 1–128 characters long, and values are 0–256. Keys and values can contain ASCII letters, digits, and spaces, and the characters `+ - . / : = _`. Uploads need permission to write tags, such as the `Microsoft.Storage/storageAccounts/blobServices/containers/blobs/tags/write` RBAC data action, or the `t` permission in a shared access signature (SAS). Some account features, such as hierarchical namespace, limit support for blob index tags. The agent authenticates to Azure with a connection string, an account key, or default credentials. A SAS in the destination URL is not supported.

For details, see the provider documentation:

- [S3 object tagging](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-tagging.html)
- [GCS object contexts](https://docs.cloud.google.com/storage/docs/object-contexts), [GCS quotas](https://docs.cloud.google.com/storage/quotas), and [GCS context permissions](https://docs.cloud.google.com/storage/docs/use-object-contexts)
- [Azure blob index tags](https://learn.microsoft.com/en-us/azure/storage/blobs/storage-manage-find-blobs)

## Costs and security

Object tags and contexts can add charges. Check the current pricing for [S3](https://aws.amazon.com/s3/pricing/), [GCS](https://cloud.google.com/storage/pricing), and [Azure Blob Storage](https://azure.microsoft.com/pricing/details/storage/blobs/).

Don't put secrets in attributes. Validation errors don't show attribute values, but HTTP debug logging can show the upload requests that contain them.
