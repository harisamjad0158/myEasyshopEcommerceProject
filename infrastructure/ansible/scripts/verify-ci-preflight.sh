#!/usr/bin/env bash
set -Eeuo pipefail

echo "===== JENKINS SERVICE ====="

systemctl is-active jenkins
systemctl is-enabled jenkins

test "$(systemctl show jenkins -p User --value)" = "jenkins"

echo "JENKINS_SERVICE_PASS"

echo "===== JENKINS VERSION ====="

dpkg-query -W jenkins
java -version 2>&1

echo "===== NETWORK SECURITY ====="

listeners=$(sudo -n ss -H -ltn 'sport = :8080')

printf '%s\n' "$listeners"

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

echo "===== HTTP VERIFICATION ====="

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

echo "===== SETUP CONFIGURATION ====="

sudo -n test -s /var/lib/jenkins/config.xml

sudo -n python3 - <<'PY'
import xml.etree.ElementTree as ET

root = ET.parse("/var/lib/jenkins/config.xml").getroot()

security = root.findtext("useSecurity")
realm = root.find("securityRealm")
strategy = root.find("authorizationStrategy")

assert security == "true", "Jenkins security disabled"
assert realm is not None, "Security realm missing"
assert strategy is not None, "Authorization strategy missing"

print("Security enabled:", security)
print("Security realm:", realm.get("class"))
print("Authorization strategy:", strategy.get("class"))
print("JENKINS_SECURITY_ENABLED")
PY

echo "===== CI TOOL INVENTORY ====="

for tool in docker az node npm git ansible trivy gitleaks
do
    if command -v "$tool" >/dev/null 2>&1
    then
        echo "$tool: INSTALLED"
    else
        echo "$tool: NOT_INSTALLED"
    fi
done

echo "===== JENKINS USER ====="

id jenkins

echo "===== INSTALLED PLUGINS ====="

sudo -n find /var/lib/jenkins/plugins \
    -maxdepth 1 -type f \
    \( -name '*.jpi' -o -name '*.hpi' \) |
    wc -l

echo "===== SERVER RESOURCES ====="

nproc
free -h
df -h /

echo "JENKINS_CI_PREFLIGHT_PASS"
