import * as v from "valibot";

// Resource schemas
export const listResourcesSchema = v.optional(v.object({}));

export const getResourceSchema = v.object({
  id: v.pipe(v.string(), v.description("The ID of the resource to retrieve")),
});

export const createResourceSchema = v.object({
  name: v.pipe(v.string(), v.description("The name of the resource")),
  description: v.pipe(v.optional(v.string()), v.description("Optional description of the resource")),
  status: v.pipe(
    v.optional(v.union([v.literal("active"), v.literal("inactive"), v.literal("pending")]), "active"),
    v.description("The status of the resource"),
  ),
});

export const updateResourceSchema = v.object({
  id: v.pipe(v.string(), v.description("The ID of the resource to update")),
  name: v.pipe(v.optional(v.string()), v.description("The name of the resource")),
  description: v.pipe(v.optional(v.string()), v.description("Description of the resource")),
  status: v.pipe(
    v.optional(v.union([v.literal("active"), v.literal("inactive"), v.literal("pending")])),
    v.description("The status of the resource"),
  ),
});

export const deleteResourceSchema = v.object({
  id: v.pipe(v.string(), v.description("The ID of the resource to delete")),
});

// Item schemas
export const listItemsSchema = v.object({
  resourceId: v.pipe(v.string(), v.description("The ID of the resource to list items for")),
});

export const createItemSchema = v.object({
  resourceId: v.pipe(v.string(), v.description("The ID of the resource to create the item in")),
  title: v.pipe(v.string(), v.description("The title of the item")),
  content: v.pipe(v.string(), v.description("The content of the item")),
  tags: v.pipe(v.optional(v.array(v.string())), v.description("Optional tags for the item")),
});