#!/usr/bin/env bash
set -Eeuo pipefail

cd "$HOME/easyshop-automation/ansible"

export ANSIBLE_CONFIG="$PWD/ansible.cfg"
export ANSIBLE_NOCOLOR=1

echo "===== SHELL SAFETY ====="
echo "BASH_FAIL_FAST_ENABLED"

echo "===== ANSIBLE SYNTAX CHECK ====="
ansible-playbook playbooks/jenkins.yml --syntax-check

echo "===== INSTALL JAVA AND JENKINS ====="
ansible-playbook playbooks/jenkins.yml

echo "===== IDEMPOTENCY VERIFICATION ====="

log=$(mktemp)
trap 'rm -f "$log"' EXIT

if ! ansible-playbook playbooks/jenkins.yml > "$log" 2>&1; then
    cat "$log"
    exit 1
fi

cat "$log"

recap=$(grep -E '^localhost[[:space:]]*:' "$log" | tail -1)

echo "$recap" | grep -Eq 'changed=0([[:space:]]|$)'
echo "$recap" | grep -Eq 'failed=0([[:space:]]|$)'
echo "$recap" | grep -Eq 'unreachable=0([[:space:]]|$)'

echo "JENKINS_IDEMPOTENCY_PASS"

echo "===== VERIFY JAVA ====="

java -version 2>&1
java -version 2>&1 | grep -Eq 'version "21\.'

echo "JAVA_21_PASS"

echo "===== VERIFY JENKINS PACKAGE ====="

version=$(dpkg-query -W -f='${Version}' jenkins)

echo "Jenkins version: $version"
test "$version" = "2.580.3"

echo "JENKINS_VERSION_PASS"

echo "===== VERIFY SYSTEMD SERVICE ====="

systemctl is-active --quiet jenkins
systemctl is-enabled --quiet jenkins

test "$(systemctl show jenkins -p User --value)" = "jenkins"

echo "JENKINS_SERVICE_PASS"

echo "===== VERIFY NETWORK SECURITY ====="

listeners=$(sudo -n ss -H -ltn 'sport = :8080')

printf '%s\n' "$listeners"

test -n "$listeners"

printf '%s\n' "$listeners" |
    awk '
        $4 != "127.0.0.1:8080" && $4 != "[::ffff:127.0.0.1]:8080" { bad=1 }
        END { exit bad }
    '

echo "JENKINS_LOOPBACK_PASS"

echo "===== VERIFY HTTP ENDPOINT ====="

status=$(curl -sS -o /dev/null \
    -w '%{http_code}' \
    http://127.0.0.1:8080/login)

echo "HTTP status: $status"

case "$status" in
    200|403) ;;
    *) exit 1 ;;
esac

echo "JENKINS_HTTP_PASS"

echo "===== VERIFY INITIAL SETUP ====="

sudo -n test -s \
    /var/lib/jenkins/secrets/initialAdminPassword

echo "JENKINS_SETUP_PASSWORD_EXISTS"

echo "===== RESOURCE USAGE ====="

free -h
df -h /

echo "JENKINS_INSTALLATION_PASS"
