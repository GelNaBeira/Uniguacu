"use server";
import { authedAction } from "@/lib/auth/action";
import { mutateCatalog } from "@/lib/catalogs/mutations";
export const createCollaborator = authedAction(async (profile, values: unknown) => mutateCatalog(profile, "collaborators", { type: "create", values }));
export const updateCollaborator = authedAction(async (profile, id: unknown, values: unknown) => mutateCatalog(profile, "collaborators", { type: "update", id, values }));
export const deleteCollaborator = authedAction(async (profile, id: unknown) => mutateCatalog(profile, "collaborators", { type: "delete", id }));
