# CLAUDE.MD - INV-zen Project Guide

## Project Overview

**INV-zen** is a comprehensive web-based inventory management application for medical supply companies (like Roche). It manages product stock across a central warehouse and multiple hospitals, featuring AI-powered suggestions, barcode scanning, and real-time inventory tracking.

**Repository:** batuhanue/qore.g4
**Primary Branch:** `claude/update-claude-md-h9sV4`

## Technology Stack

### Core Framework
- **Next.js 14.2.35** with App Router (migrating towards Next.js 15+ patterns)
- **React 18.2.0** with TypeScript 5
- **Node.js 22** (uses built-in test runner)

### Backend & Database (Vercel)
- **Neon PostgreSQL** (Vercel Marketplace) — `DATABASE_URL`, server-only, `pg` pool
  - Documents live as JSONB in `qore_documents`; outbox/job tables `qore_outbox`,
    `qore_job_runs`, `qore_worker_leases`
- **Private Vercel Blob** — `BLOB_READ_WRITE_TOKEN`, served through `/api/files`
- **Vercel Cron** — calls `/api/jobs` with `Authorization: Bearer <CRON_SECRET>`
- **No application login** — `src/lib/workspace.ts` is a shared operator identity,
  not a credential. Protect the deployment with Vercel Deployment Protection or
  an access layer in front of it.
- Firebase (SDK, Auth, Firestore, Storage, Functions, FCM) has been removed. Do
  not reintroduce it. Operational contract: `docs/vercel-postgresql.md`.

### UI & Styling
- **Tailwind CSS** - Utility-first styling
- **ShadCN UI** - Component library based on Radix UI
- **Lucide Icons** - Icon library
- **Framer Motion** - Animations
- **Theme System** - CSS variables in `src/app/globals.css` for light/dark modes
- **Design Reference** - the `apple-design` skill is the mandatory standard for all UI work (desktop + mobile). See "Design Reference" below.

### State Management
- **Zustand** - Global state management
- **React Query (@tanstack/react-query)** - Server state management
- **React Context** - Authentication, Global Scanner, Loading states

### AI & Intelligence
- **Gemini** (`@google/generative-ai`) and **OpenAI** clients in `src/lib/ai`
- **Anthropic SDK** (@anthropic-ai/sdk)
- AI query engine (`src/lib/ai/smartQueryEngine.ts`, `src/lib/ai/v2`) reading
  documents through the server-side data layer

### Specialized Features
- **Barcode Processing** - Custom HID scanner integration
- **Document Processing** - jsPDF, docx, mammoth, xlsx
- **QR Codes** - @zxing/library, qrcode
- **3D Graphics** - Three.js with React Three Fiber
- **Maps** - Leaflet with react-leaflet
- **OCR** - Tesseract.js
- **Virtual Scrolling** - @tanstack/react-virtual

## Architecture Patterns

### 1. Single-Page Application Shell
- **Central Hub:** `src/app/page.tsx` is the main orchestrator
- Data is read through `src/lib/data/client.ts` → `/api/data` → PostgreSQL
- Navigation via `currentView` state (AppView type), not URL routing
- Data flows down via props to panel components

### 2. Global Barcode Scanner System
- **Provider:** `GlobalScannerProvider` wraps the entire app
- **Mechanism:**
  - Listens for `keydown` events at capture phase
  - Buffers keystrokes until Enter is pressed
  - Processes 61-character barcodes
  - Callback registration system via `useScannerContext`
- **Usage:** Panels like `AnaPanel` or `SiparisSevkiyatPanel` register callbacks

### 3. Data Layer (PostgreSQL via `/api/data`)
- **Workspace identity:** `src/contexts/auth-context.tsx` exposes the shared
  `workspaceIdentity` from `src/lib/workspace.ts` (super admin, `__legacy__`
  company scope). There is no sign-in, session or password.
- **Client:** `src/lib/data/client.ts` — a document-style API (`collection`,
  `doc`, `query`, `where`, `getDocs`, `writeBatch`, `runTransaction`,
  `onSnapshot`) implemented by the app's own adapter (`factory.ts`, `model.ts`).
  `onSnapshot` polls every 15 s while the page is visible; there is no offline
  cache or offline write queue.
