# Product Requirements Document (PRD): Akure HandiConnect Backend

**Document Version:** 1.0.0  
**Target Audience:** Backend Developers, DevOps, Frontend Engineers, Product Owners  
**Target Region:** Akure Metro, Ondo State, Nigeria  
**Project Repository:** `Akure HandiConnect`  
**Current Date:** October 2026  

---

## 1. Executive Summary & Product Vision

### 1.1 What is Akure HandiConnect?
**Akure HandiConnect** is a hyper-local, on-demand marketplace connecting residents, homeowners, and businesses across **Akure Metro (Ondo State, Nigeria)** with vetted, verified local artisans and skilled blue-collar professionals (electricians, generator mechanics, AC technicians, plumbers, carpenters, etc.).

### 1.2 The Core Problem in Akure
1. **Finding Vetted Craftsmanship is Unreliable:** Residents rely on random roadside referrals, facing unpredictable pricing, poor craft quality, and zero accountability.
2. **Safety & Identity Risks:** Bringing unverified workers into private homes without verified addresses, phone records, or community ratings poses security concerns.
3. **Artisans Lack Predictable Jobs:** Skilled technicians across Akure (Alagbaka, Ijapo, FUTA, Fanibi, Oda Road, etc.) struggle to find steady clients outside their immediate physical workshop radius.

### 1.3 The Solution & Product Model
Akure HandiConnect provides a two-sided platform:
- **Client Side (Residents/Businesses):** Post a task with budget, description, and urgency. Browse verified artisan profiles filtered by Akure district and service category. Receive competitive quotes and initiate contact via direct WhatsApp or phone call.
- **Artisan Side (Local Pros):** Register and verify credentials, set starting rates and district coverage, browse live tasks across Akure metro, submit competitive price and ETA quotes, and receive instant direct customer leads.
- **Hybrid Backend Architecture:** Utilizes **Supabase (PostgreSQL + RLS + Realtime)** for core database and reactive synchronization, accompanied by a dedicated **Node.js/Express backend service (`/server`)** for business logic, 3rd-party APIs (SMS OTP via Termii, escrow payments via Paystack, file uploads, automated WhatsApp lead notifications).

---

## 2. System Architecture & High-Level Topology

```
+---------------------------------------------------------------------------------+
|                                 CLIENT CLIENTS                                  |
|   React 19 + Vite Frontend SPA (Tailwind CSS, Lucide Icons, Mobile Responsive)  |
+---------------------------------------------------------------------------------+
                    |                                         ^
     Supabase SDK   | (Direct Sanitized Reads)                | Supabase Realtime
     & RLS Calls    v                                         | (Postgres Changes)
+---------------------------------------------------------------------------------+
|                       SUPABASE PLATFORM / POSTGRES ENGINE                       |
|  - PostgreSQL 15+ Database Engine                                               |
|  - Row Level Security (RLS) & Security Definer Functions                        |
|  - Public Sanitized Views (public_artisans, public_tasks)                       |
|  - Database Triggers (Field Immutability, Status Validation)                    |
|  - RPC Stored Procedures (update_quote_status)                                   |
|  - Supabase Auth (JWT Tokens, Session Lifecycle)                                |
+---------------------------------------------------------------------------------+
                    ^                                         ^
                    | Internal Service Role                   | Webhooks & Events
+---------------------------------------------------------------------------------+
|                   AKURE HANDICONNECT BACKEND SERVER (/server)                  |
|                   Runtime: Node.js (ESM) / Express.js / TypeScript              |
|                                                                                 |
|  [Auth & OTP Controller]      [Escrow & Payment Controller]     [Media Upload]  |
|  [Tasks & Quotes Orchestrator] [WhatsApp & SMS Lead Engine]     [Admin Metrics] |
+---------------------------------------------------------------------------------+
                    |                                         |
                    v                                         v
+-----------------------------------+     +---------------------------------------+
|  THIRD-PARTY SERVICES (NIGERIA)   |     |    COMMUNICATION CHANNELS             |
|  - Paystack / Monnify (Escrow)    |     |    - WhatsApp Business API / Webhooks |
|  - Termii / Twilio (SMS & OTP)    |     |    - Cloudinary / S3 (KYC & Portfolio)|
|  - NIMC / Dojah (NIN Verification)|     |    - Resend / SendGrid (Transactional)|
+-----------------------------------+     +---------------------------------------+
```

