# EXAMLY

EXAMLY — Secure Online Examination Platform.

## Tech Stack

- **Frontend:** React, Vite, JavaScript, Tailwind CSS, React Router, Axios, Lucide React
- **Backend:** Node.js, Express.js (ES Modules), Mongoose, MongoDB Atlas, JWT (HTTP-only cookies), bcrypt, Zod, Helmet, express-rate-limit

## Project Structure

```text
EXAMLY/
├── client/          # React + Vite frontend
├── server/          # Node.js + Express backend
├── package.json     # Root workspace scripts
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js >= 20
- npm >= 10
- Git

## Installation

1. Install root, client, and server dependencies:

```bash
npm run install:all
```

2. Configure server environment variables:

```bash
cp server/.env.example server/.env
```

Update `server/.env` with your MongoDB Atlas URI and secrets before enabling database-backed features.

## Running in Development

Start both client and server concurrently from the root directory:

```bash
npm run dev
```

Or run each separately:

```bash
npm run dev:server
npm run dev:client
```

- Frontend dev server: `http://localhost:5173`
- Backend API server: `http://localhost:5000`
- Health check endpoint: `GET http://localhost:5000/api/health`

## Production Build

Build the frontend bundle:

```bash
npm run build
```
