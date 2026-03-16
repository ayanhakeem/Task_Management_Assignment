# TaskFlow — Production-Ready Full-Stack Task Manager

A complete, production-grade task management application built with Next.js 14, MongoDB Atlas, JWT authentication, and AES-256 field encryption.

## Live Demo
[Live URL — deploy to Vercel and update here]

## GitHub Repository
[Repo URL here]

---

## Architecture Overview

```
Browser ──► Next.js Edge Middleware (JWT cookie check)
               │
               ├─► App Router Pages (Server Components)
               │     └─► Dashboard reads JWT from cookies server-side
               │
               └─► API Routes (Route Handlers)
                     ├─► withAuth HOF validates JWT on each request
                     ├─► Mongoose queries always scoped to userId
                     └─► AES-256-CBC encrypts title + description at rest
```

**Auth flow:** User logs in → JWT signed → stored in HTTP-only cookie → Edge middleware reads cookie on every navigation → API routes verify JWT on every request.

**Encryption flow:** On task create/edit → title & description encrypted with AES-256-CBC (random IV per operation) → stored as `iv_hex:ciphertext_hex` → decrypted on every read before returning to client.

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Framework | Next.js 14 App Router | SSR + API Routes |
| Styling | Tailwind CSS | Utility-first CSS |
| Database | MongoDB Atlas + Mongoose | Data persistence |
| Auth | JWT + HTTP-only cookies | Secure authentication |
| Encryption | Node.js `crypto` (AES-256-CBC) | Field-level encryption |
| Icons | Lucide React | UI icons |
| Deployment | Vercel + MongoDB Atlas | Production hosting |

---

## Setup Instructions

### Prerequisites
- Node.js 18+
- npm or yarn
- MongoDB Atlas account (free tier works)

### Installation

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd task-manager

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.local.example .env.local
# Edit .env.local with your actual values (see below)

# 4. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Environment Variables

Edit `.env.local`:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/taskmanager?retryWrites=true&w=majority
JWT_SECRET=<generate with: openssl rand -hex 32>
JWT_EXPIRES_IN=7d
AES_SECRET_KEY=<exactly 32 characters, e.g.: MyS3cr3tK3y1234567890123456789012>
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Running Locally

```bash
npm run dev      # Development with hot reload
npm run build    # Production build
npm run start    # Start production server
npm run lint     # ESLint
```

---

## API Documentation

### Authentication

#### POST /api/auth/register
Create a new user account.

**Request:**
```json
{ "name": "Alex Johnson", "email": "alex@example.com", "password": "SecurePass1" }
```

**Success (201):**
```json
{ "success": true, "user": { "id": "...", "name": "Alex Johnson", "email": "alex@example.com" } }
```

**Errors:** 400 (validation), 409 (email exists)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alex","email":"alex@example.com","password":"SecurePass1"}' \
  -c cookies.txt
```

---

#### POST /api/auth/login
Authenticate and receive a session cookie.

**Request:**
```json
{ "email": "alex@example.com", "password": "SecurePass1" }
```

**Success (200):**
```json
{ "success": true, "user": { "id": "...", "name": "Alex", "email": "alex@example.com" } }
```

**Error (401):** `"Invalid email or password"` (same message for not-found and wrong password)

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"alex@example.com","password":"SecurePass1"}' \
  -c cookies.txt
```

---

#### POST /api/auth/logout
Clear the session cookie.

```bash
curl -X POST http://localhost:3000/api/auth/logout -b cookies.txt
```

---

### Tasks (all require auth cookie)

#### GET /api/tasks
List tasks with filtering, search, sorting, and pagination.

**Query params:** `page`, `limit`, `status`, `search`, `sortBy`, `sortOrder`

**Success (200):**
```json
{
  "success": true,
  "data": {
    "tasks": [{ "_id": "...", "title": "My task", "description": "...", "status": "todo", "createdAt": "..." }],
    "pagination": { "total": 42, "page": 1, "limit": 10, "totalPages": 5, "hasNextPage": true, "hasPrevPage": false }
  }
}
```

