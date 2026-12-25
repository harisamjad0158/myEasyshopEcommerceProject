#!/usr/bin/env bash
# Starts two isolated test servers of an image, never the shop on port 3100:
#   3200 with a PayPal stand-in, 3201 without PayPal.
#   tests/e2e/support/start-isolated-stack.sh <image-tag> <container-prefix>
# Needs the containers easyshop-isolated-mongo and easyshop-fake-paypal on the
# network easyshop-isolated-test. The JWT secret is random for every start.
set -euo pipefail
export MSYS_NO_PATHCONV=1
TAG=$1; PREFIX=$2
CERTS=$(docker inspect easyshop-fake-paypal --format '{{range .Mounts}}{{if eq .Destination "/certs"}}{{.Source}}{{end}}{{end}}')
if [ ! -f "$CERTS/cert.pem" ]; then
  mkdir -p "$CERTS"
  # Throwaway certificate, only trusted by the test server on 3200.
  openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj "/CN=api-m.sandbox.paypal.com" \
    -addext "subjectAltName=DNS:api-m.sandbox.paypal.com" -keyout "$CERTS/key.pem" -out "$CERTS/cert.pem" 2>/dev/null
fi
docker start easyshop-isolated-mongo easyshop-fake-paypal >/dev/null
start() {
  local name=$1 port=$2; shift 2
  local secret; secret=$(node -e "process.stdout.write(require('crypto').randomBytes(48).toString('base64url'))")
  docker run -d --name "$name" --network easyshop-isolated-test -p "127.0.0.1:$port:3000" \
    --read-only --tmpfs /tmp:size=64m --tmpfs /app/.next/cache:size=256m,uid=1001,gid=1001,mode=0700 \
    --cap-drop ALL --security-opt no-new-privileges:true --memory 768m --cpus 1.5 \
    -e NODE_ENV=production -e PORT=3000 -e HOSTNAME=0.0.0.0 \
    -e "MONGODB_URI=mongodb://easyshop-isolated-mongo:27017/easyshop?directConnection=true" \
    -e JWT_SECRET="$secret" -e "NEXTAUTH_URL=http://127.0.0.1:$port" -e "APP_URL=http://127.0.0.1:$port" \
    -e INTERNAL_API_URL=http://127.0.0.1:3000/api -e "NEXT_PUBLIC_API_URL=http://127.0.0.1:$port/api" \
    "$@" "easyshop-azure:$TAG" >/dev/null
}
start "$PREFIX-paypal" 3200 -v "$CERTS/cert.pem:/certs/cert.pem:ro" -e NODE_EXTRA_CA_CERTS=/certs/cert.pem \
  -e PAYPAL_CLIENT_ID=fake-id -e PAYPAL_CLIENT_SECRET=fake-value
start "$PREFIX-plain" 3201
for port in 3200 3201; do
  for _ in $(seq 20); do curl -fs -m 3 -o /dev/null "http://127.0.0.1:$port/api/health" && break; sleep 1; done
  curl -s -m 5 "http://127.0.0.1:$port/api/payments/paypal/status"; echo
done
