/**
 * Collections that only server code may read or write.
 *
 * `/api/data` is the shared workspace's generic document endpoint. Server modules
 * use `src/lib/data/admin.ts`, which talks to PostgreSQL directly, so they are not
 * affected by this list. Calendar OAuth refresh tokens and OAuth state must never
 * be served to a browser or an ERP worker through the generic endpoint.
 */
export const SERVER_ONLY_COLLECTIONS: ReadonlySet<string> = new Set([
  'calendarConnections',
  'calendarOAuthStates',
]);

/** Collection ids sit at even positions of a document path: `col/doc/subcol/doc`. */
function namesServerOnlyCollection(path: unknown): boolean {
  if (typeof path !== 'string') return false;
  return path.split('/').some((segment, index) => index % 2 === 0 && SERVER_ONLY_COLLECTIONS.has(segment));
}

/** True when a `/api/data` request body reads, counts or writes a server-only collection. */
export function touchesServerOnlyCollection(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const request = body as { ref?: { path?: unknown }; operations?: unknown; reads?: unknown };
  const paths: unknown[] = [request.ref?.path];
  if (Array.isArray(request.operations)) for (const op of request.operations) paths.push((op as { path?: unknown })?.path);
  if (Array.isArray(request.reads)) for (const read of request.reads) paths.push((read as { path?: unknown })?.path);
  return paths.some(namesServerOnlyCollection);
}