---

## 3. User Personas & Core User Journeys

### 3.1 Persona A: The Akure Resident / Client
- **Profile:** Homeowner, civil servant, lecturer, student, or business owner in Akure (e.g. Alagbaka GRA, Ijapo, FUTA South Gate).
- **Goal:** Fast, reliable fix for broken AC, faulty generator changeover switch, or plumbing leakage.
- **Journey:**
  1. Opens platform; browses popular categories or searches by district.
  2. Submits task: *“Generator refuses to start — Elepaq 7.5kVA”* in *“Fanibi & Ondo Road”*, budget: ₦10,000–₦15,000.
  3. Receives live quotes from local artisans within 15–30 minutes.
  4. Reviews artisan profile, rating, badge, and portfolio photos.
  5. Clicks **Hire** or connects directly via pre-formatted **WhatsApp message** / phone call.
  6. Job completed -> Leaves verified rating and review.

### 3.2 Persona B: The Verified Artisan Pro
- **Profile:** Skilled electrician, AC technician, or mechanic operating in Akure.
- **Goal:** Get continuous repair jobs in high-value neighborhoods with low customer acquisition costs.
- **Journey:**
  1. Completes onboarding: sets name, business name, phone/WhatsApp, trade category, experience years, base rate, and districts covered.
  2. Submits identification for verification (`badge: 'Verified Pro'`).
  3. Monitors **Live Task Board**; filters tasks matching category and nearby districts.
  4. Submits a Quote with specific price (e.g., ₦12,000), ETA (e.g., 30 mins), and diagnostic pitch.
  5. When client accepts or initiates WhatsApp chat, artisan visits site, executes repair, and collects payment.

### 3.3 Persona C: System Administrator
- **Profile:** Akure HandiConnect operations team.
- **Goal:** Maintain platform trust, verify artisan identities (NIN, workshop address), monitor transactions, resolve disputes, prevent phone scraping/spam.

---

## 4. Master Domain Reference Data

### 4.1 Supported Akure Metro Districts
The backend must validate district entries against this official Akure metro list:
1. `Alagbaka (GRA & Extension)`
2. `Ijapo Estate`
3. `Oba-Ile & Airport Road`
4. `Fanibi & Ondo Road`
5. `Oda Road & Housing Estate`
6. `FUTA / South Gate / North Gate`
7. `Oke-Aro & Stadium Road`
8. `Arakale & Commercial Hub`
9. `Isinkan & High Court Area`
10. `Danjuma & Champion Junction`
11. `Express Road & Oyemekun`
12. `Araromi & General Hospital Area`

### 4.2 Trade Categories
| Category ID | Display Name | Standard Base Rate (NGN) | Popular Tag |
|---|---|---|---|
| `electrical` | Electrical & Wiring | ₦5,000 | Yes |
| `plumbing` | Plumbing & Water | ₦4,500 | Yes |
| `generator` | Generator Repair & Servicing | ₦4,000 | Yes |
| `ac` | AC Servicing & Refrigeration | ₦6,000 | Yes |
| `carpentry` | Carpentry & Woodwork | ₦5,000 | No |
| `mechanic` | Auto Mechanic | ₦5,000 | No |
| `painting` | Painting & POP | ₦6,000 | No |
| `tiling` | Tiling & Masonry | ₦5,000 | No |
| `tailoring` | Tailoring & Sewing | ₦3,500 | No |
| `cleaning` | Cleaning Services | ₦4,000 | No |
| `welding` | Welding & Steel | ₦5,000 | No |
| `tech` | Phone & Laptop Fix | ₦3,500 | No |

---

## 5. Database Schema & Data Models

The database is built on PostgreSQL with Row Level Security (RLS) enabled on all tables.

