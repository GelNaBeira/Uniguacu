"use server";
import { authedAction } from "@/lib/auth/action";
import { mutateCatalog } from "@/lib/catalogs/mutations";
export const createAcademic = authedAction(async (profile, values: unknown) => mutateCatalog(profile, "academics", { type: "create", values }));
export const updateAcademic = authedAction(async (profile, id: unknown, values: unknown) => mutateCatalog(profile, "academics", { type: "update", id, values }));
export const deleteAcademic = authedAction(async (profile, id: unknown) => mutateCatalog(profile, "academics", { type: "delete", id }));
