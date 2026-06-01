const port = process.env.WORKER_HEALTH_PORT ?? "3001";

try {
  const response = await fetch(`http://127.0.0.1:${port}/health`);
  process.exit(response.ok ? 0 : 1);
} catch {
  process.exit(1);
}
