#!/usr/bin/env bash
# =============================================================================
# receive-deploy.sh — 香港服务器部署接收器（部署优化方案 A）
#
# 由 GitHub Actions 通过受限 SSH 密钥调用（/root/.ssh/authorized_keys 里
# command= 指向本脚本），也支持 root 手动调用。
#
# 子命令：
#   store  <app> <sha>  从 stdin 接收产物 tar.gz 存入 /opt/zmzai/incoming/
#   deploy <app> <sha>  解压 → 环境变量 → 依赖(按需重装) → 原子软链切换 →
#                       pm2 重启 → 健康检查（失败自动回滚上一版/旧目录）
#   envget <app>        输出该应用生产环境变量（供 GitHub runner 构建时使用）
#   status <app>        打印当前 release 与 pm2 状态
#
# 与旧 deploy-app.sh 的分工：旧脚本在服务器上拉码+全量构建（慢，废弃）；
# 本脚本只做"接收产物 + 秒级切换"，构建发生在 GitHub 托管 runner 上。
# =============================================================================
set -euo pipefail

ROOT="/opt/zmzai"
SCRIPTS="$ROOT/scripts"
INCOMING="$ROOT/incoming"
RELEASES="$ROOT/releases"
# 不放在旧 apps/<app> 下，避免 pnpm 向上发现旧版 pnpm-workspace.yaml。
DEPS="$ROOT/dependencies"
ENVS="$ROOT/envs"
LOCK="$ROOT/receive-deploy.lock"
KEEP=3                                   # 每个应用保留的 release 份数
RUNNER_HOME="/home/runner"
RUNNER_PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

# agent 专用运行时（与旧 deploy-app.sh 保持一致）
AGENT_NODE_BIN="/opt/zmzai/actions-agent/externals/node24/bin"
AGENT_PNPM_CJS="/home/runner/setup-pnpm/node_modules/.pnpm/pnpm@11.5.0/node_modules/pnpm/bin/pnpm.cjs"
AGENT_STORE="/home/runner/.pnpm-store"
AGENT_SWC_TGZ="/opt/zmzai/cache/next-swc-linux-x64-gnu-15.5.21.tgz"
AGENT_SWC_DIR="node_modules/.pnpm/@next+swc-linux-x64-gnu@15.5.21/node_modules/@next/swc-linux-x64-gnu"

log()  { echo "[$(date '+%F %T')] $*"; }
fatal(){ log "ERROR: $*"; exit 1; }

# 以 runner 用户执行（pm2 / pnpm 进程都归 runner 所有）
run_runner() {
  su -s /bin/bash runner -c "export HOME='$RUNNER_HOME' PATH='$RUNNER_PATH'; $1"
}

# 从 deploy-targets.sh 查应用配置，输出 "dir|port|domain"
lookup() {
  source "$SCRIPTS/deploy-targets.sh"
  for t in "${DEPLOY_TARGETS[@]}"; do
    IFS='|' read -r name dir port domain <<< "$t"
    [ "$name" = "$1" ] && { printf '%s|%s|%s\n' "$dir" "$port" "$domain"; return 0; }
  done
  return 1
}

# 探测无需登录的本地接口。首页可能跳转登录，健康接口不允许跳转。
health_check() { # $1=port $2=app
  local port="$1" app="$2" i code attempts=8 path=/api/health timeout=4 ready=0 required=1
  case "$app" in
    # Arena 预加载策略回测时可能短暂响应一次，需连续两次成功。
    arena) attempts=20; required=2 ;;
    # Blog 默认浅检查不连库，深检查的 MongoDB 服务器选择超时为 5 秒。
    blog) path='/api/health?deep=1'; timeout=7 ;;
  esac
  for ((i=0; i<attempts; i++)); do
    # curl 传输超时时也可能已收到 200 响应头，需同时检查退出码。
    code="$(curl -q -s --noproxy '*' -o /dev/null -w '%{http_code}' --max-time "$timeout" \
      "http://127.0.0.1:$port$path")" || code="curl($?)"
    if [ "$code" = 200 ]; then
      ready=$((ready+1))
      [ "$ready" -ge "$required" ] && return 0
    else
      ready=0
    fi
    if (( i+1 < attempts )); then sleep 3; fi
  done
  log "健康检查失败：$app :$port$path，尝试 $attempts 次，最后响应 $code，连续成功 $ready/$required"
  return 1
}

