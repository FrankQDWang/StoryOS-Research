#!/bin/sh
# Starts, stops, or reports the private StoryOS stack of author study 01.
# Usage: stack.sh up | down | status | env
# The stack is one disposable PostgreSQL container, one storyos-server and one storyos-worker of the frozen
# release package. It holds only synthetic users. The model key never enters this script: the session network
# layer adds it to requests for the model host, and the Worker gets a placeholder.
set -eu
study_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd -P)
repository_root=${STORYOS_REPO:-/home/user/StoryOS}
package="$repository_root/target/release-package"
run="$study_root/run"
container=storyos-study01-pg
port=${STUDY_PORT:-38100}
origin="http://127.0.0.1:$port"
users=${STUDY_USERS:-48}
. "$repository_root/scripts/lib/controlled-postgres.sh"

user_id() { printf '018f5d01-0000-7001-8000-%012d' "$1"; }

# One Worker settles one AgentRun at a time. The study drives several authors at the same time, so it starts some
# Worker processes: without them an author would wait for the Runs of other authors, which a single author never does.
start_workers() {
  database_url=$(postgres_runtime_url "$container")
  n=1
  while [ "$n" -le "${STUDY_WORKERS:-4}" ]; do
    if ! { [ -s "$run/worker$n.pid" ] && kill -0 "$(cat "$run/worker$n.pid")" 2>/dev/null; }; then
      STORYOS_DATABASE_URL="$database_url" STORYOS_ENV_FILE="$run/worker-empty.env" \
        STORYOS_MODEL_DESTINATION=volcengine_agent_plan STORYOS_EMBEDDING_DESTINATION=volcengine_agent_plan \
        STORYOS_AGENT_PLAN_API_KEY=proxy-injected STORYOS_LOG="${STUDY_LOG:-info}" \
        nohup "$package/storyos-worker" >"$run/worker$n.out" 2>"$run/worker$n.err" &
      echo $! >"$run/worker$n.pid"
    fi
    n=$((n + 1))
  done
}

up() {
  mkdir -p "$run"
  pgrep -x dockerd >/dev/null || { nohup dockerd >"$run/dockerd.log" 2>&1 & sleep 6; }
  if ! docker inspect "$container" >/dev/null 2>&1; then
    start_postgres "$container"
    STORYOS_STORAGE_ADMIN_URL="$(postgres_admin_url "$container")" "$package/storyos-storage" >"$run/storage.log"
    set_runtime_password "$container"
    i=1; sql="BEGIN;"
    while [ "$i" -le "$users" ]; do
      sql="$sql INSERT INTO storyos.users(user_id) VALUES ('$(user_id "$i")') ON CONFLICT (user_id) DO NOTHING;"
      i=$((i + 1))
    done
    printf '%s COMMIT;\n' "$sql" | docker exec -i "$container" psql -X -v ON_ERROR_STOP=1 -U postgres >/dev/null
  else
    docker start "$container" >/dev/null
  fi
  database_url=$(postgres_runtime_url "$container")
  # The model client ignores proxy settings, so a local forwarder carries its connections through the session proxy.
  grep -q ' ark.cn-beijing.volces.com$' /etc/hosts || echo '127.0.0.1 ark.cn-beijing.volces.com' >>/etc/hosts
  if ! { [ -s "$run/forwarder.pid" ] && kill -0 "$(cat "$run/forwarder.pid")" 2>/dev/null; }; then
    nohup python3 "$study_root/harness/model-forwarder.py" >"$run/forwarder.log" 2>&1 &
    echo $! >"$run/forwarder.pid"
  fi
  # One synthetic session handle for each synthetic user. The handles are random and stay in run/, which Git ignores.
  if [ ! -s "$run/sessions.json" ]; then
    python3 - "$users" >"$run/sessions.json" <<'PY'
import json, secrets, sys
print(json.dumps({secrets.token_hex(16): "018f5d01-0000-7001-8000-%012d" % i for i in range(1, int(sys.argv[1]) + 1)}))
PY
    chmod 600 "$run/sessions.json"
  fi
  [ -s "$run/challenge-secret" ] || { openssl rand -hex 32 >"$run/challenge-secret"; chmod 600 "$run/challenge-secret"; }
  trace_dir="$run/trace"
  rm -rf "$trace_dir"
  STORYOS_DATABASE_URL="$database_url" STORYOS_WORKER=0 \
    STORYOS_MODEL_DESTINATION=volcengine_agent_plan STORYOS_EMBEDDING_DESTINATION=volcengine_agent_plan \
    STORYOS_CHALLENGE_SECRET="$(cat "$run/challenge-secret")" \
    STORYOS_BOOTSTRAP_SESSIONS="$(cat "$run/sessions.json")" STORYOS_TEST_ALLOW_MULTIPLE_BOOTSTRAP_SESSIONS=1 \
    STORYOS_SKILLS_DIR="$package/skill-packages" STORYOS_AGENT_TRACE_DIR="$trace_dir" STORYOS_LOG="${STUDY_LOG:-info}" \
    nohup "$package/storyos-server" --bind "127.0.0.1:$port" --web-root "$package/web" \
    >"$run/server.out" 2>"$run/server.err" &
  echo $! >"$run/server.pid"
  # An explicit empty env file: the Worker otherwise looks for a .env beside the Git directory of its folder.
  : >"$run/worker-empty.env"
  start_workers
  sleep 2
  status
}

down() {
  for name in server worker worker1 worker2 worker3 worker4 worker5 worker6; do
    [ -s "$run/$name.pid" ] && kill "$(cat "$run/$name.pid")" 2>/dev/null || true
    rm -f "$run/$name.pid"
  done
  [ "${1:-}" = "--keep-db" ] && return 0
  [ -s "$run/forwarder.pid" ] && kill "$(cat "$run/forwarder.pid")" 2>/dev/null || true
  sed -i '/ ark.cn-beijing.volces.com$/d' /etc/hosts
  docker rm -fv "$container" >/dev/null 2>&1 || true
}

status() {
  for name in server worker1 worker2 worker3 worker4; do
    if [ -s "$run/$name.pid" ] && kill -0 "$(cat "$run/$name.pid")" 2>/dev/null; then
      echo "$name: running pid $(cat "$run/$name.pid")"
    else
      echo "$name: stopped"; tail -3 "$run/$name.err" 2>/dev/null || true
    fi
  done
  echo "origin: $origin"
  docker ps --filter "name=$container" --format 'postgres: {{.Status}}'
}

case "${1:-}" in
  up) up ;;
  down) shift; down "$@" ;;
  restart-app) down --keep-db; up ;;
  workers) start_workers; status ;;
  status) status ;;
  *) echo "usage: stack.sh up | down [--keep-db] | restart-app | status" >&2; exit 2 ;;
esac
