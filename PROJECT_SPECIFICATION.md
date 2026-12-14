# ServiceFlow AI
## AI Booking & Intelligent Dispatch Assistant
**Project Specification | Project A14 – Number 14**

**Development target:** 72 hours  
**Project type:** Full-stack AI application  
**Primary objective:** Build an AI-powered booking and technician dispatch platform for service-based businesses.

---

# 1. Project Overview

## 1.1 Problem Statement

Service businesses frequently lose potential customers because of missed calls, delayed responses and inefficient appointment scheduling.

Even when technicians and appointment slots are available, businesses may fail to convert customer enquiries into confirmed bookings.

ServiceFlow AI addresses this problem through an AI-powered booking assistant that:

- Understands customer requests using natural language.
- Extracts service, location and preferred appointment time.
- Checks available slots from a sample calendar.
- Recommends suitable appointment times.
- Matches technicians using an explainable scoring algorithm.
- Generates booking confirmations and reminder messages.
- Keeps all booking confirmations and outgoing messages subject to human approval.

## 1.2 Product Vision

Build a lightweight SaaS-style service management platform that combines conversational AI, intelligent scheduling, technician allocation and human-in-the-loop automation.

The product should feel like an actual business operations tool rather than a basic chatbot.

## 1.3 Target Users

**Customers**
- Want to book home services quickly.
- Prefer conversational booking over phone calls.
- Need transparent appointment availability and price estimates.

**Business administrators**
- Manage bookings and service requests.
- Approve or reject booking requests.
- Review technician recommendations.
- Manage technicians and schedules.
- Approve customer communications.

**Technicians**
- Have assigned services and working areas.
- Have individual availability.
- Receive jobs based on skills, location and workload.

---

# 2. Technology Stack

Use the following stack consistently.

| Layer | Technology |
|---|---|
| Frontend | React.js + Vite |
| Styling | CSS / Tailwind CSS |
| Routing | React Router |
| Backend | Node.js + Express.js |
| Database | SQLite |
| Database access | better-sqlite3 |
| AI provider | Groq API |
| LLM | Available Llama model through Groq |
| Validation | Zod |
| Calendar | FullCalendar |
| Icons | Lucide React |
| Charts | Recharts |
| Deployment | Vercel (frontend), Render (backend) |

Avoid unnecessary dependencies and external services.

The application must remain usable in DEMO_MODE without an API key.

---

# 3. Application Architecture

Use a modular client-server architecture.

## 3.1 High-level architecture

Customer Interface
→ Chat API
→ AI Conversation Engine
→ Structured Request Extraction
→ Validation Layer
→ Booking Orchestrator

The Booking Orchestrator communicates with:

1. Slot Availability Engine
2. Technician Matching Engine
3. Pricing Engine
4. Booking Management Service
5. Message Draft Generator

All business data is persisted in SQLite.

The administrator accesses a separate dashboard to review and approve booking requests.

## 3.2 Important architectural rule

The LLM must NOT directly control business operations.

The LLM is responsible for:

- Understanding natural language.
- Extracting structured booking information.
- Detecting missing information.
- Generating conversational responses.
- Helping interpret Hindi and Hinglish requests.

The backend is responsible for:

- Validating customer information.
- Checking service availability.
- Calculating price estimates.
- Ranking technicians.
- Preventing booking conflicts.
- Creating booking records.
- Managing approval workflows.

Never trust an LLM-generated slot, price, technician assignment or booking status without backend validation.

---

# 4. Frontend Requirements

Build a polished, responsive SaaS dashboard.

## 4.1 Design Direction

Use a modern, minimal SaaS design.

Visual characteristics:

- Clean white/light background for the main workspace.
- Dark navy sidebar.
- Subtle borders and shadows.
- Rounded cards.
- Consistent spacing.
- Professional typography.
- Green for successful operations.
- Amber for pending approvals.
- Red for cancellations and errors.

Avoid excessive gradients, animations and decorative elements.

The application should be desktop-first but responsive on mobile.

## 4.2 Application Layout

Create a persistent sidebar with:

1. Overview
2. AI Booking Assistant
3. Bookings
4. Calendar
5. Dispatch
6. Technicians
7. Messages
8. Services
9. Settings

The main content area should change according to the selected section.

---

# 5. Functional Modules

## 5.1 Dashboard Overview

Display important business statistics.

Required metrics:

- Total booking requests.
- Pending approvals.
- Confirmed bookings.
- Completed bookings.
- Cancelled bookings.
- Available technicians.
- Revenue estimate from confirmed/completed bookings.

Add:

- Recent booking requests.
- Upcoming appointments.
- Booking status distribution.
- Recent activity.

Metrics must be calculated from the database rather than hardcoded.

## 5.2 AI Booking Assistant

Create a customer-facing chat interface.

The assistant must collect:

1. Customer name.
2. Service required.
3. Service area.
4. Preferred date.
5. Preferred time.
6. Optional detailed description.

The assistant should ask follow-up questions when information is missing.

Example conversation:

Customer: I need AC repair tomorrow afternoon in Andheri.

Assistant: Sure! May I know your name?

Customer: Rahul.

Assistant: Thanks, Rahul. I found some available AC repair appointments in Andheri tomorrow afternoon. Here are three options.

The assistant should present actual backend-generated slot recommendations.

After the customer selects an option, show a booking summary and request explicit submission of the booking request.

### Structured extraction format

The LLM should return validated JSON matching this structure:

{
  "customer_name": "Rahul",
  "service": "AC Repair",
  "area": "Andheri",
  "preferred_date": "2026-12-15",
  "preferred_time": "afternoon",
  "language": "English",
  "description": "AC not cooling",
  "missing_fields": []
}

Use Zod to validate model responses.

If JSON parsing or validation fails, retry once with a correction prompt. If it still fails, ask the customer a clarification question.

### Conversation management

Maintain conversation state:

- COLLECTING_INFORMATION
- READY_FOR_SLOTS
- SLOTS_PRESENTED
- SLOT_SELECTED
- AWAITING_BOOKING_SUBMISSION
- REQUEST_SUBMITTED

Do not reset previously collected information when a customer changes only their preferred date or time.

Store conversation state server-side using a session identifier.

### Hindi/Hinglish support

The assistant should understand requests such as:

- Mujhe AC repair karwana hai.
- Kal afternoon mein koi slot available hai?
- Andheri mein service chahiye.
- 4 baje ke baad ka time dikhao.

Respond in the customer's detected language where practical.

All service names, dates, times and booking details must be normalized before processing.

## 5.3 Slot Availability Engine

Build a deterministic scheduling engine.

Input:

- Service ID.
- Service area.
- Preferred date.
- Preferred time range.

Processing:

1. Retrieve service duration.
2. Retrieve eligible technicians.
3. Check technician skills.
4. Check working hours.
5. Retrieve existing bookings.
6. Detect overlapping appointments.
7. Check travel/area eligibility.
8. Return suitable available slots.

Return up to three recommended options.

### Time preferences

Support:

- Morning: 9 AM–12 PM.
- Afternoon: 12 PM–4 PM.
- Evening: 4 PM–7 PM.
- Specific time requests.

These ranges should be configurable.

### Conflict prevention

A technician cannot have overlapping confirmed or pending-reservation appointments.

Use database transactions when reserving slots.

Pending requests should have a configurable reservation expiry or an admin-managed release mechanism so abandoned requests do not block availability indefinitely.

When an administrator rejects or cancels a booking, release its reserved slot.

Never display an unavailable slot as available.

## 5.4 Technician Matching Engine

Create a deterministic, explainable technician ranking system.

### Technician eligibility

A technician must:

- Have the required skill.
- Be available during the requested time.
- Be assigned to the relevant service area or an eligible nearby area.
- Have sufficient working hours for the appointment duration.

Only eligible technicians should be ranked.

### Matching score

Use the following weighted scoring model:

Total Score =

- Skill Match: 40%
- Location Match: 25%
- Availability: 20%
- Customer Rating: 10%
- Workload Balance: 5%

Formula:

Score = 0.40S + 0.25L + 0.20A + 0.10R + 0.05W

Normalize each component between 0 and 100.

Availability is a mandatory eligibility requirement, not a reason to rank unavailable technicians.

### Explainability

For every recommended technician, return:

- Total score.
- Individual component scores.
- Skill match explanation.
- Location explanation.
- Availability explanation.
- Rating information.
- Workload explanation.

Example:

Recommended technician: Rahul Patil

Score: 92/100

Reasons:
- Has the required AC repair skill.
- Works primarily in Andheri.
- Available during the requested slot.
- Has a 4.8 customer rating.
- Has a relatively balanced workload.

Do not invent explanations. Generate them using actual scoring inputs.

## 5.5 Pricing Engine

Each service must have:

- Minimum estimated price.
- Maximum estimated price.
- Base price.
- Service duration.

The price estimate should be displayed as a range.

Example:

AC Repair: ₹500–₹1,500.

Clearly communicate that the displayed price is an estimate and final pricing may depend on the inspection or actual work required.

Do not allow the LLM to independently determine prices.

## 5.6 Booking Management

Implement a complete booking lifecycle.

Statuses:

- PENDING_APPROVAL
- APPROVED
- REJECTED
- CONFIRMED
- COMPLETED
- CANCELLED
- RESCHEDULED

The normal workflow:

Customer submits request
→ PENDING_APPROVAL
→ Admin reviews
→ Admin approves or rejects
→ Confirmation draft generated
→ Admin reviews message
→ Admin approves mock sending
→ CONFIRMED

Approval and message approval must remain separate actions.

No real communication should be sent.

The system must record:

- Customer details.
- Service.
- Service area.
- Appointment date.
- Appointment time.
- Assigned technician.
- Price estimate.
- Booking status.
- Creation timestamp.
- Approval timestamp.

## 5.7 Message Draft Generator

Automatically generate:

1. Booking confirmation draft.
2. Booking reminder draft.
3. Cancellation message draft.
4. Rescheduling message draft.

Example confirmation:

Hello Rahul,

Your AC Repair booking request has been approved.

Date: December 15
Time: 2 PM – 3 PM
Technician: Rahul Patil
Location: Andheri
Estimated Price: ₹500–₹1,500

Thank you for choosing ServiceFlow AI!

### Human approval

The administrator must be able to:

- View the generated message.
- Edit the content.
- Save changes.
- Approve the message.
- Trigger mock send.

Mock send should only update the database and activity log.

Display a clear MOCK SENT label.

Never integrate actual SMS, WhatsApp or email sending in this version.

## 5.8 Admin Booking Management

Create a booking management table with:

- Booking ID.
- Customer.
- Service.
- Area.
- Date.
- Time.
- Technician.
- Estimated price.
- Status.
- Actions.

Actions:

- View details.
- Approve.
- Reject.
- Reschedule.
- Cancel.
- View message drafts.

Add filters for status, date and service.

## 5.9 Calendar

Build an interactive calendar using FullCalendar.

Show:

- Technician appointments.
- Available slots.
- Pending bookings.
- Confirmed bookings.
- Cancelled bookings.

Use different event styles based on status.

Clicking an appointment should open booking details.

## 5.10 Technician Management

Display:

- Technician name.
- Skills.
- Service areas.
- Rating.
- Working hours.
- Current workload.
- Availability status.

Allow administrators to add, edit and deactivate technicians.

## 5.11 Services Management

Display:

- Service name.
- Description.
- Minimum price.
- Maximum price.
- Duration.
- Active/inactive status.

Allow administrators to edit service information.

---

# 6. Database Design

Use SQLite with foreign-key enforcement enabled.

## 6.1 services

- id: INTEGER PRIMARY KEY
- name: TEXT
- description: TEXT
- base_price: REAL
- min_price: REAL
- max_price: REAL
- duration_minutes: INTEGER
- is_active: BOOLEAN

## 6.2 technicians

- id: INTEGER PRIMARY KEY
- name: TEXT
- phone: TEXT
- rating: REAL
- working_start: TEXT
- working_end: TEXT
- service_areas: TEXT
- is_active: BOOLEAN

