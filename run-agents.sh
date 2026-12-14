#!/usr/bin/env bash

set -euo pipefail

MODEL="${1:?Provide your Kimi model ID}"
BACKLOG="progress/backlog.json"
MAX_ROUNDS=50

mkdir -p reports/runs

for ((round=1; round<=MAX_ROUNDS; round++)); do

    echo "=============================="
    echo "Starting agent round $round"
    echo "=============================="

    # Stop when research and all game work are resolved.
    if jq -e '
        .researchComplete == true and
        (.games | length > 0) and
        all(.games[];
            .status == "done" or .status == "blocked"
        )
    ' "$BACKLOG" >/dev/null; then
        break
    fi

    opencode run \
        --model "$MODEL" \
        "Read AGENTS.md and progress/backlog.json.
        Resume the multi-agent workflow.
        Complete the next unfinished game or research phase.
        Delegate to the specialized subagents.
        Fix and retest failures.
        Persist all progress before ending this round." \
        2>&1 | tee "reports/runs/round-$round.log"

    sleep 5
done

echo "Final backlog summary:"

jq '{
    researchComplete,
    total: (.games | length),
    completed: ([.games[] |
        select(.status == "done")] | length),
    blocked: ([.games[] |
        select(.status == "blocked")] | length),
    remaining: ([.games[] |
        select(.status != "done" and
               .status != "blocked")] | length)
}' "$BACKLOG"

if jq -e '
    .researchComplete == true and
    (.games | length > 0) and
    all(.games[]; .status == "done")
' "$BACKLOG" >/dev/null; then

    npm run lint
    npm run typecheck
    npm run test:unit
    npm run test:e2e
    npm run build

    echo "All games completed and checks passed."
else
    echo "Project incomplete. Review the backlog."
    exit 1
fi
