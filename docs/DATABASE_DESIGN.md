# EXAMLY Database Design

## Collections & Schemas

### 1. `users` (`User`)

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `name` | String | Required, trimmed, 2–80 chars |
| `email` | String | Required, trimmed, lowercase, unique index |
| `password` | String | Required, bcrypt (`cost = 12`), `select: false` |
| `role` | String | Enum `['student', 'admin']`, default `'student'` |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

**Indexes:**
- `{ email: 1 }` (`unique: true`)
- `{ role: 1 }` (supports student count queries)

### 2. `questions` (`Question`)

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `questionText` | String | Required, 5–2000 chars |
| `options` | `[String]` | Required, exactly 4 non-empty strings |
| `correctOptionIndex` | Number | Integer `0..3` |
| `explanation` | String | Required, 3–2000 chars |
| `category` | String | Required, 2–60 chars |
| `difficulty` | String | Enum `['easy', 'medium', 'hard']`, default `'medium'` |
| `isActive` | Boolean | Default `true` |
| `seedKey` | String | Optional deterministic key for idempotent seeding |

**Indexes:**
- `{ isActive: 1, category: 1 }`
- `{ createdAt: -1 }`
- `{ seedKey: 1 }` (`unique: true, sparse: true` — allows admin-created questions without `seedKey`)

### 3. `attempts` (`Attempt`)

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `userId` | ObjectId (`User`) | Required |
| `status` | String | Enum `['in_progress', 'submitted']` |
| `questions` | `[AttemptQuestion]` | Embedded snapshot array of length 10 (`questionId`, `questionText`, `options`, `correctOptionIndex`, `explanation`, `category`, `difficulty`, `selectedOptionIndex`) |
| `startedAt` | Date | Server timestamp |
| `expiresAt` | Date | Server deadline (`startedAt + 10m`) |
| `submittedAt` | Date | Nullable, capped at `expiresAt` on auto-expiry |
| `score`, `correctCount`, `wrongCount`, `unansweredCount`, `timeTakenSeconds` | Number | Computed server-side on finalization |

**Indexes:**
- `{ userId: 1 }` with `unique: true, partialFilterExpression: { status: 'in_progress' }` (guarantees at most 1 active attempt per student)
- `{ userId: 1, createdAt: -1 }` (paginated history)
- `{ status: 1, submittedAt: -1 }` (admin analytics and recent submissions)
- `{ userId: 1, status: 1, submittedAt: -1 }` (student performance analytics)

### 4. `auditlogs` (`AuditLog`)

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `actorId` | ObjectId (`User`) | Nullable (unauthenticated events) |
| `eventType` | String | Enum of 12 security/lifecycle events |
| `action` | String | Dotted action identifier (e.g., `exam.submit`) |
| `resourceType` | String | Target entity/route type |
| `resourceId` | String | Nullable resource identifier |
| `outcome` | String | Enum `['success', 'failure', 'denied']` |
| `requestId` | String | Request correlation identifier |
| `timestamp` | Date | Event time |
| `metadata` | Mixed | Sanitized non-secret context |

**Indexes:**
- `{ timestamp: -1 }`
- `{ eventType: 1, timestamp: -1 }`
- `{ action: 1, timestamp: -1 }`
- `{ actorId: 1, timestamp: -1 }`

**Immutability:** Mongoose pre-hooks reject `updateOne`, `updateMany`, `findOneAndUpdate`, `replaceOne`, `deleteOne`, `deleteMany`, and `findOneAndDelete`.
