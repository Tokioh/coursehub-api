/**
 * Prueba de carga básica controlada para CourseHub API (Semana 15 · Sesión 30).
 *
 * Uso:
 *   BASE_URL=http://127.0.0.1:3000 TARGET_PATH=/v1/courses CONCURRENCY=5 DURATION_MS=10000 node scripts/load-test.mjs
 *
 * Seguridad:
 *   Solo permite ejecutar contra localhost/127.0.0.1 salvo que se indique explícitamente ALLOW_EXTERNAL=true
 *   en un entorno autorizado. Nunca mide contra servicios de terceros sin permiso.
 */

const baseUrl = (process.env.BASE_URL ?? 'http://127.0.0.1:3000').replace(
  /\/+$/,
  '',
);
const targetPath = process.env.TARGET_PATH ?? '/v1/courses';
const concurrency = Math.min(
  Math.max(Number(process.env.CONCURRENCY ?? 5) || 5, 1),
  50,
);
const durationMs = Math.min(
  Math.max(Number(process.env.DURATION_MS ?? 10_000) || 10_000, 1000),
  60_000,
);
const authToken = process.env.AUTH_TOKEN?.trim() || '';
const allowExternal = process.env.ALLOW_EXTERNAL === 'true';

const targetUrl = new URL(targetPath, baseUrl);
const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

if (!allowExternal && !localHosts.has(targetUrl.hostname)) {
  console.error(
    `[ABORTADO] Host "${targetUrl.hostname}" no es local. Define ALLOW_EXTERNAL=true únicamente en un entorno autorizado.`,
  );
  process.exit(1);
}

const headers = { Accept: 'application/json' };
if (authToken) {
  headers.Authorization = `Bearer ${authToken}`;
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  );
  return sorted[idx];
}

async function run() {
  const latencies = [];
  const statusCounts = new Map();
  let networkErrors = 0;

  const startWall = performance.now();
  const endWall = startWall + durationMs;

  async function worker() {
    while (performance.now() < endWall) {
      const reqStart = performance.now();
      try {
        const res = await fetch(targetUrl, { method: 'GET', headers });
        await res.arrayBuffer();
        const elapsed = performance.now() - reqStart;
        latencies.push(elapsed);
        const key = String(res.status);
        statusCounts.set(key, (statusCounts.get(key) ?? 0) + 1);
      } catch {
        networkErrors += 1;
      }
    }
  }

  console.log('=== CourseHub API · Prueba de Carga Básica ===');
  console.log(`Objetivo     : GET ${targetUrl.toString()}`);
  console.log(`Autenticada  : ${authToken ? 'Sí (Bearer JWT)' : 'No (pública)'}`);
  console.log(`Concurrencia : ${concurrency} trabajadores`);
  console.log(`Duración     : ${durationMs} ms`);
  console.log('Ejecutando...\n');

  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const totalElapsedSec = (performance.now() - startWall) / 1000;
  const totalRequests = latencies.length + networkErrors;
  const sorted = [...latencies].sort((a, b) => a - b);
  const avg =
    sorted.length > 0
      ? sorted.reduce((acc, v) => acc + v, 0) / sorted.length
      : 0;

  const statusSummary = Object.fromEntries(
    [...statusCounts.entries()].sort((a, b) => a[0].localeCompare(b[0])),
  );

  const report = {
    environment: process.env.NODE_ENV ?? 'local',
    target: targetUrl.toString(),
    authenticated: Boolean(authToken),
    concurrency,
    durationMs,
    elapsedSeconds: Number(totalElapsedSec.toFixed(2)),
    totalRequests,
    requestsPerSecond: Number((totalRequests / totalElapsedSec).toFixed(2)),
    statusCodes: statusSummary,
    networkErrors,
    latencyMs: {
      min: Number((sorted[0] ?? 0).toFixed(2)),
      avg: Number(avg.toFixed(2)),
      p50: Number(percentile(sorted, 50).toFixed(2)),
      p95: Number(percentile(sorted, 95).toFixed(2)),
      p99: Number(percentile(sorted, 99).toFixed(2)),
      max: Number((sorted[sorted.length - 1] ?? 0).toFixed(2)),
    },
  };

  console.log(JSON.stringify(report, null, 2));
}

await run();
