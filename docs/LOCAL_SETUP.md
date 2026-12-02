# Local Setup

## Prerequisites
- Node.js 18+
- npm

## Environment Variables
Create `.env.local` (server-side, never VITE_ prefixed):
```
NEON_DATABASE_URL=postgresql://...
```

Create `.dev.vars` (Cloudflare Workers local dev):
```
NEON_DATABASE_URL=postgresql://...
```

## Install
```bash
npm install
```

## Database Migrations
Apply in order:
1. migrations/001_auth_schema.sql
2. migrations/002_session_family.sql

## Run Dev
```bash
npm run dev
```

## Build
```bash
npm run build
```

## Lint
```bash
npm run lint
```

## Tests
```bash
npm test
```

## Security Notes
- Never commit `.env.local` or `.dev.vars`
- NEON_DATABASE_URL must NOT have VITE_ prefix
- Rotate credentials if .dev.vars was ever committed