### 5.1 Table: `public.profiles`
Stores user profile information linked directly to `auth.users(id)`.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | Auth user ID |
| `phone` | `TEXT` | `NOT NULL` | Nigerian phone number (`+234...`) |
| `full_name` | `TEXT` | `NOT NULL` | User full name |
| `role` | `TEXT` | `DEFAULT 'client' NOT NULL CHECK (role IN ('client', 'artisan', 'admin'))` | System role |
| `district` | `TEXT` | `DEFAULT 'Alagbaka (GRA & Extension)'` | Default primary district |
| `updated_at` | `TIMESTAMPTZ` | `DEFAULT timezone('utc'::text, now()) NOT NULL` | Last update timestamp |

### 5.2 Table: `public.artisans`
Stores artisan directory listings, craftsmanship credentials, and metrics.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | Artisan user UUID |
| `name` | `TEXT` | `NOT NULL` | Artisan display name |
| `business_name` | `TEXT` | `NULL` | Registered workshop or trade business name |
| `category` | `TEXT` | `NOT NULL` | Trade category ID (e.g. `electrical`) |
| `category_name` | `TEXT` | `NOT NULL` | Trade category display title |
| `rating` | `NUMERIC(3,2)` | `DEFAULT 5.00` | Current aggregate rating (1.00 – 5.00) |
| `reviews_count` | `INTEGER` | `DEFAULT 0` | Total number of client reviews |
| `completed_jobs` | `INTEGER` | `DEFAULT 0` | Verified jobs executed |
| `badge` | `TEXT` | `DEFAULT 'Registered Pro'` | Badge: `Registered Pro`, `Verified Pro`, `Gold Verified Pro` |
| `is_verified` | `BOOLEAN` | `DEFAULT FALSE` | Verification gate controlled exclusively by admin |
| `experience_years` | `INTEGER` | `DEFAULT 3` | Years of trade experience |
| `starting_rate` | `INTEGER` | `DEFAULT 5000` | Minimum inspection / call-out fee (NGN) |
| `phone` | `TEXT` | `UNIQUE NOT NULL` | Verified call line |
| `whatsapp` | `TEXT` | `NOT NULL` | WhatsApp-enabled phone string without `+` |
| `districts` | `JSONB` | `DEFAULT '["Alagbaka (GRA & Extension)"]'::jsonb` | Array of covered Akure districts |
| `avatar` | `TEXT` | `NULL` | Profile portrait URL |
| `bio` | `TEXT` | `NULL` | Bio summary of skills and equipment |
| `response_time` | `TEXT` | `DEFAULT '< 15 minutes'` | Expected client call response time |
| `portfolio` | `JSONB` | `DEFAULT '[]'::jsonb` | Array of `{ title: string, image: string }` |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT timezone('utc'::text, now()) NOT NULL` | Creation timestamp |

### 5.3 Table: `public.tasks`
Client-submitted repair and installation jobs across Akure.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `DEFAULT gen_random_uuid() PRIMARY KEY` | Task unique identifier |
| `client_id` | `UUID` | `REFERENCES auth.users(id) ON DELETE CASCADE` | Creator user ID |
| `title` | `TEXT` | `NOT NULL` | Short descriptive summary |
| `category` | `TEXT` | `NOT NULL` | Trade category ID |
| `district` | `TEXT` | `NOT NULL` | Akure district location |
| `budget_min` | `INTEGER` | `DEFAULT 5000 NOT NULL` | Minimum budget threshold (NGN) |
| `budget_max` | `INTEGER` | `DEFAULT 25000 NOT NULL` | Maximum budget threshold (NGN) |
| `description` | `TEXT` | `NOT NULL` | Detailed issue description |
| `urgency` | `TEXT` | `DEFAULT 'Today (Urgent)'` | `Today (Urgent)`, `Within 2 Days`, `This Weekend` |
| `client_phone` | `TEXT` | `NULL` | Private client phone number |
| `status` | `TEXT` | `DEFAULT 'Open' NOT NULL CHECK (status IN ('Open', 'In Progress', 'Completed', 'Cancelled'))` | Task lifecycle state |
| `offers_count` | `INTEGER` | `DEFAULT 0` | Cached count of quotes submitted |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT timezone('utc'::text, now()) NOT NULL` | Timestamp |

