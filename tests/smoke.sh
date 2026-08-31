#!/usr/bin/env bash
set -euo pipefail

npm run db:migrate
npm run db:seed
npm test
npm run lint
npm run build
PLAYWRIGHT_HTML_OPEN=never npm run test:e2e