## 6.3 technician_skills

- id: INTEGER PRIMARY KEY
- technician_id: INTEGER
- service_id: INTEGER

Foreign keys reference technicians and services.

## 6.4 bookings

- id: INTEGER PRIMARY KEY
- customer_name: TEXT
- customer_phone: TEXT
- service_id: INTEGER
- area: TEXT
- description: TEXT
- appointment_date: TEXT
- start_time: TEXT
- end_time: TEXT
- technician_id: INTEGER
- estimated_min_price: REAL
- estimated_max_price: REAL
- status: TEXT
- created_at: TEXT
- updated_at: TEXT
- approved_at: TEXT

## 6.5 conversations

- id: INTEGER PRIMARY KEY
- session_id: TEXT UNIQUE
- conversation_state: TEXT
- extracted_data: TEXT
- language: TEXT
- created_at: TEXT
- updated_at: TEXT

## 6.6 messages

- id: INTEGER PRIMARY KEY
- booking_id: INTEGER
- message_type: TEXT
- content: TEXT
- approval_status: TEXT
- approved_at: TEXT
- mock_sent_at: TEXT
- created_at: TEXT

## 6.7 activity_logs

- id: INTEGER PRIMARY KEY
- booking_id: INTEGER
- action: TEXT
- description: TEXT
- created_at: TEXT

Create appropriate indexes for bookings, technicians and appointment dates.

Use foreign keys and database transactions for booking operations.

---

# 7. Sample Data

Seed the database automatically.

## 7.1 Services

Create these six services:

| Service | Minimum | Maximum | Duration |
|---|---:|---:|---:|
| AC Repair | ₹500 | ₹1,500 | 60 min |
| Plumbing | ₹300 | ₹1,000 | 45 min |
| Electrical Repair | ₹400 | ₹1,200 | 60 min |
| Home Cleaning | ₹800 | ₹2,500 | 120 min |
| Appliance Repair | ₹500 | ₹1,800 | 90 min |
| Pest Control | ₹700 | ₹2,000 | 90 min |

## 7.2 Technicians

Create five technicians:

| Technician | Skills | Service areas | Rating |
|---|---|---|---:|
| Rahul Patil | AC, Electrical | Andheri, Juhu | 4.8 |
| Amit Sharma | AC, Plumbing | Bandra, Andheri | 4.7 |
| Karan Shah | Electrical, Plumbing | Andheri, Bandra | 4.5 |
| Neha Desai | AC, Cleaning | Juhu, Bandra | 4.9 |
| Rohan Mehta | Plumbing, Cleaning | Bandra, Andheri | 4.6 |

Create appropriate skill relationships.

## 7.3 Availability

Generate three consecutive days of sample technician schedules.

Use configurable working hours and service durations.

Prepopulate:

- Available slots.
- Existing confirmed bookings.
- Some pending reservations.
- A few fully booked periods.

Create at least 15 realistic sample booking requests.

Seed data must be reproducible and should not create duplicate records when the seed command is run again.

---

# 8. Backend API Specification

Base URL: `/api`

## Chat

POST `/chat`

Request:

{
  "sessionId": "session_001",
  "message": "I need AC repair tomorrow afternoon in Andheri"
}

Response:

{
  "reply": "I can help you book an AC repair.",
  "extractedData": {},
  "conversationState": "READY_FOR_SLOTS"
}

## Availability

POST `/slots/search`

Request:

{
  "serviceId": 1,
  "area": "Andheri",
  "date": "2026-12-15",
  "preferredTime": "afternoon"
}

Return available slots and eligible technicians.

## Technician matching

POST `/dispatch/match`

Request:

{
  "serviceId": 1,
  "area": "Andheri",
  "date": "2026-12-15",
  "startTime": "14:00"
}

Return ranked eligible technicians and scoring explanations.

## Bookings

POST `/bookings`

Create a pending booking request.

GET `/bookings`

Fetch bookings with filters.

GET `/bookings/:id`

Fetch complete booking details.

PATCH `/bookings/:id/approve`

Approve a pending request.

