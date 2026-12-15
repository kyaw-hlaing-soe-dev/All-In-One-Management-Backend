export function runtimeUrl() {
  const url = process.env.DATABASE_URL;
  if (!url || !/^postgres(ql)?:\/\//.test(url))
    throw new Error('Set DATABASE_URL for PostgreSQL');
  return url;
}

export function migrationUrl() {
  const direct = process.env.DIRECT_URL;
  const runtime = process.env.DATABASE_URL;
  if (direct) return direct;
  if (
    runtime &&
    ['localhost', '127.0.0.1', '[::1]'].includes(new URL(runtime).hostname)
  )
    return runtime;
  // Validation and generation can run without deployment secrets.
  return undefined;
}
