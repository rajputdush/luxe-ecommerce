# LUXE — MERN Stack E-Commerce

A full-stack e-commerce application built with MongoDB, Express, React (Vite), and Node.js, styled with Tailwind CSS.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

---

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env — set MONGODB_URI and JWT_SECRET
npm run dev
# Server runs on http://localhost:5000
```

**Seed demo products:**
```bash
curl -X POST http://localhost:5000/api/products/seed/demo
```

---

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
# App runs on http://localhost:5173
```

---

## 📁 Project Structure

```
ecommerce/
├── backend/
│   ├── server.js              # Express entry point
│   ├── .env.example           # Environment variables template
│   ├── models/
│   │   ├── User.js            # User model (bcrypt + JWT)
│   │   ├── Product.js         # Product model with reviews
│   │   └── Order.js           # Order model
│   ├── middleware/
│   │   └── auth.js            # JWT protect + adminOnly
│   └── routes/
│       ├── auth.js            # register / login / profile
│       ├── products.js        # CRUD + reviews + seed
│       ├── orders.js          # place & track orders
│       └── cart.js            # server-side cart
│
└── frontend/
    ├── vite.config.js         # Vite + proxy config
    ├── tailwind.config.js     # Custom noir/gold theme
    └── src/
        ├── App.jsx            # Routes + layouts
        ├── main.jsx           # Entry point
        ├── index.css          # Tailwind + global styles
        ├── utils/
        │   └── api.js         # Axios instance + interceptors
        ├── context/
        │   ├── AuthContext.jsx
        │   └── CartContext.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   ├── Footer.jsx
        │   ├── ProductCard.jsx
        │   └── Loaders.jsx
        └── pages/
            ├── Home.jsx
            ├── Products.jsx
            ├── ProductDetail.jsx
            ├── Cart.jsx
            ├── Checkout.jsx
            ├── Login.jsx
            ├── Register.jsx
            ├── Orders.jsx
            ├── OrderDetail.jsx
            ├── Profile.jsx
            ├── Admin.jsx
            └── NotFound.jsx
```

---

## ✨ Features

| Feature | Details |
|---|---|
| **Authentication** | JWT register/login, protected routes, admin role |
| **Products** | CRUD, search, filter by category/price/brand, sort, pagination |
| **Reviews** | Star ratings, one review per user, live rating recalculation |
| **Cart** | localStorage persistence, quantity control, price summary |
| **Checkout** | 3-step wizard: Shipping → Payment → Review → Confirm |
| **Orders** | Place orders, stock validation, status tracking with progress bar |
| **Admin Panel** | Product CRUD modal, order status management, revenue stats |
| **Design** | Dark luxury aesthetic — noir palette, gold accents, Playfair Display |

---

## 🔑 Environment Variables

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ecommerce
JWT_SECRET=your_super_secret_key_here
NODE_ENV=development
```

---

## 🛠 Tech Stack

- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs
- **Frontend:** React 18, Vite, React Router v6, Axios, Tailwind CSS
- **UI:** Lucide React icons, React Hot Toast, Custom animations

---

## 📝 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |

### Products
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | List with filters |
| GET | `/api/products/:id` | Get single product |
| POST | `/api/products` | Create (admin) |
| PUT | `/api/products/:id` | Update (admin) |
| DELETE | `/api/products/:id` | Delete (admin) |
| POST | `/api/products/:id/reviews` | Add review |
| POST | `/api/products/seed/demo` | Seed 12 demo products |

### Orders
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/orders` | Place order |
| GET | `/api/orders/my` | My orders |
| GET | `/api/orders/:id` | Order detail |
| GET | `/api/orders` | All orders (admin) |
| PUT | `/api/orders/:id/status` | Update status (admin) |

### Cart
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/cart` | Get cart |
| POST | `/api/cart/add` | Add item |
| PUT | `/api/cart/update` | Update quantity |
| DELETE | `/api/cart/clear` | Clear cart |

---

## 🔐 Admin Access

1. Register a new account
2. In MongoDB, update the user's `role` field to `"admin"`
3. Log in — you'll see "Admin Panel" in the user menu

---

## 📦 Production Build

```bash
# Frontend
cd frontend && npm run build

# Serve frontend from backend (add to server.js):
# app.use(express.static('frontend/dist'))
```
