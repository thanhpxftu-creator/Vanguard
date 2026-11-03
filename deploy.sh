#!/usr/bin/env bash
# Đẩy code lên EC2 qua SSH, cài Docker (nếu chưa có) và chạy production bằng docker compose.
# Dùng: ./deploy.sh            (đồng bộ code + build + start)
#       ./deploy.sh --logs     (chỉ xem log sau khi deploy)
set -euo pipefail

HOST="${HOST:-3.107.73.231}"
KEY="${KEY:-$(cd "$(dirname "$0")" && pwd)/thanh_be.pem}"
REMOTE_DIR="${REMOTE_DIR:-/opt/thanh_be}"
# Ubuntu: ubuntu | Amazon Linux: ec2-user (tự dò nếu không đặt SSH_USER)
SSH_USER="${SSH_USER:-}"

cd "$(dirname "$0")"

[[ -f "$KEY" ]] || { echo "Không thấy key: $KEY" >&2; exit 1; }
[[ -f .env ]] || { echo "Thiếu file .env (cp .env.example .env rồi điền giá trị production)" >&2; exit 1; }
chmod 600 "$KEY"

SSH_OPTS=(-i "$KEY" -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30)

if [[ -z "$SSH_USER" ]]; then
  for u in ubuntu ec2-user admin; do
    if ssh "${SSH_OPTS[@]}" -o BatchMode=yes -o ConnectTimeout=10 "$u@$HOST" true 2>/dev/null; then
      SSH_USER="$u"; break
    fi
  done
  [[ -n "$SSH_USER" ]] || { echo "Không SSH được vào $HOST (thử ubuntu/ec2-user/admin). Đặt SSH_USER=..." >&2; exit 1; }
fi
echo ">> SSH user: $SSH_USER@$HOST"

rssh() { ssh "${SSH_OPTS[@]}" "$SSH_USER@$HOST" "$@"; }

if [[ "${1:-}" == "--logs" ]]; then
  rssh "cd $REMOTE_DIR && sudo docker compose logs -f --tail=100"
  exit 0
fi

echo ">> Cài Docker + rsync nếu chưa có"
rssh 'bash -s' <<'EOF'
set -euo pipefail
. /etc/os-release
if ! command -v rsync >/dev/null; then
  if command -v apt-get >/dev/null; then sudo apt-get update -y && sudo apt-get install -y rsync
  else sudo dnf install -y rsync || sudo yum install -y rsync; fi
fi
if ! command -v docker >/dev/null; then
  if command -v apt-get >/dev/null; then
    curl -fsSL https://get.docker.com | sudo sh
  else
    sudo dnf install -y docker || sudo yum install -y docker
  fi
fi
sudo systemctl enable --now docker
# docker compose plugin (Amazon Linux không có sẵn)
if ! sudo docker compose version >/dev/null 2>&1; then
  sudo mkdir -p /usr/local/lib/docker/cli-plugins
  sudo curl -fsSL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-$(uname -m)" \
    -o /usr/local/lib/docker/cli-plugins/docker-compose
  sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
fi
# Swap 2G nếu máy ít RAM (build Next.js dễ bị OOM)
if [ "$(awk '/MemTotal/{print int($2/1024)}' /proc/meminfo)" -lt 3000 ] && ! swapon --show | grep -q .; then
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi
EOF

echo ">> Đồng bộ code lên $REMOTE_DIR"
rssh "sudo mkdir -p $REMOTE_DIR && sudo chown $SSH_USER: $REMOTE_DIR"
rsync -az --delete \
  -e "ssh ${SSH_OPTS[*]}" \
  --exclude '.git/' --exclude '.claude/' --exclude '*.pem' \
  --exclude 'node_modules/' --exclude '.next/' --exclude '__pycache__/' --exclude '*.pyc' \
  --exclude 'docs/' \
  ./ "$SSH_USER@$HOST:$REMOTE_DIR/"

echo ">> Build + start (docker compose up -d --build)"
rssh "cd $REMOTE_DIR && sudo docker compose up -d --build --remove-orphans && sudo docker image prune -f >/dev/null && sudo docker compose ps"

WEB_PORT="$(grep -E '^WEB_PORT=' .env | cut -d= -f2 || true)"
echo ">> Xong. Dashboard: http://$HOST:${WEB_PORT:-3001}  (nhớ mở port này trong Security Group)"
echo "   Xem log: ./deploy.sh --logs"
