# Thin wrapper around the pinned upstream image. The ONLY change is the `service` LABEL
# Kamal uses to find/manage the container. Bumping the pin = change the FROM tag, then redeploy.
FROM louislam/uptime-kuma:2.4.0
LABEL service=runsheet-uptime-kuma
