# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A blog with an admin panel. Built with the Next.js 16 App Router, React 19, Tailwind CSS v4, Prisma 7 on Supabase Postgres, and Supabase Auth and Storage. Code comments and UI text are in Japanese.

## Commands

```bash
npm run dev            # dev server on http://localhost:3000
npm run build          # production build (also type-checks)
npm run lint           # ESLint (eslint-config-next)
npx prisma generate    # regenerate the client into app/generated/prisma after schema changes
npx prisma migrate dev # create and apply a migration (uses DIRECT_URL)
```

There is no test framework.

## Environment

These are read from `.env`:
- `DATABASE_URL` is the pooled connection string, used at runtime by `app/_libs/prisma.ts` through `@prisma/adapter-pg`.
- `DIRECT_URL` is the direct connection string, used by the Prisma CLI through `prisma.config.ts`.
- `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
- `NEXT_PUBLIC_APP_BASE_URL`.

## Architecture

**Prisma 7 setup.** `prisma/schema.prisma` uses the `prisma-client` generator, which outputs to `app/generated/prisma`. Import the client from `@/app/generated/prisma/client`, not `@prisma/client`. The datasource URL is not in the schema: the CLI gets it from `prisma.config.ts` and the runtime gets it from the adapter. Models are `Post`, `Category`, `Tag` and the join tables `PostCategory` and `PostTag`. Tags are sent as `tags: string[]` (names) in post create and update requests. The API runs them through `app/_utils/normalizeTags.ts` and saves them with `connectOrCreate`, so new tags are created when the post is saved. `GET /api/admin/tags?q=` returns suggestions for `TagInput.tsx`. There is no `prisma/migrations` history, so schema changes are applied with `npx prisma db push`; `migrate dev` may ask to reset the DB. Column names are snake_case through `@map`. Note that `Post.thumbnailImageKey` maps to the column `thumbnail_url`.

**Auth runs on the server and uses cookies:**
- `proxy.ts` is the Next 16 replacement for `middleware.ts`. It refreshes the Supabase session cookie on every request. It redirects unauthenticated users to `/sign_in` for every path except those in `PUBLIC_PATHS`.
- `app/_libs/supabase/createClient.ts` is the `@supabase/ssr` client used in Server Components, Server Actions and Route Handlers. `cookieOptions.ts` forces `httpOnly`, `sameSite: lax`, and `secure` in production. `proxy.ts` uses the same options.
- Sign-in and sign-up are Server Actions (`app/sign_in/actions.ts`, `app/sign_up/actions.ts`). Sign-out is in `app/_components/header.tsx`, which is an async Server Component.
- Every handler under `app/api/admin/**` calls `supabase.auth.getUser()` itself and returns 401 when there is no user. Keep that check when you add admin routes.
- There is no browser Supabase client, and the env vars have no `NEXT_PUBLIC_` prefix, so browser code cannot read them. `Postform.tsx` uploads thumbnails by posting `FormData` to `app/api/admin/thumbnails/route.ts`. That handler uploads to the `post_thumbnail` Storage bucket as the signed-in user and returns `{ key, url }`.

**Data flow.** The admin pages (`app/admin/**`) and the public pages are client components. They fetch from the Route Handlers under `app/api/**`:
- The public API is `app/api/posts`.
- The admin CRUD API is `app/api/admin/posts` and `app/api/admin/categories`.

The request and response types used by both sides are in `app/_types/Posts.ts`. Post categories are written to `PostCategory` with `createMany` after the post itself is created or updated.

**Images.** `next.config.ts` allows remote images from `**.supabase.co/storage/v1/object/**`, `placehold.jp` and `placehold.co`.

## 開発ルール

- 回答・解説は日本語で行う。
- コードを変更する前に、変更の目的と実装方針を説明する。
- 複数の実装方法がある場合は、それぞれのメリット・デメリットを説明する。
- 技術選定の理由を明確にする。
- TypeScriptのany型は原則使用しない。
- 指示されていない箇所の変更は行わない。
- mainブランチに直接コミットしない。
- 新規機能の開発にはfeature/ブランチを使用する。
- ユーザーの許可なくコミットやpushを行わない。
- 既存の未コミットの変更を尊重する。

## コーディングルール

- TypeScript は strict モード(`tsconfig.json`)を前提とする。
- DB を扱う変更では、`prisma/schema.prisma` を必ず参照する。
- 状態管理は `useState` / `useEffect` で行い、Provider / `useContext` は使用しない。
- TailwindCSS はトークン記法(例: `gap-10`)で書く。`gap-[40px]` のような任意値の記法は使用しない。
- `route.ts` の `params` は `Promise<{ id: string }>` のように `Promise` で型付けし、`await` して取り出す。
- `.env` ファイルの中身は読まない。
