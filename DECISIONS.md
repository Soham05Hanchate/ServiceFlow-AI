# Technical decisions

- Use npm workspaces so server and client remain independently runnable while sharing one root install.
- Use SQLite via `better-sqlite3`, with foreign keys, WAL mode, and database transactions for seed and booking transitions.
- Seed six services, five technicians, and fifteen sample bookings relative to the current date so the demo calendar remains useful when dates roll forward. `npm run seed` is idempotent.
- Keep scheduling, matching, pricing, and approval deterministic. Demo intent parsing requires no paid API; Groq can be enabled via environment variables.
- Use an explicit `x-demo-admin` token for admin routes in the prototype. The browser reads the local demo token from Vite configuration. This is demonstration access control, not production authentication.
- Outgoing communications are database-only mock sends. Confirmation status changes to `CONFIRMED` only after the confirmation draft is approved and mock-sent.
- Booking status distribution uses a small CSS bar rather than adding a charting package; the dashboard only needs this compact view.
- Pending booking requests reserve technician time immediately. Rejected and cancelled bookings release that time; reschedule proposals retain the original time until admin approval.
- Store appointments as local ISO dates and 24-hour wall-clock times for the Asia/Kolkata demonstration.
