import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPublicEnv } from "@/lib/supabase/env";
import { authDiagnostic } from "./diagnostics";

export type SessionProfile = { id: string; name: string; email: string; role: "ADMIN" | "USER"; is_active: boolean; limited_access: unknown; photo_url: string | null };

// Memoizado por request: layout e página compartilham um único getUser() e uma única leitura de `usuarios`.
// Sem argumentos de propósito, para que a chave do cache seja sempre a mesma dentro da request.
const loadProfile = cache(async (): Promise<SessionProfile> => {
  if (!getPublicEnv()) redirect("/login?status=configuration");
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    authDiagnostic("session.identity_failed", { code: error?.code ?? null });
    redirect("/login");
  }
  const { data: profile, error: profileError } = await supabase.from("usuarios").select("id,name,email,role,is_active,limited_access,photo_url").eq("id", user.id).eq("is_active", true).maybeSingle();
  authDiagnostic("session.database_profile", {
    authUserId: user.id, profileId: profile?.id ?? null, role: profile?.role ?? null, isActive: profile?.is_active ?? null,
    code: profileError?.code ?? null, message: profileError?.message ?? null,
  });
  if (!profile || !["ADMIN", "USER"].includes(profile.role)) redirect("/login?status=access");
  return profile as SessionProfile;
});

export async function requireProfile(diagnosticRequestId?: string): Promise<SessionProfile> {
  const profile = await loadProfile();
  if (diagnosticRequestId) authDiagnostic("session.profile_resolved", { requestId: diagnosticRequestId, userId: profile.id, role: profile.role });
  return profile;
}

export async function requireAdmin(): Promise<SessionProfile> {
  const profile = await requireProfile();
  if (profile.role !== "ADMIN") redirect("/home");
  return profile;
}