- **Route:** `src/app/api/data/route.ts` → `src/lib/data/postgres.ts`.
  Batches are SERIALIZABLE transactions (max 500 operations, 4 MB request).
  Collections in `src/lib/data/server-only-collections.ts` (calendar OAuth
  tokens/states) are rejected with 403 and are only reachable server-side.
- **Server:** `src/lib/data/admin.ts` (`adminDb`) or `server-client.ts`.
  Never import a server-only module into client components.
- **Files:** `src/lib/data/files.ts` (client) and
  `src/lib/server/storage-bucket.ts` (server, private Blob).

### 4. Loading State Management
- **Global Loading Context:** See `GLOBAL_LOADING_USAGE.md`
- **Synced Loading Hook:** `useSyncedLoading` for coordinated loading states
- Use `useGlobalLoading` for app-wide loading indicators

### 5. Multi-Tenancy (companyId tags)

Documents keep their `companyId` field and existing payloads stay compatible.
Company tags are **record labels, not user access boundaries**: there is no
login, and the shared workspace identity is a super admin with the
`__legacy__` scope, so everyone can access the entire workspace. Access control
is deployment-level (Vercel Deployment Protection or an access proxy).

**Helpers (keep using them so payloads stay consistent):**

1. **Reads** — `scopedQuery()` / `getScopedDocs()` in
   `src/lib/document-helpers.ts`. All hooks in `src/hooks/useDatabaseQueries.ts`
   use them.
2. **Writes** — `withCompanyScope(payload, currentCompanyId)` in
   `src/lib/company-scope.ts` attaches companyId to every new doc.
3. **Background jobs** (`src/lib/jobs`) must propagate the source doc's
   companyId into any notification or derived doc they create.

**When adding a new collection:** use `scopedQuery()` for reads and
`withCompanyScope()` for writes. No rules or index files are needed; if the
collection holds secrets, add it to `SERVER_ONLY_COLLECTIONS` and access it
only through `adminDb`.

**History:** `docs/multi-tenancy-migration.md` and `docs/multi-tenancy-qa.md`
describe the pre-migration claim/rules model and are kept as history only.

### 6. Background Jobs and Outbox

- Job declarations live in `src/lib/jobs` (`runtime.ts` provides
  `onDocumentCreated` / `onDocumentUpdated` / `onDocumentWritten` /
  `onSchedule`). Document changes are written to `qore_outbox` in the same SQL
  transaction; `/api/jobs` processes the queue and scheduled jobs.
- Vercel Cron runs `0 6 * * *` (Hobby plan, once a day). Delivery is
  at-least-once; external calls (mail/WhatsApp) may repeat.
- Request handling and outbox execution stay separate. Never send messages to
  external recipients from tests.

## Key Data Models

Location: `src/lib/types.ts`

### Core Types
- **ProductCode** - Product definitions with stock codes, names, and packaging values
- **DepoStokItem** - Serialized inventory items (central inventory record)
- **Hospital** - Hospital definitions
- **User** - User profiles with roles and accessible views
- **Order** - Shipment orders with status tracking
- **Shipment** - Shipment records
- **ConsumptionRecord** - Product usage tracking
- **EfficiencyData** - Monthly efficiency calculations

### Important Fields
- **miad** - Expiry date format: "dd.MM.yyyy"
- **seriNumarasi** - Serial number (61-character barcode)
- **rafAdresi** - Shelf address in warehouse
- **isShipped** - Boolean flag for shipment status
- **hedefKurum** - Destination hospital name

## Application Panels (Components)

### AnaPanel - Goods Receipt
- Warehouse receiving operations
- Barcode scanning for incoming items
- Duplicate checking (session and database)
- Shelf address assignment
- Delivery note management

### StokYonetimiPanel - Warehouse Stock
- Central warehouse inventory view
- Advanced search/filtering
- Expiry warnings (MIAD alerts)
- Color-coded urgency indicators

### SiparisSevkiyatPanel - Orders & Shipments
- **Tab 1:** Order creation with AI suggestions
- **Tab 2:** Picking & shipment with FIFO/FEFO
- **Tab 3:** Direct transfers without orders
- **Tab 4:** Shipment history

### HastaneYonetimiPanel - Hospital Stock
- Hospital-specific inventory view
- Stock counting feature
- Barcode-based verification
- Stock count session management

