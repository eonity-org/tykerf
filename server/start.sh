#!/bin/sh
# Starts TYKERF's MCP server with no folder open: Claude opens one with open_folder.
exec node "$CLAUDE_PLUGIN_ROOT/server/index.js" --lazy
