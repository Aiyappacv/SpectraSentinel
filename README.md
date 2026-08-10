# 🔐 Spectra Sentinel — Centralized Application Intelligence & Monitoring

Spectra Sentinel is a centralized monitoring and audit platform that provides real-time visibility into events, user activities, authentication, failures, and system operations across all Spectra applications.

| Layer    | Technology                                                                      |
| -------- | ------------------------------------------------------------------------------- |
| Frontend | React 18 · Vite · TypeScript · Material UI · Axios · React Router · Context API |
| Backend  | FastAPI · Python 3.12+ · SQLAlchemy 2 · PyJWT · BCrypt · PostgreSQL          |
| Delivery | SMTP (email OTP) · Twilio (SMS OTP) — with console fallback                     |

---

## 📁 Project Structure

```
iam-demo/
├── backend/                              # FastAPI REST API
│   ├── .env.example                      # Copy to .env for SMTP/Twilio/PostgreSQL config
│   ├── requirements.txt                  # Runtime deps (also used by Vercel)
│   ├── requirements-dev.txt              # + uvicorn for local development
│   ├── vercel.json                       # Vercel serverless function config
│   ├── run.bat                           # One-click: venv + deps + uvicorn
│   └── app/
│       ├── main.py                       # FastAPI app, CORS, lifespan (migrate + seed)
│       ├── config.py                     # All settings (IAM_* env prefix)
│       ├── database.py                   # SQLAlchemy engine / session
│       ├── models.py                     # User, Role, Permission, Otp, AuditLog
│       ├── schemas.py                    # Pydantic request/response models
│       ├── mappers.py                    # ORM → response schemas
│       ├── security.py                   # BCrypt, OTP, JWT encode/decode
│       ├── deps.py                       # get_current_user, require_permission
│       ├── services.py                   # session tracker, refresh store, audit
│       ├── notifier.py                   # OTP delivery: SMTP + Twilio + console fallback
│       ├── seed.py                       # Seeds roles, permissions, demo users
│       └── routers/
│           ├── auth.py                   # register/login/otp/refresh/logout/password
│           ├── users.py                  # user CRUD + roles endpoint
│           ├── profile.py                # own profile + password change
│           ├── audit.py                  # audit logs
│           ├── dashboard.py              # dashboard statistics
│           ├── projects.py               # project CRUD + analytics
│           └── events.py                 # event ingestion (POST /api/events)
└── frontend/                             # React + Vite SPA
    ├── package.json
    ├── vite.config.ts                    # Dev proxy: /api -> localhost:8000
    ├── index.html
    └── src/
        ├── main.tsx / App.tsx / theme.ts
        ├── api/                          # axios client + interceptors + endpoint modules
        ├── components/                   # Layout, ProtectedRoute, RoleRoute, StatCard, etc.
        ├── context/                      # AuthContext, ThemeContext, AlertContext
        ├── pages/                        # Home, Login, Register, Otp, ForgotPassword,
        │                                  # Dashboard, Profile, Users, AuditLogs, Unauthorized
        └── types/
```

---

## ✨ Features

### Authentication
- Register / Login / Logout
- **Multi-Factor Authentication**: username + password → 6-digit OTP → JWT
- OTP delivered by **email (SMTP)** and/or **SMS (Twilio)**. When a channel is not
  configured the code falls back to the **backend console** so the demo still works.
- JWT **Access Token** (15 min) + **Refresh Token** (7 days, ×2 with *Remember Me*)
- Automatic token refresh via Axios interceptors
- Automatic logout on session/access-token expiry
- Password hashing with **BCrypt**
- Forgot / Reset password (OTP verified)
- Remember Me

### Authorization (RBAC)
| Role     | Permissions                                                                        |
| -------- | ---------------------------------------------------------------------------------- |
| ADMIN    | View Dashboard, Create/Delete/Edit Users, Assign Roles, View Audit Logs, View Users |
| MANAGER  | View Dashboard, View Users, Edit Employee details                                  |
| EMPLOYEE | View Dashboard, Update own profile                                                 |

