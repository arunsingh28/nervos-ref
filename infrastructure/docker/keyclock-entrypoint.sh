#!/bin/sh
set -e

# Configure SSL to NONE for master realm after boot
/opt/keycloak/bin/kc.sh start-dev &

KEYCLOAK_PID=$!

# Wait for Keycloak to start
echo "Waiting for Keycloak to start..."
until curl -s http://localhost:8080/ > /dev/null; do
  sleep 5
done

echo "Keycloak started, configuring realm..."

# Configure realm
/opt/keycloak/bin/kcadm.sh config credentials \
  --server http://localhost:8080 \
  --realm master \
  --user "$KEYCLOAK_ADMIN" \
  --password "$KEYCLOAK_ADMIN_PASSWORD"

# Disable SSL requirement
/opt/keycloak/bin/kcadm.sh update realms/master -s sslRequired=NONE

# Bring Keycloak back to foreground
wait $KEYCLOAK_PID