```bash
curl "http://localhost:3000/api/tasks?page=1&limit=10&status=todo&search=design&sortBy=createdAt&sortOrder=desc" \
  -b cookies.txt
```

---

#### POST /api/tasks
Create a new task.

**Request:**
```json
{ "title": "Design new landing page", "description": "Figma mockup first", "status": "todo" }
```

**Success (201):**
```json
{ "success": true, "data": { "task": { "_id": "...", "title": "Design new landing page", ... } } }
```

```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Design new landing page","description":"Figma first","status":"todo"}' \
  -b cookies.txt
```

---

#### GET /api/tasks/:id
Fetch a single task by ID.

```bash
curl http://localhost:3000/api/tasks/64abc123def456 -b cookies.txt
```

---

#### PUT /api/tasks/:id
Update a task (partial updates supported).

```bash
curl -X PUT http://localhost:3000/api/tasks/64abc123def456 \
  -H "Content-Type: application/json" \
  -d '{"status":"completed"}' \
  -b cookies.txt
```

---

#### DELETE /api/tasks/:id
Delete a task.

```bash
curl -X DELETE http://localhost:3000/api/tasks/64abc123def456 -b cookies.txt
```

---

## Security Implementation Notes

| Measure | Implementation |
|---------|---------------|
| Password hashing | bcrypt with saltRounds: 12 |
| JWT storage | HTTP-only cookie (not localStorage) |
| Cookie flags | `httpOnly`, `secure` (prod), `sameSite: strict` |
| Field encryption | AES-256-CBC with random IV per operation |
| Authorization | Every task query includes `userId` filter |
| Input validation | Server-side on every route, 400 on failure |
| Error messages | Generic auth errors prevent user enumeration |
| JWT payload | Only `{ id, email }` — no sensitive data |
| Secrets | Environment variables only, never hardcoded |
| Injection prevention | Mongoose parameterized queries |
| Strict mode | Mongoose `strict: true` rejects unknown fields |
| CORS | Next.js same-origin defaults |

---

## Deployment

### MongoDB Atlas Setup
1. Create a free cluster at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create a database user with read/write permissions
3. Whitelist IP `0.0.0.0/0` (required for Vercel's dynamic IPs)
4. Get connection string: `mongodb+srv://user:pass@cluster.mongodb.net/taskmanager?retryWrites=true&w=majority`

### Vercel Deployment
```bash
# 1. Install Vercel CLI
npm i -g vercel

# 2. Deploy
vercel

# 3. Set environment variables in Vercel Dashboard:
#    Settings → Environment Variables → Add:
#    MONGODB_URI, JWT_SECRET, JWT_EXPIRES_IN, AES_SECRET_KEY, NEXT_PUBLIC_APP_URL
```

Or connect your GitHub repo to Vercel for automatic deployments.

---

## Database Schema

### User
| Field | Type | Constraints |
|-------|------|-------------|
| _id | ObjectId | Auto-generated |
| name | String | Required, 2–50 chars |
| email | String | Required, unique, lowercase, validated |
| password | String | bcrypt hashed, never returned |
| createdAt | Date | Auto (timestamps) |
| updatedAt | Date | Auto (timestamps) |

### Task
| Field | Type | Constraints |
|-------|------|-------------|
| _id | ObjectId | Auto-generated |
| userId | ObjectId | Required, ref: User, indexed |
| title | String | Required, AES-encrypted at rest |
| description | String | Optional, AES-encrypted at rest |
| status | String | enum: todo/in-progress/completed |
| createdAt | Date | Auto (timestamps) |
| updatedAt | Date | Auto (timestamps) |

**Indexes:** `{ userId: 1, status: 1 }` compound, `{ userId: 1, createdAt: -1 }`