### 5.4 Table: `public.quotes`
Artisan bidding offers submitted on active tasks.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `DEFAULT gen_random_uuid() PRIMARY KEY` | Quote unique ID |
| `task_id` | `UUID` | `NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE` | Target task ID |
| `artisan_id` | `UUID` | `NOT NULL REFERENCES public.artisans(id) ON DELETE CASCADE` | Artisan user ID |
| `artisan_name` | `TEXT` | `NOT NULL` | Snapshot of artisan name |
| `business_name` | `TEXT` | `NULL` | Snapshot of business name |
| `price` | `INTEGER` | `NOT NULL` | Offered price (NGN) |
| `eta` | `TEXT` | `DEFAULT '30 mins'` | Estimated arrival time |
| `note` | `TEXT` | `NULL` | Pitch or technical diagnostic explanation |
| `status` | `TEXT` | `DEFAULT 'Pending' NOT NULL CHECK (status IN ('Pending', 'Accepted', 'Rejected'))` | Quote status |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT timezone('utc'::text, now()) NOT NULL` | Timestamp |

### 5.5 Table: `public.reviews` (Schema Extension)
Post-service client reviews and ratings.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `DEFAULT gen_random_uuid() PRIMARY KEY` | Review ID |
| `task_id` | `UUID` | `UNIQUE REFERENCES public.tasks(id) ON DELETE CASCADE` | Associated completed job |
| `artisan_id` | `UUID` | `NOT NULL REFERENCES public.artisans(id) ON DELETE CASCADE` | Reviewed artisan |
| `client_id` | `UUID` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` | Reviewing client |
| `rating` | `INTEGER` | `NOT NULL CHECK (rating >= 1 AND rating <= 5)` | Star rating (1 to 5) |
| `comment` | `TEXT` | `NOT NULL` | Written review |
| `district` | `TEXT` | `NOT NULL` | Akure district where work occurred |
| `created_at` | `TIMESTAMPTZ` | `DEFAULT timezone('utc'::text, now()) NOT NULL` | Timestamp |

---

## 6. Security, Privacy & Row Level Security (RLS) Specification

Security in Akure HandiConnect is enforced at the database layer using strict **Row Level Security (RLS)** and sanitized **Database Views**.

### 6.1 Public Views for Data Masking (Anti-Scraping & Privacy)
To protect phone numbers of clients and unverified artisans from automated web scrapers:

1. **`public.public_artisans` (Excludes `phone` and `whatsapp`):**
   - Public and anonymous users can read name, business, category, rating, reviews count, completed jobs, badge, experience, starting rate, districts, avatar, and bio.
   - Restricts rows to `WHERE is_verified = true`.
   - Contact numbers are only visible when the user is authenticated and enters a legitimate negotiation or direct connection flow.

2. **`public.public_tasks` (Excludes `client_phone`):**
   - Public and anonymous users can see open jobs, title, category, district, budget ranges, and description.
   - Protects homeowner phone numbers from telemarketing spam.

3. **`public.public_profiles` (Sanitized Profile View):**
   - Exposes only `id`, `full_name`, and `district`.

### 6.2 Database Triggers for Field Immutability
To prevent clients or artisans from maliciously escalating privileges via direct client-side Supabase calls:
- **`tr_protect_profile_immutable_fields`:** Prevents authenticated non-admin users from altering their `role` (e.g. promoting themselves to admin) or `id`.
- **`tr_protect_artisan_immutable_fields`:** Blocks artisans from tampering with their own `is_verified` flag, `badge`, `rating`, `reviews_count`, or `completed_jobs`. On insertion, defaults to `is_verified = false`, `badge = 'Registered Pro'`.
- **`tr_protect_task_immutable_fields`:** Blocks modification of `client_id` ownership on tasks.
- **`tr_protect_quote_immutable_fields`:** Blocks artisans from modifying `artisan_id`, `task_id`, and blocks direct updates to `status`. **Status transitions MUST execute via the `update_quote_status` RPC.**

