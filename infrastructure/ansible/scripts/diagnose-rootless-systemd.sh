#!/usr/bin/env bash

set -u

uid=$(id -u jenkins)
runtime="/run/user/$uid"

echo "===== JENKINS USER ====="

id jenkins
getent passwd jenkins

echo "===== SUBORDINATE IDS ====="

grep '^jenkins:' /etc/subuid /etc/subgid

echo "===== SYSTEMD LOGIND ====="

systemctl is-active systemd-logind
systemctl is-enabled systemd-logind

echo "===== LINGER STATUS ====="

sudo -n loginctl show-user jenkins \
    -p Linger -p State -p RuntimePath

echo "===== LINGER FILE ====="

sudo -n ls -l /var/lib/systemd/linger/jenkins

echo "===== USER RUNTIME SERVICE ====="

sudo -n systemctl status \
    "user-runtime-dir@$uid.service" \
    --no-pager -l

echo "===== SYSTEMD USER MANAGER ====="

sudo -n systemctl status \
    "user@$uid.service" \
    --no-pager -l

echo "===== USER MANAGER PROPERTIES ====="

sudo -n systemctl show "user@$uid.service" \
    -p ActiveState \
    -p SubState \
    -p Result \
    -p ExecMainStatus

echo "===== RUNTIME DIRECTORY ====="

sudo -n ls -ld "$runtime"

echo "===== RUNTIME SOCKETS ====="

sudo -n ls -la "$runtime"

echo "===== DBUS SOCKET ACCESS ====="

sudo -n -H -u jenkins test -S "$runtime/bus"

echo "Jenkins socket check exit code: $?"

echo "===== ROOT SOCKET ACCESS ====="

sudo -n test -S "$runtime/bus"

echo "Root socket check exit code: $?"

echo "===== USER SYSTEMD CONNECTIVITY ====="

sudo -n -H -u jenkins env \
    XDG_RUNTIME_DIR="$runtime" \
    DBUS_SESSION_BUS_ADDRESS="unix:path=$runtime/bus" \
    systemctl --user status --no-pager

echo "User systemd exit code: $?"

echo "===== USER SERVICE JOURNAL ====="

sudo -n journalctl \
    -u "user@$uid.service" \
    -u "user-runtime-dir@$uid.service" \
    -n 40 --no-pager

echo "===== APPARMOR STATUS ====="

sysctl kernel.apparmor_restrict_unprivileged_userns

echo "===== EXISTING JENKINS SERVICE ====="

systemctl is-active jenkins

echo "===== EXISTING DOCKER SERVICE ====="

systemctl is-active docker

echo "ROOTLESS_DIAGNOSTICS_COMPLETED"
