# Site Builder Frontend

Next.js app for the site builder. Talks to the **backend** API repo ([web-builder-backend](https://github.com/Vuhust/web-builder-backend)).

## Requirements

- Node.js 20+
- Backend running locally on port **8080** (or set `NEXT_PUBLIC_API_BASE_URL`)

## Setup

```bash
cp .env.example .env.local
npm install
```

`.env.local` (minimum):

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
```

## Start

```bash
npm run dev
```

- App: http://localhost:3000

Start the **backend** in another terminal first (see that repo’s README), then run this frontend.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm start` | Run production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