# 新依赖在独立的最终路径安装，保留 pnpm 生成的路径。仅在安装成功后发布给 release。
# 由部署锁串行调用，子 shell 的清理只作用于本次新建的目录。
install_dependencies() (
  local dir="$1" file
  shift
  mkdir "$dir"
  trap 'rm -rf -- "$dir"' EXIT
  for file in "$@"; do cp "$rel_dir/$file" "$dir/"; done
  chown -R runner:runner "$dir"
  if [ "$app" = agent ]; then
    run_runner "cd '$dir' && '$AGENT_NODE_BIN/node' '$AGENT_PNPM_CJS' install --frozen-lockfile --offline --store-dir='$AGENT_STORE'" || fatal "agent 依赖安装失败"
    if [ ! -f "$dir/$AGENT_SWC_DIR/next-swc.linux-x64-gnu.node" ]; then
      mkdir -p "$dir/$AGENT_SWC_DIR"
      tar -xzf "$AGENT_SWC_TGZ" --strip-components=1 -C "$dir/$AGENT_SWC_DIR"
    fi
  else
    run_runner "cd '$dir' && pnpm install --frozen-lockfile" || fatal "依赖安装失败"
  fi
  [ -f "$dir/node_modules/next/dist/bin/next" ] || fatal "依赖安装后缺少 Next 入口"
  touch "$dir/.ready"
  trap - EXIT
)

link_dependencies() {
  local file hash dir
  local files=(package.json pnpm-lock.yaml)
  for file in "${files[@]}"; do
    [ -s "$rel_dir/$file" ] || fatal "产物缺少 $file"
  done
  for file in pnpm-workspace.yaml .npmrc; do
    if [ -f "$rel_dir/$file" ]; then files+=("$file"); fi
  done
  # 从相对文件名和内容计算指纹，避免可选配置缺失时沿用旧配置。
  hash="$(cd "$rel_dir" && sha256sum "${files[@]}" | sha256sum | cut -d' ' -f1)"
  dir="$deps_root/$hash"
  if [ ! -d "$dir" ]; then
    log "安装依赖 $app@$hash"
    install_dependencies "$dir" "${files[@]}"
  else
    [ -f "$dir/.ready" ] && [ -f "$dir/node_modules/next/dist/bin/next" ] || fatal "依赖目录不完整：$dir"
    log "复用依赖 $app@$hash"
  fi
  ln -sT "$dir/node_modules" "$rel_dir/node_modules"
}

can_start() {
  [ -n "$1" ] && [ -d "$1/.next" ] && [ -f "$1/node_modules/next/dist/bin/next" ]
}

switch_current() {
  ln -sfn "$1" "$app_dir/.current.tmp" && mv -Tf "$app_dir/.current.tmp" "$app_dir/current"
}

pm2_remove() {
  run_runner "if pm2 describe $app >/dev/null 2>&1; then pm2 delete $app >/dev/null; fi"
}

# 新旧版本都用真实 release 路径作为 cwd，直接用 node 跑 Next。只持久化已就绪的进程。
start_and_check() {
  local dir="$1" node=node
  if [ "$app" = agent ]; then node="$AGENT_NODE_BIN/node"; fi
  if ! pm2_remove || ! run_runner "PORT=$port pm2 start '$node $dir/node_modules/next/dist/bin/next start -p $port' --name $app --cwd '$dir' >/dev/null"; then
    log "PM2 启动失败：$dir"
    return 1
  fi
  health_check "$port" "$app" || return 1
  if ! run_runner "pm2 save >/dev/null"; then
    log "PM2 保存失败：$dir"
    return 1
  fi
}

rollback() {
  if ! can_start "$prev"; then
    rm -f "$app_dir/current" || log "移除失败版本的 current 失败"
    pm2_remove || log "移除失败版本的 PM2 进程失败"
    log "无可用回滚目标，应用可能不可用！"
  elif switch_current "$prev" && start_and_check "$prev"; then
    log "已回滚并通过健康检查：$prev"
  else
    log "回滚失败，应用可能不可用：$prev"
  fi
}

