import { readFile } from 'node:fs/promises';
const base = process.env.SANDBOX_URL || 'http://127.0.0.1:3001';
const events = JSON.parse(await readFile(new URL('./sample-events.json', import.meta.url)));
for (const event of events) {
  const response = await fetch(new URL('/events', base), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(event),
    signal: AbortSignal.timeout(5000),
  });
  console.log(response.status, await response.json());
  if (!response.ok) process.exitCode = 1;
}
