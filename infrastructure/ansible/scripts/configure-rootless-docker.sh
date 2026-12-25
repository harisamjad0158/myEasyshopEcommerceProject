#!/usr/bin/env bash
set -Eeuo pipefail

echo "===== INSTALL ROOTLESS REQUIREMENTS ====="

sudo -n apt-get update

sudo -n apt-get install -y \
    uidmap \
    dbus-user-session \
    slirp4netns \
    fuse-overlayfs \
    docker-ce-rootless-extras

echo "ROOTLESS_PACKAGES_PASS"

uid=$(id -u jenkins)
runtime="/run/user/$uid"
socket="$runtime/docker.sock"

echo "===== VERIFY SUBORDINATE ID MAPPINGS ====="

for file in /etc/subuid /etc/subgid
do
    if ! sudo -n awk -F: '
        $1 == "jenkins" && $3 >= 65536 { found=1 }
        END { exit !found }
    ' "$file"
    then
        echo "Missing Jenkins subordinate ID mapping: $file"
        exit 1
    fi
done

echo "SUBORDINATE_IDS_PASS"

echo "===== CONFIGURE PERSISTENT USER SERVICE ====="

sudo -n loginctl enable-linger jenkins

sudo -n systemctl start "user@$uid.service"

for i in $(seq 1 30)
do
    if test -S "$runtime/bus"; then
        break
    fi
    sleep 1
done

test -S "$runtime/bus"

as_jenkins() {
    sudo -n -H -u jenkins env \
        XDG_RUNTIME_DIR="$runtime" \
        DBUS_SESSION_BUS_ADDRESS="unix:path=$runtime/bus" \
        DOCKER_HOST="unix://$socket" \
        "$@"
}

echo "JENKINS_USER_SYSTEMD_PASS"

echo "===== INSTALL ROOTLESS DOCKER SERVICE ====="

if ! as_jenkins systemctl --user cat docker.service >/dev/null 2>&1
then
    as_jenkins env -u DOCKER_HOST \
        dockerd-rootless-setuptool.sh install --force
fi

as_jenkins systemctl --user enable --now docker.service

for i in $(seq 1 30)
do
    if as_jenkins docker info >/dev/null 2>&1; then
        break
    fi
    sleep 2
done

as_jenkins systemctl --user is-active docker.service

as_jenkins docker info \
    --format '{{json .SecurityOptions}}' |
    grep -q 'name=rootless'

echo "ROOTLESS_DOCKER_PASS"

echo "===== VERIFY SOCKET ISOLATION ====="

test "$(stat -c '%U' "$socket")" = "jenkins"

if sudo -n -H -u jenkins test -w /var/run/docker.sock
then
    echo "Unexpected root-owned socket access"
    exit 1
fi

if id -nG jenkins | tr ' ' '\n' | grep -qx docker
then
    echo "Unexpected Docker group membership"
    exit 1
fi

echo "ROOTFUL_SOCKET_RESTRICTED"

echo "===== TEST ROOTLESS CONTAINER EXECUTION ====="

as_jenkins docker run --rm hello-world

echo "ROOTLESS_CONTAINER_PASS"

echo "===== TEST ROOTLESS BUILD ====="

work=$(sudo -n -H -u jenkins mktemp -d)

cleanup() {
    as_jenkins docker image rm \
        easyshop-rootless-test:local >/dev/null 2>&1 || true
    sudo -n rm -rf -- "$work"
}

trap cleanup EXIT

printf 'FROM scratch\nCOPY proof.txt /proof.txt\n' |
    sudo -n -H -u jenkins tee "$work/Dockerfile" >/dev/null

printf 'EasyShop rootless build verification\n' |
    sudo -n -H -u jenkins tee "$work/proof.txt" >/dev/null

as_jenkins docker build \
    --tag easyshop-rootless-test:local \
    "$work"

as_jenkins docker image inspect \
    easyshop-rootless-test:local >/dev/null

echo "ROOTLESS_BUILD_PASS"

