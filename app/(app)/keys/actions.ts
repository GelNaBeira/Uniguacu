"use server";
import { authedAction } from "@/lib/auth/action";
import { mutateResource } from "@/lib/resources/mutations";
export const createKey = authedAction(async (profile, values: unknown) => mutateResource(profile, "keys", { type: "create", values }));
export const updateKey = authedAction(async (profile, id: unknown, values: unknown) => mutateResource(profile, "keys", { type: "update", id, values }));
export const deleteKey = authedAction(async (profile, id: unknown) => mutateResource(profile, "keys", { type: "delete", id }));
