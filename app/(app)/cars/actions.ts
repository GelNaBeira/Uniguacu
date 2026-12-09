"use server";
import { authedAction } from "@/lib/auth/action";
import { mutateResource } from "@/lib/resources/mutations";
export const createCar = authedAction(async (profile, values: unknown) => mutateResource(profile, "cars", { type: "create", values }));
export const updateCar = authedAction(async (profile, id: unknown, values: unknown) => mutateResource(profile, "cars", { type: "update", id, values }));
export const deleteCar = authedAction(async (profile, id: unknown) => mutateResource(profile, "cars", { type: "delete", id }));
