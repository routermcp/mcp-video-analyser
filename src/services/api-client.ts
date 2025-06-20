import { config } from "../config/index.js";
import type { ApiResponse, ExampleItem, ExampleResource } from "../types/index.js";

export class ApiClient {
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    this.baseUrl = config.api.baseUrl;
    this.apiKey = config.api.apiKey;

    if (!this.apiKey) {
      throw new Error("API_KEY environment variable is required");
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async listResources(): Promise<ExampleResource[]> {
    const response = await this.request<ExampleResource[]>("/resources");
    return response.data;
  }

  async getResource(id: string): Promise<ExampleResource> {
    const response = await this.request<ExampleResource>(`/resources/${id}`);
    return response.data;
  }

  async createResource(data: Omit<ExampleResource, "id" | "created_at" | "updated_at">): Promise<ExampleResource> {
    const response = await this.request<ExampleResource>("/resources", {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.data;
  }

  async updateResource(id: string, data: Partial<ExampleResource>): Promise<ExampleResource> {
    const response = await this.request<ExampleResource>(`/resources/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    return response.data;
  }

  async deleteResource(id: string): Promise<void> {
    await this.request(`/resources/${id}`, {
      method: "DELETE",
    });
  }

  async listItems(resourceId: string): Promise<ExampleItem[]> {
    const response = await this.request<ExampleItem[]>(`/resources/${resourceId}/items`);
    return response.data;
  }

  async createItem(resourceId: string, data: Omit<ExampleItem, "id" | "resource_id">): Promise<ExampleItem> {
    const response = await this.request<ExampleItem>(`/resources/${resourceId}/items`, {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.data;
  }
}