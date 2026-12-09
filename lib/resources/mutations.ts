import "server-only";
import { revalidatePath } from "next/cache";
import type { SessionProfile } from "@/lib/auth/session";
import { resourceRepository } from "./repository";
import { executeResourceCommand, type ResourceCommand } from "./service";
import type { ResourceEntity } from "./schema";

export async function mutateResource(profile: SessionProfile, entity: ResourceEntity, command: ResourceCommand) {
  const result = await executeResourceCommand(entity, profile, await resourceRepository(entity), command);
  if (result.success) {
    revalidatePath(`/${entity}`);
    if (command.type === "update") revalidatePath(`/${entity}/${command.id}/edit`);
  }
  return result;
}