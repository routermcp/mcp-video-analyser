export const config = {
  name: "fetch-mcp",
  version: "1.0.0",
  api: {
    apiKey: process.env.API_KEY || "",
    baseUrl: process.env.API_BASE_URL || "https://api.example.com",
  },
} as const;