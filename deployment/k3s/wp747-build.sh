#!/bin/sh
set -eu
cd /workspace/source
export SOURCE_REVISION="$(cat /workspace/source-revision)"
export SOURCE_DIGEST="$(cut -d ' ' -f 1 /workspace/source.sha256)"
export NODE_OPTIONS=--max-old-space-size=3072
mkdir -p /workspace/evidence /workspace/runtime
mkdir -p /workspace/bin
corepack enable --install-directory /workspace/bin
export PATH="/workspace/bin:$PATH"
printf 'source_digest=%s\n' "$SOURCE_DIGEST" > /workspace/evidence/exit-codes.txt
# This script runs only after the integration owner uploads the complete source archive.
phase=install
trap 'code=$?; if [ "$code" -ne 0 ]; then printf "%s=%s\n" "$phase" "$code" >> /workspace/evidence/exit-codes.txt; cat "/workspace/evidence/$phase.log" 2>/dev/null || true; fi' 0
run_step() {
  phase="$1"
  shift
  "$@" > "/workspace/evidence/$phase.log" 2>&1
  printf '%s=0\n' "$phase" >> /workspace/evidence/exit-codes.txt
}
run_step install corepack pnpm install --frozen-lockfile
run_step lint corepack pnpm lint
run_step typecheck corepack pnpm typecheck
run_step test corepack pnpm test
run_step build corepack pnpm --filter @ai-stack-observatory/web build
phase=artifact
cp -R apps/web/.next/standalone/. /workspace/runtime/
mkdir -p /workspace/runtime/apps/web/.next
cp -R apps/web/.next/static /workspace/runtime/apps/web/.next/static
cp -R apps/web/public /workspace/runtime/apps/web/public
cd /workspace/runtime
tar -czf /workspace/runtime.tar.gz .
sha256sum /workspace/runtime.tar.gz > /workspace/evidence/runtime.sha256
cp /workspace/source.sha256 /workspace/evidence/source.sha256
cp /workspace/source-revision /workspace/evidence/source-revision
printf 'Artifact ready; runtime/source digests and command logs retained under /workspace/evidence.\n'
