#!/usr/bin/env bash
set -Eeuo pipefail

echo "===== JAVA VERSION ====="

java -version 2>&1
java -version 2>&1 | grep -Eq 'version "21\.'

echo "JAVA_21_PASS"

echo "===== JENKINS VERSION ====="

version=$(dpkg-query -W -f='${Version}' jenkins)

echo "Jenkins version: $version"
test "$version" = "2.580.3"

echo "JENKINS_VERSION_PASS"

echo "===== SYSTEMD SERVICE ====="

systemctl is-active --quiet jenkins
systemctl is-enabled --quiet jenkins

test "$(systemctl show jenkins -p User --value)" = "jenkins"

echo "JENKINS_SERVICE_PASS"

echo "===== NETWORK VALIDATION TESTS ====="

validate_listener() {
    awk '
        $4 != "127.0.0.1:8080" &&
        $4 != "[::ffff:127.0.0.1]:8080" {
            bad=1
        }
        END {
            exit (NR == 0 || bad)
        }
    '
}

printf '%s\n' \
    'LISTEN 0 50 127.0.0.1:8080 *:*' |
    validate_listener

printf '%s\n' \
    'LISTEN 0 50 [::ffff:127.0.0.1]:8080 *:*' |
    validate_listener

for address in \
    '0.0.0.0:8080' \
    '[::]:8080' \
    '10.30.1.4:8080' \
    '*:8080'
do
    if printf 'LISTEN 0 50 %s *:*\n' "$address" |
        validate_listener
    then
        echo "Unsafe listener accepted: $address"
        exit 1
    fi
done

if printf '' | validate_listener; then
    echo "Empty listener accepted"
    exit 1
fi

echo "NETWORK_VALIDATION_TESTS_PASS"

echo "===== VERIFY LIVE JENKINS LISTENER ====="

listeners=$(sudo -n ss -H -ltn 'sport = :8080')

printf '%s\n' "$listeners"

test -n "$listeners"

printf '%s\n' "$listeners" | validate_listener

echo "JENKINS_LOOPBACK_PASS"

echo "===== VERIFY HTTP ENDPOINT ====="

status=$(curl --noproxy '*' -sS \
    --max-time 15 \
    -o /dev/null \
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
