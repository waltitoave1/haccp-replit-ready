
#!/usr/bin/env bash
set -euo pipefail

NODE_VER="v20.19.0"
NODE_DIR=".node"
if [ ! -d "$NODE_DIR" ]; then
  echo "[setup] Installing Node $NODE_VER locally..."
  curl -fsSL "https://nodejs.org/dist/${NODE_VER}/node-${NODE_VER}-linux-x64.tar.xz" -o node.tar.xz
  tar -xf node.tar.xz && rm -f node.tar.xz
  mv "node-${NODE_VER}-linux-x64" "$NODE_DIR"
fi
export PATH="$PWD/$NODE_DIR/bin:$PATH"
echo "[setup] Using node $(node -v) and npm $(npm -v)"

[ -d server/node_modules ] || (npm --prefix server ci || npm --prefix server install)
[ -d client/node_modules ] || (npm --prefix client ci || npm --prefix client install)

[ -f server/.env ] || { echo 'DATABASE_URL="file:./dev.db"' > server/.env; echo 'JWT_SECRET="super-secret-demo"' >> server/.env; }

( cd server && npx prisma generate && npx prisma db push && npx tsx prisma/seed.ts || true )

cleanup(){ pkill -f "tsx.*src/index.ts" 2>/dev/null || true; pkill -f "vite" 2>/dev/null || true; }
trap cleanup EXIT

( cd server && npx tsx watch src/index.ts ) &
( cd client && npm run dev )
