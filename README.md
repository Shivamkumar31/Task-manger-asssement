# TaskFlow — Full Stack Task Management App

A collaborative task management web app with:
- ✅ Google OAuth 2.0 login
- 📋 Create, assign, and track tasks (Kanban board)
- 📧 Email notifications via Gmail when tasks are created or completed
- 🗄️ Supabase database
- ⚡ Flask backend + Next.js (TypeScript) frontend

---

## Tech Stack

| Layer     | Technology                  |
|-----------|-----------------------------|
| Frontend  | Next.js 14 + TypeScript + Tailwind CSS |
| Backend   | Flask (Python)              |
| Database  | Supabase (PostgreSQL)       |
| Auth      | Google OAuth 2.0            |
| Email     | Gmail SMTP (App Password)   |

---

## Setup Guide

### Prerequisites
- Node.js 18+
- Python 3.10+
- A Google Cloud project
- A Supabase project
- A Gmail account with 2FA enabled

---

### Step 1 — Supabase Setup

1. Go to https://supabase.com and create a new project
2. In the SQL Editor, run the contents of `supabase_schema.sql`
3. Copy your **Project URL** and **anon/public API key** from Project Settings → API

---

### Step 2 — Google OAuth Setup

1. Go to https://console.cloud.google.com
2. Create a new project (or use an existing one)
3. Enable **Google+ API** and **Google Identity API**
4. Go to **APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID**
5. Application type: **Web application**
6. Authorised JavaScript origins: `http://localhost:3000`
7. Authorised redirect URIs: `http://localhost:3000/auth/callback`
8. Copy the **Client ID** and **Client Secret**

---

### Step 3 — Gmail App Password

1. Go to your Google Account → Security
2. Enable **2-Step Verification** if not already done
3. Search for **App Passwords**
4. Create a new app password (select "Mail" + "Other (custom name)")
5. Copy the 16-character password (format: `xxxx xxxx xxxx xxxx`)

---

### Step 4 — Backend Setup

```bash
cd backend

# Copy env file
cp .env.example .env

# Fill in your values in .env:
# SECRET_KEY, SUPABASE_URL, SUPABASE_KEY,
# GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
# GMAIL_USER, GMAIL_APP_PASSWORD

# Create virtual environment
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the server
python app.py
```

Backend runs at: http://localhost:5000

---

### Step 5 — Frontend Setup

```bash
cd frontend

# Copy env file
cp .env.local.example .env.local

# Fill in your values:
# NEXT_PUBLIC_API_URL=http://localhost:5000
# NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id

# Install dependencies
npm install

# Run the dev server
npm run dev
```

Frontend runs at: http://localhost:3000

---

## Running the App

1. Start Flask backend: `cd backend && python app.py`
2. Start Next.js frontend: `cd frontend && npm run dev`
3. Open http://localhost:3000
4. Click **Continue with Google** to sign in
5. Create tasks, assign to other users, watch emails arrive!

---

## Project Structure

```
taskflow/
├── backend/
│   ├── app.py                  # Flask app factory
│   ├── config.py               # Config from .env
│   ├── supabase_client.py      # Supabase connection
│   ├── middleware.py           # JWT auth decorator
│   ├── email_helper.py         # Gmail SMTP emails
│   ├── routes/
│   │   ├── auth.py             # Google OAuth + JWT
│   │   ├── tasks.py            # Task CRUD + notifications
│   │   └── users.py            # User listing
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── app/
│   │   ├── layout.tsx          # Root layout + AuthProvider
│   │   ├── page.tsx            # Redirect to login/dashboard
│   │   ├── login/page.tsx      # Google OAuth login page
│   │   ├── auth/callback/      # OAuth code exchange
│   │   └── dashboard/page.tsx  # Kanban board
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── TaskCard.tsx
│   │   └── TaskForm.tsx
│   ├── lib/
│   │   ├── api.ts              # Axios client
│   │   └── auth-context.tsx    # Auth state
│   ├── types/index.ts
│   └── .env.local.example
│
└── supabase_schema.sql         # Run this in Supabase SQL Editor
```

---

## API Endpoints

| Method | Endpoint             | Description                        |
|--------|---------------------|------------------------------------|
| POST   | /api/auth/google    | Exchange Google code → JWT         |
| GET    | /api/auth/me        | Get current user                   |
| GET    | /api/tasks/         | Get all tasks for current user     |
| POST   | /api/tasks/         | Create task + send email           |
| GET    | /api/tasks/:id      | Get single task                    |
| PUT    | /api/tasks/:id      | Update task (triggers email if done)|
| DELETE | /api/tasks/:id      | Delete task (creator only)         |
| GET    | /api/users/         | List all users (for assignment)    |

---

## Email Notifications

- **Task Created**: Assignee receives an email with task title, description, and creator name
- **Task Completed**: Creator receives an email when their task is marked as done

Emails use Gmail SMTP with an App Password (not your real Gmail password).

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| OAuth redirect mismatch | Make sure redirect URI in Google Console exactly matches `http://localhost:3000/auth/callback` |
| Emails not sending | Check GMAIL_APP_PASSWORD — must be App Password, not your real password. 2FA must be enabled. |
| CORS errors | Ensure Flask is running on port 5000 and `NEXT_PUBLIC_API_URL` is set correctly |
| Supabase errors | Run `supabase_schema.sql` in the SQL editor. Check your URL and anon key. |