- Only an **ADMIN** sees the Role selector (Users → Edit) and can promote/demote any user
  to/from ADMIN — the change takes effect immediately without a re-login.
- Unauthorized access returns **403 Forbidden** (both API and guarded routes).

### Audit Logging
Every login, logout, registration, failed login, OTP verification, password change, role
change, user create/update/delete is recorded with user, action, IP and timestamp.

### Bonus
Remember Me · Dark Mode · Loading animations · Snackbar alerts · Password strength meter ·
Email validation · Protected routes · Axios interceptors · Global exception handling ·
Search users · Pagination · Sorting · Responsive layout

---

## 🚀 Setup & Run

### Prerequisites
- **Python 3.12+**
- **Node.js 18+**
- **PostgreSQL 14+** (optional — SQLite is used out of the box)

### Step 1 — Start the Backend

**One-click (Windows):**
```powershell
cd backend
.\run.bat
```

**Manually:**
```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1        # (if blocked: Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass)
pip install -r requirements-dev.txt
uvicorn app.main:app --reload --port 8000
```

The API starts on **http://localhost:8000**. The database (PostgreSQL or SQLite) is auto-created and seeded
with roles, permissions, demo users, and projects on startup. If the server reports port 8000 in use,
stop the previous instance first (see Troubleshooting).

### Step 2 — Configure OTP delivery (optional)

Copy `.env.example` to `.env` inside `backend/` and fill in your credentials:

```dotenv
# Email
IAM_SMTP_HOST=smtp.gmail.com
IAM_SMTP_PORT=587
IAM_SMTP_USER=you@gmail.com
IAM_SMTP_PASSWORD=your-app-password
IAM_SMTP_FROM=you@gmail.com
IAM_SMTP_FROM_NAME=Spectra Sentinel
IAM_SMTP_TLS=true

# SMS (Twilio)
IAM_TWILIO_ACCOUNT_SID=ACxxxx
IAM_TWILIO_AUTH_TOKEN=xxxx
IAM_TWILIO_FROM_NUMBER=+1555...

# Optional: PostgreSQL instead of SQLite
IAM_DATABASE_URL=postgresql://user:password@localhost:5432/spectra_sentinel
```

- With `IAM_SMTP_HOST` set, login/reset OTPs are **emailed**.
- With Twilio values set and a phone number on the user's account, OTPs are **texted**.
- If neither is configured, codes are printed to the backend console.
- Users set their phone number on the **Profile** page (also collected at register / add-user).

### Step 3 — Start the Frontend
```bash
cd frontend
npm install
npm run dev
```
The app opens at **http://localhost:5173** (Vite proxies `/api` to port 8000).

### Step 4 — Login
1. Sign in with a demo account (below).
2. Enter the **6-digit OTP** from your email / SMS / backend console.
3. JWT is issued → dashboard.

### 🔑 Demo Accounts

| Role     | Email                      | Password       |
| -------- | -------------------------- | -------------- |
| ADMIN    | `prathamaiyappacv@gmail.com` | `Pratham@172k3` |
| MANAGER  | `manager@iamdemo.com`      | `Manager@123`  |
| EMPLOYEE | `employee@iamdemo.com`     | `Employee@123` |

> New self-registered users always get the **EMPLOYEE** role.

---

## 🔌 API Endpoints

