# TYKERF's MCP server in a container, over stdio:
#
#   docker build -t tykerf-mcp .
#   docker run -i --rm -v "$PWD/my-site:/site" tykerf-mcp
#
# /site is the folder of the site or page to work on. Without -v, what is made there is lost with the container.
# For the editor, run TYKERF on your computer instead (README.md, "Quick start").
FROM node:22-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production PLAYWRIGHT_BROWSERS_PATH=/opt/browsers

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund \
  && npx playwright install --with-deps --only-shell chromium \
  && npm cache clean --force

COPY . .
RUN mkdir /site && chown node:node /site

USER node
VOLUME /site
ENTRYPOINT ["node_modules/.bin/tsx", "src/mcp/server.ts", "--lazy", "--dir", "/site"]
