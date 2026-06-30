# Thin wrapper around the pinned upstream Beszel HUB image. The ONLY change is the `service`
# LABEL Kamal uses to find/manage the container. Bumping the pin = change the FROM tag, then
# redeploy. The agent runs from the raw upstream image as a Kamal accessory (see deploy.yml).
FROM henrygd/beszel:0.18.7
LABEL service=runsheet-beszel