| Method | Endpoint                   | Access               | Description                    |
| ------ | -------------------------- | -------------------- | ------------------------------ |
| POST   | `/api/auth/register`       | Public               | Register (default EMPLOYEE)    |
| POST   | `/api/auth/login`          | Public               | Validate credentials + send OTP|
| POST   | `/api/auth/verify-otp`     | Public               | Verify OTP → JWT tokens        |
| POST   | `/api/auth/resend-otp`     | Public               | Re-send OTP                    |
| POST   | `/api/auth/refresh`        | Public               | Refresh access token           |
| POST   | `/api/auth/logout`         | Authenticated        | Logout (revoke refresh token)  |
| POST   | `/api/auth/forgot-password`| Public               | Request reset OTP              |
| POST   | `/api/auth/reset-password` | Public               | Reset password with OTP        |
| GET    | `/api/users`               | VIEW_USERS           | List (search, pagination, sort)|
| POST   | `/api/users`               | CREATE_USER          | Create user                    |
| PUT    | `/api/users/{id}`          | EDIT_USER            | Update user (ADMIN can change roles) |
| DELETE | `/api/users/{id}`          | DELETE_USER          | Delete user                    |
| GET    | `/api/roles`               | ASSIGN_ROLES         | List roles & permissions       |
| GET    | `/api/profile`             | Authenticated        | Own profile                    |
| PUT    | `/api/profile`             | Authenticated        | Update profile / phone / change password |
| GET    | `/api/audit`               | VIEW_AUDIT_LOGS      | All audit logs                 |
| GET    | `/api/dashboard/stats`     | Authenticated        | Dashboard statistics           |

---

## 🔐 Security Flow

```
Login Page
   │  POST /api/auth/login  (email + password + rememberMe)
   ▼
Verify password (BCrypt)  →  account enabled?
   │  yes ▼
Generate random 6-digit OTP → stored in `otp` table (5 min expiry)
   │  delivered via SMTP email + Twilio SMS (console fallback)
   ▼
OTP Verification Page
   │  POST /api/auth/verify-otp
   ▼
OTP matched & not expired?
   │  yes ▼
Issue JWT Access Token (15 min) + Refresh Token (7 days)
   │  store tokens in localStorage
   ▼
Dashboard (role-based navigation & permissions)
```

- Every request is authenticated by `deps.get_current_user` (Bearer JWT validated with PyJWT).
- Missing token → **401**. Insufficient permission → **403**.
- On 401 (expired access token) the Axios interceptor transparently calls `/api/auth/refresh`,
  retries the failed request, or logs the user out if the refresh token is also invalid.
- Role/permission changes by an ADMIN are picked up on the user's next app load (profile refresh).

---

## 🗄️ Database Tables

`users`, `roles`, `permissions`, `role_permissions`, `otp`, `audit_logs`, `refresh_tokens`,
`projects`, `project_events` — created automatically at startup. On an existing database the app
adds new columns (e.g. `phone`) without requiring manual migrations.

---

## 🧪 Verifying

```bash
# Backend
cd backend
.venv\Scripts\Activate.ps1
python -c "from app.main import app"    # imports OK
uvicorn app.main:app --port 8000        # smoke test at http://localhost:8000/api/health

# Frontend
cd frontend && npm run build            # type-checks (tsc) + production build
```

> **Note:** new users get the EMPLOYEE role by default. An ADMIN must upgrade their role
> in the Users page before they can manage users.

---

## 🛠️ Configuration Cheat-Sheet (`.env`, prefix `IAM_`)

| Key                          | Default                         | Meaning                         |
| ---------------------------- | ------------------------------- | ------------------------------- |
| `IAM_DATABASE_URL`           | `sqlite:///./spectra_sentinel.db`       | SQLAlchemy database URL (PostgreSQL/MySQL ok) |
| `IAM_JWT_SECRET`             | 50-char string                  | JWT signing key (≥32 chars)     |
| `IAM_JWT_ALGORITHM`          | `HS256`                         | JWT signing algorithm           |
| `IAM_ACCESS_TOKEN_EXPIRATION`| `900`                           | Access token lifetime (sec, 15 min) |
| `IAM_REFRESH_TOKEN_EXPIRATION`| `604800`                       | Refresh token lifetime (sec, 7 d) |
| `IAM_OTP_LENGTH`             | `6`                             | OTP digits                      |
| `IAM_OTP_EXPIRY_MINUTES`     | `5`                             | OTP validity                    |
| `IAM_CORS_ORIGINS`           | `http://localhost:5173`         | Allowed CORS origins (comma-sep)|
| `IAM_SMTP_HOST`              | *(empty)*                       | SMTP server → email OTP         |
| `IAM_SMTP_PORT`              | `587`                           | SMTP port                       |
| `IAM_SMTP_USER`/`IAM_SMTP_PASSWORD` | *(empty)*                | SMTP auth                       |
| `IAM_SMTP_FROM`/`IAM_SMTP_FROM_NAME` | `no-reply@iamdemo.local` | Sender address / display name |
| `IAM_SMTP_TLS`               | `true`                          | Use STARTTLS                    |
| `IAM_TWILIO_ACCOUNT_SID`     | *(empty)*                       | Twilio account → SMS OTP        |
| `IAM_TWILIO_AUTH_TOKEN`      | *(empty)*                       | Twilio auth token               |
| `IAM_TWILIO_FROM_NUMBER`     | *(empty)*                       | Twilio sender number            |

