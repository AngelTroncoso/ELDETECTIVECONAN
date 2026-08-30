/**
 * Rate limiting por IP usando una ventana de tiempo fija.
 *
 * ── IMPORTANTE PARA VERCEL ───────────────────────────────────────────────────
 * El store "memory" (default) usa un Map en la memoria del proceso Node.js.
 * En Vercel cada invocación de la función serverless puede correr en una
 * instancia completamente distinta (cold start o balanceo entre instancias),
 * por lo que el contador se reinicia silenciosamente: el límite NO es confiable
 * en ese entorno.
 *
 * Para tener un rate-limit real en Vercel, define RATE_LIMIT_STORE=kv y
 * configura las variables VERCEL_KV_REST_API_URL / VERCEL_KV_REST_API_TOKEN
 * (o usa Upstash Redis con UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
 * El adaptador KV está preparado abajo pero NO se activa hasta que se configure
 * esa variable — así no se rompe nada en el entorno actual.
 * ─────────────────────────────────────────────────────────────────────────────
 */

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const MAX = parseInt(process.env.RATE_LIMIT_MAX ?? "10", 10);
const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? "60000", 10);

// ── Adaptador "memory" (default) ─────────────────────────────────────────────
// WARNING: no confiable en Vercel serverless (ver nota de archivo).
const memoryStore = new Map<string, RateLimitEntry>();

function checkMemory(ip: string): RateLimitResult {
  const now = Date.now();
  const entry = memoryStore.get(ip);

  if (!entry || now > entry.resetAt) {
    const resetAt = now + WINDOW_MS;
    memoryStore.set(ip, { count: 1, resetAt });
    return { allowed: true, remaining: MAX - 1, resetAt };
  }

  if (entry.count >= MAX) {
    return { allowed: false, remaining: 0, resetAt: entry.resetAt };
  }

  entry.count += 1;
  return { allowed: true, remaining: MAX - entry.count, resetAt: entry.resetAt };
}

// ── Adaptador "kv" (Vercel KV / Upstash Redis) ───────────────────────────────
// PREPARADO pero NO activado. Para activar:
//   1. Agrega RATE_LIMIT_STORE=kv a las variables de entorno en Vercel.
//   2. Instala el SDK: npm install @vercel/kv   (o @upstash/redis)
//   3. Descomenta la implementación real de checkKV y reemplaza el stub.
//
// Stub intencional: lanza un error claro si alguien configura RATE_LIMIT_STORE=kv
// sin haber completado la integración, en vez de fallar silenciosamente.
async function checkKV(_ip: string): Promise<RateLimitResult> {
  throw new Error(
    "[rate-limit] RATE_LIMIT_STORE=kv está configurado pero el adaptador KV " +
    "aún no ha sido implementado. Consulta el comentario en src/lib/rate-limit.ts."
  );
}

// ── Punto de entrada principal ────────────────────────────────────────────────

const STORE = process.env.RATE_LIMIT_STORE ?? "memory";

export function checkRateLimit(ip: string): RateLimitResult {
  if (STORE === "kv") {
    // El adaptador KV es async; si se activa se necesita convertir esta función
    // a async también (y actualizar el caller en route.ts con await).
    // Por ahora lanzamos un error síncrono para que sea obvio durante el desarrollo.
    throw new Error(
      "[rate-limit] checkRateLimit: adaptador 'kv' requiere implementación async. " +
      "Ver checkKV() en src/lib/rate-limit.ts."
    );
  }
  return checkMemory(ip);
}

/**
 * Variante async preparada para cuando se implemente el adaptador KV.
 * No se usa en route.ts todavía; está aquí para facilitar la migración.
 */
export async function checkRateLimitAsync(ip: string): Promise<RateLimitResult> {
  if (STORE === "kv") {
    return checkKV(ip);
  }
  return checkMemory(ip);
}

/** Limpia entradas expiradas del store en memoria (sin efecto con store KV). */
export function pruneExpiredEntries(): void {
  if (STORE !== "memory") return;
  const now = Date.now();
  for (const [ip, entry] of memoryStore.entries()) {
    if (now > entry.resetAt) memoryStore.delete(ip);
  }
}
