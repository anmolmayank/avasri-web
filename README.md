# Avasri Web — Property Management Frontend

Avasri is a property-management application for Owners and Tenants. The React frontend provides role-specific workspaces for tenant records, rental agreements, user access, and maintenance requests, along with **Avasri Assistant**, an in-app help chatbot that answers questions about using Avasri and can suggest the relevant page.

> **Repository:** `avasri-web`  
> **Frontend development URL:** usually `http://localhost:5173`  
> **Node API base URL:** `http://localhost:3000/api/v1`

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Roles and page access](#roles-and-page-access)
- [Run locally](#run-locally)
- [Environment configuration](#environment-configuration)
- [Avasri Assistant](#avasri-assistant)
- [Project structure](#project-structure)
- [Quality checks](#quality-checks)
- [Troubleshooting](#troubleshooting)
- [Learning glossary](#learning-glossary)

## Brand identity

- **Name:** Avasri
- **Tagline:** From land to living.
- **Primary green:** `#285C49`
- **Soft sage:** `#E7EEE5`
- **Application background:** `#F4F7F2`

The shared Material UI theme and reusable brand mark keep the login page, Owner workspace, Tenant portal, property selector, browser title, and favicon aligned.

## Features

### Authentication and property selection

- Login and registration screens.
- Bearer-token-based API requests.
- Current-user lookup through the Node API.
- Property selection for accounts with more than one membership.
- Pending-access experience when an account has not been granted property access.
- Role-aware landing pages and protected client routes.

The frontend uses the role and memberships returned by the backend. The backend remains the security boundary: hiding a link or protecting a React route does **not** replace server-side authorization.

### Owner workspace

- Owner dashboard with a summary based on the available tenant data.
- Tenant list, creation, editing, and supported tenant actions.
- Rental-agreement upload, download, deletion, and agreement coverage view.
- User and property-membership management.
- Maintenance-ticket review and status management where supported by the backend.
- Reports and Settings pages currently act as placeholders for future functionality.

### Tenant portal

- Read-only access to the signed-in Tenant's own details.
- Read-only access to their own rental agreement.
- Maintenance-ticket status tracking.
- Create a maintenance request.

Tenant ticket responses and UI must remain status-only. Ticket descriptions, attachments, internal notes, and Owner actions are not for Tenant display. The backend must verify ownership for every tenant-scoped request.

### Avasri Assistant

- Floating chat widget available to authenticated users.
- Conversation UI with loading and error feedback.
- App-only help for Avasri features and workflows.
- Optional navigation button that opens a relevant in-app page.
- Role-aware navigation suggestions for Owner and Tenant workspaces.

The assistant is a help and navigation feature; it does not read or modify live tenant, agreement, or ticket records. See [Avasri Assistant](#avasri-assistant) for the scope policy and its current limitations.

## Technology stack

| Technology | Purpose |
|---|---|
| React 19 | UI components and client-side rendering |
| TypeScript | Static typing |
| Vite | Local development server and production build |
| React Router | Client-side routes and navigation |
| Material UI | UI components, styling, and theme |
| Redux Toolkit | Shared application state infrastructure |
| RTK Query | API requests, mutation state, and cache behavior |
| React Hook Form | Form state management |
| Zod | Input validation schemas |

The versions in `package.json` and `package-lock.json` are the source of truth.

## Architecture

```text
Browser
  └─ React + TypeScript
      ├─ React Router (Owner/Tenant routes)
      ├─ Material UI components and Avasri theme
      ├─ React Hook Form + Zod (forms)
      └─ RTK Query + shared baseApi
           ├─ Authorization: Bearer <token>
           └─ X-Property-Id: <selected property>
                  |
                  v
             Node.js / Express API
                  |
                  v
             FastAPI AI microservice (chat only)
                  |
                  v
             Ollama local model
```

**Keep API requests in feature endpoint modules.** `baseApi` provides the base URL and adds the current access token and selected property header. Chat, tenant, authentication, user, and maintenance features inject their endpoints into that shared API instance.

## Roles and page access

The current route map is defined in `src/routes/AppRoutes.tsx` and `src/shared/constants/routes.constants.ts`.

| Workspace | Route | Purpose |
|---|---|---|
| Shared | `/login` | Sign in / registration |
| Shared | `/select-property` | Choose a property membership |
| Shared | `/pending-access` | Explain that access is pending |
| Owner | `/owner/dashboard` | Owner overview |
| Owner | `/owner/tenants` | Tenant management |
| Owner | `/owner/agreements` | Agreement coverage |
| Owner | `/owner/maintenance-tickets` | Review tickets and manage status |
| Owner | `/owner/users` | User and property-membership management |
| Owner | `/owner/reports` | Placeholder for future reporting |
| Owner | `/owner/settings` | Placeholder for future settings |
| Tenant | `/tenant/dashboard` | Tenant overview |
| Tenant | `/tenant/my-details` | Read-only personal/tenancy details |
| Tenant | `/tenant/my-agreement` | Read-only agreement access |
| Tenant | `/tenant/maintenance-tickets` | Ticket status tracking |
| Tenant | `/tenant/maintenance-tickets/new` | Create a maintenance request |

An account's role is scoped to a property membership; the same account could hold different roles in different properties. The Node API resolves the active membership and role from the authenticated identity and `X-Property-Id`. Never treat browser state or a client-supplied role as authorization.

## Run locally

### Prerequisites

- A supported Node.js and npm version for the current `package.json` / lockfile.
- The `avasri-api` backend running and reachable.
- For chatbot responses, FastAPI, its required database connection, and Ollama must also be running.

### 1. Install packages

Run from the frontend repository root—the directory containing `package.json`:

```bash
npm ci
```

`npm ci` installs the exact versions recorded in `package-lock.json` and is recommended for a repeatable setup.

### 2. Configure the frontend API URL

Create `.env.local` in the frontend root:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

The `/api/v1` suffix is important because feature endpoint paths such as `/auth/login`, `/tenants`, and `/chat` are appended to this base URL.

Vite variables beginning with `VITE_` are included in the client bundle and can be inspected by users. **Never store passwords, JWT signing secrets, database credentials, or private API keys in this file.**

If the backend's CORS origin is configured for a different frontend port, update the backend's `CLIENT_URL` to match the exact local origin that Vite prints.

### 3. Start the frontend

```bash
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). Keep the terminal open while using the development server.

### 4. Production build / preview

```bash
npm run build
npm run preview
```

The build runs TypeScript's project build before Vite creates the production assets. `preview` serves the built assets locally; it is not a production hosting server.

## Environment configuration

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3000/api/v1` | Base URL of the Node API |

Restart Vite after changing `.env.local`; Vite reads environment variables at startup/build time.

## Avasri Assistant

### Request flow

```text
ChatPage / ChatWidget
       |
       v
RTK Query: sendChatMessage
       |
       | Authorization + X-Property-Id
       v
POST /api/v1/chat (Node API)
       | authenticates account and resolves active property membership
       v
FastAPI POST /api/v1/chat
       | scope gate + Avasri-specific system prompt
       v
Ollama (local model)
       |
       v
Response { message, provider, navigation? }
       |
       v
React renders answer and optional in-app navigation button
```

### Request and response contract

The browser sends the user's message only:

```http
POST /api/v1/chat
Authorization: Bearer <access-token>
X-Property-Id: <selected-property-id>
Content-Type: application/json
```

```json
{ "message": "How do I add a tenant?" }
```

The Node API resolves the role from the active membership and passes that trusted role to FastAPI. The client must not send its own role as an authorization claim.

A successful Node API response uses the standard response envelope. `data` contains the answer and provider, plus an optional navigation object:

```json
{
  "success": true,
  "message": "Chat response generated successfully",
  "data": {
    "message": "Open the Tenants page to manage tenant records.",
    "provider": "ollama",
    "navigation": { "label": "Open Tenants", "path": "/owner/tenants" }
  },
  "meta": {}
}
```

The navigation `path` is chosen from a predefined Owner/Tenant route allow-list in the backend; it is not an arbitrary URL generated by the model. React Router performs the in-app navigation when the user clicks the button.

### Scope policy and limitations

Avasri Assistant is intended to answer questions only about using Avasri's documented pages, roles, navigation, and workflows. The Python service has a deterministic keyword-based scope gate that refuses common unrelated topics before calling Ollama, and an Avasri-specific system prompt provides a second layer of guidance.

This is a layered first implementation—not a perfect semantic guarantee. Keyword gates can miss unusual phrasing or incorrectly classify ambiguous wording. Keep the scope vocabulary aligned with the product and add regression tests for off-topic and prompt-injection attempts. Do not describe the assistant as a general-purpose chatbot.

Current chatbot limitations:

- It provides help text and page navigation only; it does not access live property/tenant data through chat.
- It cannot create tenants, upload agreements, submit tickets, or change records on the user's behalf.
- It must not reveal another user's data or Tenant-hidden ticket details.
- It must be used through the authenticated Node API, not by calling FastAPI or Ollama directly from the browser.

For implementation detail, see `docs/REACT_AI_CHATBOT_INTEGRATION.md` and the backend's `docs/AVASRI_APP_ONLY_CHATBOT.md`.

## Project structure

```text
src/
├── app/
│   ├── api/                 # shared RTK Query baseApi
│   ├── hooks/               # typed Redux hooks
│   ├── layouts/             # shared Owner/Tenant shell
│   └── store/               # Redux store and reducers
├── features/
│   ├── auth/                # login, registration, property selection
│   ├── chat/                # Assistant API, types, UI/widget
│   ├── dashboard/           # Owner overview and agreements
│   ├── maintenance/         # ticket UI/API
│   ├── tenant/              # tenant management and Tenant portal
│   └── users/               # Owner user/membership management
├── routes/                  # application routes and role guards
├── shared/                  # shared components, constants, types, utilities
├── theme/                   # Material UI theme
├── App.tsx
└── main.tsx
```

Organize new work by feature and avoid creating placeholder files/folders solely to match the diagram.

## Quality checks

Scripts from the current `package.json`:

```bash
npm run typecheck  # TypeScript checks without emitting files
npm run lint       # ESLint
npm run build      # TypeScript project build + Vite production build
npm run check      # typecheck + lint + build
```

Before committing, test at least:

- [ ] Login and current-user lookup.
- [ ] Property selection for an account with multiple memberships.
- [ ] Owner routes and Tenant routes are correctly separated.
- [ ] Tenant pages only show the current Tenant's details and ticket statuses.
- [ ] Agreement and maintenance workflows match the backend endpoints available.
- [ ] Assistant answers an Avasri question and offers the expected page button.
- [ ] An unrelated chatbot question receives an Avasri-only refusal.
- [ ] Clicking a navigation suggestion opens a permitted in-app route.
- [ ] `npm run check` succeeds.

## Troubleshooting

| Symptom | What to check |
|---|---|
| API/network error | Confirm Node is running and `VITE_API_BASE_URL` includes `/api/v1`. |
| CORS error | Set backend `CLIENT_URL` to Vite's exact origin, then restart Node. |
| `401` response | Sign in again and verify the access token is current. |
| `403` for property-scoped call | Confirm the account has active access to the selected property. |
| Chat unavailable | Check Node logs, then FastAPI health/docs and Ollama service/model. |
| Environment change is ignored | Restart Vite after changing `.env.local`. |
| Lint reports a floating Promise | Handle the Promise with `await`/`try-catch`, attach a rejection handler, or use `void` only when deliberately ignoring a Promise that handles its own failures. |

## Learning glossary

- **Frontend:** the interface that runs in the browser.
- **API:** the HTTP interface the frontend uses to exchange data with the backend.
- **RTK Query:** Redux Toolkit's request/cache layer; feature modules inject endpoint definitions into `baseApi`.
- **JWT:** a signed token used by the API to identify the caller. It does not automatically grant access to every property.
- **Property membership:** the relationship between an account and one property, including the role and access status.
- **CORS:** browser policy that controls which web origins may call the API.
- **Ollama:** the local model runtime; the browser should never call it directly.
