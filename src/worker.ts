import { McpAgent } from "agents/mcp";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { config } from "./config/index.js";
import { ApiClient } from "./services/api-client.js";
import { ToolImplementations } from "./tools/shared.js";
import { formatError } from "./utils/api-helpers.js";

// Define our MCP agent with tools
export class FetchMCP extends McpAgent {
  server = new McpServer({
    name: config.name,
    version: config.version,
  });

  private toolImpl: ToolImplementations;

  constructor() {
    super();
    this.toolImpl = new ToolImplementations(new ApiClient());
  }

  async init() {
    // List resources tool
    this.server.tool(
      "list_resources",
      {},
      async () => {
        try {
          return await this.toolImpl.listResources();
        } catch (error) {
          return {
            content: [
              {
                type: "text",
                text: `Failed to list resources: ${formatError(error)}`,
              },
            ],
          };
        }
      }
    );

    // Get resource tool
    this.server.tool(
      "get_resource",
      { id: z.string().describe("The ID of the resource to retrieve") },
      async ({ id }) => {
        try {
          return await this.toolImpl.getResource(id);
        } catch (error) {
          return {
            content: [
              {
                type: "text",
                text: `Failed to get resource: ${formatError(error)}`,
              },
            ],
          };
        }
      }
    );

    // Create resource tool
    this.server.tool(
      "create_resource",
      {
        name: z.string().describe("The name of the resource"),
        description: z.string().optional().describe("Optional description of the resource"),
        status: z
          .enum(["active", "inactive", "pending"])
          .optional()
          .default("active")
          .describe("The status of the resource"),
      },
      async ({ name, description, status }) => {
        try {
          return await this.toolImpl.createResource({
            name,
            description,
            status: status || "active",
          });
        } catch (error) {
          return {
            content: [
              {
                type: "text",
                text: `Failed to create resource: ${formatError(error)}`,
              },
            ],
          };
        }
      }
    );

    // Update resource tool
    this.server.tool(
      "update_resource",
      {
        id: z.string().describe("The ID of the resource to update"),
        name: z.string().optional().describe("The name of the resource"),
        description: z.string().optional().describe("Description of the resource"),
        status: z
          .enum(["active", "inactive", "pending"])
          .optional()
          .describe("The status of the resource"),
      },
      async ({ id, ...updateData }) => {
        try {
          return await this.toolImpl.updateResource(id, updateData);
        } catch (error) {
          return {
            content: [
              {
                type: "text",
                text: `Failed to update resource: ${formatError(error)}`,
              },
            ],
          };
        }
      }
    );

    // Delete resource tool
    this.server.tool(
      "delete_resource",
      { id: z.string().describe("The ID of the resource to delete") },
      async ({ id }) => {
        try {
          return await this.toolImpl.deleteResource(id);
        } catch (error) {
          return {
            content: [
              {
                type: "text",
                text: `Failed to delete resource: ${formatError(error)}`,
              },
            ],
          };
        }
      }
    );

    // List items tool
    this.server.tool(
      "list_items",
      { resourceId: z.string().describe("The ID of the resource to list items for") },
      async ({ resourceId }) => {
        try {
          return await this.toolImpl.listItems(resourceId);
        } catch (error) {
          return {
            content: [
              {
                type: "text",
                text: `Failed to list items: ${formatError(error)}`,
              },
            ],
          };
        }
      }
    );

    // Create item tool
    this.server.tool(
      "create_item",
      {
        resourceId: z.string().describe("The ID of the resource to create the item in"),
        title: z.string().describe("The title of the item"),
        content: z.string().describe("The content of the item"),
        tags: z.array(z.string()).optional().describe("Optional tags for the item"),
      },
      async ({ resourceId, ...itemData }) => {
        try {
          return await this.toolImpl.createItem(resourceId, itemData);
        } catch (error) {
          return {
            content: [
              {
                type: "text",
                text: `Failed to create item: ${formatError(error)}`,
              },
            ],
          };
        }
      }
    );
  }
}

export interface Env {
  API_KEY: string;
  API_BASE_URL?: string;
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    // Set environment variables for the API client
    if (env.API_KEY) {
      process.env.API_KEY = env.API_KEY;
    }
    if (env.API_BASE_URL) {
      process.env.API_BASE_URL = env.API_BASE_URL;
    }

    const url = new URL(request.url);

    if (url.pathname === "/sse" || url.pathname === "/sse/message") {
      return FetchMCP.serveSSE("/sse").fetch(request, env, ctx);
    }

    if (url.pathname === "/mcp") {
      return FetchMCP.serve("/mcp").fetch(request, env, ctx);
    }

    return new Response("Not found", { status: 404 });
  },
};