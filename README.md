# NovaMart — CodeAlpha Simple E-commerce Store (`CodeAlpha_EcommerceStore`)

A complete, responsive, full-stack e-commerce web application built for the **CodeAlpha Full Stack Development Internship (Task 1)**.

Inspired by modern marketplaces like Amazon and Flipkart with a fresh, original design featuring a clean white canvas, royal blue (`#2563EB`) and purple (`#7C3AED`) accents, smooth hover animations, loading skeletons, toast notifications, and full backend + MongoDB integration.

---

## Key Features

### Storefront & Shopping Experience
- **Home Page (`index.html`)** — Brand logo, sticky search bar with category selector, quick department navigation, hero banner, trust highlights, dynamic categories, featured products, promo banners, and special offers.
- **Product Listing (`products.html`)** — 24 seeded sample products across 6 categories with real-time search, category filtering, price-range filtering, offer/featured/stock filters, sorting (price low–high, high–low, rating, popularity, A–Z), and pagination.
- **Product Details (`product.html`)** — Full gallery view, pricing & discount percentage badge, stock availability, quantity selector, Add to Cart & Buy Now buttons, specifications table, and related products.
- **Shopping Cart (`cart.html`)** — Add/remove items, increase/decrease quantity with stock limits, free-shipping progress bar, promo coupon codes (`NOVA10`, `SAVE20`, `WELCOME15`), live cart badge sync, and server-verified totals.

### Authentication & Order Processing
- **User Auth (`auth.html`)** — Registration, login, and logout with **bcrypt** password hashing and **JWT** authentication (supported via both `Authorization: Bearer` header and HttpOnly cookie).
- **User Profile (`profile.html`)** — Edit personal details & default shipping address, change password, and review full order history with status badges.
- **Checkout (`checkout.html`)** — Customer details, shipping address, payment method selection (Card, UPI, Cash on Delivery — demo flow), order summary, server-side stock validation & atomic stock decrement, and instant order confirmation screen.

### Admin Dashboard (`admin.html`)
- Protected by role-based JWT middleware (`protect` + `adminOnly`).
- Dedicated admin login portal.
- **Overview Tab** — KPI metrics (Total Revenue, Total Orders, Catalog Products, Customers), recent orders table, and low-stock alerts.
- **Products Tab** — Add new products (with URL or local image upload via Multer), edit existing products, and delete products with confirmation modal.
- **Customer Orders Tab** — Filter orders by status, inspect full order details modal, and update order status (`Pending` → `Processing` → `Shipped` → `Delivered` / `Cancelled`).

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (ES6+), Lucide Icons (served locally) |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB with Mongoose ODM |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser` |
| **Security & Tooling** | `helmet`, `cors`, `express-validator`, `morgan`, `multer`, `dotenv` |

---

## Folder Structure

```text
CodeAlpha_EcommerceStore/
├── package.json
├── server.js                  # Express app entry point
├── .env.example               # Environment variable template
├── .gitignore
├── README.md
├── config/
│   └── db.js                  # Mongoose connection (Local / Atlas / Dev In-Memory fallback)
├── middleware/
│   ├── auth.js                # JWT protect, adminOnly, cookie helpers
│   ├── errorHandler.js        # Centralized error & 404 handlers
│   └── validate.js            # express-validator response formatter
├── models/
│   ├── User.js                # User schema (bcrypt password hook)
│   ├── Product.js             # Product schema (categories, virtual discount, text index)
│   └── Order.js               # Order schema (items, customer, address, totals, status)
├── routes/
│   ├── authRoutes.js          # /api/auth/*
│   ├── productRoutes.js       # /api/products/* (+ image upload)
│   ├── orderRoutes.js         # /api/orders/* (+ pricing preview)
│   └── adminRoutes.js         # /api/admin/stats
├── seed/
│   └── seed.js                # Seeds 24 products, admin, demo customer & 3 sample orders
├── utils/
│   └── pricing.js             # Authoritative server-side subtotal, coupon, shipping & tax math
└── public/
    ├── index.html             # Home page
    ├── products.html          # Product catalog with filters & sorting
    ├── product.html           # Product details page
    ├── cart.html              # Shopping cart page
    ├── checkout.html          # Checkout & order confirmation
    ├── auth.html              # Login / Register page
    ├── profile.html           # User profile & order history
    ├── admin.html             # Admin dashboard
    ├── css/styles.css         # Responsive white + blue/purple design system
    ├── js/                    # Modular frontend scripts
    ├── images/                # Hero banner & 24 local product assets
    └── uploads/               # Admin-uploaded product images
