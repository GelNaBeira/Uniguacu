"use server";
import { authedAction } from "@/lib/auth/action";
import { mutateCatalog } from "@/lib/catalogs/mutations";
export const createSupplier = authedAction(async (profile, values: unknown) => mutateCatalog(profile, "suppliers", { type: "create", values }));
export const updateSupplier = authedAction(async (profile, id: unknown, values: unknown) => mutateCatalog(profile, "suppliers", { type: "update", id, values }));
export const deleteSupplier = authedAction(async (profile, id: unknown) => mutateCatalog(profile, "suppliers", { type: "delete", id }));
