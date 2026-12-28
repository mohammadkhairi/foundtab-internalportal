@AGENTS.md

# FoundTab Portal — Coding Rules

All global rules in `~/.claude/CLAUDE.md` apply. This file adds repo-specific guidance.

## Stack

Next.js 15 + App Router + TypeScript strict. Tailwind CSS. shadcn/ui (added in T20).
TanStack Query for client-side data fetching within Server Components.

## Two-hop auth chain — MANDATORY CHECK before touching any header or middleware

```
portal web ──[x-portal-secret]──▶ portal API ──[x-admin-key]──▶ backend
```

Before changing any header, auth flow, or middleware, read ALL of these files first:
1. `apps/web/src/lib/adminApi.ts` — sends `x-portal-secret` (NEVER change to x-admin-key)
2. `apps/api/src/middleware/requirePortalSecret.ts` — validates `x-portal-secret`
3. `apps/api/src/routes/proxy.ts` — sends `x-admin-key` to backend
4. `src/middleware/requireAdminKey.ts` in foundtab-backend — validates `x-admin-key`

**Portal web NEVER sends `x-admin-key`.** That header belongs to portal API → backend only.

## Stable secrets — never overwrite in CI workflows

| Secret | Rule |
|---|---|
| `NEXTAUTH_SECRET` | Set once in Vercel. CI must NOT set it. Changing it logs out all users. |
| `PORTAL_INTERNAL_SECRET` | Set once in Vercel + Railway. Must match between portal web and portal API. |

## Key constraint

**Portal never connects to the database directly.** All data flows through
`foundtab-backend /api/admin/*` endpoints via the portal API proxy.

## Folder structure

```
app/                      ← Next.js App Router pages + layouts + API routes
src/
  components/             ← shared portal UI components
  lib/                    ← admin API client
  config/                 ← env.ts (server-side vars), constants.ts
  types/                  ← shared TypeScript types
```

## Admin API client

`src/lib/adminApi.ts` wraps calls to the **portal API** (not backend directly).
Always passes `x-portal-secret` header from `env.PORTAL_INTERNAL_SECRET`.

## UX rule — internal tooling

Portal is used by the FoundTab team (technical). UX can be more dense than the customer app.
Still: clear labels, loading states, and empty states are mandatory.
