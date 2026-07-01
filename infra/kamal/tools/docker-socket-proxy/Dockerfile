# Thin wrapper around the pinned upstream image. The ONLY change is the `service` LABEL
# Kamal uses to find/manage the container (third-party images don't carry it). Bumping the
# pin = change the tag on the FROM line below, then redeploy. Never use a floating tag.
FROM tecnativa/docker-socket-proxy:0.3.0
LABEL service=runsheet-docker-socket-proxy
