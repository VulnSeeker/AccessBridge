It looks like the Markdown formatting got a little scrambled when you copied it (some headings lost their `##`, and the code blocks lost their opening/closing backticks). 

Here is the **fully corrected, pristine Markdown** version. Just click "Copy code" and paste this directly into your GitHub `README.md` file. It will render perfectly.

```markdown
<div align="center">

# 🌉 AccessBridge

**Offline-first infrastructure for organizations operating with unreliable connectivity.**

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Fastify](https://img.shields.io/badge/fastify-%23000000.svg?style=for-the-badge&logo=fastify&logoColor=white)](https://fastify.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Turborepo](https://img.shields.io/badge/Turborepo-EF4444?style=for-the-badge&logo=turborepo&logoColor=white)](https://turbo.build/)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](http://makeapullrequest.com)

*AccessBridge is not just another form app; it is a distributed sync engine that guarantees data integrity even when the internet goes dark. Built for field workers, clinics, and NGOs operating in low-connectivity environments.*

</div>

---

## 🏗 System Architecture

AccessBridge uses a **Local-First** architecture. The UI never blocks waiting for a network request. Data is written to the local device, queued, and synced in the background using an Outbox Pattern and Hybrid Logical Clocks (HLC) to resolve conflicts deterministically.

```mermaid
flowchart LR
    subgraph Client Device (PWA)
        UI[React UI] -->|Instant Write| IDB[(IndexedDB<br/>Local Outbox)]
        IDB -->|Background Sync| SE[Sync Engine]
        SE -.->|Read/Write| HLC[Hybrid Logical Clock]
    end

    subgraph Network
        SE -- "POST /api/sync/push<br/>(Idempotent)" --> API
        API -- "GET /api/sync/pull<br/>(Deltas)" --> SE
    end

    subgraph Backend Infrastructure
        API[Fastify API Server] -->|Validate Zod| DB[(PostgreSQL)]
        DB -->|Main Table| MainRecords[(field_records)]
        DB -->|Append-Only Log| DeltaLog[(deltas)]
        DB -->|Network Retry Safety| Idemp[(idempotency_keys)]
    end

    style UI fill:#4F46E5,color:#fff
    style IDB fill:#f59e0b,color:#fff
    style API fill:#0f172a,color:#fff
    style DB fill:#316192,color:#fff
```

---

## 🚀 The "Why": Engineering Challenges Solved

Building for a stable connection is easy. Building for the field is hard. AccessBridge solves four massive distributed systems problems:

1. **The Outbox Pattern (Zero Data Loss):** All writes go directly to an IndexedDB queue. If the browser crashes, refreshes, or the battery dies, the queue survives and resumes syncing when the app reopens.
2. **Idempotency (Duplicate Prevention):** If a network drops *after* the server saves a record but *before* the client receives the confirmation, the client retries. Every payload includes a client-generated `crypto.randomUUID()`, ensuring the server ignores the duplicate.
3. **Hybrid Logical Clocks (Causal Ordering):** We cannot trust device clocks (users change them). We use HLCs to guarantee that if Event A caused Event B, the server knows A happened first, regardless of what the device clock says.
4. **Conflict Detection (No Silent Overwrites):** Instead of naive Last-Write-Wins (which destroys data), the sync engine compares HLCs. If a field worker edits a record offline that was changed on the server, the API returns a `409 Conflict` payload for manual user review.

---

## 📦 Monorepo Structure

This project is a production-ready **Turborepo** monorepo.

```text
accessbridge/
├── apps/
│   ├── api/            # Fastify backend (Zod validation, Drizzle, PostgreSQL)
│   └── web/            # React PWA (Vite, Tailwind, Zustand, IndexedDB)
├── packages/
│   ├── config/         # Shared Zod environment variable validation
│   ├── db/             # Drizzle ORM schema, migrations, and connection pooling
│   └── sync-engine/    # The core HLC and IndexedDB Outbox logic
├── docker-compose.yml  # Local PostgreSQL instance
└── turbo.json          # Pipeline configuration
```

---

## 🛠️ Quick Start (Local Development)

### Prerequisites
* Node.js (v18+)
* Docker (for PostgreSQL)

### 1. Spin up the Infrastructure
Clone the repo and start the database:
```bash
docker-compose up -d
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup Environment Variables
```bash
cp .env.example .env
```

### 4. Initialize the Database
Generate the SQL schema and push it to Postgres:
```bash
npm run db:generate --workspace=@accessbridge/db
npm run db:migrate --workspace=@accessbridge/db
```

### 5. Start the Full Stack
Turborepo will simultaneously boot the Fastify API (Port 3000) and the Vite React App (Port 5173):
```bash
npm run dev
```

---

## 🧪 How to Test the Offline Sync (The Magic)

To see the distributed architecture in action, follow these steps:

1. Open `http://localhost:5173` in Chrome.
2. Open Chrome DevTools (`F12`) and go to the **Network** tab.
3. Change the throttling preset from **No throttling** to **Offline**.
4. Fill out the "Health Survey" form and click **Save Record Locally**.
    * *Notice:* The UI updates instantly. A banner appears showing "Offline Mode Active" with `1 item pending`.
5. Refresh the page while still offline.
    * *Notice:* The app loads from the Service Worker. The pending item is still in the queue (IndexedDB survives).
6. Change the network throttling back to **No throttling** (Online).
    * *Notice:* The Sync Engine detects the connection, grabs the queue, and pushes it to the Fastify API. The UI updates to "All data synced".
7. Check your PostgreSQL database via `npm run db:studio --workspace=@accessbridge/db` to verify the data landed safely.

---

## 🧠 Architectural Decision Records (ADRs)

* **Why not just use Firebase/Supabase?** While excellent for real-time apps, they assume a persistent connection. AccessBridge handles the "blackout" scenario where a device may be offline for 48 hours, requiring a local queue, HLC ordering, and conflict resolution logic that doesn't rely on server timestamps.
* **Why Deltas instead of full DB pulls?** When a client comes back online, it sends its `lastPulledHlc`. The server returns only the records modified *after* that timestamp. This saves massive amounts of bandwidth for rural field workers on 2G networks.
* **Why TypeScript strictly?** Data shapes change constantly in distributed systems. End-to-end type safety between the IndexedDB schema, the API payload, and the Postgres tables prevents runtime crashes in the field.

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

<div align="center">
  <i>Built to prove that infrastructure engineering can solve real-world problems in underserved contexts.</i>
</div>
```