```

---

## Beginner-Friendly Setup Instructions

### 1. Prerequisites
- Install **Node.js** (v18 or higher): https://nodejs.org/
- *(Optional but recommended for persistent data)* Install **MongoDB Community Server** locally OR create a free **MongoDB Atlas** cluster: https://www.mongodb.com/atlas

### 2. Install Dependencies
Open a terminal inside `CodeAlpha_EcommerceStore` and run:

```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:

- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux:**
  ```bash
  cp .env.example .env
  ```

Open `.env` and update:
- `MONGODB_URI`:
  - Local MongoDB: `mongodb://127.0.0.1:27017/codealpha_ecommerce`
  - MongoDB Atlas: paste your `mongodb+srv://...` connection string
- `JWT_SECRET`: replace with a long random secret string (e.g., 32+ characters).
- `ADMIN_EMAIL` / `ADMIN_PASSWORD`: credentials created for your admin login when seeding.
- `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD`: optional demo customer account created when seeding.

> **No MongoDB installed yet?** Keep `AUTO_MEMORY_DB=true` in `.env` during local development. If no local/Atlas MongoDB server is reachable, the backend automatically starts a real in-memory MongoDB instance via `mongodb-memory-server` and auto-seeds all 24 sample products, demo accounts, and sample orders so you can explore the full app immediately. (Data in memory resets when the server stops.)

### 4. Seed Sample Data (Optional when `AUTO_SEED=true`)
To manually populate (or reset) your MongoDB database:

```bash
# Seed only if empty
npm run seed

# Wipe and re-seed fresh sample data
npm run seed:reset
```

### 5. Start the Server
```bash
# Standard start
npm start

# Development auto-reload (nodemon)
npm run dev
```

### 6. Open the Website
- **Storefront:** http://localhost:5000
- **All Products:** http://localhost:5000/products.html
- **Shopping Cart:** http://localhost:5000/cart.html
- **Sign In / Register:** http://localhost:5000/auth.html
- **Admin Dashboard:** http://localhost:5000/admin.html
- **API Health Check:** http://localhost:5000/api/health

### Default Seeded Demo Accounts (Configured in `.env.example`)
| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@novamart.com` | `ChangeMeAdmin123!` |
| **Customer** | `alex@example.com` | `Customer123!` |

*(Change these values in `.env` before deploying anywhere public.)*

### Coupon Codes to Try
- `NOVA10` — 10% off your order
- `WELCOME15` — 15% off orders over $50
- `SAVE20` — $20 off orders over $100

---

## REST API Overview

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register a new customer |
| `POST` | `/api/auth/login` | Public | Login & issue JWT + cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Auth | Get current user profile |
| `PUT` | `/api/auth/profile` | Auth | Update name, phone, shipping address |
| `PUT` | `/api/auth/password` | Auth | Change password |
| `GET` | `/api/products` | Public | List products (search, filter, sort, paginate) |
| `GET` | `/api/products/categories` | Public | Category counts & min prices |
| `GET` | `/api/products/:id` | Public | Product detail + related products |
| `POST` | `/api/products` | Admin | Create product |
| `PUT` | `/api/products/:id` | Admin | Update product |
| `DELETE` | `/api/products/:id` | Admin | Delete product |
| `POST` | `/api/products/upload` | Admin | Upload product image (PNG/JPG/WEBP/SVG, ≤3MB) |
| `POST` | `/api/orders/preview` | Public | Server-calculated cart & coupon totals |
| `POST` | `/api/orders` | Auth | Place order & decrement stock |
| `GET` | `/api/orders/my` | Auth | Current user's order history |
| `GET` | `/api/orders` | Admin | List all customer orders |
| `GET` | `/api/orders/:id` | Owner/Admin | Get single order details |
| `PUT` | `/api/orders/:id/status` | Admin | Update order status |
| `GET` | `/api/admin/stats` | Admin | Dashboard analytics & low-stock alerts |

---

## Security Notes
- Secrets (`JWT_SECRET`, `MONGODB_URI`, passwords) live only in `.env` (excluded via `.gitignore`).
- Frontend JavaScript never stores or embeds secret keys or admin passwords.
- Order totals and discounts are recalculated and verified strictly on the server from database records.
- Passwords are hashed with `bcryptjs` (salt rounds: 10) before saving to MongoDB.
- Security headers configured via `helmet`, and all incoming payloads are validated with `express-validator`.

---

## License
MIT — Built for educational submission under the **CodeAlpha Full Stack Development Internship**.