---

## ⚡ Deploying to Vercel

The repo uses **Vercel Services** to deploy the frontend and the FastAPI backend
as **one project** (single domain, shared env vars). The root `vercel.json`
declares both services and the rewrites that expose them:

- `frontend/` (framework `vite`) is the primary service, mounted at `/`.
- `backend/` (entrypoint `app.main:app`) is exposed by rewriting `/api/*` → backend.
- Because the service receives the **original request path**, the existing
  `/api/...` FastAPI routes and the frontend's `baseURL: '/api'` axios client
  work unchanged. In production the Vite dev proxy is not used.

### Deploy
1. Push the repo to GitHub and import it in Vercel (import the repo root).
2. Set the project's **Framework Preset** to **Services** (Project → Settings →
   Build & Deployment). No root directory override needed.
3. **Environment Variables** (Project → Settings → Environment Variables):
   - `IAM_DATABASE_URL` → **required**. Set a hosted PostgreSQL URL (e.g. `postgresql://user:pass@host/db`). Without it, Vercel uses SQLite in `/tmp`, which is **ephemeral and per-serverless-instance**: audit logs (`LOGIN_SUCCESS`, `LOGIN_FAILED`, `OTP_SENT`, `OTP_VERIFICATION_FAILED`, …) and all user data are reset on every cold start and are not visible across instances. A persistent PostgreSQL database is the only way to keep audit logs working like localhost.
   - `IAM_CORS_ORIGINS` → your deployed frontend URL (e.g. `https://your-app.vercel.app`). Multiple origins: comma-separated.
   - `IAM_JWT_SECRET` → a long random string (≥32 chars).
   - `IAM_SMTP_*` / `IAM_TWILIO_*` → the values from `backend/.env` if you want real OTP delivery.
4. Deploy. The app is live at `https://<project>.vercel.app` and the API at
   `/api/health` (FastAPI docs at `/docs`, OpenAPI at `/openapi.json`).
   Try it locally first with `vercel dev -L` from the repo root.

> Audit events are written before the auth response is returned (login success,
> login fail, OTP sent, OTP incorrect, OTP verified, registration, logout,
> password changes). The audit write is non-fatal: a database hiccup can never
> break a login request. Behind Vercel's proxy the real client IP is read from
> `X-Forwarded-For`.

> `backend/venv`, `.venv`, `spectra_sentinel.db` and `.env` are excluded from the deploy
> bundle via `backend/.vercelignore` and the root `.gitignore`.

---

## 🛠️ Troubleshooting

| Problem                          | Fix                                                                           |
| -------------------------------- | ----------------------------------------------------------------------------- |
| `WinError 10013` on uvicorn      | Port 8000 is already in use. `Get-NetTCPConnection -LocalPort 8000 -State Listen`, then `Stop-Process -Id <PID> -Force`. |
| No OTP in email/SMS              | `.env` not configured, or Twilio trial account only texts verified numbers. Codes fall back to the backend console. |
| "no such column: users.phone"    | Old database pre-dating the phone feature — restart the backend; it auto-adds the column. If it persists, delete `backend/spectra_sentinel.db` and restart (resets demo data). |
| Audit logs empty / missing on Vercel | App is using SQLite in `/tmp` (ephemeral, per-instance). Set `IAM_DATABASE_URL` to a hosted PostgreSQL and redeploy. The backend logs a startup warning when this is the case. |
