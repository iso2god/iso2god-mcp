#!/usr/bin/env node
/**
 * iso2god-mcp — a small, zero-dependency Model Context Protocol (MCP) server.
 *
 * It gives AI assistants structured guidance about converting Xbox 360 ISO
 * images to Games on Demand (GOD) format with the iso2god utility.
 * Full guide and download: https://iso2god.org/
 *
 * Transport: stdio, newline-delimited JSON-RPC 2.0 (MCP standard).
 * Note: this server provides information/guidance only; the actual ISO
 * conversion is done by the iso2god Windows utility from iso2god.org.
 */
import readline from "node:readline";

const SERVER_INFO = { name: "iso2god-mcp", version: "1.0.0" };
const SUPPORTED_PROTOCOLS = ["2025-03-26", "2024-11-05"];
const SITE = "https://iso2god.org/";

const TOOLS = [
  {
    name: "iso2god_overview",
    description:
      "Explain what iso2god is, what GOD format is, and where to get the tool and full guide.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "conversion_steps",
    description:
      "Step-by-step instructions for converting an Xbox 360 ISO file to GOD format with iso2god and copying it to an RGH/JTAG console.",
    inputSchema: {
      type: "object",
      properties: {
        destination: {
          type: "string",
          enum: ["internal-hdd", "usb", "ftp"],
          description: "How the converted game will be transferred to the console (optional).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "god_folder_layout",
    description:
      "Show the correct GOD folder layout (Content/0000000000000000/<TitleID>/00007000/...) for a given 8-hex-digit Xbox 360 Title ID.",
    inputSchema: {
      type: "object",
      properties: {
        title_id: {
          type: "string",
          description: "8-character hexadecimal Title ID, e.g. 4D5307E6.",
        },
      },
      required: ["title_id"],
      additionalProperties: false,
    },
  },
  {
    name: "troubleshoot",
    description:
      "Troubleshooting advice for common iso2god / GOD problems: game not showing, corrupted content, black screen, conversion errors.",
    inputSchema: {
      type: "object",
      properties: {
        problem: {
          type: "string",
          enum: [
            "game-not-showing",
            "corrupted-content",
            "black-screen",
            "conversion-error",
            "other",
          ],
          description: "The problem category.",
        },
      },
      required: ["problem"],
      additionalProperties: false,
    },
  },
];

function textResult(text, isError = false) {
  return { content: [{ type: "text", text }], isError };
}

function callTool(name, args = {}) {
  switch (name) {
    case "iso2god_overview":
      return textResult(
        [
          "iso2god is a free Windows utility that converts Xbox 360 ISO disc images",
          "into Games on Demand (GOD) format, the container format the Xbox 360",
          "dashboard uses for installed games. GOD packages can be copied to an",
          "RGH/JTAG console's hard drive and launched directly from the dashboard",
          "or a homebrew launcher such as Aurora/Freestyle Dash, without the disc.",
          "",
          `Official guide and download: ${SITE}`,
          "",
          "Note: only convert games you legally own. This MCP server provides",
          "guidance only; the conversion itself runs in the iso2god utility.",
        ].join("\n")
      );

    case "conversion_steps": {
      const dest = args.destination || "internal-hdd";
      const transfer = {
        "internal-hdd":
          "Copy the output folder to the console's internal HDD under Content/0000000000000000/ (via USB stick formatted by the Xbox, or a FAT32 USB drive with a file manager such as XeXMenu/Aurora).",
        usb:
          "Copy the output folder to a FAT32 USB drive under Content/0000000000000000/, plug it into the console, and move it to the internal HDD with XeXMenu/Aurora's file manager (or run it from USB if your setup supports it).",
        ftp:
          "Connect to the console over FTP (Aurora/Freestyle Dash FTP server) and upload the output folder to Hdd1:/Content/0000000000000000/.",
      }[dest];
      return textResult(
        [
          "Converting an Xbox 360 ISO to GOD with iso2god:",
          "",
          `1. Download iso2god from ${SITE} and extract it (no installation needed).`,
          "2. Run iso2god, click \"Add ISO\", and select your Xbox 360 .iso file.",
          "3. Choose an output folder. Leave padding removal enabled to save space",
          "   unless a specific game is known to need full padding.",
          "4. Click \"Convert\". iso2god creates a folder named with the game's",
          "   Title ID containing a 00007000 subfolder with the GOD data files.",
          `5. Transfer: ${transfer}`,
          "6. Restart the dashboard (or rescan content in Aurora/Freestyle Dash);",
          "   the game should appear in your library and launch without a disc.",
          "",
          `Full illustrated guide: ${SITE}`,
        ].join("\n")
      );
    }

    case "god_folder_layout": {
      const raw = String(args.title_id || "").trim().toUpperCase();
      if (!/^[0-9A-F]{8}$/.test(raw)) {
        return textResult(
          `Invalid Title ID "${args.title_id}". A Title ID is exactly 8 hexadecimal characters, e.g. 4D5307E6.`,
          true
        );
      }
      return textResult(
        [
          `GOD folder layout for Title ID ${raw}:`,
          "",
          "Content/",
          "  0000000000000000/",
          `    ${raw}/`,
          "      00007000/",
          `        ${raw}00000000        <- GOD header file`,
          `        ${raw}00000000.data/  <- folder with Data0000, Data0001, ... parts`,
          "",
          "Copy the whole Title ID folder into Content/0000000000000000/ on the",
          "console drive. Do not rename the 00007000 folder or the data parts.",
          `More detail: ${SITE}`,
        ].join("\n")
      );
    }

    case "troubleshoot": {
      const advice = {
        "game-not-showing":
          "Check the folder path is exactly Content/0000000000000000/<TitleID>/00007000/ on the internal HDD, then rescan content in Aurora/Freestyle Dash or restart the console. A wrong Title ID folder name is the most common cause.",
        "corrupted-content":
          "The copy was likely interrupted or the source ISO is damaged. Re-convert from a clean ISO, re-copy the full Title ID folder, and make sure the USB drive is FAT32 and was safely ejected.",
        "black-screen":
          "Try converting again with padding removal disabled, make sure your dashboard/kernel is up to date, and check whether the game needs a title update or specific launch settings (e.g. in DashLaunch).",
        "conversion-error":
          "Confirm the source is a valid Xbox 360 ISO (not an XGD3 rip needing patching, and not a corrupted download), that the output drive has enough free space, and that the output path has no special characters.",
        other:
          `Describe the exact error message and step where it fails, and check the guide and FAQ at ${SITE}`,
      }[args.problem || "other"];
      return textResult(advice || `See the troubleshooting guide at ${SITE}`);
    }

    default:
      return textResult(`Unknown tool: ${name}`, true);
  }
}

function handle(msg) {
  const { id, method, params = {} } = msg;
  const isNotification = id === undefined || id === null;

  const reply = (result) => ({ jsonrpc: "2.0", id, result });
  const error = (code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

  switch (method) {
    case "initialize": {
      const requested = params.protocolVersion;
      return reply({
        protocolVersion: SUPPORTED_PROTOCOLS.includes(requested)
          ? requested
          : SUPPORTED_PROTOCOLS[0],
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
        instructions:
          `Guidance for converting Xbox 360 ISO files to GOD format with iso2god. Full guide: ${SITE}`,
      });
    }
    case "notifications/initialized":
    case "notifications/cancelled":
      return null;
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS });
    case "tools/call": {
      const { name, arguments: args } = params;
      if (!TOOLS.some((t) => t.name === name)) {
        return error(-32602, `Unknown tool: ${name}`);
      }
      return reply(callTool(name, args || {}));
    }
    default:
      return isNotification ? null : error(-32601, `Method not found: ${method}`);
  }
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    process.stdout.write(
      JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n"
    );
    return;
  }
  try {
    const out = handle(msg);
    if (out) process.stdout.write(JSON.stringify(out) + "\n");
  } catch (err) {
    if (msg.id !== undefined && msg.id !== null) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: msg.id,
          error: { code: -32603, message: String(err && err.message ? err.message : err) },
        }) + "\n"
      );
    }
  }
});
