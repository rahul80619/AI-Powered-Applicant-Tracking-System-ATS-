# ResuMatch AI — Resume Description

## Project Title
**ResuMatch AI** — Full-Stack AI-Powered Applicant Tracking System

## One-Line Summary
Built an enterprise-grade ATS with AI-powered resume scoring, three-role dashboards, and real-time analytics — deployed on Vercel + Render with MongoDB Atlas.

---

## Resume Bullet Points

### Short Version (2–3 bullets, for space-constrained resumes)

- Built **ResuMatch AI**, a full-stack ATS with **Next.js 16**, **Express**, **TypeScript**, and **MongoDB**, featuring AI-powered resume scoring via **OpenAI GPT-4o-mini** that generates match scores, skill gap analysis, and hire recommendations for uploaded PDF/TXT resumes
- Architected a **three-role RBAC system** (Candidate / Recruiter / Admin) with 35+ REST API endpoints, JWT authentication, 6-chart SVG analytics dashboard, and a zero-config local dev experience with automatic fallbacks for all external services
- Deployed on **Vercel + Render + MongoDB Atlas + Cloudinary** with Infrastructure-as-Code via `render.yaml`, environment-scoped CORS, and production security headers

---

### Extended Version (4–6 bullets, for detailed project sections)

- Architected and shipped **ResuMatch AI**, a full-stack Applicant Tracking System using **Next.js 16** (App Router), **Express.js 4**, **TypeScript 5**, and **MongoDB Atlas** — handling 35+ REST API endpoints across 3 user roles with JWT + RBAC middleware
- Integrated **OpenAI GPT-4o-mini** to auto-score resumes 0–100 against job descriptions, extract structured candidate data from PDF/TXT files, generate skill gap reports with hire/reject recommendations, and produce AI-tailored resumes — with a local regex NLP fallback requiring no API key
- Built a **glassmorphic multi-panel SPA** (~5,400 lines) in React/TypeScript with zero UI libraries — featuring real-time pipeline tracking, SVG-rendered analytics charts (bar, line, area, donut), interview scheduling, notification feeds, and admin revenue dashboards
- Implemented a **6-chart analytics dashboard** using pure SVG (no Chart.js/Recharts) — Applications per Month, Hiring Rate trend, Top Skills, Top Companies, Most Applied Jobs, and Interview Ratio donut chart, all computed server-side from live DB data
- Designed a **zero-config developer experience** with automatic service fallbacks: MongoDB → local JSON files, Redis → in-memory TTL Map, Cloudinary → local uploads folder, OpenAI → keyword heuristic matcher — enabling full local development without any external accounts
- Deployed the monorepo to **Vercel** (frontend) + **Render** (backend) + **MongoDB Atlas** + **Cloudinary** using `render.yaml` Blueprints, production CORS origin allowlisting, and Vercel security headers

---

## Key Technologies

`Next.js 16` · `Express.js` · `TypeScript` · `MongoDB / Mongoose` · `Redis / ioredis` · `OpenAI API` · `Cloudinary` · `JWT / bcryptjs` · `Multer` · `pdf-parse` · `Vercel` · `Render` · `Docker`

## Key Metrics / Impact

- **35+ REST API endpoints** across 8 controller modules
- **3-role portal** — Candidate, Recruiter (HR), Admin — each with dedicated dashboard
- **6 chart types** rendered in pure SVG without external charting libraries
- **~5,400 lines** of frontend TypeScript/JSX in a single-page application
- **4 automatic service fallbacks** — zero external setup required for local dev
- **Deployed in production** on Vercel + Render + MongoDB Atlas + Cloudinary

## Links

- 🔗 **Live Demo**: [https://resumatch-ai.vercel.app](https://resumatch-ai.vercel.app)
- 📁 **GitHub**: [https://github.com/rahul80619/AI-Powered-Applicant-Tracking-System-ATS-](https://github.com/rahul80619/AI-Powered-Applicant-Tracking-System-ATS-)
- 📄 **API Docs**: See `docs/API.md` in the repository