as_jenkins docker buildx version
as_jenkins docker compose version

echo "ROOTLESS_BUILD_TOOLS_PASS"

echo "===== VERIFY JENKINS AUTHORIZATION ====="

sudo -n python3 - <<'PY'
import xml.etree.ElementTree as ET

root = ET.parse("/var/lib/jenkins/config.xml").getroot()

assert root.findtext("useSecurity") == "true"

strategy = root.find("authorizationStrategy")

assert strategy is not None

assert strategy.get("class") == (
    "hudson.security.FullControlOnceLoggedInAuthorizationStrategy"
)

assert strategy.findtext("denyAnonymousReadAccess") == "true", (
    "Anonymous read access must be disabled"
)

print("JENKINS_AUTHORIZATION_CONFIG_PASS")
PY

status=$(curl --noproxy '*' -sS \
    -o /dev/null \
    -w '%{http_code}' \
    http://127.0.0.1:8080/api/json)

echo "Anonymous API HTTP status: $status"

case "$status" in
    401|403) ;;
    *) exit 1 ;;
esac

echo "JENKINS_ANONYMOUS_ACCESS_BLOCKED"

echo "===== CONFIGURE JENKINS DOCKER ENVIRONMENT ====="

sudo -n mkdir -p /etc/systemd/system/jenkins.service.d

config=$(mktemp)

printf '[Service]\nEnvironment="DOCKER_HOST=unix://%s"\nEnvironment="XDG_RUNTIME_DIR=%s"\n' \
    "$socket" "$runtime" > "$config"

destination=/etc/systemd/system/jenkins.service.d/20-rootless-docker.conf

if ! sudo -n cmp -s "$config" "$destination"
then
    sudo -n install -m 0644 "$config" "$destination"
    sudo -n systemctl daemon-reload
    sudo -n systemctl restart jenkins
fi

rm -f "$config"

echo "===== WAIT FOR JENKINS ====="

ready=false

for i in $(seq 1 60)
do
    status=$(curl --noproxy '*' -s \
        --max-time 3 \
        -o /dev/null \
        -w '%{http_code}' \
        http://127.0.0.1:8080/login || true)

    if systemctl is-active --quiet jenkins &&
        test "$status" = "200"
    then
        ready=true
        break
    fi

    sleep 3
done

test "$ready" = true

echo "JENKINS_RESTART_PASS"

echo "===== VERIFY LIVE JENKINS ENVIRONMENT ====="

pid=$(systemctl show jenkins -p MainPID --value)

sudo -n python3 - "$pid" "$socket" <<'PY'
import sys

pid, socket = sys.argv[1:]

with open(f"/proc/{pid}/environ", "rb") as f:
    env = f.read().split(b"\0")

expected = f"DOCKER_HOST=unix://{socket}".encode()

assert expected in env

print("JENKINS_DOCKER_ENVIRONMENT_PASS")
PY

echo "===== VERIFY LOOPBACK SECURITY ====="

sudo -n ss -H -ltn 'sport = :8080' |
    awk '
        $4 != "127.0.0.1:8080" &&
        $4 != "[::ffff:127.0.0.1]:8080" {
            bad=1
        }
        END {
            exit (NR == 0 || bad)
        }
    '

echo "JENKINS_LOOPBACK_PASS"

echo "===== VERIFY SERVICES ====="

systemctl is-active docker
systemctl is-active jenkins

as_jenkins systemctl --user is-enabled docker.service

test "$(loginctl show-user jenkins -p Linger --value)" = "yes"

echo "ROOTLESS_PERSISTENCE_PASS"

echo "===== ROOTLESS DOCKER INVENTORY ====="

as_jenkins docker info --format \
    'Driver={{.Driver}} Security={{json .SecurityOptions}}'

echo "===== RESOURCE USAGE ====="

free -h
df -h /

cleanup
trap - EXIT

echo "JENKINS_ROOTLESS_CONFIGURATION_PASS"
