import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createGuard } from "../lib/auth/guard.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const WRAPPERS = ["authedAction", "adminAction", "publicAction"] as const;
// Únicos arquivos autorizados a expor actions anônimas.
const PUBLIC_ALLOWLIST = new Set(["app/(auth)/actions.ts"]);

function sourceFiles(dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|js|jsx|mjs)$/.test(entry.name) ? [path] : [];
  });
}
const files = ["app", "lib", "components"].flatMap(sourceFiles).map((path) => ({
  path: relative(root, join(root, path)).split(sep).join("/"),
  source: readFileSync(join(root, path), "utf8"),
}));
// Diretiva de arquivo: primeira instrução, ignorando linhas vazias e comentários de linha.
const isServerFile = (source: string) => /^(?:\s*(?:\/\/[^\n]*)?\n)*\s*["']use server["']/.test(source);
const serverFiles = files.filter((file) => isServerFile(file.source));

test("Server Actions: varredura encontra os arquivos esperados (evita passar vazio)", () => {
  assert.ok(serverFiles.length >= 13, `apenas ${serverFiles.length} arquivos "use server" encontrados`);
});

test("Server Actions: \"use server\" só como diretiva de arquivo, nunca inline", () => {
  for (const { path, source } of files) {
    const occurrences = source.match(/["']use server["']/g)?.length ?? 0;
    const allowed = isServerFile(source) ? 1 : 0;
    assert.equal(occurrences, allowed, `${path}: "use server" inline não passa pela varredura do guard`);
  }
});

test("Server Actions: todo export passa por authedAction/adminAction/publicAction", () => {
  let exported = 0;
  for (const { path, source } of serverFiles) {
    for (const line of source.split(/\r?\n/).filter((text) => /^\s*export\b/.test(text))) {
      if (/^\s*export\s+(type|interface)\s/.test(line)) continue;
      const match = line.match(/^\s*export\s+const\s+(\w+)\s*=\s*(\w+)\(/);
      assert.ok(match, `${path}: export sem wrapper de autorização -> ${line.trim()}`);
      const [, name, wrapper] = match;
      assert.ok((WRAPPERS as readonly string[]).includes(wrapper), `${path}: ${name} usa ${wrapper}, esperado ${WRAPPERS.join("/")}`);
      if (wrapper === "publicAction") assert.ok(PUBLIC_ALLOWLIST.has(path), `${path}: ${name} é publicAction fora da allowlist`);
      exported++;
    }
  }
  assert.ok(exported >= 37, `apenas ${exported} actions exportadas encontradas`);
});

test("guard: resolve o perfil antes do corpo e repassa os argumentos", async () => {
  const calls: string[] = [];
  const guard = createGuard(async () => { calls.push("resolve"); return { id: "u1" }; });
  const action = guard(async (profile, a: number, b: string) => { calls.push("body"); return `${profile.id}:${a}:${b}`; });
  assert.equal(await action(7, "x"), "u1:7:x");
  assert.deepEqual(calls, ["resolve", "body"]);
});

test("guard: se a autenticação falha (redirect), o corpo não executa", async () => {
  let executed = false;
  const guard = createGuard(async (): Promise<{ id: string }> => { throw new Error("NEXT_REDIRECT"); });
  const action = guard(async () => { executed = true; return "ok"; });
  await assert.rejects(action(), /NEXT_REDIRECT/);
  assert.equal(executed, false);
});

test("guard: o perfil é resolvido a cada chamada e nunca vem dos argumentos", async () => {
  let resolutions = 0;
  const guard = createGuard(async () => ({ id: `real-${++resolutions}` }));
  const action = guard(async (profile, forged: unknown) => ({ profile, forged }));
  const result = await action({ id: "forjado" });
  assert.deepEqual(result, { profile: { id: "real-1" }, forged: { id: "forjado" } });
  await action(null);
  assert.equal(resolutions, 2);
});
