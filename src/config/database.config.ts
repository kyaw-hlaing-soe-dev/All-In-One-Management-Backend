function postgresUrl(value: string | undefined, variable: string) {
  const url = value?.trim();
  if (!url) return undefined;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`${variable} must be a valid PostgreSQL URL`);
  }

  if (
    !['postgres:', 'postgresql:'].includes(parsed.protocol) ||
    !parsed.hostname
  )
    throw new Error(`${variable} must be a valid PostgreSQL URL`);

  return url;
}

export function runtimeUrl() {
  const url = postgresUrl(process.env.DATABASE_URL, 'DATABASE_URL');
  if (!url) throw new Error('Set DATABASE_URL for PostgreSQL');
  return url;
}

export function migrationUrl() {
  const direct = postgresUrl(process.env.DIRECT_URL, 'DIRECT_URL');
  if (direct) return direct;
  const runtime = postgresUrl(process.env.DATABASE_URL, 'DATABASE_URL');
  if (
    runtime &&
    ['localhost', '127.0.0.1', '[::1]'].includes(new URL(runtime).hostname)
  )
    return runtime;
  // Validation and generation can run without deployment secrets.
  return undefined;
}
