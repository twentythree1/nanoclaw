/**
 * The agent template the operator picked in THIS setup run.
 *
 * Like the provider pick (picked-provider.ts), the value is stashed in an
 * env var only so it survives setup's self re-execs (`sg docker` on Linux,
 * the fail()-retry) — both spawn a child with `{ ...process.env }`. It is
 * NOT an implicit contract with the creation scripts: the channel drivers
 * pass it to scripts/init-first-agent.ts as an explicit `--template` flag
 * via templateCliArgs(). The same env var doubles as the operator-facing
 * preset (`--template-path` / advanced screen; see setup-config.ts).
 */
const ENV_KEY = 'NANOCLAW_TEMPLATE_PATH';

export function setPickedTemplate(ref: string | undefined): void {
  const normalized = ref?.trim() || undefined;
  if (normalized) process.env[ENV_KEY] = normalized;
  else delete process.env[ENV_KEY];
}

export function getPickedTemplate(): string | undefined {
  return process.env[ENV_KEY]?.trim() || undefined;
}

/** `['--template', ref]` for the init-first-agent call, or `[]` when no pick. */
export function templateCliArgs(): string[] {
  const ref = getPickedTemplate();
  return ref ? ['--template', ref] : [];
}
