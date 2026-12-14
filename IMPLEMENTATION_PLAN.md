# ServiceFlow AI — Development Execution Plan
## Codex Implementation Roadmap

**Project:** A14 – AI Booking & Dispatch Assistant  
**Development Timeline:** 72 Hours  
**Implementation Agent:** OpenAI Codex  
**Primary Stack:** React, Node.js, Express, SQLite, Groq  
**Development Approach:** Incremental, test-driven, end-to-end implementation

---

# 1. Objective

Build the complete ServiceFlow AI application using the accompanying Project Specification as the source of truth.

This document defines the implementation sequence and development workflow.

Codex must:

- Inspect the repository before writing code.
- Establish a working foundation.
- Implement backend business logic.
- Integrate AI conversation capabilities.
- Build the customer and admin interfaces.
- Connect all frontend components to real backend APIs.
- Test the complete application.
- Prepare the application for deployment.

Do not attempt to generate the entire application in one step.

Work through the phases sequentially and maintain a functional application throughout development.

# 2. Development Strategy

Use the following implementation order:

1. Repository setup and project initialization.
2. Database design and sample data.
3. Backend API foundation.
4. Scheduling and availability engine.
5. Technician matching engine.
6. Pricing and booking management.
7. AI conversation engine.
8. Message generation and human approval.
9. Frontend dashboard.
10. Customer chatbot.
11. Frontend-backend integration.
12. Testing, deployment and documentation.

## Core principle

Build the business logic before the presentation layer.

The application must be capable of processing a complete booking through backend APIs before spending significant time on UI polish.

---

# 3. Phase 0 — Repository Inspection and Planning

**Estimated duration: 1 hour**

### Tasks

1. Inspect the existing repository.
2. Identify existing files and dependencies.
3. Check whether a React or Node.js application already exists.
4. Avoid deleting existing work unnecessarily.
5. Create the required folder structure.
6. Initialize Git if necessary.
7. Create a development checklist.

### Expected output

- Working project structure.
- Root README placeholder.
- `.gitignore`.
- `.env.example`.
- Initial package configurations.

### Completion criteria

Both frontend and backend can be initialized independently.

---

# 4. Phase 1 — Backend Foundation and Database

**Estimated duration: 5 hours**

### 4.1 Initialize backend

Create an Express application.

Implement:

- Express server.
- Environment configuration.
- CORS.
- JSON parsing.
- Centralized error handling.
- Request validation.
- Health-check endpoint.

Endpoint:

GET `/api/health`

### 4.2 Configure SQLite

Create the database using better-sqlite3.

Create the following tables:

- services
- technicians
- technician_skills
- bookings
- conversations
- messages
- activity_logs

Implement foreign-key constraints and appropriate indexes.

### 4.3 Seed sample data

Populate:

- 6 services.
- 5 technicians.
- Technician skill mappings.
- Three days of sample availability.
- 15 sample booking requests.

Create a deterministic seed script.

The script must not create duplicate records when executed multiple times.

### 4.4 Create repository data-access modules

Separate database queries from business logic.

Suggested structure:

```text
server/src/
├── config/
├── database/
├── repositories/
├── services/
├── controllers/
├── routes/
├── middleware/
└── app.js
```

### Completion criteria

- Database initializes automatically.
- Sample data is available.
- All tables can be queried.
- Server starts without errors.
- Health endpoint returns success.

---

# 5. Phase 2 — Core Business Logic

**Estimated duration: 8 hours**

This phase is the most important technically.

Implement each engine independently and write tests before integrating it with the frontend.

## 5.1 Slot Availability Engine

File:

`server/src/services/slotEngine.js`

Implement:

- Service duration retrieval.
- Technician eligibility.
- Working-hour validation.
- Existing booking checks.
- Overlapping appointment detection.
- Preferred time filtering.
- Available slot generation.
- Top-three slot recommendations.

Use a consistent date and timezone strategy.

Use Asia/Kolkata for the demonstration.

### Required tests

- Available slot is returned.
- Booked slot is excluded.
- Overlapping appointment is excluded.
- Technician outside working hours is excluded.
- Wrong service skill is excluded.
- No availability returns an appropriate response.

## 5.2 Technician Matching Engine

File:

`server/src/services/technicianMatcher.js`

Implement the weighted scoring algorithm.

Weights:

- Skill: 40%.
- Location: 25%.
- Availability: 20%.
- Rating: 10%.
- Workload: 5%.

Implement:

1. Eligibility filtering.
2. Component score calculation.
3. Total score calculation.
4. Ranking.
5. Explanation generation.

Return structured explanations.

Do not use the LLM for numerical scoring.

### Required tests

- Technician without skill is excluded.
- Technician without availability is excluded.
- Correct ranking is returned.
- Scoring components are returned.
- Explanation matches actual technician attributes.