# 保留本次和上一版本，避免目录 mtime 变化导致误删。只回收本应用无人引用的版本化依赖。
cleanup_releases() {
  local old dir link kept=1
  if [[ "$prev" == "$app_dir/"* ]]; then kept=$((kept+1)); fi
  while read -r old; do
    [[ "${old##*/}" =~ ^[0-9a-f]+-[0-9]+(-[[:alnum:]]+)?$ ]] || continue
    [ "$old" != "$rel_dir" ] && [ "$old" != "$prev" ] || continue
    if (( kept < KEEP )); then
      kept=$((kept+1))
    else
      rm -rf -- "$old" && log "清理旧 release: $old"
    fi
  done < <(ls -1dt "$app_dir"/[0-9a-f]*-* 2>/dev/null)

  for dir in "$deps_root"/*; do
    [[ "${dir##*/}" =~ ^[0-9a-f]{64}$ ]] && [ -f "$dir/.ready" ] || continue
    for link in "$app_dir"/*/node_modules; do
      [ "$link" -ef "$dir/node_modules" ] && continue 2
    done
    rm -rf -- "$dir" && log "清理未引用依赖: $dir"
  done
}

# ---------------------------------------------------------------------------
# 受限 SSH 调用时，客户端命令在 $SSH_ORIGINAL_COMMAND 里
if [ -n "${SSH_ORIGINAL_COMMAND:-}" ]; then
  # shellcheck disable=SC2086
  set -- $SSH_ORIGINAL_COMMAND
fi

cmd="${1:-}"; app="${2:-}"; sha="${3:-}"
[ -z "$cmd" ] && { echo "用法: receive-deploy.sh <store|deploy|envget|status> <app> [sha]"; exit 2; }
cfg="$(lookup "$app" 2>/dev/null || true)"
[ -z "$cfg" ] && fatal "未知应用: $app（检查 $SCRIPTS/deploy-targets.sh）"
IFS='|' read -r repo_dir port domain <<< "$cfg"
app_dir="$RELEASES/$app"

case "$cmd" in
  store)
    [ -z "$sha" ] && fatal "store 需要 <app> <sha>"
    mkdir -p "$INCOMING"
    tarball="$INCOMING/$app-$sha.tar.gz"
    cat > "$tarball.tmp"
    mv "$tarball.tmp" "$tarball"
    log "已接收 $app@$sha（$(stat -c%s "$tarball") bytes）"
    ;;

  envget)
    env_file="$ENVS/$app/.env.production"
    if [ -f "$env_file" ]; then
      cat "$env_file"
    fi
    ;;

  status)
    cur=none
    if [ -d "$app_dir/current" ]; then cur="$(readlink -f "$app_dir/current")"; fi
    echo "app=$app current=$cur"
    echo "releases:"
    ls -1dt "$app_dir"/[0-9a-f]*-*/ 2>/dev/null || echo "  (无)"
    echo "pm2:"
    run_runner "pm2 describe $app" 2>/dev/null | grep -E "status|restarts|uptime|exec cwd" | sed 's/^/  /' || echo "  (无 pm2 进程)"
    ;;

  deploy)
    [ -z "$sha" ] && fatal "deploy 需要 <app> <sha>"
    tarball="$INCOMING/$app-$sha.tar.gz"
    [ -f "$tarball" ] || fatal "缺少产物包: $tarball"

    exec 9>"$LOCK"
    flock -w 600 9 || fatal "等待其他部署超时（>10 分钟），退出"
    log "=== 开始部署 $app@$sha → https://$domain（:${port}）==="

    deps_root="$DEPS/$app"
    mkdir -p "$app_dir" "$deps_root" "$ENVS/$app"
    chown -R runner:runner "$ENVS/$app"

    # 必须在切换前确认目标。current 不存在时，readlink -f 仍可能返回 current 本身。
    prev=""
    if [ -L "$app_dir/current" ] && can_start "$app_dir/current"; then
      prev="$(readlink -f "$app_dir/current")"
    elif can_start "$ROOT/$repo_dir"; then
      prev="$ROOT/$repo_dir"
    fi

    # 1. 同一秒重试同一 SHA 也不能覆盖当前 release。
    rel_dir="$(mktemp -d "$app_dir/$sha-$(date +%s)-XXXXXX")"
    tar -xzf "$tarball" -C "$rel_dir"
    [ -d "$rel_dir/.next" ] || fatal "包内缺少 .next（$rel_dir）"
    chown -R runner:runner "$rel_dir"

    # 2. 环境变量：软链到 /opt/zmzai/envs 的权威副本（无 env 文件则跳过）
    for envf in "$ENVS/$app"/.env*; do
      if [ -e "$envf" ]; then
        ln -sfn "$envf" "$rel_dir/$(basename "$envf")"
      fi
    done

    # 3. 旧版 apps/<app>/node_modules 保持原样，新版按应用和依赖指纹隔离。
    link_dependencies

    # 4. 切换后显式接住 PM2 启动、探测和保存错误，避免 set -e 跳过回滚。
    switch_current "$rel_dir"
    log "current → $rel_dir"
    if ! start_and_check "$rel_dir"; then
      log "部署失败，开始回滚 $app@$sha"
      rollback
      exit 1
    fi
    log "健康检查通过（$app，端口 $port）"
    rm -f "$tarball"
    cleanup_releases
    log "=== 部署完成 $app@$sha → https://$domain ==="
    ;;

  *)
    echo "未知子命令: $cmd"
    exit 2
    ;;
esac
