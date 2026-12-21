#!/bin/sh
set -eu

[ -f /etc/default/apps-housekeep ] && . /etc/default/apps-housekeep

: "${TEXTFILE_DIR:=/var/lib/node-exporter-textfile}"
: "${QUEUE_RETENTION_DAYS:=30}"
: "${MESSAGE_RETENTION_DAYS:=180}"
: "${NOTIFICATION_RETENTION_DAYS:=180}"
: "${AUDIT_RETENTION_DAYS:=548}"
: "${ANALYTICS_RETENTION_DAYS:=760}"
: "${PRODUCT_RETENTION_DAYS:=730}"
: "${PENDING_SUBSCRIBER_RETENTION_DAYS:=7}"
: "${UNSUBSCRIBED_SUBSCRIBER_RETENTION_DAYS:=365}"

# Weekly housekeeping. Bounded on purpose: expired operational data, a week of
# images for rollback, what nothing references, and a capped journald.
#
# Retention is deliberately conservative: active product records stay, while
# transport copies, derived inbox rows, old closed submissions, stale
# newsletter records and the audit trail age out. Revisit this as a scheduled
# job inside a service if per-row anonymization or a second environment makes
# the shell script grow beyond simple age deletes (TD-22).

# One run at a time: a manual invocation must not interleave with the timer.
exec 9> /run/apps-housekeep.lock
flock -n 9 || {
	echo "housekeep: another run holds the lock"
	exit 0
}

POSTGRES_USER=$(podman exec postgres printenv POSTGRES_USER)
POSTGRES_DB=$(podman exec postgres printenv POSTGRES_DB)

echo "housekeep: expired delivery history, inbox rows, submissions and audit events"
# SENT/FAILED only: a PENDING or PROCESSING message is still owned by the
# worker. message_attempt rows cascade with their message.
#
# An inbox row is removed by intake in the same transaction that creates its
# delivery record, so any surviving queue row is unprocessed work: deleting it
# by age would silently drop a message the worker never took up. The EXISTS
# branch only cleans a row whose terminal delivery record survived (a defensive
# no-op today); `QueueIntakeStalled` alerts when intake stops consuming.
podman exec postgres psql -v ON_ERROR_STOP=1 \
	-U "$POSTGRES_USER" -d "$POSTGRES_DB" \
	-c "DELETE FROM messaging.message WHERE status IN ('SENT', 'FAILED') AND created_at < now() - interval '${MESSAGE_RETENTION_DAYS} days';" \
	-c "DELETE FROM queue.message q WHERE q.created_at < now() - interval '${QUEUE_RETENTION_DAYS} days' AND EXISTS (SELECT 1 FROM messaging.message m WHERE m.queue_id = q.id AND m.status IN ('SENT', 'FAILED'));" \
	-c "DELETE FROM studio.audit_event WHERE created_at < now() - interval '${AUDIT_RETENTION_DAYS} days';" \
	-c "DELETE FROM studio.notification WHERE created_at < now() - interval '${NOTIFICATION_RETENTION_DAYS} days';" \
	-c "DELETE FROM analytics.view_daily WHERE day < current_date - make_interval(days => ${ANALYTICS_RETENTION_DAYS});" \
	-c "DELETE FROM zelglihof.subscriber WHERE status = 'pending' AND requested_at < now() - interval '${PENDING_SUBSCRIBER_RETENTION_DAYS} days';" \
	-c "DELETE FROM zelglihof.subscriber WHERE status = 'unsubscribed' AND unsubscribed_at < now() - interval '${UNSUBSCRIBED_SUBSCRIBER_RETENTION_DAYS} days';" \
	-c "DELETE FROM zelglihof.inquiry WHERE status IN ('completed', 'cancelled') AND updated_at < now() - interval '${PRODUCT_RETENTION_DAYS} days';" \
	-c "DELETE FROM unclet.inquiry WHERE status IN ('completed', 'cancelled') AND updated_at < now() - interval '${PRODUCT_RETENTION_DAYS} days';" \
	-c "DELETE FROM zelglihof.product_reservation WHERE status IN ('completed', 'cancelled') AND updated_at < now() - interval '${PRODUCT_RETENTION_DAYS} days';" \
	-c "DELETE FROM jublawoma.donation_commitment c WHERE c.created_at < now() - interval '${PRODUCT_RETENTION_DAYS} days' AND NOT EXISTS (SELECT 1 FROM jublawoma.donation d WHERE d.id = c.donation_id AND d.ends_at > now());"

echo "housekeep: podman image gc (keep 7 days)"
podman image prune -af --filter "until=168h"
podman container prune -f
# Named volumes (prometheus history, grafana dashboards/users) are intentionally
# never pruned: they are not backed up and a stopped container would make them
# look unused (DR-09).

echo "housekeep: journald"
journalctl --vacuum-size=200M

# Success metric last: a failed stage above must not look like a good run.
if [ -n "${TEXTFILE_DIR:-}" ]; then
	mkdir -p "$TEXTFILE_DIR"
	echo "apps_housekeep_last_success_timestamp_seconds $(date +%s)" \
		> "$TEXTFILE_DIR/apps_housekeep.prom.tmp"
	mv -f "$TEXTFILE_DIR/apps_housekeep.prom.tmp" \
		"$TEXTFILE_DIR/apps_housekeep.prom"
fi

echo "housekeep: disk"
df -h /
podman system df