### 6.3 Hardened Quote Status RPC Function: `update_quote_status`
Concurrency-safe procedure for accepting/rejecting quotes:
```sql
CREATE OR REPLACE FUNCTION public.update_quote_status(p_quote_id UUID, p_status TEXT)
RETURNS BOOLEAN AS $$
-- 1. Validates status in ('Accepted', 'Rejected', 'Pending')
-- 2. Locks quote row FOR UPDATE
-- 3. Locks parent task row FOR UPDATE
-- 4. Verifies auth.uid() == task.client_id (only task owner can accept quotes)
-- 5. If Accepted:
--    - Sets selected quote to 'Accepted'
--    - Sets task status to 'In Progress'
--    - Rejects all competing 'Pending' quotes on that task atomically
```

---

## 7. Backend REST API Specification (`/server`)

While simple reads and direct client mutations can leverage Supabase RLS, the Node.js/Express server in `/server` handles privileged workflows, third-party integrations, webhooks, and background processing.

### 7.1 Base URL
- Development: `http://localhost:5000/api/v1`
- Production: `https://api.akurehandiconnect.ng/api/v1`

### 7.2 Authentication & Authorization Headers
All secured endpoints expect a standard Bearer Token:
```http
Authorization: Bearer <supabase_jwt_access_token>
```

---

### 7.3 Detailed Endpoints

#### Endpoint 1: Request Phone / WhatsApp OTP
- **Route:** `POST /auth/otp/request`
- **Auth:** Public
- **Description:** Sends a 6-digit verification code to a Nigerian phone number via Termii SMS or WhatsApp.
- **Request Body:**
  ```json
  {
    "phone": "+2348031234567",
    "channel": "whatsapp" // or "sms"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Verification code dispatched to +2348031234567 via WhatsApp",
    "sessionId": "otp_req_982348123"
  }
  ```

#### Endpoint 2: Verify Phone OTP
- **Route:** `POST /auth/otp/verify`
- **Auth:** Public
- **Request Body:**
  ```json
  {
    "phone": "+2348031234567",
    "code": "481920",
    "sessionId": "otp_req_982348123"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "verified": true,
    "token": "jwt_token_here",
    "isNewUser": false
  }
  ```

