# FRIDGELOG — Food Expiry Intelligence System

A full-stack **MERN** web application designed to help households track pantry inventory, prioritize food items approaching their recorded expiry dates, discover recipes using available ingredients via **Google Gemini AI** (with a deterministic local Indian recipe matching fallback), and visualize real consumption and food-waste analytics.

> **Important Disclaimer:** FRIDGELOG provides inventory reminders based solely on the expiry dates entered by the user. It cannot determine whether food is safe to eat. Actual food safety depends on storage conditions, product integrity, and manufacturer guidance. AI-generated and catalog recipes are for culinary inspiration only and do not guarantee food safety.

---

## Key Features

- **Secure Authentication**: Register, login, logout, password hashing with `bcryptjs`, JWT stored in **HTTP-only cookies** (`SameSite=Lax`/`Strict`, `Secure` in production), origin-based CSRF protection, rate limiting, and strict per-user data isolation.
- **Live SaaS Dashboard**: Displays real MongoDB statistics — total active items, fresh items, expiring soon/today, expired items, consumed items, estimated waste quantity, monthly waste reduction (when prior-month data exists), money saved (when optional purchase prices are recorded), 14-day expiry timeline chart, and 6-month consumption vs expired chart.
- **Smart Pantry Management**: Full CRUD with autocomplete from a 119-item Indian household product catalog, inline quantity controls, search, category/status/storage filtering, priority/expiry sorting, optional purchase price tracking, explicit confirmation when expiry date precedes purchase date, and one-click consume logging.
- **Expiry Intelligence Engine**: Deterministic calendar-day classification (`Expired`, `Expiring Today`, `Expiring Soon`, `Upcoming`, `Fresh`, `Consumed`) using a single documented timezone strategy (`APP_TIMEZONE`, default `Asia/Kolkata`) plus a 0–100 priority score based on expiry proximity, remaining quantity, and expired status.
- **AI Recipe Assistant & Local Matching Engine**:
  - Uses the official **`@google/genai`** SDK strictly on the backend (API key is never exposed to React).
  - Strips all personal metadata before sending structured pantry data to Gemini.
  - Validates AI JSON responses with **Zod** before returning to the frontend.
  - Automatically falls back to a deterministic local matcher against **107 Indian household recipes** if `GEMINI_API_KEY` is unconfigured or the API fails.
  - Supports diet (`Vegetarian` / `Non-Vegetarian`), cuisine, max prep time, difficulty, alternatives, favorites, and one-click **Add missing ingredients to Shopping List**.
- **Notification Center**: Deduplicated backend alert generation using unique `(userId, dedupeKey)` upserts so reloading the dashboard never creates duplicate alerts.
- **Analytics Dashboard**: Interactive **Recharts** visualizations with date-range filters (`30d`, `3m`, `6m`, `1y`, `all`), honest empty states when data is insufficient, monthly trends, waste-by-category breakdown, and pantry category distribution.
- **Shopping List**: Per-user CRUD, purchased toggles, search/filtering, low-stock import from pantry, and automatic recipe-ingredient additions.
- **Open Food Facts Barcode Lookup**: Backend proxy to Open Food Facts API v2 with polite `User-Agent`, timeout handling, graceful manual-entry fallback, and proper attribution. External metadata is never treated as verified expiry data.
- **Settings**: Update profile name, change password, configure notification preferences, currency (`INR` / `USD`), and theme (`Light` / `Dark` / `System`).

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router DOM, Axios, Lucide React, Recharts, React Hook Form, Zod, date-fns, React Hot Toast |
| **Backend** | Node.js (ESM), Express.js, MongoDB / Mongoose, JWT (HTTP-only cookies), bcryptjs, Helmet, express-rate-limit, CORS, Zod, cookie-parser |
| **AI & External APIs** | Google Gemini API (`@google/genai`), Open Food Facts API v2 |
| **Testing** | Node.js built-in test runner (`node --test`), Supertest |

---

## Project Structure

