export interface ExampleResource {
  id: string;
  name: string;
  description?: string;
  status: "active" | "inactive" | "pending";
  created_at: string;
  updated_at: string;
}

export interface ExampleItem {
  id: string;
  resource_id: string;
  title: string;
  content: string;
  tags?: string[];
  metadata?: Record<string, unknown>;
}

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  errors?: Array<{ code: string; message: string }>;
  pagination?: {
    page: number;
    per_page: number;
    total_pages: number;
    total_count: number;
  };
}