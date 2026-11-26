# VLoop Rewards

**VLoop Rewards** is a full-stack user profile and rewards platform designed and built from the ground up — covering the complete product surface: secure authentication, a dynamic user dashboard, a wallet and reward economy, achievements, referrals, withdrawals, and a full administrative back office.

Built independently with the MERN stack.

---

## ✨ What It Does

- **User accounts** — registration, login, logout, and authenticated profile lookup with secure, HTTP-only cookie sessions
- **Unified profile API** — a single `GET /api/profile/me` contract that owns all profile rendering data server-side
- **User dashboard** — React routes for profile, rewards, achievements, referrals, and withdrawals
- **Wallet & reward engine** — database-backed wallet, reward transaction history, and server-owned 1,000 XP level-progression rule
- **Achievements system** — achievement definitions seeded and managed administratively, unlocked per user
- **Referrals** — referral tracking and snapshot views
- **Withdrawals** — payout requests with a full administrator review workflow
- **Admin panel** — protected dashboard with live metrics, paginated user search/detail, user suspension/restore, withdrawal review, and audit activity logging
- **Security hardening** — password hashing, request validation, rate limiting, and audit logging throughout

---

## 🛠 Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite, Bootstrap |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Auth | JWT in HTTP-only cookies, bcrypt password hashing |

---

## 📁 Project Structure

```
frontend/   React user interface (Vite)
backend/    Express API server and MongoDB models
```

---

## 🚀 Local Development

Copy `backend/.env.example` to `backend/.env` and set a real `MONGODB_URI` and a long random `JWT_SECRET` before starting the API. Never commit that file.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Backend

```bash
cd backend
npm install
npm run dev
```

To create or update the development administrator, set the `ADMIN_SEED_*` values in `backend/.env` and run `node scripts/seed-admin.js` from the `backend` directory. Never use production credentials for this seed process.

---

## 🔌 Authentication API

| Endpoint | Description |
|---|---|
| `POST /api/auth/register` | Create an active user account |
| `POST /api/auth/login` | Issue an HTTP-only authentication cookie |
| `POST /api/auth/logout` | Clear the authentication cookie |
| `GET /api/auth/me` | Return the authenticated user's safe profile |
| `GET /api/health` | Report API and MongoDB connection status |

Authentication requests must include credentials from browser clients. Password hashes and authentication tokens are never returned in API responses.

---

## 📌 Development Status

The user-facing feature set is implemented. Achievement definitions must be seeded by an administrator or deployment script before they appear, and payout completion remains an administrator-reviewed workflow. Level progression follows the server-owned 1,000 XP threshold rule.

---

## 📚 Feature Documentation

- [API documentation](./API_DOCUMENTATION.md)
- [Database design](./DATABASE.md)
- [Security notes](./SECURITY.md)
- [Admin guide](./ADMIN_GUIDE.md)
- [Testing guide](./TESTING.md)

---

## 🔒 Security

Environment variables and credentials are stored in local `.env` files and are never committed to Git.

---

## 📄 License & Authorship

This project is entirely my own work — designed, engineered, and built through my own knowledge and effort. No templates, task briefs, or external assignments were involved.

© 2026 — All rights reserved.