### UrunKullanimPanel - Product Consumption
- Record product usage at hospitals
- Barcode scanning for consumption
- Consumption history tracking
- Hospital-specific filtering

### VerimlilikHesaplamaPanel - Efficiency Calculation
- Multi-step wizard for monthly efficiency
- Opening stock, consumption, closing stock
- Cumulative device data integration
- Waste calculation (known/unknown)
- Results visualization with charts

### YonetimPanel - Admin Panel
- Master data CRUD operations
- User management with role assignments
- Product codes, hospitals, addresses
- Bulk Excel import/export

## Design Reference (MANDATORY)

**`.claude/skills/apple-design/` is the single design standard for this project** (mirrored at `.agents/skills/apple-design/` for other agents). It covers **both desktop and mobile** and applies to *every* piece of work that produces an interface:

- product UI — web app, Capacitor/Android build, Electron desktop app, terminal app
- prototypes and demos
- presentations, decks, screenshots, screen recordings, landing/marketing pages

Read it **before** writing or reviewing UI code — not after. Any deviation must be stated explicitly in the PR description with a reason.

| File | Read it when |
| --- | --- |
| `SKILL.md` | Always — core principles: response, direct manipulation, interruptibility, springs, velocity handoff, momentum projection, materials, typography, the eight design foundations |
| `references/desktop.md` | Pointer + keyboard surfaces: hover, focus, shortcuts, windows, dense tables, Electron |
| `references/mobile.md` | Touch surfaces: targets, safe areas, sheets, gestures, haptics, WebView performance |
| `references/adaptive.md` | One component serving both idioms: capability queries, shared APIs, what may differ |
| `references/implementation.md` | This stack: Framer Motion spring presets, tokens, shadcn/Radix, `src/lib/haptics.ts`, performance |
| `references/presentation.md` | Decks, demos, screenshots, marketing pages |
| `references/checklist.md` | Reviewing a PR or self-checking before shipping |

Non-negotiables pulled forward:

1. **Feedback on pointer-down**, continuous through the gesture — never only at the end.
2. **Every animation is interruptible** and animates from the current on-screen value.
3. **Springs from the shared preset table** (`implementation.md` §1) — no ad-hoc `stiffness` values; bounce only after real momentum.
4. **Animate `transform`/`opacity` only** — never layout or `box-shadow`.
5. **Tokens only** (`src/app/globals.css`), verified in light *and* dark.
6. **Touch ≥44pt targets, safe-area insets, dock clearance** on mobile; **hover + `:focus-visible` + full keyboard path** on desktop.
7. **Branch on input capability** (`(hover: hover)` / `(pointer: coarse)`), not user-agent; layout branches on width.
8. **`prefers-reduced-motion` / `-transparency` / `-contrast` paths** are part of "done".
9. **Destructive medical-supply operations** (miad, quantity, kurum assignment) get a preview and explicit confirmation.

## Development Guidelines

### Code Quality
- **TypeScript:** Strict mode enabled
- **Linting:** ESLint with Next.js config
- **Testing:** Node.js built-in test runner
- **Type Checking:** Run `pnpm typecheck` before commits

### Commands
```bash
export QORE_LOCAL_DATABASE=/tmp/qore-local-db  # local PGlite (never in production)
pnpm db:local     # create the local database schema
pnpm dev          # Dev server on port 9002
pnpm build        # Source guards + production build
pnpm typecheck    # TypeScript ratchet (new errors only; do not update the baseline to hide errors)
pnpm lint         # ESLint validation
pnpm test         # Business test suite (Node test runner)
pnpm test:db      # PostgreSQL adapter integration tests
pnpm test:e2e     # Playwright browser/API workflow (loopback + isolated local SQL)
pnpm db:migrate   # Apply schema to DATABASE_URL (runs on Vercel build)
```

### Data Operations
- **Never skip hooks** in git operations
- Client reads/writes go through `src/lib/data/client.ts`; server code uses
  `adminDb` from `src/lib/data/admin.ts`
- SQL transactions and the durable outbox must remain atomic
- Background jobs belong in `src/lib/jobs`, not in request handlers
- ERP/maintenance scripts use `scripts/db/script-store.cjs` (HTTP client for
  `/api/data`, needs `APP_BASE_URL`)
