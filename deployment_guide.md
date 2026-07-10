# ATS Platform — Deployment Guide

## Architecture Overview

```
Browser  →  Vercel (Next.js)  →  Render (Express API)  →  MongoDB Atlas
                                          ↓
                                    Cloudinary (files)
                                    Redis / In-memory (cache)
```

---

## Step 1 — MongoDB Atlas (Database)

> **Free tier**: M0 cluster — 512 MB shared, sufficient for development & small production loads.

1. Go to [cloud.mongodb.com](https://cloud.mongodb.com) → **Create a free account**
2. **Create a Cluster** → Choose **M0 Free** → Select your nearest region
3. **Database Access** → Add a new user:
   - Username: `ats_user`
   - Password: generate a strong password (save it)
   - Role: **Read and write to any database**
4. **Network Access** → Add IP Address → **Allow Access from Anywhere** (`0.0.0.0/0`)
   *(Render uses dynamic IPs — this is required)*
5. **Connect** → **Drivers** → Copy your connection string:
   ```
   mongodb+srv://ats_user:<password>@cluster0.xxxxx.mongodb.net/ats_db?retryWrites=true&w=majority
   ```
6. Replace `<password>` with your actual password — save this as `MONGO_URI`

---

## Step 2 — Cloudinary (File / Resume Storage)

> **Free tier**: 25 GB storage, 25 GB bandwidth/month.

1. Go to [cloudinary.com](https://cloudinary.com) → **Sign Up Free**
2. After signup → **Dashboard** → copy:
   - **Cloud name**
   - **API Key**
   - **API Secret**
3. Save these three values:
   ```
   CLOUDINARY_CLOUD_NAME=xxxxx
   CLOUDINARY_API_KEY=123456789012345
   CLOUDINARY_API_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
   ```

---

## Step 3 — Render (Backend API)

> **Free tier**: Spins down after 15 min of inactivity. Upgrade to **Starter ($7/mo)** for always-on.

### Option A — Blueprint (Recommended)

The repo includes `render.yaml` which declares the service declaratively.

1. Push the repo to GitHub
2. Go to [dashboard.render.com](https://dashboard.render.com) → **New** → **Blueprint**
3. Connect your GitHub repo → Render detects `render.yaml` automatically
4. Click **Apply** → service is created with all env vars pre-configured
5. Go to the service → **Environment** → fill in the `sync: false` vars:

| Key | Value |
|---|---|
| `MONGO_URI` | Your Atlas connection string |
| `REDIS_URL` | Leave blank (in-memory cache) or add Upstash Redis URL |
| `ALLOWED_ORIGINS` | `https://your-app.vercel.app` *(fill after Step 4)* |
| `CLOUDINARY_CLOUD_NAME` | From Step 2 |
| `CLOUDINARY_API_KEY` | From Step 2 |
| `CLOUDINARY_API_SECRET` | From Step 2 |
| `OPENAI_API_KEY` | Your OpenAI key |

6. **Manual Deploy** → Deploy latest commit
7. After deploy, visit `https://ats-backend.onrender.com/api/health` → `{ "status": "ok" }`

### Option B — Manual Setup

1. **New** → **Web Service** → connect repo
2. **Root Directory**: `backend`
3. **Build Command**: `npm install && npm run build`
4. **Start Command**: `npm start`
5. **Environment**: Node
6. Add all env vars from the table above

---

## Step 4 — Vercel (Frontend)

> **Free tier**: Unlimited deployments, 100 GB bandwidth/month.

1. Go to [vercel.com](https://vercel.com) → **Add New** → **Project**
2. Import your GitHub repo
3. **Root Directory** → set to `frontend`
4. **Framework Preset** → Next.js (auto-detected)
5. **Environment Variables** → Add:

| Key | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://ats-backend.onrender.com` |

6. Click **Deploy**
7. Copy your Vercel URL (e.g. `https://ats-app.vercel.app`)

> [!IMPORTANT]
> Go back to Render → **Environment** → update `ALLOWED_ORIGINS` to your Vercel URL.
> Then trigger a **Manual Deploy** on Render to pick up the CORS change.

---

## Step 5 — Verification Checklist

- [ ] `GET https://ats-backend.onrender.com/api/health` → `{ "status": "ok" }`
- [ ] Visit your Vercel URL → login page loads
- [ ] Sign up as a candidate → profile saved to Atlas
- [ ] Apply for a job with a PDF → file uploaded to Cloudinary
- [ ] Check Cloudinary Dashboard → file appears under `resumes/` folder
- [ ] Log in as admin → Users tab shows registered users from Atlas

---

## Environment Variables Reference

### Backend (Render)

```bash
# Required
NODE_ENV=production
JWT_SECRET=<64+ char random string>
MONGO_URI=mongodb+srv://...
ALLOWED_ORIGINS=https://your-app.vercel.app

# Required for file uploads
CLOUDINARY_CLOUD_NAME=xxx
CLOUDINARY_API_KEY=xxx
CLOUDINARY_API_SECRET=xxx

# Required for AI features
OPENAI_API_KEY=sk-...

# Optional (falls back to in-memory cache if not set)
REDIS_URL=redis://...

USE_MOCK_SERVICES=false
```

### Frontend (Vercel)

```bash
NEXT_PUBLIC_API_URL=https://ats-backend.onrender.com
```

---

## Production Tips

> [!TIP]
> **Cold starts**: Use [UptimeRobot](https://uptimerobot.com) (free) to ping `GET /api/health` every 10 min on the free Render tier.

> [!TIP]
> **Redis caching**: Use [Upstash](https://upstash.com) free tier (10,000 commands/day). Set `REDIS_URL` to the Upstash connection string.

> [!TIP]
> **Custom domain**: Both Vercel and Render support custom domains for free. Update your DNS CNAME records in your domain registrar.

> [!WARNING]
> **Never commit `.env`** — it is already in `.gitignore`. Always use platform dashboards to set secret env vars.

> [!CAUTION]
> **OPENAI_API_KEY** has billing implications. Set usage limits in OpenAI under **Billing → Limits** before deploying.

---

## Files Created / Modified

| File | Purpose |
|---|---|
| [render.yaml](file:///Users/rahulsingh/ATS%20Web%20Project/render.yaml) | Render Blueprint — one-click backend deploy |
| [frontend/vercel.json](file:///Users/rahulsingh/ATS%20Web%20Project/frontend/vercel.json) | Vercel config + security headers |
| [backend/.env.example](file:///Users/rahulsingh/ATS%20Web%20Project/backend/.env.example) | All backend env vars documented |
| [frontend/.env.example](file:///Users/rahulsingh/ATS%20Web%20Project/frontend/.env.example) | Frontend env var |
| [backend/src/app.ts](file:///Users/rahulsingh/ATS%20Web%20Project/backend/src/app.ts) | CORS updated to use `ALLOWED_ORIGINS` env var |
