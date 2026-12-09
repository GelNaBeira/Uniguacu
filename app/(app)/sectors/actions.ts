"use server";
import { authedAction } from "@/lib/auth/action";
import { mutateCatalog } from "@/lib/catalogs/mutations";
export const createSector = authedAction(async (profile, values: unknown) => mutateCatalog(profile, "sectors", { type: "create", values }));
export const updateSector = authedAction(async (profile, id: unknown, values: unknown) => mutateCatalog(profile, "sectors", { type: "update", id, values }));
export const deleteSector = authedAction(async (profile, id: unknown) => mutateCatalog(profile, "sectors", { type: "delete", id }));
