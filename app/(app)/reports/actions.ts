"use server";
import { authedAction } from "@/lib/auth/action";
import { executeReport } from "@/lib/reports/service";
import { loadReport } from "@/lib/reports/queries";
import { renderReport } from "@/lib/reports/render";
import { enforceRateLimit } from "@/lib/security/server-rate-limit";

export const generateReport = authedAction(async (profile, input: unknown) => {
  const limit = await enforceRateLimit("reports");
  if (!limit.allowed) return { success: false as const, message: limit.message };
  return executeReport(profile, input, { load: loadReport, render: renderReport });
});
