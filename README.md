# Nxt Mart - Backend (Node.js + Express + SQLite)

## Overview
Backend for Nxt Mart e-commerce demo. Implements user auth (JWT), product APIs, cart, and order flows using SQLite.

## Tech
- Node.js, Express
- SQLite3 (sqlite3 driver)
- JWT authentication
- bcrypt for password hashing

## Quick start
1. clone repo
2. `cd nxtmart-backend`
3. `cp .env.example .env` and set `JWT_SECRET`
4. `npm install`
5. `npm start`
6. Server runs on `http://localhost:4000`

## Seeded accounts
- Admin: email `admin@nxtmart.com` password `admin@123`
- User: email `rahul@nxtmart.com` password `rahul@2021`

## Endpoints (examples)
- `POST /auth/register` { name, email, password }
- `POST /auth/login` { email, password } → returns `{ token }`
- `GET /products` — list products
- `GET /products/:id`
- `POST /products` (admin) — add product
- `GET /cart` (auth)
- `POST /cart/add` { product_id, quantity } (auth)
- `POST /cart/checkout` (auth) → creates order
- `GET /orders` (auth)

## Postman
Create a Postman collection quickly by importing REST calls using endpoints above. Use `Authorization: Bearer <token>` for protected routes.

## Notes when pushing to GitHub
- Remove `.env` before push (use `.env.example`)
- Add README + API usage + sample requests for better recruiter experience
