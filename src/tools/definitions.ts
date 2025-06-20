import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import {
  createItemSchema,
  createResourceSchema,
  deleteResourceSchema,
  getResourceSchema,
  listItemsSchema,
  listResourcesSchema,
  updateResourceSchema,
} from "../utils/schemas.js";
import { valibotToJsonSchema } from "../utils/valibot-to-json-schema.js";

export const toolDefinitions: Tool[] = [
  // Resource tools
  {
    name: "list_resources",
    description: "List all resources in your account",
    inputSchema: valibotToJsonSchema(listResourcesSchema),
  },
  {
    name: "get_resource",
    description: "Get details of a specific resource",
    inputSchema: valibotToJsonSchema(getResourceSchema),
  },
  {
    name: "create_resource",
    description: "Create a new resource",
    inputSchema: valibotToJsonSchema(createResourceSchema),
  },
  {
    name: "update_resource",
    description: "Update an existing resource",
    inputSchema: valibotToJsonSchema(updateResourceSchema),
  },
  {
    name: "delete_resource",
    description: "Delete a resource",
    inputSchema: valibotToJsonSchema(deleteResourceSchema),
  },

  // Item tools
  {
    name: "list_items",
    description: "List all items in a resource",
    inputSchema: valibotToJsonSchema(listItemsSchema),
  },
  {
    name: "create_item",
    description: "Create a new item in a resource",
    inputSchema: valibotToJsonSchema(createItemSchema),
  },
];