- **Multi-tenancy:** see the "Multi-Tenancy" section above before adding new
  queries or collections

### Best Practices

#### 1. State Management
- Use Zustand for complex global state
- Use React Query for server-side data
- Use Context for cross-cutting concerns (auth, scanner)
- Keep component state local when possible

#### 2. Performance
- Use `@tanstack/react-virtual` for long lists
- Implement session-based grouping for search results
- Debounce search inputs with `lodash.debounce`
- Use React.memo for expensive components

#### 3. Barcode Handling
- Always validate 61-character format
- Parse GTIN, lot, serial, expiry from barcodes
- Check duplicates before processing
- Use `useBarcodeParser` and `useBarcodeFormats` hooks

#### 4. Loading States
- Use global loading context for app-wide operations
- Use local loading for component-specific operations
- Always provide user feedback during async operations
- See `GLOBAL_LOADING_USAGE.md` for detailed patterns

#### 5. Error Handling
- Use `useDatabaseOperation` hook for data operations
- Provide user-friendly error messages
- Log errors for debugging
- Use toast notifications (sonner) for user feedback

#### 6. Date Handling
- Use `date-fns` for date operations
- Store dates as data-layer `Timestamp` values (JSONB-encoded)
- Never compare formatted date strings; parse them first
- Display dates in "dd.MM.yyyy" format (Turkish locale)
- Consider timezone implications

#### 7. Excel Operations
- Use `xlsx` for reading/writing Excel files
- Validate data structure before processing
- Provide templates for bulk uploads
- Handle errors gracefully with user feedback

## Important Files & Directories

```
/src
  /app
    page.tsx              # Main SPA shell
    globals.css           # Theme definitions
  /components
    /ui                   # ShadCN components
    /panels               # Main feature panels
  /contexts
    auth-context.tsx      # Authentication
    ai-context.tsx        # AI features
    loading-context.tsx   # Global loading
  /hooks
    useBarcodeParser.ts   # Barcode utilities
    useGlobalLoading.ts   # Loading state
    useHidScanner.ts      # HID scanner
  /lib
    /data                 # client.ts, admin.ts, postgres.ts, files.ts
    /jobs                 # background jobs + outbox handlers
    workspace.ts          # shared operator identity (no login)
    types.ts              # TypeScript types
  /actions
    stokActions.ts        # Stock operations
    searchActions.ts      # Search operations
  /store
    lbys-data-store.ts    # Zustand store
/scripts/db                # migrate, local DB, script-store HTTP client
/tests                    # Test files (tests/data, tests/e2e, business suites)
/docs
  quality-assurance.md    # QA guidelines
```

## AI Features

- Chat / query engine: `src/lib/ai/chat.ts`, `smartQueryEngine.ts`, `v2/`
- Providers: Gemini (`geminiClient.ts`) and OpenAI (`openaiClient.ts`,
  `OPENAI_API_KEY`, optional `OPENAI_MODEL`)
- Collection guide for the model: `src/lib/ai/collectionSchema.ts`

## Testing Strategy

- **Unit Tests:** Node.js test runner for barcode utilities
- **Type Safety:** TypeScript strict mode
- **Linting:** ESLint with Next.js rules
- **Quality Assurance:** See `docs/quality-assurance.md`

### Supply Chain Workflows
Focus on barcode utilities that power supply-chain operations:
- Barcode parsing and validation
- Serial number generation and tracking
- FIFO/FEFO logic for picking
- Expiry date calculations

## Common Development Tasks

### Adding a New Panel
1. Create component in `/src/components/panels`
2. Add to `AppView` type in types.ts
3. Register in main page.tsx switch statement
4. Add to user permissions in admin panel
5. Update navigation menu

### Adding a New Data Model
1. Define interface in `src/lib/types.ts` (include `companyId?: string`)
2. Pick a collection name (collections are created on first write in
   `qore_documents`; no rules or index files)
3. Add CRUD operations using `scopedQuery()` for reads and
   `withCompanyScope()` for writes
4. If it stores secrets, add it to `SERVER_ONLY_COLLECTIONS` and use `adminDb`
5. Update admin panel for management

