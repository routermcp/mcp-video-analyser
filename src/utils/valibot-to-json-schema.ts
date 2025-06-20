import type { BaseSchema } from "valibot";

export function valibotToJsonSchema(schema: BaseSchema<any, any, any>): Record<string, any> {
  // This is a simplified converter for basic valibot schemas
  // In a real implementation, you'd want to handle more schema types
  
  const schemaType = (schema as any).type;
  
  switch (schemaType) {
    case "object":
      const properties: Record<string, any> = {};
      const required: string[] = [];
      
      const entries = (schema as any).entries || {};
      
      for (const [key, value] of Object.entries(entries)) {
        properties[key] = valibotToJsonSchema(value as BaseSchema<any, any, any>);
        
        // Check if field is optional
        if ((value as any).type !== "optional") {
          required.push(key);
        }
      }
      
      return {
        type: "object",
        properties,
        ...(required.length > 0 && { required }),
      };
      
    case "string":
      return { 
        type: "string",
        ...((schema as any).pipe?.[0]?.description && { description: (schema as any).pipe[0].description }),
      };
      
    case "number":
      return { 
        type: "number",
        ...((schema as any).pipe?.[0]?.description && { description: (schema as any).pipe[0].description }),
      };
      
    case "boolean":
      return { 
        type: "boolean",
        ...((schema as any).pipe?.[0]?.description && { description: (schema as any).pipe[0].description }),
      };
      
    case "array":
      return {
        type: "array",
        items: valibotToJsonSchema((schema as any).item),
      };
      
    case "optional":
      const innerSchema = valibotToJsonSchema((schema as any).wrapped);
      return {
        ...innerSchema,
        // Remove from required array in parent
      };
      
    default:
      return { type: "string" }; // Fallback
  }
}