/** Shared batch helpers (safe to use on the server and the client). */
export const batchLabel = (b: { number: number; name?: string | null }) =>
  b.name ? `${b.number} · ${b.name}` : `Batch ${b.number}`