### Implementing Barcode Features
1. Use `useScannerContext` for callback registration
2. Parse barcode with `useBarcodeParser`
3. Validate format (61 characters)
4. Check duplicates in current state and the database
5. Provide visual feedback to user

### Adding AI Features
1. Add the handler under `src/lib/ai` (server-side)
2. Set up input/output schemas
3. Write prompt with clear instructions
4. Test with various inputs
5. Integrate into UI with loading states

## Security Considerations

- **Authentication:** none in the app by design — use Vercel Deployment
  Protection or an access proxy; `/api/data`, `/api/files` and AI routes are
  otherwise open to anyone who can reach the deployment
- **Server-only data:** `SERVER_ONLY_COLLECTIONS` are rejected by `/api/data`
- **Secrets:** `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `CRON_SECRET` stay
  server-side; never expose them with a `NEXT_PUBLIC_` prefix
- **Data Validation:** Zod schemas for form validation
- **API Keys:** Environment variables, never commit
- **User Permissions:** Accessible views per user role

## Deployment

- **Vercel:** `vercel.json` runs `pnpm db:migrate && pnpm build` and defines the
  `/api/jobs` cron
- **Environment:** see `env.example` and `docs/vercel-postgresql.md`
- **Health:** `/api/health/admin` must report `ready: true`
- **Packaged terminals:** `NEXT_PUBLIC_API_BASE_URL` points at the Vercel URL

## Recent Changes & Patterns

### Firebase → Vercel/PostgreSQL migration
- Firebase SDKs, rules, emulators, Functions and FCM removed
- Data API, outbox jobs, private Blob files and Vercel Cron added
- See `docs/vercel-postgresql.md`

### Key Patterns to Follow
1. Use the shared data hooks (`useDatabaseQueries.ts`) and document helpers
2. Session-based grouping for search results
3. Virtual scrolling for large datasets
4. Debounced inputs for search/filter operations
5. Global loading context for coordinated states

## Troubleshooting

### Common Issues
1. **Barcode scanner not working:** Check GlobalScannerProvider wrapping
2. **Data API errors:** Check `/api/health/admin`, `DATABASE_URL` and the
   deployment protection settings
3. **Build failures:** Run `pnpm typecheck` to identify issues
4. **State not updating:** Check React Query cache invalidation

### Debug Tools
- React Query Devtools (included in dev mode)
- Local PGlite database (`QORE_LOCAL_DATABASE`, `pnpm db:local`)
- Browser DevTools for network inspection
- Console logs with structured error messages

## Resources

- [Project Brief](PROJECT_BRIEF.md) - Detailed requirements
- [Apple Design Skill](.claude/skills/apple-design/SKILL.md) - Mandatory UI/UX standard (desktop + mobile)
- [Quality Assurance](docs/quality-assurance.md) - Testing guidelines
- [Global Loading Usage](GLOBAL_LOADING_USAGE.md) - Loading state patterns
- [Next.js Documentation](https://nextjs.org/docs)
- [Vercel / PostgreSQL contract](docs/vercel-postgresql.md)
- [Neon on Vercel](https://vercel.com/marketplace/neon)
- [ShadCN UI](https://ui.shadcn.com/)

## Branch Strategy

- **Main Branch:** (not specified in status)
- **Feature Branch:** `claude/update-claude-md-h9sV4`
- Always develop on designated feature branches
- Create descriptive commit messages
- Push to feature branch with `-u origin <branch-name>`

## Notes for Claude AI

When working on this codebase:

0. **Design first:** For any UI, demo, or presentation work, read `.claude/skills/apple-design/` before you start — it is mandatory, and covers desktop and mobile
1. **Read before editing:** Always read files before making changes
2. **Respect architecture:** Follow the SPA shell pattern
3. **Use existing patterns:** Don't reinvent solutions
4. **Test thoroughly:** Run typecheck, lint, and tests
5. **Consider performance:** This is a production medical supply system
6. **Maintain type safety:** TypeScript strict mode is enforced
7. **Follow conventions:** Turkish field names (e.g., miad, kurum, stok)
8. **Check recent PRs:** Learn from recent changes and patterns
9. **Use proper tools:** Leverage hooks and contexts provided
10. **Document decisions:** Update this file when adding major features

---

Last Updated: 2026-12-09
Version: 1.0.0
