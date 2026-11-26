# LUXE — Multi-Seller E-Commerce Marketplace & Logistics Platform

A full-stack e-commerce marketplace built with **PostgreSQL (Docker)**, **Prisma ORM**, **Express (Node.js)**, and **React (Vite)**, styled with Tailwind CSS.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose

---

### 1. Database (Docker PostgreSQL)

Start the PostgreSQL 17 container:
```bash
docker compose up -d postgres
```
*Port mapping: `5433:5432` (avoids host conflicts with default 5432).*

---

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env

# Generate Prisma Client and apply committed migrations
npm run build
npm run db:migrate

# Seed demo sellers, products, variants, and admin accounts
node prisma/seed.js
# Local development only: this demo seed deletes existing users, orders, and catalog data.

# Start backend dev server
npm run dev
# Server runs on http://localhost:5000
```

**Default Test Accounts:**
- **Customer:** `alex@example.com` / `password123`
- **Merchant / Seller:** `apex@sellers.luxe.com` / `password123`
- **Platform Admin:** `admin@luxe.com` / `admin123`

---

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
# App runs on http://localhost:5173
```

---

## 🚀 Deployment (Netlify + Railway)

### Railway backend

Create a Railway PostgreSQL service and a Node service rooted at `backend/`. Configure the Node service with build command `npm run build`, pre-deploy command `npm run db:migrate`, and start command `npm start`. The build generates Prisma Client; the pre-deploy command applies committed migrations.

Set these Railway service variables:

- `DATABASE_URL`: reference the Railway PostgreSQL service's private connection URL.
- `JWT_SECRET`: a long, random secret.
- `CLIENT_URL`: the exact deployed Netlify origin (for example, `https://your-site.netlify.app`).
- `NODE_ENV`: `production`.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`: set these only on the backend service. The Cloudinary API secret must never be exposed to Netlify or frontend code.

Railway supplies `PORT`; the Express server listens on it. Keep the PostgreSQL connection URL private and do not use the local URL in `backend/.env.example` for production.

### Netlify frontend

Connect the repository and use the checked-in root `netlify.toml` settings: base directory `frontend`, build command `npm run build`, and publish directory `dist`. Set `RAILWAY_BACKEND_URL` to the Railway backend's public origin (for example, `https://your-api.up.railway.app`, without a trailing slash). The build writes Netlify proxy rewrites for `/api/*` and `/uploads/*`, followed by the SPA fallback.

Product image uploads are sent by the backend to Cloudinary, and the backend saves the returned HTTPS URLs in PostgreSQL. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` only on the Railway backend service. Never put Cloudinary credentials in Netlify variables or frontend code. New product images live in Cloudinary and survive backend redeploys. The `/uploads/*` proxy remains for legacy relative image URLs; those files still require durable backend storage until the legacy URLs are migrated to Cloudinary.

The migration under `backend/prisma/migrations/` is the initial schema migration. Apply future schema changes by creating and committing additional Prisma migrations; Railway runs `prisma migrate deploy` before starting each deployment.

---

## 🚚 Comprehensive Delivery & Logistics System

| Feature | Details |
|---|---|
| **Full Lifecycle Tracking** | `CONFIRMED` $\rightarrow$ `PICKED_UP` $\rightarrow$ `SHIPPED` $\rightarrow$ `OUT_FOR_DELIVERY` $\rightarrow$ `DELIVERED`. |
| **Courier Partner ("Who")** | Multi-carrier selection (FedEx Express Prime, BlueDart Express, DHL Express, Amazon Logistics, Delhivery, UPS, Custom Carrier). |
| **Tracking Number / AWB** | Unique tracking codes per order with one-click clipboard copying. |
| **Delivery Agent Contact** | Name and contact number of the assigned delivery agent with click-to-call (`tel:`) support. |
| **Live Shipment Events** | Chronological event logs with timestamps, milestone status, locations, and fulfillment notes. |
| **Earliest Cancellation** | Customers can cancel immediately before dispatch with automated inventory restock and instant refund. In-transit orders generate recall requests with merchant review. |
| **Seller & Admin Modals** | Direct logistics management modal to update status, courier, tracking number, and delivery agent contact. |

---

## 📁 Project Structure

```
luxe-ecommerce/
├── docker-compose.yml         # PostgreSQL 17 container configuration
├── backend/
│   ├── server.js              # Express entry point
│   ├── prisma.js              # Initialized PrismaClient instance
│   ├── prisma/
│   │   ├── schema.prisma      # Multi-seller schema with tracking & cancellation enums
│   │   └── seed.js            # Seeder for merchants, products, variants, and users
│   ├── middleware/
│   │   └── auth.js            # JWT verification & RBAC (adminOnly, sellerOrAdmin)
│   └── routes/
│       ├── auth.js            # Authentication & profile endpoints
│       ├── products.js        # Catalog, multi-seller filters, and variant inventory
│       ├── orders.js          # Atomic checkout, fulfillment updates, cancellation resolution
│       └── merchants.js       # Seller profiles, onboarding, and dashboard metrics
│
└── frontend/
    ├── vite.config.js         # Vite dev proxy configuration
    ├── tailwind.config.js     # Custom noir/gold theme
    └── src/
        ├── utils/api.js       # Axios client with 401 interceptor fix
        ├── context/
        │   ├── AuthContext.jsx # RBAC state and session management
        │   └── CartContext.jsx # Client shopping cart persistence
        ├── pages/
        │   ├── Orders.jsx      # Order history with live courier and tracking badges
        │   ├── OrderDetail.jsx # Interactive 5-step delivery tracker, agent card, cancel modal
        │   ├── Seller.jsx      # Seller portal with logistics management & cancellation approvals
        │   ├── Admin.jsx       # Admin console with global logistics manager & urgent cancellation alerts
        │   └── ...
```
