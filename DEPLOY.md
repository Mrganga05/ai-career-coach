# Deployment Guide for TalentMatch AI

This guide covers how to deploy the TalentMatch AI platform. The system consists of two parts:
1.  **Backend**: FastAPI application (Python) using PostgreSQL.
2.  **Frontend**: Next.js application (TypeScript).

## Prerequisites

-   **Cloud Provider Accounts**:
    -   **Frontend**: [Vercel](https://vercel.com/) (Recommended) or Netlify.
    -   **Backend**: [Render](https://render.com/) (Recommended), Railway, or Heroku.
    -   **Database**: [Neon.tech](https://neon.tech/) (Recommended Serverless Postgres) or Supabase.
-   **API Keys**:
    -   `GEMINI_API_KEY`: Get from [Google AI Studio](https://aistudio.google.com/).

---

## 1. Database Setup (PostgreSQL)

We recommend **Neon.tech** or **Supabase** or **Render** content Postgres.

1.  Create a new PostgreSQL database.
2.  Copy the connection string (Connection URL). It should look like:
    `postgres://user:password@host/dbname?sslmode=require`

---

## 2. Backend Deployment (Render.com)

1.  **Push your code** to a GitHub repository.
2.  Go to **Render Dashboard** -> **New** -> **Web Service**.
3.  Connect your GitHub repo.
4.  **Settings**:
    -   **Root Directory**: `backend`
    -   **Runtime**: Python 3
    -   **Build Command**: `pip install -r requirements.txt`
    -   **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5.  **Environment Variables**:
    -   `DATABASE_URL`: (Paste your PostgreSQL connection string)
    -   `SECRET_KEY`: (Generate a random string for JWT)
    -   `ALGORITHM`: `HS256`
    -   `GEMINI_API_KEY`: (Your Google Gemini Key)
6.  **Deploy**. Render will install dependencies and start the server.
7.  **Copy the Backend URL** (e.g., `https://talentmatch-api.onrender.com`).

*Alternative: Deploy using Docker using the provided `Dockerfile`.*

---

## 3. Frontend Deployment (Vercel)

1.  Go to **Vercel Dashboard** -> **Add New** -> **Project**.
2.  Connect your GitHub repo.
3.  **Settings**:
    -   **Root Directory**: `frontend`
    -   **Framework Preset**: Next.js (Auto-detected).
4.  **Environment Variables**:
    -   `NEXT_PUBLIC_API_URL`: (Paste your Backend URL from Step 2, e.g., `https://talentmatch-api.onrender.com`)
    -   Make sure strictly **NO** trailing slash at the end if your API client adds it manually.
5.  **Deploy**. Vercel will build and deploy the frontend.

---

## 4. Post-Deployment Checks

1.  **Register a User**: Go to your deployed frontend URL and try to register.
2.  **Upload Resume**: Test the upload functionality.
3.  **Check Logs**: If something fails, check the deployment logs on Render/Vercel.

## Troubleshooting

-   **CORS Errors**: If the frontend cannot talk to the backend, update `backend/app/main.py`.
    -   Update `allow_origins` list to include your Vercel domain (e.g., `https://talentmatch-frontend.vercel.app`).
-   **Database Connection**: Ensure your database allows connections from external IPs (usually "0.0.0.0/0" for cloud hosted dbs).
