import "server-only";
import { revalidatePath } from "next/cache";
import type { SessionProfile } from "@/lib/auth/session";
import { catalogRepository } from "./repository";
import { executeCatalogCommand, type CatalogCommand } from "./service";
import type { CatalogEntity } from "./schema";

export async function mutateCatalog(profile: SessionProfile, entity: CatalogEntity, command: CatalogCommand) {
  const result = await executeCatalogCommand(entity, profile, await catalogRepository(entity), command);
  if (result.success) {
    revalidatePath(`/${entity}`);
    if (command.type === "update") revalidatePath(`/${entity}/${command.id}/edit`);
  }
  return result;
}