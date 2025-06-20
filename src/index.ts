#!/usr/bin/env bun
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { config } from "./config/index.js";
import { toolDefinitions } from "./tools/definitions.js";
import { handlers } from "./tools/handlers/index.js";

const server = new Server({
  name: config.name,
  version: config.version,
}, {
  capabilities: {
    tools: {},
  },
});

// Register tools
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: toolDefinitions,
}));

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  const handler = handlers[name as keyof typeof handlers];
  if (!handler) {
    throw new Error(`Tool ${name} not found`);
  }

  try {
    // Type assertion is safe here because the handler will validate with its own schema
    const result = await handler((args as any) || {});
    return result;
  } catch (error) {
    throw new Error(
      `Error executing ${name}: ${error instanceof Error ? error.message : "Unknown error"}`,
    );
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`${config.name} MCP server running`);
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});