#### Endpoint 3: Artisan KYC & Document Upload
- **Route:** `POST /artisans/verify-identity`
- **Auth:** Authenticated (Artisan Role)
- **Description:** Uploads National Identity Number (NIN), workshop utility bill, or trade certification for admin verification.
- **Content-Type:** `multipart/form-data`
- **Form Fields:**
  - `nin`: `12345678901` (11 digits)
  - `idCardFile`: Binary image / PDF
  - `workshopAddress`: Physical address in Akure (e.g. `No 14, Ondo Road, Akure`)
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "status": "Under Review",
    "message": "Documents submitted. Akure HandiConnect verification team will verify within 24 hours."
  }
  ```

#### Endpoint 4: Direct WhatsApp Lead Log & Notification
- **Route:** `POST /leads/log-contact`
- **Auth:** Authenticated
- **Description:** Logs when a client initiates a WhatsApp chat or phone call with an artisan from a profile or quote card. Triggers an SMS/WhatsApp alert to the artisan if they are offline.
- **Request Body:**
  ```json
  {
    "artisanId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "taskId": "c1f72a91-4c12-4f3a-93be-389146522c09",
    "contactType": "whatsapp" // or "phone_call"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "leadLogged": true,
    "artisanNotified": true
  }
  ```

#### Endpoint 5: Escrow Payment Initialization (Paystack)
- **Route:** `POST /payments/initialize-escrow`
- **Auth:** Authenticated (Client Owner of Task)
- **Description:** Locks task payment into Akure HandiConnect escrow before artisan begins work.
- **Request Body:**
  ```json
  {
    "taskId": "c1f72a91-4c12-4f3a-93be-389146522c09",
    "quoteId": "e2a1b94c-7201-49b8-b8ce-412891f74812",
    "amount": 15000
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "paymentUrl": "https://checkout.paystack.com/x49129dfa",
    "reference": "AHC_ESCROW_91823741"
  }
  ```

#### Endpoint 6: Paystack Webhook Handler
- **Route:** `POST /webhooks/paystack`
- **Auth:** Validates `x-paystack-signature` header against secret key
- **Description:** Handles `charge.success`. Transitions escrow state to `Held in Escrow`, notifies artisan to commence physical work.

#### Endpoint 7: Release Escrow Payment (Job Completion)
- **Route:** `POST /payments/release-escrow`
- **Auth:** Authenticated (Client Owner or Admin)
- **Description:** Client signs off on completed repair; escrow is automatically paid out to the artisan's verified Nigerian bank account via Paystack Transfer API minus platform commission (e.g. 10%).

---

## 8. Third-Party Integrations Strategy

| Integration | Provider | Purpose | Implementation Detail |
|---|---|---|---|
| **Database & Auth** | Supabase Cloud | Managed PostgreSQL, Auth, Realtime, RLS | Primary database and pub/sub engine |
| **SMS & WhatsApp OTP** | Termii / Twilio | Fast OTP delivery on Nigerian telcos (MTN, Airtel, Glo, 9mobile) | Termii is primary for Nigerian local SMS routing |
| **Payment & Escrow** | Paystack | Card, USSD, Bank Transfer collections & artisan payouts | Escrow held until client marks job completed |
| **Identity Verification** | Dojah / NIMC | Verify artisan NIN, BVN, or Driver's License | Automatic identity verification for verified badge |
| **Media Storage** | Cloudinary / Supabase Storage | Artisan profile avatars, workshop photos, portfolio samples | Image optimization and secure CDN delivery |

---

## 9. Non-Functional Requirements (NFR)

### 9.1 Network Resilience for Nigerian Mobile Networks
- **Weak Network Handling:** Akure artisans frequently operate on 3G or fluctuating mobile data. API requests must support timeout resiliency (10s limit) and lightweight JSON payloads.
- **Optimistic UI Support:** Frontend implements optimistic state updates; backend endpoints must return idempotent results using unique request IDs.

### 9.2 Rate Limiting & Abuse Prevention
- **Endpoint Limits:**
  - Phone OTP request: Maximum 3 requests per phone number per hour.
  - Public Task posting: Maximum 5 tasks per client per day.
  - Quote submissions: Artisans can only submit 1 active quote per task.

### 9.3 Data Security & Audit Trails
- Passwords must be hashed using bcrypt (cost 12) or Supabase Auth Argon2.
- Sensitive credentials (`SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `TERMII_API_KEY`) must **NEVER** be committed to Git or exposed to the client bundle.
- All administrative actions (granting verified badges, overriding quotes) must be logged into an `audit_logs` table.

---

## 10. Backend Implementation Roadmap

### Phase 1: Database Hardening & Staging Tests (Completed)
- [x] Initial PostgreSQL schema (`artisans`, `tasks`, `quotes`, `profiles`).
- [x] RLS policies and immutable field triggers (`supabase_security_migration.sql`).
- [x] Concurrency-safe stored procedure `update_quote_status`.
- [x] Sanitized public views (`public_artisans`, `public_tasks`).
- [x] Multi-role security test suite (`api_security_tests.js`).

### Phase 2: Express Server Scaffolding (`/server`) (Next Up for Backend Dev)
- [ ] Initialize Express.js ESM app in `/server` (`server.js`, `package.json`).
- [ ] Implement Supabase Admin Client (`supabaseAdmin.js`) with `service_role` key.
- [ ] Implement route structure:
  - `/routes/auth.routes.js` (Termii SMS / WhatsApp OTP).
  - `/routes/artisan.routes.js` (KYC submission, verification queue).
  - `/routes/task.routes.js` (Task analytics, quote matching).
  - `/routes/payment.routes.js` (Paystack Escrow integration).
- [ ] Setup structured logging (Pino or Morgan) and centralized error-handling middleware.

### Phase 3: Fintech & Communication Workflows
- [ ] Paystack Webhook endpoint with HMAC SHA-512 signature validation.
- [ ] Automated WhatsApp lead notification trigger when client contacts artisan.
- [ ] Artisan payout transfer via Paystack Transfers API.

### Phase 4: Production Deployment & Observability
- [ ] Containerize backend with Docker.
- [ ] Setup CI/CD pipeline running automated security tests (`api_security_tests.js`).
- [ ] Deploy to Render, Railway, or AWS Lightsail with health checks (`/healthz`).
