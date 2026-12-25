#!/usr/bin/env bash
set -Eeuo pipefail

cd "$HOME/easyshop-automation/ansible"

export ANSIBLE_CONFIG="$PWD/ansible.cfg"
export ANSIBLE_NOCOLOR=1

echo "===== PLAYBOOK SYNTAX ====="
ansible-playbook playbooks/ci-tools.yml --syntax-check

echo "CI_SYNTAX_PASS"

echo "===== INSTALL CI TOOLS ====="
ansible-playbook playbooks/ci-tools.yml

echo "===== IDEMPOTENCY TEST ====="

log=$(mktemp)
trap 'rm -f "$log"' EXIT

if ! ansible-playbook playbooks/ci-tools.yml > "$log" 2>&1
then
    cat "$log"
    exit 1
fi

cat "$log"

recap=$(grep -E '^localhost[[:space:]]*:' "$log" | tail -1)

echo "$recap" | grep -Eq 'changed=0([[:space:]]|$)'
echo "$recap" | grep -Eq 'failed=0([[:space:]]|$)'
echo "$recap" | grep -Eq 'unreachable=0([[:space:]]|$)'

echo "CI_IDEMPOTENCY_PASS"

echo "===== DOCKER SERVICES ====="

systemctl is-active --quiet docker
systemctl is-enabled --quiet docker
systemctl is-active --quiet containerd

sudo -n docker version
sudo -n docker buildx version
sudo -n docker compose version

echo "DOCKER_SERVICE_PASS"

echo "===== DOCKER RUNTIME TEST ====="

sudo -n docker run --rm hello-world

echo "DOCKER_RUNTIME_PASS"

echo "===== AZURE CLI ====="

az version -o json

sudo -n -u jenkins az version -o json

echo "AZURE_CLI_PASS"

echo "===== JENKINS SECURITY ====="

systemctl is-active --quiet jenkins

listeners=$(sudo -n ss -H -ltn 'sport = :8080')

printf '%s\n' "$listeners" |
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

echo "===== DOCKER ACCESS CONTROL ====="

stat -c '%U:%G %a %n' /var/run/docker.sock

id jenkins

if id -nG jenkins | tr ' ' '\n' | grep -qx docker
then
    echo "Unexpected Jenkins Docker group membership"
    exit 1
fi

echo "DOCKER_ACCESS_RESTRICTED"

echo "===== PACKAGE VERSION INVENTORY ====="

dpkg-query -W \
    docker-ce \
    docker-ce-cli \
    containerd.io \
    docker-buildx-plugin \
    docker-compose-plugin \
    azure-cli

echo "===== RESOURCE USAGE ====="

free -h
df -h /

echo "CI_TOOLS_INSTALLATION_PASS"
