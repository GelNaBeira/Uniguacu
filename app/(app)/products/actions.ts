"use server";
import { revalidatePath } from "next/cache";
import type { SessionProfile } from "@/lib/auth/session";
import { authedAction } from "@/lib/auth/action";
import { productPermissions } from "@/lib/auth/permissions";
import { productRepository } from "@/lib/products/repository";
import { executeProductCommand } from "@/lib/products/service";
import { attachProductPhoto, cleanupProductPhotos, validateProductPhoto } from "@/lib/products/images";
import { productError, type ProductResult } from "@/lib/products/schema";
import { stockEntrySchema } from "@/lib/products/stock";
import { createClient } from "@/lib/supabase/server";
import { removeProductPhoto } from "@/lib/products/remove-photo";
import { lendingError, type LendingResult } from "@/lib/lending/schema";

export const addStock = authedAction(async (profile, input: unknown): Promise<LendingResult> => {
  if (!productPermissions(profile).canManage) return { success: false, message: productError("42501"), uncertain: false };
  const parsed = stockEntrySchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "Confira os dados da entrada.", uncertain: false };
  const values = parsed.data;
  try {
    const client = await createClient();
    const { data, error } = await client.rpc("add_product_stock", { p_product_id: values.productId, p_quantity: values.quantity, p_date: values.date, p_note: values.note, p_request_id: values.requestId });
    if (error) return { success: false, ...lendingError(error.code) };
    if (typeof data !== "string") return { success: false, ...lendingError() };
    revalidatePath("/products"); revalidatePath("/home"); revalidatePath(`/products/${values.productId}/edit`);
    return { success: true, id: data };
  } catch { return { success: false, ...lendingError() }; }
});

async function saveProduct(profile: SessionProfile, values: unknown, photoForm: FormData, id?: unknown): Promise<ProductResult> {
  const permissions = productPermissions(profile);
  if (!permissions.canManage) return { success: false, message: productError("42501") };
  let photo: Awaited<ReturnType<typeof validateProductPhoto>>;
  try { photo = await validateProductPhoto(photoForm); }
  catch { return { success: false, message: "Não foi possível ler a foto selecionada." }; }
  if (photo.error) return { success: false, message: photo.error };
  const removePhoto = photoForm.get("remove_photo");
  if (removePhoto !== null && (id === undefined || typeof removePhoto !== "string" || !removePhoto || photo.file)) {
    return { success: false, message: "Solicitação de foto inválida. Remova a foto atual ou selecione uma substituta." };
  }
  const result = await executeProductCommand(profile, await productRepository(), id === undefined ? { type: "create", values } : { type: "update", id, values });
  if (!result.success) return result;
  let warning: string | undefined;
  if (photo.file) {
    try { warning = await attachProductPhoto(result.id, photo.file, permissions.canManage); }
    catch { warning = "Produto salvo, mas houve falha no envio da foto. Verifique a edição antes de tentar novamente; um arquivo pode precisar de limpeza."; }
  }
  if (typeof removePhoto === "string") {
    try { warning = await removeProductPhoto(await createClient(), result.id, removePhoto); }
    catch { warning = "Produto salvo, mas houve falha na remoção da foto. Atualize a página para conferir o resultado antes de tentar novamente."; }
  }
  revalidatePath("/products"); revalidatePath(`/products/${result.id}/edit`);
  return { ...result, warning };
}
export const createProduct = authedAction(async (profile, values: unknown, photo: FormData) => saveProduct(profile, values, photo));
export const updateProduct = authedAction(async (profile, id: unknown, values: unknown, photo: FormData) => saveProduct(profile, values, photo, id));
export const deleteProduct = authedAction(async (profile, id: unknown): Promise<ProductResult> => {
  const result = await executeProductCommand(profile, await productRepository(), { type: "delete", id });
  if (result.success) {
    try { result.warning = await cleanupProductPhotos(result.id); }
    catch { result.warning = "Produto excluído. A limpeza das fotos ficou pendente; informe a administração."; }
    revalidatePath("/products");
  }
  return result;
});
