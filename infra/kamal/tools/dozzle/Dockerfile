# Thin wrapper around the pinned upstream image. Adds the `service` LABEL Kamal uses to
# find/manage the container, and bakes in the backstop `simple`-auth users file (Kamal's
# `files:` mount is accessory-only, so the main app can't mount it). Bumping the pin = change
# the FROM tag, then redeploy.
#
# config/users.yml is gitignored and MUST exist in the build context before building — create
# it from config/users.yml.example with a real bcrypt hash (see docs/internal-tools/deployment.md).
FROM amir20/dozzle:v10.6.2
LABEL service=runsheet-dozzle
COPY config/users.yml /data/users.yml
