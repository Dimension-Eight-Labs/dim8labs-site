#!/usr/bin/env bash
#
# FALLBACK ONLY. Normal deployments come from GitHub: a push to the
# "production" branch triggers an Amplify auto-build (amplify.yml) and
# deploy.
#
# Amplify only accepts manual (zip) deployments for apps WITHOUT a Git
# connection, so this script refuses to run while the app is connected.
# Recovery while connected:
#   - rebuild the current commit:
#       aws amplify start-job --app-id <id> --branch-name production --job-type RELEASE
#   - roll back: revert the bad commit and push, or redeploy an earlier
#     commit with --job-type RELEASE --commit-id <sha>
# This script is for the disconnected case only (e.g. if the Git connection
# is removed during an incident). A later Git build overwrites what it ships.
#
# Manual deployment of the already-built dist/ to AWS Amplify Hosting.
#
# Uses Amplify's documented manual-deploy flow for apps without a Git
# connection: CreateDeployment (returns a job ID and a pre-signed zip upload
# URL) → HTTP PUT of the zip → StartDeployment → poll GetJob.
#
# The zip contains the CONTENTS of dist/ at its root (index.html at the top
# level), not a wrapping dist/ directory. The pre-signed URL is never printed.
#
# It deploys whatever is in dist/ now; run `npm run build` first (the build
# includes scripts/validate-static-output.mjs, which refuses protected PWA
# paths). This script re-checks that those paths are absent before uploading.
#
# Usage:
#   AWS_PROFILE=<dim8 profile> scripts/deploy-amplify.sh
# Optional overrides: AMPLIFY_APP_ID, AMPLIFY_BRANCH, AWS_REGION.
#
# Infrastructure (app, branch, headers, 404 rule) lives in
# infra/amplify-hosting.yml; this script only ships content.

set -euo pipefail

APP_ID="${AMPLIFY_APP_ID:-d11qruc2e34e5d}"
BRANCH="${AMPLIFY_BRANCH:-production}"
REGION="${AWS_REGION:-us-east-1}"

cd "$(dirname "$0")/.."

if [[ ! -f dist/index.html ]]; then
  echo "dist/index.html not found; run npm run build first." >&2
  exit 1
fi

# Independently hosted PWA paths must never ship from this site (AGENTS.md).
for protected in model8-pinball mem-block-8 dim8-m8trx-loyalty-card; do
  if [[ -e "dist/$protected" ]]; then
    echo "Refusing to deploy: dist/$protected exists (protected PWA path)." >&2
    exit 1
  fi
done

repository="$(aws amplify get-app --region "$REGION" --app-id "$APP_ID" --query 'app.repository' --output text)"
if [[ -n "$repository" && "$repository" != "None" ]]; then
  echo "App $APP_ID is connected to $repository; Amplify rejects manual deployments for" >&2
  echo "Git-connected apps. Push to the production branch, or use start-job (see header)." >&2
  exit 1
fi

workdir="$(mktemp -d)"
trap 'rm -rf "$workdir"' EXIT
archive="$workdir/site.zip"

# Contents of dist/ at the archive root.
(cd dist && zip -qr "$archive" .)
if ! unzip -l "$archive" | awk '{print $4}' | grep -qx 'index.html'; then
  echo "Archive check failed: index.html is not at the archive root." >&2
  exit 1
fi

read -r job_id upload_url < <(
  aws amplify create-deployment --region "$REGION" --app-id "$APP_ID" --branch-name "$BRANCH" \
    --query '[jobId, zipUploadUrl]' --output text
)
echo "Created deployment job $job_id for $APP_ID/$BRANCH."

curl --fail --silent --show-error -X PUT -H "Content-Type: application/zip" \
  --upload-file "$archive" "$upload_url" -o /dev/null
unset upload_url
echo "Uploaded $(du -h "$archive" | cut -f1) archive."

aws amplify start-deployment --region "$REGION" --app-id "$APP_ID" --branch-name "$BRANCH" \
  --job-id "$job_id" --query 'jobSummary.status' --output text

for _ in $(seq 1 60); do
  status="$(aws amplify get-job --region "$REGION" --app-id "$APP_ID" --branch-name "$BRANCH" \
    --job-id "$job_id" --query 'job.summary.status' --output text)"
  case "$status" in
    SUCCEED) echo "Deployment $job_id succeeded: https://$BRANCH.$APP_ID.amplifyapp.com/"; exit 0 ;;
    FAILED|CANCELLED) echo "Deployment $job_id ended with status $status." >&2; exit 1 ;;
  esac
  sleep 5
done

echo "Deployment $job_id still running after 5 minutes; check the Amplify console." >&2
exit 1
