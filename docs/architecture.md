# Architecture

```text
React/Vite customer and admin UI
            │ JSON over HTTP
            ▼
Express API ── Zod validation ── demo admin token middleware
   │             │
   ├── intent extractor (DEMO_MODE or optional Groq)
   ├── conversation state machine
   ├── deterministic slot engine + technician matcher + pricing
   ├── booking and message approval services
   └── better-sqlite3 repositories/schema
```

The chat extractor only proposes customer intent. The server resolves service IDs, availability, technician eligibility, estimates, conflict prevention, and state transitions. An active pending request reserves its technician and time. Message approval is a separate operation from booking approval; mock send updates SQLite and activity logs only.

## Data

SQLite tables: `services`, `technicians`, `technician_skills`, `bookings`, `conversations`, `messages`, and `activity_logs`. Foreign keys are enabled. The database is created and seeded when the API starts. Seed records are idempotent and date-relative.

Appointments are stored as ISO dates and 24-hour local times for the Asia/Kolkata demo. The prototype admin token is demonstration access control, not production authentication.
