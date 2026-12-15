import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './server.mjs';
test('HTTP ingestion, duplicate replay, conflict and validation', async () => {
  const server = createApp();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const event = { eventId:'e1', customerId:'c1', name:'Example', email:'example@example.com' };
  const post = body => fetch(base+'/events', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  try {
    assert.equal((await post(event)).status,201);
    const duplicates = await Promise.all([post(event),post(event)]);
    assert.ok(duplicates.every(r=>r.status===200));
    assert.equal((await post({...event,name:'Changed'})).status,409);
    assert.equal((await post({...event,email:'bad'})).status,422);
    assert.equal((await post(null)).status,400);
    assert.equal((await (await fetch(base+'/customers')).json()).customers.length,1);
  } finally { await new Promise(resolve=>server.close(resolve)); }
});
