// Fábrica pura (sem server-only) para ser testável com `node --test`.
// O perfil é resolvido ANTES do corpo da action e injetado como primeiro parâmetro:
// o cliente só controla os demais argumentos e nunca consegue fornecer o perfil.
export function createGuard<P>(resolve: () => Promise<P>) {
  return function guard<A extends unknown[], R>(fn: (profile: P, ...args: A) => Promise<R>): (...args: A) => Promise<R> {
    return async (...args: A) => fn(await resolve(), ...args);
  };
}