## 5.3 Pricing Engine

File:

`server/src/services/pricingEngine.js`

Implement:

- Service price retrieval.
- Minimum and maximum price calculation.
- Price range formatting.
- Invalid service handling.

Prices must originate from the database.

## 5.4 Booking Service

File:

`server/src/services/bookingService.js`

Implement:

- Create booking.
- Fetch bookings.
- Fetch individual booking.
- Approve booking.
- Reject booking.
- Cancel booking.
- Reschedule booking.
- Complete booking.

Use database transactions for operations that modify appointments.

### Important

Prevent overlapping confirmed or active pending reservations.

Use explicit booking state transitions.

Do not permit rejected or cancelled bookings to occupy appointment slots.

Implement safe rescheduling without releasing the original appointment prematurely.

### Completion criteria

The scheduling, matching, pricing and booking modules work independently of the LLM.

---

# 6. Phase 3 — Backend API Integration

**Estimated duration: 3 hours**

Create Express controllers and routes.

Implement:

```text
POST   /api/chat
POST   /api/slots/search
POST   /api/dispatch/match

GET    /api/bookings
POST   /api/bookings
GET    /api/bookings/:id

PATCH  /api/bookings/:id/approve
PATCH  /api/bookings/:id/reject

POST   /api/bookings/:id/cancel
POST   /api/bookings/:id/reschedule

PATCH  /api/bookings/:id/complete

GET    /api/services
POST   /api/services
PATCH  /api/services/:id

GET    /api/technicians
POST   /api/technicians
PATCH  /api/technicians/:id

GET    /api/calendar
GET    /api/dashboard/stats

GET    /api/messages
PATCH  /api/messages/:id
POST   /api/messages/:id/approve
POST   /api/messages/:id/mock-send
```

### Requirements

- Validate request bodies.
- Use consistent response formats.
- Return appropriate HTTP status codes.
- Handle missing records.
- Handle database errors.
- Do not expose internal errors to clients.

### Completion criteria

Every endpoint can be tested using Postman or curl.

---

# 7. Phase 4 — AI Conversation Engine

**Estimated duration: 5 hours**

Implement the AI layer after the business logic is functional.

Files:

```text
server/src/services/
├── aiConversation.js
├── intentExtractor.js
└── promptBuilder.js
```

## 7.1 Groq integration

Integrate Groq using an environment-configured model.

Use structured JSON output wherever supported.

Validate responses using Zod.

## 7.2 Intent extraction

Extract:

- Customer name.
- Service.
- Area.
- Preferred date.
- Preferred time.
- Description.
- Language.

Handle missing fields.

## 7.3 Conversation state machine

Implement:

- COLLECTING_INFORMATION
- READY_FOR_SLOTS
- SLOTS_PRESENTED
- SLOT_SELECTED
- AWAITING_BOOKING_SUBMISSION
- REQUEST_SUBMITTED

Maintain session information in SQLite.

## 7.4 Booking conversation

The flow must be:

Customer message
→ Intent extraction
→ Validation
→ Missing-field detection
→ Slot search
→ Slot presentation
→ Customer selection
→ Booking submission

The customer must explicitly select a slot and submit the booking request.

## 7.5 Hinglish support

Test the following examples:

- Mujhe AC repair karwana hai.
- Kal Andheri mein slot available hai?
- Mujhe 4 baje ke baad chahiye.
- Koi aur time dikhao.

Maintain previously extracted fields when customers modify individual preferences.

## 7.6 Demo mode

When `DEMO_MODE=true`:

- Use a deterministic mock intent extractor.
- Use predefined conversation responses where necessary.
- Continue using the actual SQLite database.
- Continue using actual slot and matching engines.
- Continue using actual booking APIs.

Demo mode must not be a collection of hardcoded frontend responses.

### Completion criteria

A customer can complete a booking conversation through the chat API without manually interacting with database records.

---

# 8. Phase 5 — Message Generation and Human Approval

**Estimated duration: 3 hours**

Implement:

`messageGenerator.js`

Generate:

- Booking confirmation drafts.
- Reminder drafts.
- Cancellation drafts.
- Rescheduling drafts.

Implement message approval workflow.

### Workflow

Booking approved
→ Confirmation draft created
→ Admin reviews draft
→ Admin edits if required
→ Admin approves draft
→ Admin triggers mock send
→ Activity log updated

Implement the same approval safeguards for reminders.

### Required tests

- Draft is generated after booking approval.
- Message can be edited.
- Message cannot be mock-sent before approval.
- Mock send is recorded.
- Duplicate mock sends are prevented unless explicitly re-approved.

### Completion criteria

Human approval is enforced at the backend, not merely by hiding frontend buttons.

---

