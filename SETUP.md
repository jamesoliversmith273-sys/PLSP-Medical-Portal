# PLSP MED — Setup Guide
## React + Go + PostgreSQL

---

## 📦 What's in This ZIP

```
plsp-med/
├── database/
│   └── schema.sql          ← Run this first to create all tables
├── backend/
│   ├── .env                ← Your DB credentials go here
│   ├── go.mod              ← Go dependencies list
│   ├── main.go             ← API server entry point
│   ├── database/db.go      ← DB connection + auto-seed
│   ├── handlers/           ← Auth, Students, Doctors, Logs
│   ├── middleware/auth.go  ← JWT verification
│   └── models/models.go    ← Data structs
└── frontend/
    ├── .env                ← API URL config
    ├── package.json        ← Node dependencies
    ├── vite.config.js      ← Dev server config
    └── src/
        ├── App.jsx         ← Full UI (all 3 roles)
        ├── api.js          ← All HTTP calls to backend
        └── main.jsx        ← React entry point
```

---

## ✅ Prerequisites

Install these before starting:

| Tool | Version | Download |
|------|---------|----------|
| Go | 1.21+ | https://golang.org/dl/ |
| Node.js | 18+ | https://nodejs.org/ |
| PostgreSQL | 15+ | https://www.postgresql.org/download/ |

To check if you have them:
```bash
go version        # should print: go version go1.21.x ...
node --version    # should print: v18.x.x or higher
psql --version    # should print: psql (PostgreSQL) 15.x or higher
```

---

## 🗄️ STEP 1 — Set Up PostgreSQL Database

### 1a. Start PostgreSQL

**Windows:** Open "pgAdmin" or start from Services panel  
**Mac:** `brew services start postgresql@15`  
**Linux:** `sudo systemctl start postgresql`

### 1b. Open the PostgreSQL terminal

```bash
psql -U postgres
```
> Enter your postgres superuser password when prompted.

### 1c. Create the database

```sql
CREATE DATABASE plsp_med;
```

You should see: `CREATE DATABASE`

### 1d. Verify it was created

```sql
\l
```
You should see `plsp_med` in the list.

### 1e. Exit psql

```sql
\q
```

### 1f. Run the schema file

This creates all tables, indexes, and triggers:

```bash
psql -U postgres -d plsp_med -f database/schema.sql
```

Expected output:
```
CREATE TABLE
CREATE TABLE
CREATE TABLE
CREATE OR REPLACE FUNCTION
DO
CREATE INDEX
...
INSERT 0 3
INSERT 0 5
INSERT 0 1
```

> ✅ Your database is now ready.

---

## ⚙️ STEP 2 — Configure the Backend

Open `backend/.env` in any text editor and fill in your PostgreSQL password:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_actual_password_here    ← change this!
DB_NAME=plsp_med
DB_SSLMODE=disable

JWT_SECRET=plsp-med-change-this-secret-in-production
PORT=8080
GIN_MODE=debug
FRONTEND_URL=http://localhost:5173
```

Save the file.

---

## 🚀 STEP 3 — Start the Go Backend

Open a terminal window and run:

```bash
cd backend
go mod tidy
go run main.go
```

### What `go mod tidy` does:
Downloads all Go packages listed in `go.mod` (Gin, JWT, lib/pq, etc.)  
This only needs to be run once (or when dependencies change).

### Expected output:
```
✅ Connected to PostgreSQL
⏭  Seed skipped (3 users already exist)
✅ Database ready
🚀  PLSP MED API  →  http://localhost:8080
```

> If you see "Seed skipped" it means the schema.sql already inserted the users. ✅  
> If it says "Initial seed complete" instead, that's also fine — it seeded via Go. ✅

### Verify it's running:
Open your browser and go to: **http://localhost:8080/health**

You should see:
```json
{"app":"PLSP MED","db":"PostgreSQL","status":"ok"}
```

---

## 💻 STEP 4 — Start the React Frontend

Open a **second** terminal window (keep the backend running) and run:

```bash
cd frontend
npm install
npm run dev
```

### What `npm install` does:
Downloads React, Vite, and other frontend packages. Only needed once.

### Expected output:
```
  VITE v5.x.x  ready in 300ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

Open your browser and go to: **http://localhost:5173**

---

## 🔑 STEP 5 — Log In

You should see the role selection screen. Use these credentials:

| Role | Email | Password |
|------|-------|----------|
| 🎓 Student | student@plsp.edu.ph | student123 |
| 🩺 Clinic Staff | doctor@plsp.edu.ph | doctor123 |
| 🛡 Administrator | admin@plsp.edu.ph | admin123 |

