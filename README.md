# ServiceFlow AI
#LOGIN CREDENTIALS
ADMIN EMAIL: admin@gmail.com
PASSWORD: admin1234567

ServiceFlow AI is a full-stack booking and technician dispatch prototype for home-service businesses. Customers can request a service in natural language, see real SQLite-backed availability and price estimates, select a technician slot, and submit a request. An administrator separately approves the booking and its confirmation draft before a database-only mock send.

## Features

- Responsive React operations dashboard and customer booking page (`/book`).
- Express API with SQLite persistence and idempotent sample data.
- Slot conflict checks, technician eligibility and explainable weighted matching.
- English and deterministic Hinglish intent extraction in demo mode; optional Groq extraction.
- Booking lifecycle, proposed reschedules, cancellation, completion, message editing and approval.
- No external SMS, WhatsApp or email delivery. Mock send is recorded in the activity log.

## Run locally

Requirements: Node.js 20 or newer and npm.

```sh
cp .env.example .env
npm install
npm run seed --workspace server
npm run dev
```

Open the admin dashboard at `http://localhost:5173`. Customer booking is available at `http://localhost:5173/book`. The API health check is `http://localhost:5000/api/health`.

The database is created automatically at `server/database/serviceflow.db` by default. Override `DATABASE_PATH` to store it elsewhere. Seed data includes 17 sample requests (including a fully reserved AC period) and is relative to the current date; running the seed command again does not duplicate records.

## Configuration

`DEMO_MODE=true` enables the deterministic local intent extractor and needs no API key. To use Groq, set `DEMO_MODE=false`, `GROQ_API_KEY`, and a currently available `GROQ_MODEL`. The browser never receives the Groq credential. Configure `FRONTEND_URL`, `VITE_API_URL`, and the matching `ADMIN_DEMO_TOKEN` / `VITE_ADMIN_TOKEN` values for other local addresses.

Admin endpoints require the demo token header. The included token is for local demonstration only; deploy with real authentication before exposing admin operations publicly. Mock sends never contact a customer.

## Main API routes

- `POST /api/chat`, `POST /api/slots/search`, `POST /api/dispatch/match`
- `GET|POST /api/bookings`, `GET /api/bookings/:id`, booking approve/reject/cancel/complete/reschedule actions
- `GET /api/services`, `GET /api/technicians`, with admin create/update routes
- `GET /api/messages`, message edit/approve/mock-send, `POST /api/messages/reminders`
- `GET /api/calendar`, `GET /api/dashboard/stats`, `GET /api/health`

## Tests and build

```sh
npm test
npm run build
```

## Deployment notes

The frontend can be deployed to Vercel with `VITE_API_URL` set to the API origin plus `/api`. Deploy the server to a Node host with a persistent disk and set `DATABASE_PATH` to that disk. SQLite on ephemeral storage will lose its state after restart. Configure production CORS and replace the demo admin token with proper authentication before public use.

## Architecture and demo flow

The API validates and stores conversation fields, queries deterministic scheduling and matching services, then creates a pending reservation. Admin approval creates a confirmation draft. The message must be separately approved before mock send. Seed records are sample data; estimate ranges are not final quotes.