PATCH `/bookings/:id/reject`

Reject a pending request.

POST `/bookings/:id/reschedule`

Request a new appointment slot.

POST `/bookings/:id/cancel`

Cancel a booking and release its slot.

PATCH `/bookings/:id/complete`

Mark an appointment completed.

## Messages

GET `/messages`

Fetch message drafts.

PATCH `/messages/:id`

Update message content.

POST `/messages/:id/approve`

Approve a draft.

POST `/messages/:id/mock-send`

Record mock delivery after approval.

## Other endpoints

GET `/dashboard/stats`

GET `/services`

GET `/technicians`

POST `/technicians`

PATCH `/technicians/:id`

POST `/services`

PATCH `/services/:id`

GET `/calendar`

Implement consistent error responses, request validation and appropriate HTTP status codes.

---

# 9. Bonus Features

Implement these after the core functionality works.

## Hindi/Hinglish

Support multilingual conversation and language detection.

## Rescheduling

Customer requests a new time.

The backend checks availability and offers alternatives.

The original appointment must remain unchanged until the administrator approves the rescheduling request.

## Cancellation

Customer requests cancellation.

Generate a cancellation request and allow the administrator to approve it.

Release the slot only after cancellation is approved.

## Price estimates

Show the service's predefined price range during booking.

## Reminder drafts

Generate reminders for upcoming appointments, preferably 24 hours before the scheduled appointment.

For this prototype, reminder generation can be triggered manually from the admin dashboard.

---

# 10. Security and Reliability

Implement:

- Environment variables for API credentials.
- No API keys in frontend code.
- Input validation using Zod.
- Rate limiting on chat endpoints.
- CORS configuration.
- Safe SQL queries.
- Consistent error handling.
- Duplicate booking prevention.
- Booking conflict detection.
- Admin-only approval operations.

For the prototype, use a clearly documented demo admin mode or lightweight authentication. Do not present an unprotected admin dashboard as production-ready.

---

# 11. Recommended Project Structure

serviceflow-ai/

client/
- src/components/
- src/pages/
- src/hooks/
- src/services/
- src/context/
- src/App.jsx
- src/main.jsx

server/
- src/config/
- src/controllers/
- src/services/
- src/models/
- src/routes/
- src/middleware/
- src/utils/
- src/app.js
- database/schema.sql
- database/seed.js

docs/
- architecture.md
- api.md
- demo-flow.md

.env.example
.gitignore
README.md

Keep frontend and backend independently runnable.

---

# 12. Environment Variables

Backend:

PORT=5000
NODE_ENV=development
DATABASE_PATH=./database/serviceflow.db
GROQ_API_KEY=
GROQ_MODEL=
DEMO_MODE=true
FRONTEND_URL=http://localhost:5173

Frontend:

VITE_API_URL=http://localhost:5000/api

Do not hardcode credentials.

The Groq model should be configurable because model availability can change.

If DEMO_MODE is enabled, use a deterministic mock intent extractor and response generator. All scheduling, pricing, matching and approval logic must remain functional.

---

# 13. Testing Requirements

Create tests for the core business logic.

### AI extraction

- Extract service correctly.
- Extract area correctly.
- Interpret morning, afternoon and evening.
- Identify missing information.
- Handle Hinglish input.
- Handle malformed model responses.

### Slot engine

- Return available slots.
- Exclude overlapping appointments.
- Exclude unavailable technicians.
- Respect service duration.
- Respect working hours.
- Handle no availability.

### Technician matching

- Exclude technicians without required skills.
- Exclude technicians unavailable for the slot.
- Rank eligible technicians correctly.
- Return meaningful explanations.

### Booking

- Create pending booking.
- Approve booking.
- Reject booking.
- Prevent double booking.
- Release rejected/cancelled reservations.
- Handle rescheduling safely.

### Human approval

- Prevent mock sending without approval.
- Prevent confirmation before booking approval.
- Record approval timestamps.
- Record mock send events.

---

# 14. Development Phases

Prioritize working functionality over decorative features.

## Phase 1 — Foundation

