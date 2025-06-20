import { createItem } from "./create-item.js";
import { createResource } from "./create-resource.js";
import { deleteResource } from "./delete-resource.js";
import { getResource } from "./get-resource.js";
import { listItems } from "./list-items.js";
import { listResources } from "./list-resources.js";
import { updateResource } from "./update-resource.js";

export const handlers = {
  list_resources: listResources,
  get_resource: getResource,
  create_resource: createResource,
  update_resource: updateResource,
  delete_resource: deleteResource,
  list_items: listItems,
  create_item: createItem,
};