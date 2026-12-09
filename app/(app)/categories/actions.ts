"use server";
import { revalidatePath } from "next/cache";
import { v4 as uuidv4 } from "uuid";
import type { SessionProfile } from "@/lib/auth/session";
import { authedAction } from "@/lib/auth/action";
import { categoryRepository } from "@/lib/categories/repository";
import { executeCategoryCommand } from "@/lib/categories/service";
import type { CategoryResult } from "@/lib/categories/schema";
import { catalogPermissions } from "@/lib/auth/permissions";
import { authDiagnostic } from "@/lib/auth/diagnostics";

async function categoryContext(profile: SessionProfile, operation: "create" | "update" | "delete") {
  const requestId = uuidv4();
  const permissions = catalogPermissions(profile);
  authDiagnostic("categories.authorization", {
    requestId, operation, userId: profile.id, role: profile.role, isActive: profile.is_active,
    canManage: permissions.canManage, canDelete: permissions.canDelete,
    allowed: operation === "delete" ? permissions.canDelete : permissions.canManage,
  });
  const repository = await categoryRepository((event) => {
    authDiagnostic("categories.database", { requestId, userId: profile.id, ...event });
  }, requestId);
  return repository;
}

export const createCategory = authedAction(async (profile, values: unknown): Promise<CategoryResult> => {
  const repository = await categoryContext(profile, "create");
  const result = await executeCategoryCommand(profile, repository, { type: "create", values });
  if (result.success) revalidatePath("/categories");
  return result;
});
export const updateCategory = authedAction(async (profile, id: unknown, values: unknown): Promise<CategoryResult> => {
  const repository = await categoryContext(profile, "update");
  const result = await executeCategoryCommand(profile, repository, { type: "update", id, values });
  if (result.success) { revalidatePath("/categories"); revalidatePath(`/categories/${id}/edit`); }
  return result;
});
export const deleteCategory = authedAction(async (profile, id: unknown): Promise<CategoryResult> => {
  const repository = await categoryContext(profile, "delete");
  const result = await executeCategoryCommand(profile, repository, { type: "delete", id });
  if (result.success) revalidatePath("/categories");
  return result;
});
