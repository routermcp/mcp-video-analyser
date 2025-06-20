# Fetch MCP Server Starter Template

This is a starter template for building MCP (Model Context Protocol) servers. It provides a basic structure and example implementation that you can customize for your specific needs.

This template supports two deployment modes:
1. **Standard MCP Server** - Run locally with Bun/Node.js
2. **Cloudflare Workers** - Deploy as a serverless MCP server using the `agents/mcp` library

## Features

- TypeScript support with strict type checking
- Modular architecture with separate handlers for each tool
- Example API client implementation
- Valibot schema validation for standard MCP
- Zod schema validation for Cloudflare Workers
- Biome for linting and formatting
- Example tools for CRUD operations on resources and items
- Dual deployment support (local MCP server or Cloudflare Workers)

## Project Structure

```
fetch-mcp/
├── src/
│   ├── config/          # Configuration management
│   ├── services/        # External service clients (API, database, etc.)
│   ├── tools/          
│   │   ├── definitions.ts    # Tool definitions for MCP
│   │   └── handlers/         # Individual tool implementations
│   ├── types/           # TypeScript type definitions
│   ├── utils/           # Utility functions and helpers
│   └── index.ts         # Main server entry point
├── dist/                # Compiled JavaScript output
├── package.json
├── tsconfig.json
├── biome.json
├── mcp.json            # MCP configuration file
└── wrangler.jsonc      # Cloudflare Workers configuration
```

## Getting Started

### Prerequisites

- Node.js or Bun runtime
- npm, yarn, or bun package manager

### Installation

1. Clone this repository
2. Install dependencies:
   ```bash
   bun install
   # or
   npm install
   ```

3. Set up environment variables:
   ```bash
   export API_KEY="your-api-key-here"
   export API_BASE_URL="https://api.example.com"  # Optional, defaults to example URL
   ```

### Development

Run the development server:
```bash
bun run dev
# or
npm run dev
```

### Building

Build the TypeScript code:
```bash
bun run build
# or
npm run build
```

### Running the Server

After building:
```bash
bun run start
# or
npm run start
```

## Customization Guide

### 1. Update Configuration

Edit `src/config/index.ts` to add your configuration:
```typescript
export const config = {
  name: "your-mcp-server",
  version: "1.0.0",
  // Add your config here
} as const;
```

### 2. Define Your Types

Update `src/types/index.ts` with your domain types:
```typescript
export interface YourResource {
  // Your fields here
}
```

### 3. Create Your API Client

Modify `src/services/api-client.ts` to integrate with your API:
```typescript
export class ApiClient {
  // Your API methods here
}
```

### 4. Define Tool Schemas

Update `src/utils/schemas.ts` with your tool input schemas using Valibot:
```typescript
export const yourToolSchema = v.object({
  // Your schema definition
});
```

### 5. Create Tool Handlers

Add new handlers in `src/tools/handlers/`:
```typescript
export async function yourTool(args: v.InferOutput<typeof yourToolSchema>) {
  // Your implementation
}
```

### 6. Register Tools

Update `src/tools/definitions.ts` and `src/tools/handlers/index.ts` to register your tools.

## Available Scripts

- `bun run dev` - Run the development server
- `bun run build` - Build the TypeScript code
- `bun run start` - Run the built server
- `bun run lint` - Run linting
- `bun run format` - Format code
- `bun run check` - Run all checks
- `bun run check:fix` - Fix all auto-fixable issues

## Example Tools

The template includes example tools for managing resources and items:

- `list_resources` - List all resources
- `get_resource` - Get a specific resource by ID
- `create_resource` - Create a new resource
- `update_resource` - Update an existing resource
- `delete_resource` - Delete a resource
- `list_items` - List items in a resource
- `create_item` - Create a new item in a resource

## Contributing

Feel free to customize this template for your needs. If you create something useful, consider sharing it with the community!

## License

MIT