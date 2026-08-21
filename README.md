<div align="center">

# 🪔 Traditional Finds

### A full-stack marketplace for Nepali handicrafts, sold direct by the artisans who make them

*Handwoven textiles, copper and brass ware, folk instruments and cultural artefacts — catalogued, searchable, and paid for securely.*

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Express-4.21-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?logo=mongodb&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Checkout-635BFF?logo=stripe&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![Redux](https://img.shields.io/badge/Redux_Toolkit-2.6-764ABC?logo=redux&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Media-3448C5?logo=cloudinary&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel&logoColor=white)

</div>

---

## 📖 Overview

**Traditional Finds** is a MERN e-commerce platform built to give Nepali artisans a direct sales channel. Customers browse thirteen craft categories, search the catalogue, build a cart, submit delivery details, and pay by card through **Stripe Checkout**. Administrators manage the catalogue, users and orders from a dedicated panel.

The interesting engineering is in the **order lifecycle**. An order exists in two records: an `orderRequest` created the moment delivery details are saved (before payment), and an `order` written only once Stripe confirms the money moved. Fulfilment is **idempotent** — the Stripe webhook and the success-page confirmation can both run, and Stripe retries deliveries, yet all of those converge on a single order row rather than duplicating a purchase.

The backend is structured for **serverless deployment**: the Express app is exported separately from its listener, and the MongoDB connection is cached across invocations so a traffic burst doesn't open a connection per request.

> 🌐 **Live demo:** _not yet deployed — deployment target is Vercel (frontend + backend as separate projects)_

---

## ✨ Highlights

- 🛒 **Complete commerce flow** — catalogue → search & filter → cart → delivery details → Stripe Checkout → order history, all working end to end.
- 💳 **Idempotent payment fulfilment** — a unique sparse index on the Stripe session id plus an upsert with `$setOnInsert` means the webhook, the success-page confirmation and Stripe's own retries cannot produce a duplicate order.
- 🔁 **Resumable checkout** — an unpaid order survives a refresh, a new tab, or a different device. Delivery details are read back from the server, and the orders page can start a fresh Checkout session for anything still unpaid.
- 🔐 **Server-authoritative pricing** — `/api/checkout` looks every product up in the database and prices from the record, so the amount Stripe charges never depends on what the browser sent.
- 👥 **Role-based access** — `ADMIN` / `SELLER` / `GENERAL`, enforced inside controllers, with JWT held in an `httpOnly` cookie.
- 🖼️ **Direct-to-Cloudinary uploads** — images go from the browser straight to Cloudinary and only the resulting URL is stored, keeping request bodies small and well inside serverless limits.
- 🎨 **Designed, not themed** — a custom warm Tailwind palette (clay / brass / stone), Playfair Display + Inter, and a shared component layer (`.btn-*`, `.card`, `.input`, `.badge-*`, `.skeleton`) so every page is built from the same primitives.
- ♿ **Accessibility considered** — visible focus rings throughout, a shared dialog shell handling Escape, scroll-lock and focus restore, labelled form controls, `prefers-reduced-motion` respected.

---

## 🖼️ Screenshots

> Screenshots will be added soon — the UI was recently redesigned onto the clay/brass/ink design system.

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            BROWSER (React 19 SPA)                        │
│  react-router-dom 6 · Redux Toolkit (session) · Context (cart count)     │
│  Tailwind design system · shared UI primitives (Modal, ProductCard, …)   │
└───────────┬──────────────────────────────────────────────┬──────────────┘
            │ fetch(credentials:'include')                 │ direct upload
            │ httpOnly JWT cookie                          ▼
            │                                   ┌────────────────────────┐
            │                                   │  Cloudinary (unsigned) │
            │                                   │  returns image URL     │
            │                                   └────────────────────────┘
            ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    EXPRESS API  (Vercel Function / :8000)                │
│                                                                          │
│  app.js   cors(allow-list) → express.raw(/api/webhook) → express.json    │
│           → cookieParser → connectDB gate → router → 404 → error handler │
│                                                                          │
│  middleware/authToken.js   verifies cookie JWT → req.userId              │
│  helper/permission.js      ADMIN check for catalogue writes              │
│                                                                          │
│  controller/user      signup · signin · profile · cart                   │
│  controller/product   upload · update · search · filter · category       │
│  controller/order     checkout · webhook · fulfilment · order history    │
└───────┬──────────────────────────────────────────────┬──────────────────┘
        │ mongoose 8 (connection cached on globalThis)  │ Stripe SDK
        ▼                                              ▼
┌──────────────────────────────┐          ┌──────────────────────────────┐
│      MongoDB Atlas            │          │        Stripe                │
│  users · products · addToCart │          │  Checkout Session            │
│  orderRequest · order         │◀─────────│  webhook (signed, raw body)  │
│  comments                     │ fulfil   │  → checkout.session.completed│
└──────────────────────────────┘          └──────────────────────────────┘
```

### Payment sequence

```
Cart ──▶ PlaceOrder modal
             │ POST /api/order-request        (orderRequest: paymentStatus "pending")
             ▼
        "Pay securely"
             │ POST /api/checkout             (prices re-read from DB;
             │                                 orderRequestId in Stripe metadata;
             ▼                                 stripeSessionId stamped on the request)
      Stripe Checkout (hosted)
             │
      ┌──────┴───────────────────────────────┐
      ▼                                      ▼
 /success?session_id=…              POST /api/webhook
 POST /api/confirm-order            checkout.session.completed
      │                                      │
      └──────────────┬───────────────────────┘
                     ▼
              fulfillOrder(session)
   • refuses anything Stripe has not marked paid
   • upserts `order` on unique sparse sessionId  ← idempotency
   • marks the matching orderRequest paid (+ paidAt, paymentId, orderId)
   • clears the customer's cart
```

Both paths exist deliberately: Stripe cannot reach `localhost`, so without the success-page confirmation an order would never be recorded in local development.

---

## 🧰 Tech Stack

| Layer | Technology | Version |
|---|---|---|
| UI | React · react-router-dom · react-icons · react-toastify | 19 · 6.30 · 5.5 · 11 |
| State | Redux Toolkit + react-redux · React Context | 2.6 · 9.2 |
| Styling | Tailwind CSS (custom palette) · Playfair Display + Inter | 3.4 |
| Build | Create React App (react-scripts) | 5.0.1 |
| API | Node.js (ESM) · Express | ≥18 · 4.21 |
| Database | MongoDB · Mongoose | Atlas · 8.21 |
| Auth | jsonwebtoken · bcryptjs · cookie-parser | 9.0 · 2.4 · 1.4 |
| Payments | Stripe Checkout + signed webhooks (`stripe`) | 18.1 |
| Media | Cloudinary (unsigned browser upload) | — |
| Dates / money | moment · custom NPR formatter | 2.30 |
| Hosting | Vercel (two projects) · MongoDB Atlas | — |

---

## 📂 Project Structure

```
TraditionalFinds/
├── backend/
│   ├── api/index.js              # serverless entry — exports the app, no listener
│   ├── app.js                    # builds & exports the Express app
│   ├── index.js                  # local dev server (app.listen)
│   ├── vercel.json               # rewrites /(.*) → /api
│   ├── config/
│   │   ├── db.js                 # connection promise cached on globalThis
│   │   ├── cookie.js             # shared auth-cookie attributes
│   │   └── stripe.js             # fails fast on a missing STRIPE_KEY
│   ├── middleware/authToken.js   # cookie JWT → req.userId
│   ├── helper/permission.js      # ADMIN check for catalogue writes
│   ├── models/                   # userModel · productModel · productCart
│   │                             # orderRequestModel · orderProductModel · productsComments
│   ├── controller/
│   │   ├── user/                 # signup, signin, profile, cart, password
│   │   ├── product/              # upload, update, search, filter, category
│   │   └── order/                # checkout, webhooks, fulfillOrder, confirmOrder,
│   │                             # order history, order requests
│   └── routes/index.js           # every route, mounted under /api
│
├── frontend/
│   ├── tailwind.config.js        # clay / brass / ink palette, shadows, animations
│   └── src/
│       ├── index.css             # design-system component layer
│       ├── routes/index.js       # createBrowserRouter tree
│       ├── common/index.js       # single source of API endpoints
│       ├── store/                # Redux slice for the signed-in user
│       ├── context/              # fetchUserDetails · cart count · authChecked
│       ├── pages/                # Home, CategoryProduct, ProductDetails, CartProduct,
│       │                         # MyOrder, PaidOrder, AdminPanel, auth pages, …
│       ├── components/
│       │   ├── ui/               # Modal, FormField, EmptyState, ProductCard,
│       │   │                     # ProductRail, SectionHeading, skeletons
│       │   ├── admin/            # ProductFormModal
│       │   └── auth/             # GuestRoute
│       ├── hooks/                # useCategoryProducts · useDismiss
│       └── helpers/              # uploadImage · displayCurrency · productCategory
│
├── screenshot/                   # (removed; screenshots pending redesign refresh)
└── README.md
```

---

## 🗄️ Data Model (MongoDB)

| Collection | Purpose | Key fields |
|---|---|---|
| `users` | Accounts and roles | `name`, `email` *(unique)*, `password` *(bcrypt)*, `profilePic`, `role` |
| `products` | Catalogue | `productName`, `category`, `productImage[]`, `description`, `price`, `sellingPrice`, `sellerName`, `shopName` |
| `addtocarts` | Live cart rows | `productId` → `Product`, `quantity`, `userId` |
| `orderrequests` | Order placed, payment pending or settled | `BuyerName`, `BuyerEmail`, `phone_no`, `address`, `BuyerCity`, `orderQty`, `TotalPrice`, `orderDetails[]`, `paymentStatus` *(pending \| paid, indexed)*, `stripeSessionId`, `paymentId`, `paidAt`, `orderId` → `order` |
| `orders` | Confirmed payments | `productDetails[]`, `customerName`, `email`, `userId`, `paymentDetails{}`, `shipping_options[]`, `totalAmount`, `sessionId` *(unique, sparse)*, `orderRequestId` → `orderRequest` |
| `comments` | Product reviews | `content`, `productId` → product, `createdBy`, `role`, `profilePic` |

Two schema details worth calling out:

- **`sessionId` is `unique` + `sparse`.** The unique index is what makes fulfilment idempotent. `sparse` matters because orders written before the field existed would otherwise all count as `sessionId: null` and collide on the second insert.
- **`paymentStatus` is queried as `{ $ne: "paid" }`, never `=== "pending"`.** Records created before the field was added have no value stored at all; testing for "not paid" keeps them visible instead of silently disappearing from both the customer's orders and the admin queue.

---

## 🔌 API Reference

All routes are mounted under `/api`. **Auth** = valid JWT cookie required; **Admin** = role checked inside the controller.

### Authentication & profile

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/signup` | Public | Create an account (bcrypt hash, role `GENERAL`) |
| `POST` | `/api/signin` | Public | Sign in; sets the `httpOnly` JWT cookie |
| `GET` | `/api/user-details` | Auth | Current user, password excluded |
| `GET` | `/api/logout` | Public | Clears the auth cookie |
| `POST` | `/api/update-user` | Auth | Edit own name / email / photo; admins may also set a role |
| `POST` | `/api/forget-password` | Public | Password reset *(see Roadmap)* |
| `GET` | `/api/all-user` | Admin | All accounts, passwords excluded |

### Catalogue

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/get-product` | Public | Full catalogue |
| `GET` | `/api/get-categoryProduct` | Public | One representative product per category |
| `POST` | `/api/category-product` | Public | Products in a category |
| `POST` | `/api/product-details` | Public | Single product |
| `GET` | `/api/search?q=` | Public | Name, description, category, seller, shop |
| `POST` | `/api/filter-product` | Public | Filter by categories |
| `POST` | `/api/upload-product` | Admin | Create a listing |
| `POST` | `/api/update-product` | Admin | Edit a listing |

### Cart

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/add-to-cart` | Auth | Add a product |
| `GET` | `/api/count-cart-product` | Auth | Badge count |
| `GET` | `/api/display-added-cart-product` | Auth | Cart with products populated |
| `POST` | `/api/update-add-to-cart` | Auth | Change quantity |
| `POST` | `/api/delete-add-to-cart-product` | Auth | Remove a row |
| `POST` | `/api/clear-cart` | Auth | Empty the cart |

### Orders & payment

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/order-request` | Auth | Save delivery details; updates in place while unpaid |
| `GET` | `/api/pending-order-request` | Auth | Restores the checkout step after a refresh |
| `POST` | `/api/checkout` | Auth | Create a Stripe Checkout Session (prices read from the DB) |
| `POST` | `/api/webhook` | Stripe | Signed webhook; mounted with a raw body parser |
| `POST` | `/api/confirm-order` | Auth | Success-page fulfilment, idempotent with the webhook |
| `GET` | `/api/myorder` | Auth | Every order placed, paid or not |
| `GET` | `/api/order-list` | Auth | Own payment history |
| `GET` | `/api/all-order` | Admin | All settled payments |
| `GET` | `/api/all-order-request` | Admin/Seller | Unpaid order queue |

### Reviews & health

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/add-comment` | Auth | Post a product review |
| `POST` | `/api/get-comment` | Public | Reviews for a product |
| `GET` | `/api/health` | Public | Liveness probe |

---

## 🖥️ Application Routes

| Path | Page | Notes |
|---|---|---|
| `/` | Home | Hero + search, category rail, curated collections |
| `/product-category` | Catalogue | Category filter |
| `/product/:id` | Product detail | Gallery, reviews, add to cart |
| `/search?q=` | Search results | Debounced, URL-driven |
| `/cart-product` | Cart | Two-step checkout |
| `/success` · `/cancel` | Payment return | Confirms the order on return |
| `/myorder` | My orders | Paid / not-paid tags, filter, sort, pay outstanding |
| `/paid-order` | Payment history | Settled transactions |
| `/login` · `/signup` | Auth | Redirects signed-in visitors away |
| `/forgot-password` | Password reset | Reachable while signed in |
| `/admin-panel/all-product` | Admin — catalogue | Create / edit listings |
| `/admin-panel/all-users` | Admin — users | Change roles |
| `/admin-panel/order-request` | Admin — order queue | Unpaid orders |
| `/admin-panel/all-paid-order` | Admin — transactions | Settled payments |
| `*` | Not found | Keeps header and footer |

---

## 🔐 Security

- **JWT in an `httpOnly` cookie** — never exposed to page scripts and never echoed in a response body. Signed with a 1-day expiry; `sameSite=None; Secure` in production so the cookie survives a cross-site deployment, `Lax` over HTTP locally. Sign-in and logout share one options object, because `clearCookie` only clears a cookie whose attributes match.
- **Passwords** — bcrypt with a generated salt. Never returned by any endpoint; `user-details` and `all-user` both project the field out.
- **Uniform sign-in failures** — one message and one status for both an unknown email and a wrong password, so the endpoint cannot be used to enumerate registered addresses.
- **Role enforcement in controllers** — catalogue writes and every admin read verify the role from the **database**, not from the token, so a stale or hand-crafted token claim grants nothing. Role changes via `update-user` are ignored unless the caller is already an admin.
- **Stripe webhook signature verification** — the route is mounted with `express.raw()` ahead of the JSON parser, because Stripe signs the exact bytes and a re-serialised body cannot reproduce them.
- **Prices from the database** — `/api/checkout` resolves every line item by product id and prices from the record, so a tampered request body cannot set its own price.
- **CORS allow-list** — explicit origins from `FRONTEND_URL` (comma-separated), with credentials enabled; a wildcard is not permitted alongside credentials.
- **Secret hygiene** — all secrets live in gitignored `.env` files locally and in the host's environment settings for deployment. No key is committed.

---

## 🚀 Getting Started

### Prerequisites

Node.js ≥ 18 · a MongoDB connection string (Atlas or local) · a Stripe test account · a Cloudinary account with an unsigned upload preset · *(optional)* the Stripe CLI for local webhooks.

### 1. Clone and install

```bash
git clone https://github.com/sagar1470/TraditionalFinds_Project.git
cd TraditionalFinds_Project

cd backend  && npm install
cd ../frontend && npm install
```

### 2. Configure environment

`backend/.env`

```env
MONGODB_URI=mongodb+srv://…
TOKEN_SECRET_KEY=a-long-random-string
STRIPE_KEY=sk_test_…
STRIPE_ENDPOINT_WEBHOOK_SECRET_KEY=whsec_…
SHIPPING_RATE=shr_…
FRONTEND_URL=http://localhost:3000
PORT=8000
```

`frontend/.env`

```env
REACT_APP_BACKEND_URL=http://localhost:8000
REACT_APP_STRIPE_PUBLIC_KEY=pk_test_…
REACT_APP_CLOUD_NAME_CLOUDINARY=your-cloud-name
```

> `FRONTEND_URL` accepts a comma-separated list, which is how preview deployments are allowed through CORS.
> `REACT_APP_*` values are compiled into the public bundle — fine for a URL or publishable key, never for a secret.

### 3. Run

```bash
# terminal 1 — API on :8000
cd backend && npm run dev

# terminal 2 — SPA on :3000
cd frontend && npm start
```

### 4. Receive Stripe webhooks locally

```bash
stripe listen --forward-to localhost:8000/api/webhook
```

Copy the printed `whsec_…` into `STRIPE_ENDPOINT_WEBHOOK_SECRET_KEY`. Without this, orders are still recorded — the success page calls `/api/confirm-order` as a fallback — but you won't exercise the webhook path.

### 5. Create an admin

Sign up normally, then flip the account's `role` to `ADMIN` in MongoDB. The admin panel appears in the header on the next page load.

---

## ☁️ Deployment (Vercel)

Frontend and backend deploy as **two separate Vercel projects** from the same repository.

**Backend** — root directory `backend/`. `vercel.json` rewrites every path to `api/index.js`, which exports the Express app without starting a listener:

```
app.js        builds and exports the app       (shared)
index.js      app.listen(…)                    (local development only)
api/index.js  export default app               (the deployed handler)
```

Set `MONGODB_URI`, `TOKEN_SECRET_KEY`, `STRIPE_KEY`, `STRIPE_ENDPOINT_WEBHOOK_SECRET_KEY`, `SHIPPING_RATE` and `FRONTEND_URL` in the project's environment settings.

**Frontend** — root directory `frontend/`. Set `REACT_APP_BACKEND_URL` to the deployed API origin, plus the Stripe publishable key and Cloudinary cloud name.

**After deploying:** register `https://<api-domain>/api/webhook` in the Stripe dashboard and put the resulting signing secret into the backend environment.

Three things the code already accounts for:

- **Cold-start connections** — `config/db.js` caches the connection *promise* on `globalThis`, so concurrent requests during a cold start await one handshake instead of each opening a connection, and a failed attempt clears the cache rather than memoising a rejection.
- **Cross-site cookies** — `*.vercel.app` is on the public suffix list, so two subdomains are different *sites*. Production cookies use `SameSite=None; Secure`.
- **Request body limit** — capped at 4 MB, inside the platform's own limit. Product images never travel through the API; they go browser → Cloudinary and only the URL is posted.

---

## 🧠 Engineering Notes

A few decisions that shaped the codebase:

**One order, one row.** The delivery-details endpoint updates an existing unpaid request in place instead of inserting a new one. Before that, a refresh of the cart page wiped the client-side "details confirmed" flag, the customer refilled the form, and a single order appeared several times in the admin queue.

**Fulfilment must be safe to run twice.** Two callers share `fulfillOrder`, and Stripe retries webhook deliveries, so the function refuses anything not marked paid, upserts on the unique `sessionId` with `$setOnInsert` so a loser in a race cannot overwrite the winner, and treats a duplicate-key error as "already fulfilled".

**Guarded reads over trusted shapes.** `orderDetails` is a product *snapshot* taken at order time, so an item can be missing or partial on older records. Every read is defensive: one malformed item used to throw and blank an entire page.

**A design system, not per-page styling.** Buttons, cards, inputs, badges and skeletons live in one Tailwind component layer, and dialogs share a single shell that handles Escape, scroll-lock, focus movement and focus restore. Pages compose primitives rather than restyling from scratch.

**URL as state.** Search and category filters live in the query string, so results are shareable and the back button behaves. An earlier version navigated on every keystroke, pushing one history entry per character.

---

## 🗺️ Roadmap

- [x] Catalogue, categories, search and filtering
- [x] Cart with quantity limits and persistence
- [x] JWT cookie auth with bcrypt and role-based access
- [x] Two-step checkout with Stripe Checkout
- [x] Idempotent fulfilment across webhook and success-page paths
- [x] Customer order history with paid / unpaid status and outstanding payment
- [x] Admin panel — catalogue, users, order queue, transactions
- [x] Self-service profile editing with Cloudinary avatars
- [x] Product reviews
- [x] Serverless-ready backend with cached database connections
- [ ] **Token-based password reset over transactional email** — the current screen changes a password from an email address alone, which is not safe for production use. A proper flow needs a single-use, expiring, emailed token.
- [ ] Order status beyond payment (packed / dispatched / delivered)
- [ ] Automated tests (API integration + component)
- [ ] Product pagination and server-side sorting
- [ ] Seller-facing dashboard for the `SELLER` role

---

## 👤 Author

**Sagar Bista** — [@sagar1470](https://github.com/sagar1470)

---

<div align="center">

*Built so a craft made by hand can be sold by the hands that made it.* 🪔

</div>