```text
FRIDGELOG/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # Modal, StatusBadge, EmptyState, ErrorState, DisclaimerBanner
│   │   │   ├── layout/          # Collapsible AppLayout (sidebar, topbar, search, notifications)
│   │   │   └── pantry/          # FoodItemModal (catalog + barcode), FoodDetailModal
│   │   ├── context/             # AuthContext (session, theme, notification badge)
│   │   ├── pages/               # Dashboard, Pantry, ExpiryTracker, Recipes, Analytics, Shopping, Notifications, Settings, Auth
│   │   ├── services/            # Axios API layer
│   │   ├── utils/               # Constants, formatters, date helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/              # env.js, db.js
│   │   ├── controllers/         # auth, dashboard, food, recipe, analytics, shopping, notification, product
│   │   ├── middleware/          # authMiddleware (cookie JWT + CSRF origin), errorMiddleware (Zod + ObjectId)
│   │   ├── models/              # User, FoodItem, FoodProduct, Recipe, WasteLog, ShoppingList, Notification
│   │   ├── routes/              # REST route definitions
│   │   ├── services/            # expiryEngine, recipeMatchingEngine, geminiService, notificationService, openFoodFactsService, wasteLogService
│   │   ├── validators/          # Zod schemas
│   │   ├── utils/               # dateUtils, ApiError, constants
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/                   # engines.test.js, api.test.js
│   ├── .env.example
│   └── package.json
├── seed/
│   ├── foodProducts.json        # 119 Indian household food products (catalog)
│   ├── indianRecipes.json       # 107 Indian recipes (matching & AI fallback)
│   └── seedDatabase.js          # Idempotent upsert script (+ optional --demo mode)
├── screenshots/
└── README.md
```

---

## Timezone Strategy

All expiry boundary calculations normalize dates to calendar days (`YYYY-MM-DD`) in `APP_TIMEZONE` (default `Asia/Kolkata`). Dates are stored in MongoDB at UTC midnight (`00:00:00.000Z`) for that exact calendar day, ensuring consistent classification across server hosts and developer machines.

---

## Database Schema Summary

1. **User**: `name`, `email` (unique), `password` (bcrypt hashed, `select: false`), `preferences` (`theme`, `currency`, `notifications`), `timestamps`.
2. **FoodItem**: `userId`, `productName`, `category`, `quantity`, `unit`, `purchaseDate`, `expiryDate`, `storageLocation`, `purchasePrice` (optional), `barcode` (optional), `image` (optional), `status` (`active` | `consumed`), `consumedAt`, `consumedQuantity`, `lowStockThreshold`, `notes`. Indexed on `{ userId, status, expiryDate }`.
3. **FoodProduct**: Shared catalog of 119 Indian household products for quick selection (`productName` unique).
4. **Recipe**: Shared catalog recipes (`isCatalog: true`, unique `slug`) and user-saved favorites (`userId`, `isFavorite: true`, `source: 'catalog' | 'ai'`).
5. **WasteLog**: Consumption and expired snapshots per user (`eventType: 'consumed' | 'expired'`, `quantity`, `estimatedValue` only when price exists, unique sparse `dedupeKey`).
6. **ShoppingList**: Per-user grocery items (`itemName`, `quantity`, `unit`, `category`, `isPurchased`, `source: 'manual' | 'recipe' | 'low_stock'`, `notes`).
7. **Notification**: Per-user alerts with unique compound index `{ userId: 1, dedupeKey: 1 }` to prevent duplicate notifications.

---

## Role of Seed Datasets & Gemini API

- **`seed/foodProducts.json` (119 products)**: Powers quick autocomplete inside the Add Food modal with realistic Indian household items and default units. It does **not** enforce universal expiry durations.
- **`seed/indianRecipes.json` (107 recipes)**: Powers the deterministic local recipe-matching engine and acts as a reliable offline/fallback catalog when Gemini is not configured or temporarily unavailable.
- **`--demo` flag**: Normal seeding inserts only the shared catalog datasets. Pass `--demo` explicitly to create a clearly labeled demo account with sample inventory for portfolio walkthroughs.
- **Google Gemini (`@google/genai`)**: Runs strictly on the backend using `GEMINI_API_KEY`. Only non-personal structured pantry ingredients (`name`, `quantity`, `unit`, `urgency`) and user recipe filters are sent to the API.

---

## API Reference

