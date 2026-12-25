#!/usr/bin/env bash
set -Eeuo pipefail

client_id="${1:?Missing managed identity client ID}"
registry="${2:?Missing registry name}"
server="${3:?Missing registry server}"

test "$(id -un)" = "jenkins"

echo "JENKINS_EXECUTION_USER_PASS"

umask 077

work=$(mktemp -d)

export AZURE_CONFIG_DIR="$work/azure"
export DOCKER_CONFIG="$work/docker"
export AZURE_CORE_COLLECT_TELEMETRY=no

mkdir -p "$AZURE_CONFIG_DIR" "$DOCKER_CONFIG"

cleanup() {
    docker logout "$server" >/dev/null 2>&1 || true
    az account clear >/dev/null 2>&1 || true
    unset token
    rm -rf -- "$work"
}

trap cleanup EXIT

echo "===== MANAGED IDENTITY AUTHENTICATION ====="

az login \
    --identity \
    --client-id "$client_id" \
    --allow-no-subscriptions \
    --only-show-errors \
    --output none

echo "MANAGED_IDENTITY_LOGIN_PASS"

echo "===== VERIFY AZURE ACCOUNT ====="

az account show \
    --query '{environment:environmentName,identityType:user.type}' \
    --output json

echo "===== REQUEST TEMPORARY ACR TOKEN ====="

token=$(az acr login \
    --name "$registry" \
    --expose-token \
    --query accessToken \
    --output tsv \
    --only-show-errors)

test -n "$token"

echo "ACR_TOKEN_ACQUISITION_PASS"

echo "===== AUTHENTICATE DOCKER CLIENT ====="

printf '%s' "$token" |
    docker login "$server" \
        --username 00000000-0000-0000-0000-000000000000 \
        --password-stdin

unset token

echo "ACR_DOCKER_LOGIN_PASS"

echo "===== VERIFY EXISTING PRIVATE IMAGE ====="

image="$server/easyshop/app@sha256:e118f4f79971fc31bdb20733952e2f3fab09af069e2115e094d90860e9eab54f"

docker manifest inspect "$image" >/dev/null

echo "ACR_PRIVATE_MANIFEST_PASS"

echo "===== VERIFY DOCKER SOCKET RESTRICTION ====="

if test -w /var/run/docker.sock; then
    echo "Unexpected writable Docker socket"
    exit 1
fi

echo "DOCKER_SOCKET_RESTRICTED"

echo "===== REMOVE TEMPORARY CREDENTIALS ====="

cleanup
trap - EXIT

test ! -e "$work"

echo "TEMPORARY_CREDENTIAL_CLEANUP_PASS"

echo "JENKINS_ACR_AUTHENTICATION_PASS"
