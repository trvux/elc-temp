#!/usr/bin/env bash
# Deploy gate (routing 1.5): a static page this build removes needs a place in the routing table.
# Runs on the GitHub runner after `bun run build`, before rsync (deploy.yml), and on demand
# (deploy-gate-dryrun.yml). Needs: gh (GH_TOKEN, GITHUB_REPOSITORY), bun, and the build.
#
#   gate.sh            stop (exit 1) when a removed page has no redirect, gone row or live content;
#                      exit 2 when something needed could not be read: the table, the last list
#   gate.sh --report   same check, never fails (ci.yml)
#
# Table: SSH_TARGET (user@host), over the key deploy already writes (SSH_OPTS to change how). One read-only curl
# of the first `table` event of elc-go's /routing-stream on 127.0.0.1, 10 seconds at most. No SSH_TARGET
# means no table: with --report the removed pages are only listed.
# The server is asked only when a page is removed. Logic of the comparison: scripts/deploy-gate.ts.
set -uo pipefail

report=0
[ "${1:-}" = --report ] && report=1

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

# Can't finish: a report says so and lets go, a gate stops the deploy.
cannot() {
  echo "$1" >&2
  if [ "$report" = 1 ]; then
    echo "Report only: this does not block." >&2
    exit 0
  fi
  exit 2
}

last=$(gh run list -R "$GITHUB_REPOSITORY" --workflow deploy.yml --branch main \
  --status success --limit 1 --json databaseId --jq '.[0].databaseId // empty') ||
  cannot "Cannot list earlier deploys, so cannot tell which static pages this build removes."
if [ -z "$last" ]; then
  echo "No earlier successful deploy: nothing to compare with, gate skipped."
  exit 0
fi

gh run download "$last" -R "$GITHUB_REPOSITORY" -n static-routes -D "$work/last" ||
  cannot "Cannot download the page list of deploy $last (artifact expired?). Cannot tell which static pages this build removes."

removed=$(bun scripts/static-routes.ts diff "$work/last/static-routes.txt") ||
  cannot "Cannot read this build's static pages."
printf '%s\n' "$removed" | sed '/^$/d' > "$work/removed.txt"

args=(--removed "$work/removed.txt")
[ "$report" = 1 ] && args+=(--report)

# Images and other files of public/ are only reported: no need to read the table for them.
pages=$(bun scripts/deploy-gate.ts --removed "$work/removed.txt" --pages) || cannot "Cannot classify the removed pages."
if [ -n "$pages" ] && [ -n "${SSH_TARGET:-}" ]; then
  # The stream does not end by itself: awk leaves after the first table event, curl after 10 seconds at most.
  # The exit status is not used: curl is cut on purpose. A stream without a whole table event fails below.
  # shellcheck disable=SC2086
  ssh ${SSH_OPTS:--i $HOME/.ssh/id_rsa -o StrictHostKeyChecking=no -o ConnectTimeout=10 -o BatchMode=yes} "$SSH_TARGET" \
    "curl -sN --max-time 10 http://127.0.0.1:8090/routing-stream | awk '{print} /^event: table/{t=1} t && /^\r?\$/{exit}'" \
    > "$work/stream.txt" 2> "$work/ssh.err"
  # "Permanently added <ip>" would put the server's real address in a log.
  grep -v 'Permanently added' "$work/ssh.err" | head -c 400 >&2
  args+=(--stream "$work/stream.txt")
fi

bun scripts/deploy-gate.ts "${args[@]}"
code=$?
if [ "$code" = 2 ] && [ "$report" = 0 ]; then
  echo "To deploy anyway: Actions, Run workflow, skip_gate, only after checking by hand that no page is lost." >&2
fi
exit "$code"
