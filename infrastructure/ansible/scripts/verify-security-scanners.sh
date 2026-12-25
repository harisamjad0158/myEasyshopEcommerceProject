#!/usr/bin/env bash
set -Eeuo pipefail

cd "$HOME/easyshop-automation/ansible"

export ANSIBLE_CONFIG="$PWD/ansible.cfg"
export ANSIBLE_NOCOLOR=1

echo "===== ANSIBLE SYNTAX ====="

ansible-playbook playbooks/security-scanners.yml --syntax-check

echo "SCANNER_SYNTAX_PASS"

echo "===== INSTALL SECURITY SCANNERS ====="

ansible-playbook playbooks/security-scanners.yml

echo "SCANNER_INSTALLATION_PASS"

echo "===== IDEMPOTENCY TEST ====="

log=$(mktemp)

trap 'rm -f "$log"' EXIT

if ! ansible-playbook playbooks/security-scanners.yml > "$log" 2>&1
then
    cat "$log"
    exit 1
fi

cat "$log"

recap=$(grep -E '^localhost[[:space:]]*:' "$log" | tail -1)

echo "$recap" | grep -Eq 'changed=0([[:space:]]|$)'
echo "$recap" | grep -Eq 'failed=0([[:space:]]|$)'
echo "$recap" | grep -Eq 'unreachable=0([[:space:]]|$)'

echo "SCANNER_IDEMPOTENCY_PASS"

echo "===== VERIFY JENKINS EXECUTION ====="

sudo -n -H -u jenkins /usr/local/bin/trivy --version

sudo -n -H -u jenkins /usr/local/bin/gitleaks version

echo "SCANNER_JENKINS_USER_PASS"

echo "===== FUNCTIONAL SECURITY TESTS ====="

sudo -n -H -u jenkins bash <<'TESTS'
set -Eeuo pipefail

umask 077

work=$(mktemp -d)

trap 'rm -rf -- "$work"' EXIT

mkdir -p "$work/clean" "$work/synthetic"

printf 'This is a harmless test file.\n' > "$work/clean/readme.txt"

echo "===== GITLEAKS CLEAN FILE TEST ====="

/usr/local/bin/gitleaks dir "$work/clean" \
    --no-banner \
    --redact \
    --exit-code 1

echo "GITLEAKS_CLEAN_TEST_PASS"

echo "===== GITLEAKS DETECTION TEST ====="

cat > "$work/test-rules.toml" <<'RULE'
title = "EasyShop synthetic regression test"

[[rules]]
id = "easyshop-synthetic-test"
description = "Synthetic non-production test credential"
regex = '''EASYSHOP_TEST_[A-Z0-9]{20}'''
RULE

printf 'EASYSHOP_TEST_1234567890ABCDEFGHIJ\n' \
    > "$work/synthetic/test.txt"

set +e

/usr/local/bin/gitleaks dir "$work/synthetic" \
    --config "$work/test-rules.toml" \
    --no-banner \
    --redact \
    --exit-code 42

code=$?

set -e

test "$code" -eq 42

echo "GITLEAKS_DETECTION_TEST_PASS"

echo "===== TRIVY FILESYSTEM TEST ====="

/usr/local/bin/trivy fs \
    --scanners secret \
    --skip-db-update \
    --exit-code 1 \
    --no-progress \
    "$work/clean"

echo "TRIVY_FILESYSTEM_TEST_PASS"

echo "===== DOWNLOAD VULNERABILITY DATABASE ====="

/usr/local/bin/trivy image \
    --download-db-only \
    --no-progress \
    --timeout 5m

test -s "$HOME/.cache/trivy/db/trivy.db"

echo "TRIVY_DATABASE_PASS"

echo "===== SCANNER VERSION AND DATABASE ====="

/usr/local/bin/trivy --version

/usr/local/bin/gitleaks version

echo "SCANNER_FUNCTIONAL_TESTS_PASS"
TESTS

echo "===== VERIFY JENKINS SERVICE ====="

systemctl is-active --quiet jenkins

echo "JENKINS_SERVICE_PASS"

echo "===== VERIFY DOCKER ACCESS RESTRICTION ====="

if id -nG jenkins | tr ' ' '\n' | grep -qx docker
then
    echo "Unexpected Jenkins Docker group membership"
    exit 1
fi

echo "DOCKER_ACCESS_RESTRICTED"

echo "===== INSTALLED BINARY CHECKSUMS ====="

sha256sum /usr/local/bin/trivy /usr/local/bin/gitleaks

echo "===== RESOURCE USAGE ====="

free -h
df -h /

echo "DEVSECOPS_SCANNERS_PASS"
