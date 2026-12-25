#!/usr/bin/env bash
set -Eeuo pipefail

echo "===== VERIFY REQUIRED PACKAGES ====="

for package in uidmap dbus-user-session slirp4netns \
    fuse-overlayfs docker-ce-rootless-extras
do
    test "$(dpkg-query -W -f='${Status}' "$package")" = \
        "install ok installed"
done

echo "ROOTLESS_PACKAGES_PASS"

echo "===== BACKUP SUBORDINATE ID CONFIGURATION ====="

backup=$(sudo -n mktemp -d /root/easyshop-subids.XXXXXX)

sudo -n cp -a /etc/subuid /etc/subgid "$backup/"

echo "Backup directory: $backup"
echo "SUBID_BACKUP_PASS"

echo "===== ALLOCATE NON-OVERLAPPING ID RANGES ====="

sudo -n python3 - <<'PY'
import os
import pwd
import grp
import subprocess

username = "jenkins"
uid = str(pwd.getpwnam(username).pw_uid)
size = 65536

def read_ranges(path):
    ranges = []

    with open(path) as f:
        for line in f:
            line = line.strip()

            if not line or line.startswith("#"):
                continue

            owner, start, count = line.split(":")
            start, count = int(start), int(count)

            assert start >= 0 and count > 0

            ranges.append((owner, start, count))

    return ranges

def configure(path, option, real_ids):
    ranges = read_ranges(path)

    existing = [
        (start, count)
        for owner, start, count in ranges
        if owner in (username, uid)
    ]

    for start, count in existing:
        if count >= size:
            print(f"{path}: existing mapping preserved")
            return

    occupied = [
        (start, start + count - 1)
        for _, start, count in ranges
    ]

    occupied.extend((i, i) for i in real_ids)

    start = 100000

    for low, high in sorted(occupied):
        if high < start:
            continue

        if low >= start + size:
            break

        start = high + 1

    end = start + size - 1

    assert end < 600100000, "No suitable range available"

    assert all(
        end < low or start > high
        for low, high in occupied
    ), "Overlapping range detected"

    subprocess.run(
        ["usermod", option, f"{start}-{end}", username],
        check=True
    )

    updated = read_ranges(path)

    assert any(
        owner in (username, uid)
        and base == start
        and count == size
        for owner, base, count in updated
    )

    print(f"{path}: {username}:{start}:{size}")

configure(
    "/etc/subuid",
    "--add-subuids",
    [p.pw_uid for p in pwd.getpwall()]
)

configure(
    "/etc/subgid",
    "--add-subgids",
    [g.gr_gid for g in grp.getgrall()]
)

print("SUBID_ALLOCATION_PASS")
PY

echo "===== VERIFY JENKINS MAPPINGS ====="

for file in /etc/subuid /etc/subgid
do
    sudo -n awk -F: '
        $1 == "jenkins" && $3 >= 65536 {
            print
            found=1
        }
        END { exit !found }
    ' "$file"
done

echo "SUBORDINATE_IDS_PASS"

echo "===== RESUME ROOTLESS DOCKER CONFIGURATION ====="

cd "$HOME/easyshop-automation/ansible/scripts"

bash -n resume-rootless-docker.sh
bash resume-rootless-docker.sh