- Initialize repository.
- Create frontend and backend.
- Configure SQLite.
- Create schema.
- Seed services, technicians and bookings.
- Implement API structure.

## Phase 2 — Core Intelligence

- Build structured intent extraction.
- Implement conversation state.
- Build availability engine.
- Build technician matching.
- Build pricing engine.

## Phase 3 — Booking Workflow

- Create booking requests.
- Implement approval and rejection.
- Implement message draft generation.
- Implement mock send.
- Add cancellation and rescheduling.

## Phase 4 — Frontend

- Build dashboard.
- Build booking chatbot.
- Build booking table.
- Build dispatch page.
- Build technician page.
- Build calendar.
- Build messages page.

## Phase 5 — Testing and Deployment

- Test API endpoints.
- Test booking conflicts.
- Test full customer journey.
- Add README.
- Deploy backend and frontend.
- Record demo video.

---

# 15. Acceptance Criteria

The project is considered complete when the following workflow works end-to-end:

1. A customer opens the booking assistant.
2. The customer enters a natural-language service request.
3. The assistant extracts service, location and preferred time.
4. The assistant asks for missing information.
5. The backend retrieves actual available slots.
6. The system ranks eligible technicians.
7. The customer selects a slot.
8. A booking request is created.
9. The booking appears in the admin dashboard.
10. The administrator reviews and approves it.
11. A confirmation message draft is generated.
12. The administrator edits or approves the draft.
13. The administrator triggers mock send.
14. The system records the action.
15. The appointment appears correctly in the calendar.

All steps must work without requiring an external paid API.

---

# 16. Three-Minute Demo Scenario

Use one complete customer journey.

**Scenario:** Rahul wants AC repair in Andheri tomorrow afternoon.

0:00–0:20 — Introduce ServiceFlow AI and the missed-booking problem.

0:20–0:55 — Demonstrate the AI conversation in Hinglish.

0:55–1:20 — Display available slots.

1:20–1:50 — Demonstrate technician matching and explainability.

1:50–2:20 — Submit the booking and open the admin dashboard.

2:20–2:45 — Approve the booking and confirmation draft.

2:45–3:00 — Show mock sending and the completed booking workflow.

---

# 17. README Requirements

The README must include:

- Project overview.
- Problem statement.
- Features.
- Architecture diagram.
- Tech stack.
- Database structure.
- Installation instructions.
- Environment setup.
- Demo mode instructions.
- AI integration instructions.
- API documentation.
- Testing instructions.
- Deployment instructions.
- Assumptions and trade-offs.
- Pricing model idea.
- AI-tools disclosure.
- Screenshots and demo video link.

Clearly document that the application uses sample data and mock communication.

---

# 18. Instructions to the Coding Agent

You are responsible for implementing the complete ServiceFlow AI application.

Follow these rules:

1. Inspect the existing repository before making changes.
2. Build the application incrementally.
3. Prioritize backend business logic before UI polish.
4. Keep modules independent and maintainable.
5. Do not put all business logic inside Express route handlers.
6. Never let the LLM invent availability or bypass backend validation.
7. Never allow automatic confirmation or actual message delivery.
8. Use real SQLite persistence rather than frontend-only mock data.
9. Implement a working DEMO_MODE.
10. Test each major module before integrating it.
11. Do not leave important buttons as non-functional placeholders.
12. Do not claim a feature is implemented unless it works.
13. Keep README and environment examples updated.
14. Ensure the project can run locally using documented commands.

## Final deliverables

- Complete GitHub-ready repository.
- Working React frontend.
- Working Node.js backend.
- SQLite database with seeded sample data.
- AI integration with demo fallback.
- Functional booking and dispatch workflow.
- Admin approval dashboard.
- README with setup and deployment instructions.
- Live demo deployment.
- Three-minute demonstration video.

**Definition of done:** A user must be able to complete the entire booking journey, from natural-language enquiry to administrator-approved mock confirmation, without manually editing the database or relying on hardcoded frontend responses.

Build a reliable, polished and demonstrable product within the 72-hour development constraint. Prioritize correctness, usability and explainability over unnecessary features.