# 9. Phase 6 — Frontend Foundation and Design System

**Estimated duration: 4 hours**

Initialize React with Vite.

Install:

- React Router.
- Lucide React.
- Recharts.
- FullCalendar.
- Axios or Fetch-based API utilities.

Create reusable UI components.

### Components

```text
src/components/
├── layout/
│   ├── Sidebar.jsx
│   ├── Header.jsx
│   └── MainLayout.jsx
├── common/
│   ├── Button.jsx
│   ├── Modal.jsx
│   ├── Badge.jsx
│   ├── Card.jsx
│   └── Table.jsx
└── dashboard/
    ├── StatCard.jsx
    └── ActivityList.jsx
```

### Design requirements

- Professional SaaS interface.
- Responsive layout.
- Consistent typography.
- Reusable components.
- Loading indicators.
- Empty states.
- Error states.
- Toast notifications.

Do not build each page as an isolated design with inconsistent styling.

---

# 10. Phase 7 — Admin Dashboard

**Estimated duration: 5 hours**

Build the following pages.

## 10.1 Overview

Display:

- Total bookings.
- Pending approvals.
- Confirmed bookings.
- Completed bookings.
- Technician availability.
- Recent activity.
- Booking statistics.

All metrics must come from backend APIs.

## 10.2 Bookings

Build:

- Booking table.
- Status filters.
- Date filters.
- Service filters.
- Booking detail modal.
- Approve/reject actions.
- Cancellation and rescheduling actions.

## 10.3 Dispatch

Display:

- Booking details.
- Eligible technicians.
- Match score.
- Individual scoring components.
- Explanation for recommendations.

## 10.4 Calendar

Integrate FullCalendar.

Display appointment data from the backend.

Allow administrators to inspect booking details.

## 10.5 Technicians

Display technician information.

Implement add, edit and deactivate operations.

## 10.6 Services

Display services and pricing.

Implement editing of service price and duration.

## 10.7 Messages

Display:

- Draft message.
- Booking details.
- Message status.
- Edit action.
- Approve action.
- Mock send action.

### Completion criteria

All dashboard pages are connected to actual APIs.

No important actions should be decorative or non-functional.

---

# 11. Phase 8 — Customer Chat Interface

**Estimated duration: 4 hours**

Create a dedicated customer booking experience.

Suggested route:

`/book`

### UI components

- Chat window.
- Message bubbles.
- Typing indicator.
- Service selection.
- Booking summary.
- Slot recommendation cards.
- Technician information.
- Price estimate.
- Booking submission button.

### Interaction flow

1. Customer enters a message.
2. Backend processes the conversation.
3. Assistant responds.
4. Missing information is collected.
5. Available slots are displayed.
6. Customer selects a slot.
7. Booking summary is displayed.
8. Customer submits request.
9. Booking reference is generated.

The interface should support mobile devices.

### Completion criteria

The entire customer journey works using the deployed backend APIs.

---

# 12. Phase 9 — Frontend and Backend Integration

**Estimated duration: 3 hours**

Perform end-to-end integration.

Verify:

- Chat API integration.
- Session persistence.
- Slot recommendations.
- Technician matching.
- Booking creation.
- Admin booking retrieval.
- Approval workflow.
- Message generation.
- Mock send.
- Calendar updates.

Remove frontend mock data wherever backend functionality is available.

Only use mock data for explicitly documented fallback states.

---

# 13. Phase 10 — Testing and Quality Assurance

**Estimated duration: 4 hours**

Perform unit, integration and end-to-end tests.

## Scenario 1: Successful booking

- Customer requests AC repair.
- Enters Andheri.
- Selects tomorrow afternoon.
- Receives available slots.
- Selects a slot.
- Submits booking.
- Admin approves.
- Confirmation draft appears.
- Admin approves and mock-sends.

Expected: Complete booking lifecycle works.

## Scenario 2: No availability

- Customer requests a fully booked service period.

Expected: Assistant explains unavailability and offers alternatives.

## Scenario 3: Invalid technician

- Technician lacks required skills.

Expected: Technician is excluded.

## Scenario 4: Booking conflict

- Two requests attempt to reserve the same technician and time.

Expected: Only one valid reservation succeeds.

## Scenario 5: Human approval

- Attempt to mock-send an unapproved message.

Expected: Backend rejects the request.

## Scenario 6: Hinglish

- Customer makes a booking request in Hinglish.

Expected: Correct structured fields are extracted.

## Scenario 7: Rescheduling

- Customer requests a different slot.

Expected: Original appointment remains intact until approval.

## Scenario 8: Cancellation

- Administrator approves cancellation.

Expected: Booking is cancelled and the slot becomes available.

---

# 14. Phase 11 — Deployment and Documentation

**Estimated duration: 3 hours**

