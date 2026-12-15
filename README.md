# Customer Integration Sandbox

A runnable FDE demo that maps customer events to a normalized customer API. Replaying an event is idempotent. Reusing its ID for different content produces a conflict.

## Run

Install Node.js 22 or later. No packages or credentials are required.

```sh
npm start
# In a second terminal
npm run replay
npm test
```

The API listens on localhost port 3001. Set PORT to change it and SANDBOX_URL for the replay client.

## API

- GET /health returns readiness.
- POST /events accepts eventId, customerId, name and email.
- GET /customers lists normalized customers.
- New events return 201, identical replays return 200, conflicting event IDs return 409.
- Invalid fields return 422 and malformed JSON returns 400.

sample-events.json contains fictitious customers and a duplicate event. Run replay twice to demonstrate retries without duplicate customers.

## Design and limits

An in-memory map stores customers and event fingerprints. Validation and map updates happen synchronously after reading the request, so concurrent duplicates cannot create duplicate entries within one process. The 64 KB body limit and 10,000-event capacity bound memory use. Restarting clears state.

This local integration prototype has no authentication or durable storage. A production adapter needs an authenticated ingress, transactional event store, tenant isolation and retention rules. Real customer API mappings can be added at the normalization step.

Created for Sibi Chakkaravarthi's portfolio.
