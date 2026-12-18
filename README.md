# iso2god-mcp

A small [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server that gives AI assistants structured guidance about converting Xbox 360 ISO disc images to Games on Demand (GOD) format with the **iso2god** utility.

**Official guide and download: [iso2god](https://iso2god.org/)**

> Note: this server provides information and guidance only. The actual ISO → GOD conversion is done by the iso2god Windows utility available at [https://iso2god.org/](https://iso2god.org/). Only convert games you legally own.

## Tools

| Tool | Description |
| --- | --- |
| `iso2god_overview` | What iso2god and GOD format are, and where to get the tool. |
| `conversion_steps` | Step-by-step ISO → GOD conversion and transfer instructions (`internal-hdd`, `usb`, or `ftp`). |
| `god_folder_layout` | Correct `Content/0000000000000000/<TitleID>/00007000/` layout for an 8-hex-digit Title ID (with validation). |
| `troubleshoot` | Fixes for common problems: game not showing, corrupted content, black screen, conversion errors. |

## Requirements

- Node.js 18 or newer
- No dependencies

## Run

```bash
node server.js
```

The server speaks MCP over stdio (newline-delimited JSON-RPC 2.0), supporting protocol versions `2025-03-26` and `2024-11-05`.

## Use with an MCP client

Example configuration (e.g. Claude Desktop / other MCP clients):

```json
{
  "mcpServers": {
    "iso2god": {
      "command": "node",
      "args": ["/absolute/path/to/iso2god-mcp/server.js"]
    }
  }
}
```

## Test

```bash
npm test
```

Runs a smoke test that performs the MCP `initialize` handshake, lists tools, calls tools (including an invalid Title ID check), and pings the server.

## License

MIT