## Deployment

Frontend:
- Deploy to Vercel.

Backend:
- Deploy to Render or another Node.js hosting service.

Database:
- Ensure SQLite is stored on a persistent disk.
- Do not rely on an ephemeral deployment filesystem.
- Alternatively, move to a managed persistent database if the hosting environment requires it.

Configure:

- Production environment variables.
- CORS.
- API URL.
- Groq API key.
- Database path.

Test the production deployment.

## README

Include:

- Project overview.
- Problem statement.
- Features.
- Architecture.
- Tech stack.
- Database schema.
- Local installation.
- Demo mode.
- AI configuration.
- API documentation.
- Testing.
- Deployment.
- Assumptions.
- Trade-offs.
- Pricing model.
- AI-tools disclosure.

---

# 15. Development Timeline

| Phase | Estimated time |
|---|---:|
| Repository setup | 1 hour |
| Database and backend foundation | 5 hours |
| Core business logic | 8 hours |
| Backend API | 3 hours |
| AI conversation engine | 5 hours |
| Message approval | 3 hours |
| Frontend foundation | 4 hours |
| Admin dashboard | 5 hours |
| Customer chatbot | 4 hours |
| Integration | 3 hours |
| Testing | 4 hours |
| Deployment and documentation | 3 hours |
| Buffer | 24 hours |

The 24-hour buffer is intentional. It accommodates debugging, UI refinement, deployment issues and unexpected integration problems. The total development window remains 72 hours.

---

# 16. Progress Tracking

Maintain a file named `IMPLEMENTATION_STATUS.md` in the root directory.

Use this format:

| Module | Status | Tests | Notes |
|---|---|---|---|
| Repository setup | Pending | - | |
| Database | Pending | - | |
| Slot engine | Pending | - | |
| Technician matching | Pending | - | |
| Pricing engine | Pending | - | |
| Booking workflow | Pending | - | |
| AI conversation | Pending | - | |
| Message approval | Pending | - | |
| Admin dashboard | Pending | - | |
| Customer chatbot | Pending | - | |
| Integration | Pending | - | |
| Deployment | Pending | - | |

Allowed statuses:

- PENDING
- IN_PROGRESS
- BLOCKED
- COMPLETED

Update this document after every phase.

Also maintain `DECISIONS.md` to record important technical decisions, assumptions and trade-offs.

---

# 17. Rules for Codex

Follow these instructions throughout implementation.

## Code quality

- Use modular architecture.
- Use descriptive variable and function names.
- Avoid unnecessarily large files.
- Separate API handlers from business logic.
- Keep database access inside repository modules.
- Use consistent error handling.
- Avoid duplicated business logic.
- Use environment variables for secrets.

## Development discipline

- Complete one phase before moving to the next.
- Run relevant tests after every major module.
- Fix existing errors before introducing new functionality.
- Do not replace working functionality unnecessarily.
- Keep the application runnable throughout development.
- Update implementation status continuously.
- Do not claim completion without verification.

## UI discipline

- Use reusable components.
- Maintain visual consistency.
- Connect all functional controls to real APIs.
- Provide loading and error states.
- Avoid hardcoded dashboard statistics.

## AI discipline

- Validate all structured model output.
- Do not allow the LLM to invent availability.
- Do not allow the LLM to calculate authoritative prices.
- Do not allow the LLM to independently assign technicians.
- Do not allow the LLM to approve bookings.
- Provide deterministic fallback behaviour.

## Safety and approval

- Booking approval must happen through an admin action.
- Message approval must happen through an admin action.
- Mock send must be blocked unless the message has been approved.
- Never send real communications.

---

# 18. Initial Instructions — Start Building Now

Begin implementation immediately.

Do not ask the user to manually create every file.

Execute the following initial tasks:

1. Inspect the current repository.
2. Read the ServiceFlow AI project specification.
3. Create or update the project structure.
4. Initialize frontend and backend.
5. Configure SQLite.
6. Implement the database schema.
7. Create the seed script.
8. Start the backend.
9. Verify the health endpoint.
10. Run the seed script and verify sample data.
11. Update `IMPLEMENTATION_STATUS.md`.
12. Report completed work, files created, commands executed and any blockers.

After completing Phase 1, proceed to Phase 2 automatically.

Continue implementing subsequent phases in sequence. Do not stop after generating a plan or scaffolding the repository.

If a dependency or external API is unavailable, implement a reasonable documented fallback and continue.

When all required functionality is complete:

- Run the complete test suite.
- Fix failing tests.
- Verify the full booking journey.
- Prepare deployment configuration.
- Complete the README.

**Final objective:** Deliver a functional, deployable ServiceFlow AI product that satisfies the accompanying specification and can be demonstrated in a three-minute project presentation.