| Group | Method | Endpoint | Description |
| --- | --- | --- | --- |
| Health | `GET` | `/api/health` | API health and timezone info |
| Auth | `POST` | `/api/auth/register` | Create account + set HTTP-only cookie |
| Auth | `POST` | `/api/auth/login` | Login + set HTTP-only cookie |
| Auth | `POST` | `/api/auth/logout` | Clear auth cookie |
| Auth | `GET` | `/api/auth/me` | Get authenticated user profile |
| Auth | `PUT` | `/api/auth/profile` | Update name, theme, currency, notifications |
| Auth | `PUT` | `/api/auth/password` | Change password |
| Dashboard | `GET` | `/api/dashboard/summary` | Live KPI stats & 6-month chart data |
| Dashboard | `GET` | `/api/dashboard/expiry` | Expiry buckets & 14-day timeline |
| Dashboard | `GET` | `/api/dashboard/recent` | Recently added pantry items |
| Pantry | `GET` | `/api/food` | Search, filter, and sort pantry items |
| Pantry | `POST` | `/api/food` | Add food item |
| Pantry | `GET` | `/api/food/:id` | Get single pantry item |
| Pantry | `PUT` | `/api/food/:id` | Edit pantry item |
| Pantry | `DELETE` | `/api/food/:id` | Delete pantry item |
| Pantry | `PATCH` | `/api/food/:id/consume` | Mark full or partial quantity consumed |
| Recipes | `GET` | `/api/recipes` | Browse catalog recipes |
| Recipes | `POST` | `/api/recipes/match` | Match pantry against local Indian recipes |
| Recipes | `POST` | `/api/recipes/ai-generate` | Generate recipe via Gemini (with fallback) |
| Recipes | `GET/POST` | `/api/recipes/favorites` | List or save favorite recipes |
| Recipes | `DELETE` | `/api/recipes/favorites/:id` | Delete saved favorite |
| Analytics | `GET` | `/api/analytics/summary` | Totals, waste %, value wasted/saved |
| Analytics | `GET` | `/api/analytics/monthly` | Monthly consumption vs waste trends |
| Analytics | `GET` | `/api/analytics/categories` | Pantry distribution & waste by category |
| Shopping | `GET/POST` | `/api/shopping` | List or add shopping list items |
| Shopping | `PUT/DELETE` | `/api/shopping/:id` | Update or delete shopping item |
| Shopping | `PATCH` | `/api/shopping/:id/purchase` | Toggle purchased status |
| Notifications | `GET` | `/api/notifications` | Sync (deduplicated) & list notifications |
| Notifications | `PATCH` | `/api/notifications/:id/read` | Mark single notification read |
| Notifications | `PATCH` | `/api/notifications/read-all` | Mark all notifications read |
| Notifications | `DELETE` | `/api/notifications/:id` | Delete notification |
| Products | `GET` | `/api/products/catalog` | Search seeded Indian food catalog |
| Products | `GET` | `/api/products/barcode/:barcode` | Lookup barcode via Open Food Facts |

---

## Local Setup (Windows PowerShell)

> Note: If PowerShell blocks `npm.ps1` due to execution policy, use `npm.cmd` as shown below.

### 1. Install Dependencies

```powershell
npm.cmd install --prefix server
npm.cmd install --prefix client
```

### 2. Configure Environment Variables

Copy `server/.env.example` to `server/.env` and fill in your values (never commit `server/.env`):

```powershell
Copy-Item server\.env.example server\.env
```

Required values in `server/.env`:
- `MONGODB_URI` — MongoDB Atlas connection string or local `mongodb://127.0.0.1:27017/fridgelog`
- `JWT_SECRET` — A random string of at least 32 characters
- `GEMINI_API_KEY` — Optional Google Gemini API key (server-side only; local recipe fallback works without it)

### 3. Seed MongoDB

```powershell
# Insert 119 food catalog products + 107 Indian recipes (idempotent)
npm.cmd run seed --prefix server

# Optional: also create a clearly labeled demo account + sample pantry
npm.cmd run seed:demo --prefix server
```

### 4. Run Backend & Frontend

In terminal 1:
```powershell
npm.cmd run dev --prefix server
```

In terminal 2:
```powershell
npm.cmd run dev --prefix client
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` requests automatically to `http://localhost:5000`.

---

## Running Tests & Production Build

```powershell
# Run backend unit + REST integration tests (Node.js built-in test runner)
npm.cmd test --prefix server

# Build frontend for production
npm.cmd run build --prefix client
```

Integration tests in `server/tests/api.test.js` connect to `TEST_MONGODB_URI` (default `mongodb://127.0.0.1:27017/fridgelog_test`) and drop the temporary test database automatically upon completion.

---

## Screenshots

Place screenshots of your running application in the `screenshots/` folder:
- `screenshots/dashboard.png` — Main dashboard overview
- `screenshots/pantry.png` — Smart pantry management
- `screenshots/expiry-tracker.png` — Expiry intelligence view
- `screenshots/ai-recipes.png` — Gemini AI recipe assistant
- `screenshots/analytics.png` — Recharts analytics dashboard

---

## Future Enhancements

- Camera-based live barcode scanning using WebRTC / `BarcodeDetector`
- Receipt OCR import to add multiple groceries at once
- Household shared pantries with role-based permissions
- Web Push / email digest reminders for expiring items
- Progressive Web App (PWA) offline support

---

## Attribution

Product barcode lookups are powered by [Open Food Facts](https://world.openfoodfacts.org/) (ODbL). Always verify actual expiry dates from the physical product label.
