# API notes

Base URL: `http://localhost:5000/api`. JSON errors use `{ "error": { "message": "..." } }`. Admin routes require `x-demo-admin: <ADMIN_DEMO_TOKEN>`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API status and demo mode |
| POST | `/chat` | Public, rate limited | Update conversation, select slot, submit request |
| POST | `/slots/search` | Public | Search available slots |
| POST | `/dispatch/match` | Public | Ranked eligible technicians |
| GET | `/services` | Public | Active and inactive service catalogue |
| GET | `/technicians` | Public | Technician schedule and skill data |
| GET, POST | `/bookings` | Admin GET; public POST | Query or create booking |
| GET | `/bookings/:id` | Admin | Booking with messages and activity |
| PATCH | `/bookings/:id/approve`, `/reject`, `/complete` | Admin | Booking state transitions |
| POST | `/bookings/:id/cancel`, `/reschedule`, `/reschedule/approve` | Admin | Cancel or propose/approve a safe reschedule |
| GET | `/messages` | Admin | Drafts and delivery state |
| PATCH | `/messages/:id` | Admin | Edit a draft |
| POST | `/messages/:id/approve`, `/mock-send` | Admin | Separate approval and mock delivery |
| POST | `/messages/reminders` | Admin | Create upcoming appointment reminder drafts |
| GET | `/calendar`, `/dashboard/stats` | Admin | Calendar events and database-derived metrics |
| POST, PATCH | `/services`, `/services/:id` | Admin | Service catalogue management |
| POST, PATCH | `/technicians`, `/technicians/:id` | Admin | Technician management |

Chat actions use `action: "select_slot"` with `selectedSlot`, then `action: "submit_booking"`. A submitted request starts at `PENDING_APPROVAL`.
