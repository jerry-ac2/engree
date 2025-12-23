# Engree Backend API

A scalable, secure, and readable backend system for the Engree marketplace platform built with Node.js, Express, and Supabase.

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [API Routes](#api-routes)
- [Database Schema](#database-schema)
- [Security](#security)
- [Environment Variables](#environment-variables)

## Features

### Authentication

- Clients and vendors can register and log in
- Vendors **must** be logged in to access their profile
- Clients can browse without login but **must** log in before payments
- JWT-based authentication via Supabase Auth

### Wallet & Booking System (Escrow)

- Clients and vendors can create wallets and link cards
- Payments are held in escrow until order completion is confirmed by **both** client and vendor
- 10% platform fee goes to Engreene's wallet on each transaction

### Cart System

- Clients can add multiple orders to cart and pay all at once
- Payments split to vendors using unique vendor IDs
- Cart items grouped by vendor with business names shown
- Wishlist functionality for saving items
- Vendors notified when their service is added to cart/wishlist

### Messenger System

- Clients can privately message vendors from vendor profiles
- Login **optional** for messaging (guests usernamed 'Alien' or 'Unknown User')
- Logged-in users use their registered username
- Vendors can set automated responses
- Automated reminders at: 8 hours, 24 hours, 2 days, 1 week
- After 1 week: popup recommends contacting another vendor
- Shows vendor online/offline status

## Tech Stack

- **Backend Framework**: Node.js with Express
- **Database**: Supabase PostgreSQL
- **Authentication**: Supabase Auth
- **Real-time**: Supabase Realtime (ready for integration)
- **Language**: JavaScript (ES6+)

## Project Structure

```
engree-backend/
├── src/
│   ├── app.js                 # Express app configuration
│   ├── server.js              # Server entry point
│   ├── config/
│   │   ├── index.js           # Config exports
│   │   ├── environment.js     # Environment variables
│   │   └── supabase.js        # Supabase client setup
│   ├── controllers/
│   │   ├── index.js           # Controller exports
│   │   ├── auth-controller.js
│   │   ├── vendor-controller.js
│   │   ├── wallet-controller.js
│   │   ├── cart-controller.js
│   │   ├── order-controller.js
│   │   ├── messenger-controller.js
│   │   └── notification-controller.js
│   ├── database/
│   │   └── schema.sql         # Supabase PostgreSQL schema
│   ├── middleware/
│   │   ├── index.js           # Middleware exports
│   │   ├── auth-middleware.js
│   │   ├── error-handler.js
│   │   ├── validation-middleware.js
│   │   └── security-middleware.js
│   ├── routes/
│   │   ├── index.js           # Route configuration
│   │   ├── auth-routes.js
│   │   ├── vendor-routes.js
│   │   ├── wallet-routes.js
│   │   ├── cart-routes.js
│   │   ├── wishlist-routes.js
│   │   ├── order-routes.js
│   │   ├── messenger-routes.js
│   │   └── notification-routes.js
│   ├── services/
│   │   ├── index.js           # Service exports
│   │   ├── auth-service.js
│   │   ├── vendor-service.js
│   │   ├── wallet-service.js
│   │   ├── cart-service.js
│   │   ├── order-service.js
│   │   ├── messenger-service.js
│   │   └── notification-service.js
│   └── utils/
│       ├── index.js           # Utils exports
│       ├── api-response.js
│       ├── validators.js
│       └── constants.js
├── .env.example               # Environment template
├── .gitignore
├── package.json
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+ installed
- npm or yarn
- Supabase project created (https://supabase.com)

### 1. Clone and Install

```bash
# Navigate to project directory
cd engree-backend

# Install dependencies
npm install
```

### 2. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit .env with your Supabase credentials
```

Required environment variables:

```env
PORT=3000
NODE_ENV=development
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_KEY=your_supabase_service_role_key
ENGREENE_FEE_PERCENTAGE=10
```

### 3. Set Up Database

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy the contents of `src/database/schema.sql`
4. Paste and run in the SQL Editor
5. Verify all tables were created in **Table Editor**

### 4. Run the Server

```bash
# Development mode (with hot reload)
npm run dev

# Production mode
npm start
```

Server will start at `http://localhost:3000`

### 5. Test the API

```bash
# Health check
curl http://localhost:3000/api/v1/health

# Expected response
{
  "success": true,
  "message": "Engree API is running",
  "timestamp": "2024-...",
  "version": "1.0.0"
}
```

## API Routes

### Authentication

| Method | Route                      | Description         | Auth |
| ------ | -------------------------- | ------------------- | ---- |
| POST   | `/api/v1/clients/register` | Register new client | No   |
| POST   | `/api/v1/clients/login`    | Client login        | No   |
| POST   | `/api/v1/vendors/register` | Register new vendor | No   |
| POST   | `/api/v1/vendors/login`    | Vendor login        | No   |
| POST   | `/api/v1/auth/logout`      | Logout              | Yes  |
| GET    | `/api/v1/auth/profile`     | Get profile         | Yes  |
| PUT    | `/api/v1/auth/profile`     | Update profile      | Yes  |
| POST   | `/api/v1/auth/refresh`     | Refresh token       | No   |

### Vendors

| Method | Route                                   | Description          | Auth   |
| ------ | --------------------------------------- | -------------------- | ------ |
| GET    | `/api/v1/vendors`                       | Browse vendors       | No     |
| GET    | `/api/v1/vendors/:vendorId`             | View vendor profile  | No     |
| GET    | `/api/v1/vendors/:vendorId/services`    | View vendor services | No     |
| GET    | `/api/v1/vendors/profile`               | Get own profile      | Vendor |
| PUT    | `/api/v1/vendors/profile`               | Update own profile   | Vendor |
| PUT    | `/api/v1/vendors/profile/online-status` | Update status        | Vendor |
| POST   | `/api/v1/vendors/services`              | Create service       | Vendor |
| PUT    | `/api/v1/vendors/services/:serviceId`   | Update service       | Vendor |

### Wallet

| Method | Route                          | Description         | Auth |
| ------ | ------------------------------ | ------------------- | ---- |
| POST   | `/api/v1/wallet`               | Create wallet       | Yes  |
| GET    | `/api/v1/wallet`               | Get wallet balance  | Yes  |
| POST   | `/api/v1/wallet/cards`         | Add payment card    | Yes  |
| GET    | `/api/v1/wallet/cards`         | Get linked cards    | Yes  |
| DELETE | `/api/v1/wallet/cards/:cardId` | Remove card         | Yes  |
| POST   | `/api/v1/wallet/deposit`       | Deposit funds       | Yes  |
| GET    | `/api/v1/wallet/transactions`  | Transaction history | Yes  |

### Cart

| Method | Route                                 | Description                  | Auth |
| ------ | ------------------------------------- | ---------------------------- | ---- |
| GET    | `/api/v1/cart`                        | Get cart (grouped by vendor) | Yes  |
| POST   | `/api/v1/cart/items`                  | Add to cart                  | Yes  |
| PUT    | `/api/v1/cart/items/:itemId`          | Update quantity              | Yes  |
| DELETE | `/api/v1/cart/items/:itemId`          | Remove from cart             | Yes  |
| POST   | `/api/v1/cart/items/:itemId/wishlist` | Move to wishlist             | Yes  |

### Wishlist

| Method | Route                                 | Description  | Auth |
| ------ | ------------------------------------- | ------------ | ---- |
| GET    | `/api/v1/wishlist`                    | Get wishlist | Yes  |
| POST   | `/api/v1/wishlist/items/:itemId/cart` | Move to cart | Yes  |

### Orders

| Method | Route                             | Description        | Auth   |
| ------ | --------------------------------- | ------------------ | ------ |
| POST   | `/api/v1/orders/checkout`         | Checkout cart      | Client |
| GET    | `/api/v1/orders`                  | Get my orders      | Yes    |
| GET    | `/api/v1/orders/:orderId`         | Get order details  | Yes    |
| POST   | `/api/v1/orders/:orderId/confirm` | Confirm completion | Client |
| POST   | `/api/v1/orders/:orderId/cancel`  | Cancel order       | Yes    |
| GET    | `/api/v1/orders/vendor/list`      | Get vendor orders  | Vendor |
| PUT    | `/api/v1/orders/:orderId/status`  | Update status      | Vendor |

### Messages

| Method | Route                                       | Description       | Auth     |
| ------ | ------------------------------------------- | ----------------- | -------- |
| POST   | `/api/v1/messages`                          | Send message      | Optional |
| GET    | `/api/v1/messages/conversations`            | Get conversations | Yes      |
| GET    | `/api/v1/messages/conversations/:id`        | Get messages      | Yes      |
| POST   | `/api/v1/messages/conversations/:id/read`   | Mark as read      | Yes      |
| GET    | `/api/v1/messages/vendors/:vendorId/status` | Get online status | No       |
| PUT    | `/api/v1/messages/automated-response`       | Set auto-response | Vendor   |

### Notifications

| Method | Route                            | Description       | Auth |
| ------ | -------------------------------- | ----------------- | ---- |
| GET    | `/api/v1/notifications`          | Get notifications | Yes  |
| GET    | `/api/v1/notifications/count`    | Get unread count  | Yes  |
| PUT    | `/api/v1/notifications/:id/read` | Mark as read      | Yes  |
| PUT    | `/api/v1/notifications/read-all` | Mark all as read  | Yes  |

## Database Schema

### Tables

1. **users** - All users (clients and vendors)
2. **vendor_profiles** - Extended vendor data
3. **services** - Services offered by vendors
4. **wallets** - User wallet balances
5. **payment_cards** - Linked payment cards (tokenized)
6. **wallet_transactions** - Transaction history
7. **carts** - Shopping carts
8. **cart_items** - Items in cart/wishlist
9. **orders** - Orders from checkout
10. **order_items** - Items within orders
11. **conversations** - Message threads
12. **messages** - Individual messages
13. **notifications** - User notifications

### Key Relationships

- Users → Vendor Profiles (1:1 for vendors)
- Vendor Profiles → Services (1:many)
- Users → Wallets (1:1)
- Wallets → Payment Cards (1:many)
- Users → Carts (1:1 active)
- Carts → Cart Items (1:many)
- Orders → Order Items (1:many)
- Conversations → Messages (1:many)

## Security

### Implemented Security Measures

1. **Supabase Auth** - JWT-based authentication
2. **Row Level Security (RLS)** - Database-level access control
3. **Helmet** - HTTP security headers
4. **Rate Limiting** - Prevent abuse
   - General: 100 req/15min per IP
   - Auth: 10 req/15min per IP
   - Payments: 30 req/15min per IP
   - Messages: 20 req/min per IP
5. **Input Validation** - All inputs validated with express-validator
6. **Environment Variables** - Secrets never exposed to client
7. **Service Key Protection** - Admin client only used server-side

### Protected Routes

- Vendor profile management: Vendor login required
- Payments/checkout: Client login required
- Cart/wishlist: Login required
- Messaging: Optional login (guests = 'Alien')
- Browsing vendors/services: No login required

## Environment Variables

| Variable                | Description               | Required                  |
| ----------------------- | ------------------------- | ------------------------- |
| PORT                    | Server port               | No (default: 3000)        |
| NODE_ENV                | Environment               | No (default: development) |
| SUPABASE_URL            | Supabase project URL      | Yes                       |
| SUPABASE_ANON_KEY       | Supabase anon/public key  | Yes                       |
| SUPABASE_SERVICE_KEY    | Supabase service role key | Yes                       |
| ENGREENE_FEE_PERCENTAGE | Platform fee %            | No (default: 10)          |
| ENGREENE_WALLET_ID      | Platform wallet UUID      | No                        |
| REMINDER_HOURS_FIRST    | First reminder (hours)    | No (default: 8)           |
| REMINDER_HOURS_SECOND   | Second reminder (hours)   | No (default: 24)          |
| REMINDER_DAYS_THIRD     | Third reminder (days)     | No (default: 2)           |
| REMINDER_DAYS_FINAL     | Final reminder (days)     | No (default: 7)           |

---

## License

ISC

## Author

Built for Engreene Platform
