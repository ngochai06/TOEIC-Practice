#!/bin/sh
set -eu

if [ "$(id -u)" -eq 0 ]; then
    # A mounted volume replaces the /data directory created in the image.
    chown -h node:node /data
    for file in /data/toeic.sqlite /data/toeic.sqlite-wal /data/toeic.sqlite-shm /data/toeic.sqlite-journal; do
        if [ -f "$file" ]; then
            chown -h node:node "$file"
        fi
    done
    exec setpriv --reuid=node --regid=node --init-groups -- "$@"
fi

exec "$@"
