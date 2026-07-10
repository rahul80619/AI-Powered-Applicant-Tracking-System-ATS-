# ResuMatch AI — Intelligent Applicant Tracking System

<div align="center">

![ResuMatch AI](https://img.shields.io/badge/ResuMatch-AI%20Powered-6366f1?style=for-the-badge&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=nextdotjs)
![Express](https://img.shields.io/badge/Express-4.x-green?style=for-the-badge&logo=express)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb)

**An enterprise-grade, full-stack AI-powered Applicant Tracking System with three-role dashboards, real-time analytics charts, and OpenAI-driven resume intelligence.**

[Live Demo](https://resumatch-ai.vercel.app) · [API Docs](./docs/API.md) · [Deployment Guide](./deployment_guide.md)

</div>

---

## ✨ Feature Highlights

### 🤖 AI-Powered Resume Intelligence
- **AI Match Scoring** — GPT-4o-mini scores each resume 0–100 against the job description
- **Structured Extraction** — Parses Name, Email, Phone, Skills, Education, Projects from PDF/TXT
- **Gap Analysis** — Lists matching skills and pinpoints missing requirements with hire recommendation
- **AI Resume Builder** — Generates a tailored, ATS-optimized resume from a candidate's profile

### 👥 Three-Role Portal System

| Role | Key Capabilities |
|---|---|
| **Candidate** | Apply to jobs, track pipeline stages, view AI match score, AI resume builder, notifications |
| **Recruiter (HR)** | Post jobs, screen applications, schedule interviews, analytics charts, candidate directory |
| **Admin** | Manage all users & companies, system jobs oversight, revenue dashboard, audit logs |

### 📊 Analytics Dashboard (6 Live Charts)
- Applications per Month — vertical bar chart
- Hiring Rate trend — area + line chart
- Top Skills — ranked horizontal bars
- Top Companies by application volume
- Most Applied Jobs — medal-ranked leaderboard
- Interview Ratio — SVG donut chart with breakdown legend

### 🔒 Zero-Config Developer Experience
Every external service has a local fallback:

| Service | Production | Dev Fallback |
|---|---|---|
| Database | MongoDB Atlas | Local JSON files in `backend/data/` |
| Cache | Redis (ioredis) | In-memory TTL Map |
| File Storage | Cloudinary | Local `backend/uploads/` folder |
| AI / NLP | OpenAI GPT-4o-mini | Local regex + keyword heuristic matcher |

---

## 🛠️ Tech Stack

```
Frontend          Backend           Infrastructure
─────────         ───────           ──────────────
Next.js 16        Express 4         Vercel (frontend)
TypeScript 5      TypeScript 5      Render (backend)
Vanilla CSS       MongoDB / Mongoose MongoDB Atlas
Lucide React      Redis / ioredis   Cloudinary (files)
                  Multer            Docker / Docker Compose
                  pdf-parse
                  OpenAI SDK
                  bcryptjs · JWT
```

---

## 🚀 Quick Start (Local)

### Prerequisites
- Node.js v18+
- npm

### 1. Clone & Install

```bash
git clone https://github.com/rahul80619/AI-Powered-Applicant-Tracking-System-ATS-.git
cd AI-Powered-Applicant-Tracking-System-ATS-
npm install
npm run install-all
```

### 2. Configure Environment

```bash
cp backend/.env.example backend/.env
# Edit backend/.env — all fields are optional for local dev (fallbacks activate automatically)
```

### 3. Run Development Servers

```bash
npm run dev
# Starts frontend on :3000 and backend on :5001 concurrently
```

Open **http://localhost:3000** — sign up with any role to explore.

---

## 🐳 Docker Compose

```bash
docker compose up --build
```

Services:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5001
- **MongoDB**: mongodb://localhost:27017
- **Redis**: redis://localhost:6379

---

## 📂 Project Structure

```
resumatch-ai/
├── package.json              # Monorepo scripts (concurrently)
├── docker-compose.yml        # Full stack container definitions
├── render.yaml               # Render Blueprint for one-click backend deploy
│
├── frontend/                 # Next.js 16 App Router
│   ├── vercel.json           # Vercel deployment config + security headers
│   ├── src/
│   │   ├── app/
│   │   │   ├── globals.css   # Design system — tokens, glassmorphism, animations
│   │   │   ├── layout.tsx    # HTML shell, SEO metadata
│   │   │   └── page.tsx      # Main SPA — auth, dashboards, all tab panels
│   │   └── utils/
│   │       └── api.ts        # Typed HTTP client (auto-injects JWT)
│   └── .env.example
│
└── backend/                  # Express.js REST API
    ├── src/
    │   ├── server.ts         # Entry point — DB + Redis init → listen
    │   ├── app.ts            # Express app, CORS, all route registrations
    │   ├── db/index.ts       # Mongoose schemas + JSON filesystem fallback
    │   ├── config/
    │   │   ├── cloudinary.ts # Cloudinary upload + local disk fallback
    │   │   ├── redis.ts      # Redis + in-memory TTL cache fallback
    │   │   ├── openai.ts     # GPT-4o-mini client + local NLP fallback
    │   │   └── s3.ts         # AWS S3 client (legacy, optional)
    │   ├── controllers/
    │   │   ├── authController.ts       # Signup, login, profile, JWT refresh
    │   │   ├── jobController.ts        # CRUD for job listings
    │   │   ├── screeningController.ts  # Apply, status updates, email alerts
    │   │   ├── interviewController.ts  # Schedule, update interviews
    │   │   ├── analyticsController.ts  # HR stats + 6-chart dataset
    │   │   ├── notificationController.ts
    │   │   ├── resumeController.ts     # AI resume generation
    │   │   └── adminController.ts      # System-wide admin operations
    │   └── middleware/
    │       └── auth.ts       # JWT verification + RBAC role guard
    └── .env.example
```

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | Optional* | MongoDB Atlas connection string |
| `REDIS_URL` | Optional* | Redis connection URL |
| `JWT_SECRET` | **Required** | JWT signing secret (64+ chars) |
| `CLOUDINARY_CLOUD_NAME` | Optional* | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Optional* | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Optional* | Cloudinary API secret |
| `OPENAI_API_KEY` | Optional* | OpenAI API key for GPT scoring |
| `ALLOWED_ORIGINS` | Prod only | Comma-separated frontend origins |

*Falls back to local service if not set.

### Frontend (`frontend/.env.local`)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Backend API base URL (default: `http://localhost:5001`) |

---

## 🚢 Deployment

| Service | Platform | Guide |
|---|---|---|
| Frontend | Vercel | Set `NEXT_PUBLIC_API_URL` → deploy |
| Backend | Render | Use `render.yaml` Blueprint |
| Database | MongoDB Atlas | M0 free cluster |
| Files | Cloudinary | Free 25 GB tier |

See the full [Deployment Guide](./deployment_guide.md) for step-by-step instructions.

---

## 📡 API Reference

See [docs/API.md](./docs/API.md) for the full endpoint reference with request/response schemas.

**Base URL**: `http://localhost:5001` (dev) · `https://ats-backend.onrender.com` (prod)

**Auth**: All protected routes require `Authorization: Bearer <token>` header.

---

## 🧪 Test Accounts

Register a new account on the signup page. Choose your role:

- **Candidate** — Apply to jobs, upload resumes, track pipeline
- **Recruiter** — Post jobs, screen applicants, schedule interviews
- **Admin** — Full system visibility, user/company/revenue management

---

## 📜 License

MIT © 2024 — Built with ❤️ using Next.js, Express, and OpenAI.
