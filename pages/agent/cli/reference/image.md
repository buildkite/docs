# buildkite-agent image

Use `buildkite-agent image optimize` to reduce job startup time with [custom agent images](/docs/agent/buildkite-hosted/linux/custom-agent-images#create-an-agent-image).

This command requires Buildkite agent version `4.23.0` or later and runs only on [Linux Buildkite hosted agents](/docs/agent/buildkite-hosted/linux).

## Optimize an agent image

After you push an image to your cluster's [internal container registry](/docs/agent/buildkite-hosted/internal-container-registry), specify its tag or SHA-256 digest. The agent resolves a tag to a digest before optimization starts.

To update `latest` only after optimization succeeds, push the image with a unique tag first. For example, if you tagged the image with the build ID, use `--push-tag` to publish `latest` in the same repository:

```bash
buildkite-agent image optimize \
  "${BUILDKITE_HOSTED_REGISTRY_URL}/base:${BUILDKITE_BUILD_ID}" \
  --push-tag latest
```

<%= render 'agent/cli/help/image_optimize' %>
