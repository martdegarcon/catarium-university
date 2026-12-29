#!/bin/sh
# Use a dedicated PGSERVICE profile and .pgpass, never credentials in arguments.
set -eu
umask 077
: "${PGSERVICE:?Set PostgreSQL service name}"
: "${BACKUP_DIR:?Set a private backup directory}"
dest="$BACKUP_DIR/catarium-$(date -u +%Y%m%dT%H%M%SZ)-$$.dump"
pg_dump -Fc --file="$dest.part"
pg_restore --list "$dest.part" >/dev/null
mv "$dest.part" "$dest"
printf '%s\n' "$dest"
