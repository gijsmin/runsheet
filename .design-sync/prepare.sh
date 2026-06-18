#!/usr/bin/env bash
# design-sync prepare step — regenerates everything the converter needs that
# isn't committed. Run from the repo root before package-build.mjs (this IS
# cfg.buildCmd). Idempotent.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

# 1. Emit @runsheet/ui .d.ts into the shim package (source-only pkg ships none;
#    the converter's export gate + prop extraction read these). Story-file type
#    errors are non-blocking — tsc still emits the component declarations.
( cd packages/ui && npx tsc -p tsconfig.json --declaration --emitDeclarationOnly \
    --noEmit false --rootDir src --outDir ../../.design-sync/ui-shim/d --skipLibCheck ) || true

# 2. Give the shim a node_modules so ts-morph resolves @types/react and the
#    libraries the emitted .d.ts import (react-day-picker, @base-ui/react, …).
ln -sfn ../../packages/ui/node_modules .design-sync/ui-shim/node_modules

# 3. Build the scoped reference Storybook (only the @runsheet/ui stories).
#    Build from cwd=apps/dashboard (where storybook's own deps + internals
#    resolve — building elsewhere breaks `storybook/internal/*` resolution).
#    Output is NESTED at .design-sync/ref/sb-reference on purpose: storybook
#    writes importPaths relative to the build cwd (`../../packages/ui/...`) AND
#    keys its runtime importFn map by them, so we must NOT rewrite them. Instead
#    the converter resolves story sources from dirname(storybookStatic) =
#    .design-sync/ref — two levels below the repo root, exactly where
#    `../../packages/ui/...` lands on packages/ui. (A reference at
#    .design-sync/sb-reference is only one level deep and would not resolve.)
mkdir -p .design-sync/ref
( cd apps/dashboard && npx storybook build -c ../../.design-sync/sb-config \
    -o ../../.design-sync/ref/sb-reference )

echo "design-sync prepare: done"
