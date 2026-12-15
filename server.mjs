import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

export function createApp() {
  const customers = new Map();
  const events = new Map();
  return createServer(async (req, res) => {
    function send(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    }
    if (req.method === 'GET' && req.url === '/health') return send(200, { status: 'ok' });
    if (req.method === 'GET' && req.url === '/customers') return send(200, { customers: [...customers.values()] });
    if (req.method !== 'POST' || req.url !== '/events') return send(404, { error: 'Route not found' });
    if (!req.headers['content-type']?.startsWith('application/json')) return send(415, { error: 'Use application/json' });
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > 65536) return send(413, { error: 'Event exceeds 64 KB' });
      }
      const input = JSON.parse(body);
      const { eventId, customerId, name, email } = input;
      if (![eventId, customerId, name, email].every(value => typeof value === 'string' && value.trim().length > 0 && value.length <= 200)) {
        return send(422, { error: 'eventId, customerId, name and email must be nonempty strings up to 200 characters' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return send(422, { error: 'Invalid email' });
      const customer = { id: customerId, name: name.trim(), email: email.toLowerCase() };
      const fingerprint = JSON.stringify(customer);
      const previous = events.get(eventId);
      if (previous) {
        if (previous !== fingerprint) return send(409, { error: 'Event ID already used with different data' });
        return send(200, { replayed: true, customer });
      }
      if (events.size >= 10000) return send(503, { error: 'Sandbox capacity reached. Restart to reset sample data.' });
      customers.set(customerId, customer);
      events.set(eventId, fingerprint);
      return send(201, { replayed: false, customer });
    } catch (error) {
      return send(400, { error: 'Invalid JSON event' });
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(Number(process.env.PORT || 3001), '127.0.0.1', () => console.log('Sandbox listening on http://127.0.0.1:' + (process.env.PORT || 3001)));
}
