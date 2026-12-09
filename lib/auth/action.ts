import "server-only";
import { requireAdmin, requireProfile } from "./session";
import { createGuard } from "./guard";

// Todo export de arquivo de Server Actions deve passar por um destes wrappers
// (verificado por tests/server-actions-guard.test.ts).
export const authedAction = createGuard(() => requireProfile());
export const adminAction = createGuard(requireAdmin);

// Marcador explícito para actions anônimas (login, recuperação e logout). Restrito a app/(auth)/actions.ts.
export function publicAction<A extends unknown[], R>(fn: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  return fn;
}
