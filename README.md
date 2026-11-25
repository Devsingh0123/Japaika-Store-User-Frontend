# Japaika Storefront (`user-frontend/`)

Customer-facing Next.js 16 storefront for the **Japaika E-commerce Platform**, presenting curated gemstones, Rudraksha, bracelets, Yantras, and traditional spiritual essentials.

---

## Tech Stack

- **Framework**: Next.js `16.4.6` (App Router, `src/` directory, React `19.3.0`)
- **Language**: TypeScript `5` (`"strict": true`)
- **Styling & UI**: Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), shadcn/ui (`base-nova` over `@base-ui/react`), `lucide-react`
- **Data & Auth Transport**:
  - Server Components + React `cache()` (`src/lib/api/server-catalog.ts`) for crawlable SSR categories, live products, and dynamic homepage banners
  - Centralized native `fetch` wrapper (`src/lib/api/client.ts` + `src/lib/api/auth.ts`) with `HttpOnly` cookie credentials and single-flight `401` session refresh

---

## Local Development

1. **Install dependencies** (if not already installed):
   ```bash
   npm install
   ```
2. **Configure environment variables**: Copy `.env.example` to `.env.local` and adjust URLs if needed:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   API_INTERNAL_URL=http://localhost:5000/api/v1
   ```
3. **Run development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Available Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Create production build
- `npm run start` — Serve production build
- `npm run lint` — Run ESLint (`eslint-config-next/core-web-vitals` + TypeScript rules)
- `npx tsc --noEmit` — Run strict TypeScript type checking
- `node --test tests/*.test.mjs` — Run unit tests for homepage helpers and native-`fetch` API client behavior

---

## Documentation

- Service Technical Requirements: [`TRD.md`](./TRD.md)
- Implementation Task Checklist: [`TASKS.md`](./TASKS.md)
- Agent Rules & Standards: [`AGENTS.md`](./AGENTS.md)
- Shared Platform Contracts: `../docs/PRD.md`, `../docs/ARCHITECTURE.md`, `../docs/USER_API_CONTRACTS.md`, `../docs/DATABASE_SCHEMA.md`
