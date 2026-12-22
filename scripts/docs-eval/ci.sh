#!/usr/bin/env bash
set -euo pipefail

python3 -B -m unittest discover -s scripts/docs-eval
python3 -B -m unittest discover -s scripts/release-checks

image="docs-eval:${BUILDKITE_JOB_ID}"
docker buildx build --load --target runtime --build-arg RAILS_ENV=production --tag "$image" .
container=$(docker run --detach --publish 127.0.0.1::3000 "$image")
trap 'docker rm --force "$container" >/dev/null; docker image rm "$image" >/dev/null' EXIT

base_url="http://$(docker port "$container" 3000/tcp)"
echo "Waiting for rendered docs at $base_url/docs"
if ! curl --fail --silent --show-error --max-time 10 \
    --retry 10 --retry-all-errors --retry-delay 2 "$base_url/docs" -o /dev/null; then
    docker logs "$container"
    exit 1
fi

status=0
python3 scripts/docs-eval/run.py docs --base-url "$base_url" --source "${BUILDKITE_COMMIT}" \
    --baseline scripts/docs-eval/baseline-v2.json --out docs-eval-results/docs || status=$?
if [[ -f docs-eval-results/docs/summary.md ]]; then
    buildkite-agent annotate --context docs-quality --style info < docs-eval-results/docs/summary.md
fi
exit "$status"
