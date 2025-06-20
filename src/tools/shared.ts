// Shared tool implementations that can be used by both standard MCP and Cloudflare Workers
import { ApiClient } from "../services/api-client.js";
import type { ExampleItem, ExampleResource } from "../types/index.js";

export interface ToolResult {
  content: Array<{ type: string; text: string }>;
}

export class ToolImplementations {
  private apiClient: ApiClient;

  constructor(apiClient?: ApiClient) {
    this.apiClient = apiClient || new ApiClient();
  }

  async listResources(): Promise<ToolResult> {
    const resources = await this.apiClient.listResources();
    
    return {
      content: [
        {
          type: "text",
          text: `Found ${resources.length} resource(s):\n\n${resources
            .map(
              (resource) =>
                `• ${resource.name} (ID: ${resource.id})\n  Status: ${resource.status}\n  Description: ${resource.description || "No description"}\n  Created: ${resource.created_at}`,
            )
            .join("\n\n")}`,
        },
      ],
    };
  }

  async getResource(id: string): Promise<ToolResult> {
    const resource = await this.apiClient.getResource(id);
    
    return {
      content: [
        {
          type: "text",
          text: `Resource Details:
• Name: ${resource.name}
• ID: ${resource.id}
• Status: ${resource.status}
• Description: ${resource.description || "No description"}
• Created: ${resource.created_at}
• Updated: ${resource.updated_at}`,
        },
      ],
    };
  }

  async createResource(data: Omit<ExampleResource, "id" | "created_at" | "updated_at">): Promise<ToolResult> {
    const resource = await this.apiClient.createResource(data);
    
    return {
      content: [
        {
          type: "text",
          text: `Resource created successfully:
• Name: ${resource.name}
• ID: ${resource.id}
• Status: ${resource.status}
• Description: ${resource.description || "No description"}
• Created: ${resource.created_at}`,
        },
      ],
    };
  }

  async updateResource(id: string, data: Partial<ExampleResource>): Promise<ToolResult> {
    const resource = await this.apiClient.updateResource(id, data);
    
    return {
      content: [
        {
          type: "text",
          text: `Resource updated successfully:
• Name: ${resource.name}
• ID: ${resource.id}
• Status: ${resource.status}
• Description: ${resource.description || "No description"}
• Updated: ${resource.updated_at}`,
        },
      ],
    };
  }

  async deleteResource(id: string): Promise<ToolResult> {
    await this.apiClient.deleteResource(id);
    
    return {
      content: [
        {
          type: "text",
          text: `Resource with ID ${id} has been deleted successfully.`,
        },
      ],
    };
  }

  async listItems(resourceId: string): Promise<ToolResult> {
    const items = await this.apiClient.listItems(resourceId);
    
    if (items.length === 0) {
      return {
        content: [
          {
            type: "text",
            text: `No items found in resource ${resourceId}.`,
          },
        ],
      };
    }

    return {
      content: [
        {
          type: "text",
          text: `Found ${items.length} item(s) in resource ${resourceId}:\n\n${items
            .map(
              (item) =>
                `• ${item.title} (ID: ${item.id})\n  Content: ${item.content.substring(0, 100)}${item.content.length > 100 ? "..." : ""}\n  Tags: ${item.tags?.join(", ") || "None"}`,
            )
            .join("\n\n")}`,
        },
      ],
    };
  }

  async createItem(resourceId: string, data: Omit<ExampleItem, "id" | "resource_id">): Promise<ToolResult> {
    const item = await this.apiClient.createItem(resourceId, data);
    
    return {
      content: [
        {
          type: "text",
          text: `Item created successfully:
• Title: ${item.title}
• ID: ${item.id}
• Resource ID: ${item.resource_id}
• Content: ${item.content.substring(0, 200)}${item.content.length > 200 ? "..." : ""}
• Tags: ${item.tags?.join(", ") || "None"}`,
        },
      ],
    };
  }
}