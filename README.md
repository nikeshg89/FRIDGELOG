# FRIDGELOG – Food Expiry Intelligence System

[![GitHub Repository](https://img.shields.io/badge/GitHub-FRIDGELOG-14452F?style=flat-square&logo=github)](https://github.com/nikeshg89/FRIDGELOG)
[![Stack](https://img.shields.io/badge/Stack-MERN-2E7D57?style=flat-square)](https://github.com/nikeshg89/FRIDGELOG)
[![AI](https://img.shields.io/badge/AI-Google%20Gemini%20(%40google%2Fgenai)-1B5E3F?style=flat-square)](https://ai.google.dev/)

**GitHub Repository:** [https://github.com/nikeshg89/FRIDGELOG](https://github.com/nikeshg89/FRIDGELOG)

---

## 1. Project Name and Description

**FRIDGELOG – Food Expiry Intelligence System** is a full-stack MERN web application designed to help households track grocery inventory, monitor recorded expiry dates, reduce avoidable food waste, and discover practical recipes using ingredients they already own.

### Problem Statement

Households frequently lose track of groceries stored across refrigerators, freezers, and pantries. Without timely visibility into which items are nearing their printed expiry dates, usable ingredients are forgotten until they spoil—resulting in unnecessary food waste and wasted grocery spending.

### How FRIDGELOG Solves It

- **Organized Pantry Inventory:** Users store each food item with quantity, unit, category, storage location, purchase date, expiry date, optional purchase price, barcode, and notes.
- **Automated Expiry Classification:** A backend expiry engine classifies active items by calendar day (`Expired`, `Expiring Today`, `Expiring Soon`, `Upcoming`, `Fresh`, or `Consumed`) and assigns a 0–100 priority score.
- **AI-Assisted Cooking Suggestions:** Google Gemini (`@google/genai`) analyzes non-expired pantry items on the backend—prioritizing items approaching their recorded expiry dates—to generate structured, personalized recipes with missing-ingredient detection. When Gemini is unavailable, FRIDGELOG falls back deterministically to a local catalog of **107 Indian recipes**.

### Objectives

1. Provide a clean, responsive, and secure full-stack pantry management application.
2. Automatically classify and prioritize items approaching their entered expiry dates.
3. Reduce waste by connecting expiring ingredients directly to AI recipe generation and shopping lists.
4. Track real consumption and expiry patterns through interactive charts without fabricating statistics.

> **Important Food-Safety Disclaimer:** Inventory reminders in FRIDGELOG are based solely on the expiry dates entered by the user. The application cannot determine whether food is safe to eat; actual food safety depends on product condition, storage temperature, and manufacturer guidance. AI-generated and catalog recipes are for culinary inspiration only and do not guarantee food safety.

---

## 2. Features and Functionality

Every item below has been verified against the repository source code.

### Fully Implemented Features

| Feature Area | Verified Functionality |
| --- | --- |
| **Authentication & Security** | User registration, login, logout, password hashing (`bcryptjs`), JWT stored in HTTP-only cookies, origin-based CSRF check (`csrfOriginCheck`), rate limiting, `helmet`, `cors` with credentials, and strict per-user data ownership checks. |
| **Live Dashboard** | 8 overview KPI cards driven by MongoDB aggregations/logs, expiry bucket cards (`Expired`, `Expiring Today`, `Within 3 Days`, `Within 7 Days`), 14-day expiry timeline chart, 6-month consumption vs. expired chart, recently added products table, and quick action links. |
| **Smart Pantry Management** | Full CRUD (add, view details, edit, delete), inline quantity `+`/`-` adjustments, mark full quantity as consumed, search (product name/notes/barcode), filters (category, storage location, status), sorting (priority, expiry asc/desc, name, newest), optional purchase price tracking, catalog autocomplete (`119` Indian household products), and explicit confirmation if `expiryDate < purchaseDate`. |
| **Expiry Tracker & Engine** | Calendar-day classification in a configurable timezone (`APP_TIMEZONE`, default `Asia/Kolkata`), 0–100 priority scoring based on proximity and quantity, grouped UI view by urgency bucket, and one-click consume action. |
| **Notification Center** | Deduplicated notification generation (`userId` + `dedupeKey` unique index) for `expired`, `expiring_today`, `expiring_soon`, `low_stock`, and daily `recipe_suggestion` alerts, plus read/unread filters, mark single read, mark all read, delete, and live sidebar/header badge count. |
| **AI Recipe Assistant (Gemini)** | Backend-only `@google/genai` integration via `POST /api/recipes/ai-generate`, personal-data stripping, expiry-first sorting before slicing, Gemini structured JSON `responseSchema`, Zod output validation, 20-second timeout, sanitized error logging, live **Gemini AI Active / Local Fallback Mode** indicator, priority expiring-items bar, alternative generation, save/delete favorites, and one-click add missing ingredients to shopping list. |
| **Local Recipe Catalog & Matcher** | `107` Indian recipes in `seed/indianRecipes.json` powering deterministic pantry matching (`POST /api/recipes/match`) with match percentage, missing ingredients, and expiring-ingredient prioritization. Automatically acts as fallback if Gemini is unconfigured, times out, fails validation, or returns an upstream error. |
| **Analytics Dashboard** | Interactive Recharts visualizations (monthly consumption vs. waste bar chart, waste rate trend line chart, expired vs. consumed by category bar chart, active pantry distribution donut chart) with date-range filters (`30d`, `3m`, `6m`, `1y`, `all`) and honest empty states when insufficient data exists. |
| **Shopping List Management** | Per-user CRUD, purchased/pending toggle, search, category and status filters, recipe-missing-ingredient import, and one-click import of low-stock pantry items. |
| **Barcode Lookup** | Backend Open Food Facts API v2 proxy (`GET /api/products/barcode/:barcode`) with polite `User-Agent`, 7-second timeout, manual-entry fallback, and attribution metadata. External data is never treated as verified expiry information. |
| **User Settings** | Update display name, change password (verifies current password), toggle notification preferences by alert type, choose currency (`INR` / `USD`), switch theme (`Light` / `Dark` / `System`), and sign out. |
| **Health Check Endpoint** | `GET /api/health` returning API status, `message: "FRIDGELOG API is healthy"`, live MongoDB connection state (`connected` / `disconnected`), timezone, and timestamp. |
| **Automated Backend Tests** | `20` unit and integration tests across `server/tests/` (`engines.test.js`, `gemini.test.js`, `api.test.js`) using Node.js built-in test runner (`node --test`) and `supertest`. |

### Partially Implemented / Environment-Dependent Notes

- **Live Deployment:** No production deployment URL is configured or verified in this repository; the application is currently verified for local execution.
- **Screenshots:** No captured application screenshots are currently committed in the repository. Placeholder slots have been prepared in `docs/screenshots/`.
- **Product Images:** The `FoodItem` model stores an optional `image` URL (populated via Open Food Facts when available); direct file upload storage is not implemented.
- **Quantity Adjustments vs. Partial Consume:** The backend API (`PATCH /api/food/:id/consume`) supports partial quantity consumption, while the current pantry UI button consumes the remaining quantity in one click.
- **Frontend `date-fns`:** `date-fns` is installed in `client/package.json`, though current UI date formatting uses native `Intl.DateTimeFormat` and `Date` helpers in `client/src/utils/constants.js`.
- **Browser Camera Barcode Scanning:** Barcode lookup supports typing/pasting numeric barcodes; live camera scanning is listed under future improvements.

---

## 3. Technologies Used

Every package listed below was verified in `client/package.json` and `server/package.json`.

### Frontend (`client/`)
- **React** (`^18.3.1`) & **React DOM** (`^18.3.1`)
- **Vite** (`^6.0.7`)
- **Tailwind CSS** (`^3.4.17`), **PostCSS**, **Autoprefixer**
- **React Router DOM** (`^7.1.1`)
- **Axios** (`^1.7.9`)
- **Lucide React** (`^0.469.0`)
- **Recharts** (`^2.15.0`)
- **React Hook Form** (`^7.54.2`) & **@hookform/resolvers** (`^3.9.1`)
- **Zod** (`^3.24.1`)
- **date-fns** (`^4.1.0`) *(installed in `client/package.json`)*
- **react-hot-toast** (`^2.4.1`)

### Backend (`server/`)
- **Node.js** (ES Modules, `"type": "module"`)
- **Express.js** (`^4.21.2`)
- **MongoDB** (Atlas or local MongoDB) & **Mongoose** (`^8.9.5`)
- **JSON Web Token (`jsonwebtoken`)** (`^9.0.2`)
- **bcryptjs** (`^2.4.3`)
- **Helmet** (`^8.0.0`)
- **CORS** (`^2.8.5`)
- **Express Rate Limit** (`^7.5.0`)
- **Cookie Parser** (`^1.4.7`)
- **dotenv** (`^16.4.7`)
- **Zod** (`^3.24.1`)

### AI & External APIs
- **Google Gemini API** via the official **`@google/genai`** SDK (`^1.0.0`, installed `1.52.0`)
- **Open Food Facts API v2** (server-side HTTP lookup via Node.js built-in `fetch`)

### Testing
- **Node.js Built-in Test Runner** (`node --test`)
- **Supertest** (`^7.0.0`)

---

## 4. Application Architecture

```mermaid
flowchart TD
    User["User (Web Browser)"]
    Frontend["React + Vite + Tailwind Frontend<br/>(localhost:5173)"]
    Axios["Axios API Client<br/>(withCredentials + /api proxy)"]
    Express["Node.js + Express REST API<br/>(localhost:5000)"]
    Middleware["Security & Middleware<br/>(Helmet, CORS, Rate Limit,<br/>JWT Cookie Auth, CSRF Origin Check, Zod)"]
    Services["Business Logic & Services<br/>(Expiry Engine, Recipe Matcher,<br/>Notifications, Waste Logs)"]
    MongoDB[("MongoDB Atlas<br/>(Users, FoodItems, FoodProducts,<br/>Recipes, WasteLogs, ShoppingList, Notifications)")]
    Gemini["Google Gemini API<br/>(@google/genai · Server-side only)"]
    OFF["Open Food Facts API v2<br/>(Barcode Metadata Lookup)"]
    SeedJSON["Local Seed Fallback<br/>(seed/indianRecipes.json)"]

    User --> Frontend
    Frontend --> Axios
    Axios --> Express
    Express --> Middleware
    Middleware --> Services
    Services --> MongoDB
    Services --> Gemini
    Services --> OFF
    Services -. "Fallback when Gemini unavailable" .-> SeedJSON
```

### Layer Responsibilities

- **Frontend (`client/`):** Renders the responsive dashboard UI, validates forms with React Hook Form + Zod, manages session state and theme preference via `AuthContext`, and communicates with the backend exclusively through Axios with HTTP-only cookies.
- **Backend (`server/`):** Enforces authentication, CSRF origin checks, rate limiting, and request validation; runs the expiry intelligence engine, deterministic recipe matcher, notification deduplication, and waste logging; proxies all third-party API calls so no secrets ever reach the browser.
- **Database (MongoDB Atlas via Mongoose):** Stores user accounts, pantry inventory, consumption/expiry logs, shopping items, deduplicated notifications, and seeded food product / recipe catalogs with compound indexes and strict per-user scoping.
- **External Integrations:** Google Gemini generates structured recipes from sanitized pantry data; Open Food Facts resolves barcode product metadata with explicit attribution.

---

## 5. Project Folder Structure

Only directories and files that exist in this repository are shown below.

```text
FRIDGELOG/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # DisclaimerBanner, EmptyState, ErrorState, LoadingState, Modal, StatusBadge
│   │   │   ├── layout/          # AppLayout (collapsible sidebar, top bar, search, notifications, profile menu)
│   │   │   └── pantry/          # FoodDetailModal, FoodItemModal (catalog autocomplete + barcode lookup)
│   │   ├── context/             # AuthContext (session, theme, unread notification count)
│   │   ├── pages/               # AuthPages, DashboardPage, PantryPage, ExpiryTrackerPage, RecipesPage, AnalyticsPage, ShoppingListPage, NotificationsPage, SettingsPage
│   │   ├── services/            # api.js (Axios client & typed endpoint wrappers)
│   │   ├── utils/               # constants.js (categories, units, status styles, formatters)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── docs/
│   └── screenshots/             # Placeholder directory for README screenshots (.gitkeep)
├── screenshots/                 # Original empty placeholder directory (.gitkeep)
├── seed/
│   ├── foodProducts.json        # 119 Indian household food products catalog
│   ├── indianRecipes.json       # 107 Indian recipes for matching & AI fallback
│   └── seedDatabase.js          # Idempotent upsert script (supports --demo flag)
├── server/
│   ├── src/
│   │   ├── config/              # db.js, env.js (loads server/.env & normalizes GEMINI_MODEL)
│   │   ├── controllers/         # analytics, auth, dashboard, food, notification, product, recipe, shopping
│   │   ├── middleware/          # authMiddleware.js, errorMiddleware.js
│   │   ├── models/              # FoodItem, FoodProduct, Notification, Recipe, ShoppingList, User, WasteLog
│   │   ├── routes/              # analyticsRoutes, authRoutes, dashboardRoutes, foodRoutes, notificationRoutes, productRoutes, recipeRoutes, shoppingRoutes
│   │   ├── services/            # expiryEngine, geminiService, notificationService, openFoodFactsService, recipeMatchingEngine, wasteLogService
│   │   ├── utils/               # ApiError.js, constants.js, dateUtils.js
│   │   ├── validators/          # schemas.js (Zod schemas)
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                   # api.test.js, engines.test.js, gemini.test.js
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── .gitignore
└── README.md
```

---

## 6. Setup and Installation Instructions

All instructions below are tested for **Windows PowerShell** and **VS Code**.

> **Windows PowerShell Tip:** If PowerShell blocks `npm.ps1` due to execution policy restrictions, use `npm.cmd` instead of `npm` (as shown in all commands below).

### Prerequisites

- **Node.js** (v18+ recommended; project verified on Node.js `v24.14.0` and npm `11.9.0`)
- **Git**
- **MongoDB Atlas account** (or a local MongoDB instance)
- **Google Gemini API key** *(optional for basic browsing/fallback, required for live AI generation)*

### Step 1: Clone the Repository

```powershell
git clone https://github.com/nikeshg89/FRIDGELOG.git
cd FRIDGELOG
```

### Step 2: Install Dependencies

Install server and client dependencies separately using the existing `package.json` files:

```powershell
npm.cmd install --prefix server
npm.cmd install --prefix client
```

### Step 3: Configure Environment Variables

Create `server/.env` from the provided template [`server/.env.example`](server/.env.example):

```powershell
Copy-Item server\.env.example server\.env
```

Open `server/.env` in VS Code and configure your values (all variable names below match `server/.env.example` and `server/src/config/env.js`):

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
APP_TIMEZONE=Asia/Kolkata

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite

DEMO_USER_NAME=Demo Student
DEMO_USER_EMAIL=demo@fridgelog.app
DEMO_USER_PASSWORD=your_demo_password

OPEN_FOOD_FACTS_USER_AGENT=FridgeLog/1.0 (student-portfolio-project)
```

> **Security Warning:** Never commit `server/.env`, API keys, MongoDB connection strings, JWT secrets, or passwords to GitHub. Both `.gitignore` and `server/.gitignore` already exclude `.env` and `.env.local`. Never place `GEMINI_API_KEY` inside `client/` or any `VITE_` variable.

---

## 7. Instructions to Run the Application

### Startup Sequence

1. **Seed the database (recommended on first setup):**
   ```powershell
   # Inserts 119 food catalog products + 107 Indian recipes (idempotent, no duplicates)
   npm.cmd run seed --prefix server

   # Optional: also creates a labeled demo user + sample pantry items
   npm.cmd run seed:demo --prefix server
   ```
   *(If you run `seed:demo`, it creates the demo account configured by `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD` in `server/.env`.)*

2. **Start the backend server (Terminal 1):**
   ```powershell
   npm.cmd run dev --prefix server
   ```
   Backend runs at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

3. **Start the frontend dev server (Terminal 2):**
   ```powershell
   npm.cmd run dev --prefix client
   ```
   Frontend runs at `http://localhost:5173`. Vite proxies all `/api/*` requests to `http://localhost:5000`.

### Available Scripts

| Scope | Command | Purpose |
| --- | --- | --- |
| Server | `npm.cmd run dev --prefix server` | Run backend with `node --watch src/server.js` |
| Server | `npm.cmd start --prefix server` | Run backend in standard mode |
| Server | `npm.cmd run seed --prefix server` | Seed catalog products and Indian recipes (idempotent) |
| Server | `npm.cmd run seed:demo --prefix server` | Seed catalogs plus labeled demo account and sample inventory |
| Server | `npm.cmd test --prefix server` | Run unit & REST integration tests (`node --test tests/*.test.js`) |
| Client | `npm.cmd run dev --prefix client` | Run Vite dev server on `http://localhost:5173` |
| Client | `npm.cmd run build --prefix client` | Create production bundle in `client/dist/` |
| Client | `npm.cmd run preview --prefix client` | Preview built frontend locally |

### Basic Verification & Troubleshooting

- **Check backend health:**
  ```powershell
  Invoke-RestMethod http://localhost:5000/api/health
  ```
  Expected response includes `"success": true`, `"message": "FRIDGELOG API is healthy"`, and `"database": "connected"`.
- **MongoDB connection errors:** Verify your Atlas IP access list allows your IP and that `MONGODB_URI` in `server/.env` has no typos or unescaped special characters.
- **Port already in use:** Change `PORT` in `server/.env` (and update the proxy target in `client/vite.config.js` to match).
- **Gemini returns fallback recipes:** Ensure `GEMINI_API_KEY` is set in `server/.env` and `GEMINI_MODEL=gemini-3.5-flash-lite` is configured; restart the backend after editing `.env`. Temporary upstream `HTTP 503` spikes automatically trigger the local Indian recipe fallback.

---

## 8. Screenshots and Demonstration

> **Note:** No actual screenshots are currently present in the repository. Placeholder slots have been prepared in `docs/screenshots/` for you to replace with real captures before final submission.

| Screen | Screenshot Placeholder |
| --- | --- |
| **Login Page** | `![FRIDGELOG Login Page](docs/screenshots/login.png)` *(add `docs/screenshots/login.png`)* |
| **Dashboard Overview** | `![FRIDGELOG Dashboard](docs/screenshots/dashboard.png)` *(add `docs/screenshots/dashboard.png`)* |
| **Pantry Management** | `![FRIDGELOG Pantry Management](docs/screenshots/pantry.png)` *(add `docs/screenshots/pantry.png`)* |
| **AI Recipe Assistant** | `![FRIDGELOG AI Recipe Assistant](docs/screenshots/ai-recipe-assistant.png)` *(add `docs/screenshots/ai-recipe-assistant.png`)* |
| **Analytics Dashboard** | `![FRIDGELOG Analytics Dashboard](docs/screenshots/analytics.png)` *(add `docs/screenshots/analytics.png`)* |

### How to Add Real Screenshots

1. Run both backend and frontend locally (`http://localhost:5173`).
2. Capture screenshots of each screen (Windows: `Win + Shift + S`).
3. Save them inside `docs/screenshots/` using the exact filenames above (`login.png`, `dashboard.png`, `pantry.png`, `ai-recipe-assistant.png`, `analytics.png`).
4. Replace the backtick placeholder strings in the table above with standard Markdown image syntax, e.g.:
   ```markdown
   ![FRIDGELOG Dashboard](docs/screenshots/dashboard.png)
   ```

### Demonstration Video *(Optional)*

- `[Add link to short demo video or screen recording here — do not leave blank if submitting a video]`

---

## 9. AI Development Experience – Code0

> **Developer Confirmation Required:** No Code0 session logs or usage notes exist inside this repository. Please review, edit, and confirm every statement in Sections 9 and 10 so they accurately reflect how **you** used Code0 before submitting your assignment.

*[CONFIRM / EDIT BEFORE SUBMISSION]*

Code0 was used as an AI-assisted development tool alongside manual planning, testing, and code review during the FRIDGELOG project. Specifically, please confirm and summarize in your own words:

- How you structured prompts or broke down FRIDGELOG into smaller milestones (backend setup, database schemas, React UI, AI integration, debugging).
- Which parts you wrote or customized yourself versus reviewed and refined from AI suggestions.
- How you validated generated code (running local servers, inspecting API responses, checking MongoDB data, verifying UI flows, and running automated tests).

---

## 10. Specific Tasks Performed Using Code0

> **Developer Confirmation Required:** The 5 candidate tasks below correspond to real modules verified in this repository, **not** verified records of which tool authored each module. Edit or remove any item that does not match your actual Code0 usage.

### 1. Frontend Component and Dashboard Development *[CONFIRM]*
- **Challenge:** Building a cohesive, responsive SaaS-style interface with collapsible navigation, live KPI cards, charts, filters, and forms across 9 pages.
- **How Code0 was used:** *[Confirm: e.g., drafting reusable React + Tailwind components, Recharts visualizations, or responsive layouts.]*
- **Implemented / Improved:** `client/src/components/layout/AppLayout.jsx`, `DashboardPage.jsx`, `PantryPage.jsx`, `AnalyticsPage.jsx`, and `FoodItemModal.jsx`.
- **What I learned:** *[Confirm: e.g., structuring React Context for auth/theme state, managing form validation with React Hook Form + Zod, and handling loading/empty/error states.]*

### 2. Backend REST API Implementation *[CONFIRM]*
- **Challenge:** Designing clean, protected REST APIs with consistent validation, security headers, cookie-based auth, and centralized error handling.
- **How Code0 was used:** *[Confirm: e.g., scaffolding Express routes, controllers, Zod schemas, and JWT cookie middleware.]*
- **Implemented / Improved:** 36 route definitions across `server/src/routes/`, `authMiddleware.js`, `errorMiddleware.js`, and `validators/schemas.js`.
- **What I learned:** *[Confirm: e.g., HTTP-only cookie authentication, origin-based CSRF checks, and per-user data isolation.]*

### 3. MongoDB Database Integration and Data Handling *[CONFIRM]*
- **Challenge:** Modeling pantry inventory, consumption/waste logs, shopping items, notifications, and catalog seeds without duplicate entries or index collisions.
- **How Code0 was used:** *[Confirm: e.g., defining Mongoose schemas, compound/partial unique indexes, and idempotent bulk upserts.]*
- **Implemented / Improved:** `server/src/models/*.js`, `seed/seedDatabase.js`, `119` product records, and `107` Indian recipe records.
- **What I learned:** *[Confirm: e.g., why MongoDB `sparse: true` collides on explicit `null` values and how `partialFilterExpression` prevents duplicate-key errors.]*

### 4. Gemini AI Recipe Assistant Integration *[CONFIRM]*
- **Challenge:** Calling Google Gemini securely from the backend, prioritizing expiring ingredients, validating unpredictable LLM output, and handling model unavailability gracefully.
- **How Code0 was used:** *[Confirm: e.g., integrating `@google/genai`, defining `responseSchema` + Zod validation, and wiring local fallback logic.]*
- **Implemented / Improved:** `server/src/services/geminiService.js`, `recipeController.js`, and `client/src/pages/RecipesPage.jsx`.
- **What I learned:** *[Confirm: e.g., keeping API keys strictly server-side, sanitizing pantry payloads before sending them to an LLM, and updating model configuration (`gemini-3.5-flash-lite`) when older models are deprecated.]*

### 5. Debugging, Error Handling, and Application Improvements *[CONFIRM]*
- **Challenge:** Resolving real runtime issues discovered during testing (module resolution in `seedDatabase.js`, MongoDB partial unique index collisions, and Gemini HTTP 404 model deprecation).
- **How Code0 was used:** *[Confirm: e.g., diagnosing stack traces, updating environment normalization, and writing automated regression tests.]*
- **Implemented / Improved:** `server/src/config/env.js`, `WasteLog.js`, `Recipe.js`, `app.js` (`/api/health`), and `server/tests/*.test.js`.
- **What I learned:** *[Confirm: e.g., testing against real databases, writing clean fallback paths, and verifying assumptions instead of trusting untested code.]*

---

## 11. API Integrations & REST Endpoints

### External APIs

1. **Google Gemini API (`@google/genai`)**
   - **Purpose:** Generates personalized recipes prioritizing ingredients nearing their recorded expiry dates.
   - **Configuration:** `GEMINI_API_KEY` and `GEMINI_MODEL` in `server/.env` (default `gemini-3.5-flash-lite`, with automatic `models/` prefix stripping).
   - **Security:** Accessed exclusively inside `server/src/services/geminiService.js`. Only non-personal structured ingredient fields (`name`, `quantity`, `unit`, `urgency`, `daysUntilRecordedExpiry`) and recipe preferences are sent. Never exposed to React or `VITE_*` variables.
   - **Fallback:** Automatically uses `seed/indianRecipes.json` (or MongoDB catalog recipes) if Gemini is unconfigured, times out, returns invalid JSON, or experiences temporary unavailability.

2. **Open Food Facts API v2**
   - **Purpose:** Fetches product name, brand, category mapping, image URL, and ingredients text from a numeric barcode (`6–18` digits).
   - **Configuration:** Optional `OPEN_FOOD_FACTS_USER_AGENT` in `server/.env` (no API key required).
   - **Security & Attribution:** Called only from `server/src/services/openFoodFactsService.js` with a 7-second timeout. Returns Open Food Facts attribution metadata and explicitly notes external data does not provide verified expiry dates.

### Internal REST API Summary

| Group | Endpoints |
| --- | --- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password` |
| **Dashboard** | `GET /api/dashboard/summary`, `GET /api/dashboard/expiry`, `GET /api/dashboard/recent` |
| **Pantry** | `GET /api/food`, `POST /api/food`, `GET /api/food/:id`, `PUT /api/food/:id`, `DELETE /api/food/:id`, `PATCH /api/food/:id/consume` |
| **Recipes** | `GET /api/recipes`, `POST /api/recipes/match`, `POST /api/recipes/ai-generate`, `GET /api/recipes/favorites`, `POST /api/recipes/favorites`, `DELETE /api/recipes/favorites/:id` |
| **Analytics** | `GET /api/analytics/summary`, `GET /api/analytics/monthly`, `GET /api/analytics/categories` |
| **Shopping** | `GET /api/shopping`, `POST /api/shopping`, `PUT /api/shopping/:id`, `DELETE /api/shopping/:id`, `PATCH /api/shopping/:id/purchase` |
| **Notifications** | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `DELETE /api/notifications/:id` |
| **Products** | `GET /api/products/catalog`, `GET /api/products/barcode/:barcode` |

All endpoints except `/api/health`, `/api/auth/register`, `/api/auth/login`, and `/api/auth/logout` require authentication via the HTTP-only JWT cookie.

---

## 12. Future Improvements

The following enhancements are planned ideas and are **not** currently implemented:

- Live camera-based barcode scanning using WebRTC / `BarcodeDetector`.
- Receipt OCR import to add multiple groceries in one step.
- Shared household pantries with multi-user roles and permissions.
- Scheduled email or Web Push digest alerts for upcoming expiries.
- Partial quantity consumption controls directly inside the Pantry UI table.
- Progressive Web App (PWA) offline support.
- Deployment configuration and hosted demo URL.

---

## 13. Author and Project Information

- **Project Name:** FRIDGELOG – Food Expiry Intelligence System
- **GitHub Repository:** [https://github.com/nikeshg89/FRIDGELOG](https://github.com/nikeshg89/FRIDGELOG)
- **Attribution:** Barcode product lookups powered by [Open Food Facts](https://world.openfoodfacts.org/) (ODbL).

*(Add author name, college/department, or contact details here if required by your assignment rubric.)*
