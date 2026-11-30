#!/usr/bin/env bash

set -euo pipefail

AGENT_VERSION="$1"
AGENT="$2"
SOURCE_DIR="$(mktemp -d)"
trap 'rm -rf "${SOURCE_DIR}"' EXIT

git clone --quiet --depth 1 --branch "${AGENT_VERSION}" \
  https://github.com/buildkite/agent.git "${SOURCE_DIR}"

# Build from the release source so Go honors its replace directives.
cd "${SOURCE_DIR}"
go build -mod=readonly -buildvcs=false -o "${AGENT}" .
