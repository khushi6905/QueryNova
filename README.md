# QueryNova: AI-Powered SQL Generator

QueryNova turns plain-English requests into SQL for MySQL, PostgreSQL and SQLite. Built with the MERN stack and the Groq API (`openai/gpt-oss-120b`).

## Features

- **Three ranked queries** per request (Best, Normal, Alternative) with reasons, advantages and explanations
- **Schema-aware generation** from your saved schema, with a warning when no schema applies
- **Input check** that warns when the text is not an English database request
- **Error Resolver** that returns corrected SQL and the reason for a database error
- **Query counter**, history, favorites and saved queries
- **Validation, performance analysis and danger detection**
- **PDF export**, dashboard charts and schema explorer
- **JWT authentication** with three roles (user, developer, admin) and an admin panel

QueryNova generates SQL but does not execute it against your database.

## Tech Stack

React, Node.js, Express, MongoDB Atlas, Groq API

## Getting Started

You need Node.js 18+, a [MongoDB Atlas](https://www.mongodb.com/atlas) connection string and a [Groq API key](https://console.groq.com).

```bash
git clone https://github.com/khushi6905/QueryNova.git
cd QueryNova
npm run install-all
cp backend/.env.example backend/.env   # Windows: copy backend\.env.example backend\.env
```

Fill in `backend/.env`:

```env
PORT=5001
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
JWT_EXPIRES_IN=7d
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
NODE_ENV=development
```

Run in two terminals:

```bash
npm run dev        # backend on port 5001
npm run frontend   # frontend on http://localhost:3000
```

## Usage

1. Register an account. The password needs uppercase, lowercase and a number.
2. Optionally add your `CREATE TABLE` statements in **Schema Explorer**.
3. Open **SQL Generator**, pick a database and schema, and describe the data you need.
4. For a failing query, paste the error and SQL into **Error Resolver**.

To make an admin, change your user's `role` to `admin` in the MongoDB `users` collection.

## Main API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Authentication |
| POST | `/api/query/generate` | Generate SQL |
| GET | `/api/query/count` | Total generated queries |
| POST | `/api/query/autofix` | Resolve SQL errors |
| GET, POST | `/api/schema` | Manage schemas |
| GET | `/api/history` | Query history |

## Troubleshooting

- **MongoDB connection error:** check `MONGODB_URI` and the Atlas Network Access list.
- **SQL generation fails:** check `GROQ_API_KEY` and `GROQ_MODEL`. On a rate limit, wait and retry.
- **Port in use:** change `PORT` and the `proxy` value in `frontend/package.json`.