---

## 🔌 API Endpoints Reference

The Go server runs at `http://localhost:8080`

### Public (no login required)
```
POST /api/auth/login       → { email, password } → { token, user }
POST /api/auth/register    → { studentNo, email, password }
GET  /health               → server status check
```

### Protected (send Bearer token in Authorization header)
```
GET  /api/auth/me                      → current user info
POST /api/auth/logout                  → logout + log activity

GET  /api/stats                        → dashboard counts
GET  /api/students                     → all students (doctor, admin)
GET  /api/students/me                  → my own record (student)
POST /api/students/form                → submit medical form (student)
GET  /api/students/:id                 → single student
PATCH /api/students/:id/medical        → update vitals/diagnosis
PATCH /api/students/:id/info           → update basic info (admin)
PATCH /api/students/:id/archive        → archive (admin)
PATCH /api/students/:id/unarchive      → unarchive (admin)
DELETE /api/students/:id               → delete permanently (admin)

GET  /api/doctors                      → list doctors (admin)
POST /api/doctors                      → add doctor (admin)
DELETE /api/doctors/:id                → remove doctor (admin)

GET  /api/logs                         → activity logs (admin)
```

---

## 🗃️ Database Schema Reference

### Table: `users`
| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PK | Auto-incremented |
| name | TEXT | Full name |
| email | TEXT UNIQUE | Login identifier |
| password | TEXT | bcrypt hashed |
| role | TEXT | student / doctor / admin |
| student_id | TEXT | Links to students.id |
| title | TEXT | e.g. "General Physician" |
| initials | TEXT | Avatar initials e.g. "TF" |
| created_at | TIMESTAMPTZ | Auto-set on insert |

### Table: `students`
| Column | Type | Notes |
|--------|------|-------|
| id | TEXT PK | Student number e.g. "2024-00001" |
| name | TEXT | Full name |
| dept | TEXT | College/Department |
| course | TEXT | Degree program |
| year | TEXT | 1st Year / 2nd Year etc. |
| dob | TEXT | Date of birth |
| gender | TEXT | Male / Female / Other |
| address | TEXT | Home address |
| ec_name | TEXT | Emergency contact name |
| ec_number | TEXT | Emergency contact phone |
| bp | TEXT | Blood pressure e.g. "120/80" |
| height | TEXT | e.g. "157 cm" |
| weight | TEXT | e.g. "55 kg" |
| history | TEXT | Medical history notes |
| allergies | TEXT | Known allergies |
| diagnosis | TEXT | Doctor's diagnosis |
| status | TEXT | Pending / Completed |
| archived | BOOLEAN | Soft delete flag |
| created_at | TIMESTAMPTZ | Auto-set on insert |
| updated_at | TIMESTAMPTZ | Auto-updated via trigger |

### Table: `logs`
| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PK | Auto-incremented |
| user_name | TEXT | Who performed the action |
| user_role | TEXT | Their role |
| activity | TEXT | Description of what happened |
| created_at | TIMESTAMPTZ | Auto-set on insert |

---

## ❗ Troubleshooting

### "Cannot connect to PostgreSQL"
- Make sure PostgreSQL is running
- Double-check `DB_PASSWORD` in `backend/.env`
- Make sure the `plsp_med` database was created

### "Could not query users table" 
- You forgot to run `schema.sql` → go back to Step 1f

### "command not found: go"
- Go is not installed or not in your PATH → reinstall from golang.org

### "npm not found"
- Node.js is not installed → download from nodejs.org

### Frontend shows "Network Error" or blank data
- Make sure the Go backend is still running in the other terminal
- Check that the backend terminal shows no errors
- Try visiting http://localhost:8080/health in your browser

### Port already in use (8080 or 5173)
- Change PORT in `backend/.env` to e.g. `8081`
- Change `server.port` in `frontend/vite.config.js` to e.g. `5174`
- Update `VITE_API_URL` in `frontend/.env` to match

---

## 🔄 Resetting the Database

To start completely fresh:

```bash
psql -U postgres
DROP DATABASE plsp_med;
CREATE DATABASE plsp_med;
\q
psql -U postgres -d plsp_med -f database/schema.sql
```

Then restart the Go server.

---

## 📦 Building for Production

### Backend binary:
```bash
cd backend
go build -o plsp-med-server main.go
./plsp-med-server
```

### Frontend static files:
```bash
cd frontend
npm run build
# Output in frontend/dist/ — deploy to any web server (nginx, Apache, Vercel, etc.)
```

Update `frontend/.env` before building for production:
```env
VITE_API_URL=https://your-backend-domain.com/api
```
