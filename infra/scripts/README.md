# Scripts

Scripts are lower-level implementation details used by Taskfile and CI.

Operators should prefer `task infra:*` commands. Scripts may be called by CI or for debugging, but they are not the public command surface.
