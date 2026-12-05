# Metamorphosis Fitness

A mobile-friendly fitness app where two certified personal trainers publish workout videos and structured programs, and members can get personal coaching from either trainer.

> **Status:** Early development. Not yet ready for use.

## Overview

Metamorphosis Fitness gives members a guided library of follow-along workouts and multi-week programs, plus a direct line to a real trainer. New members complete a short intake, get a recommended program and trainer, and track their progress over time.

**Audiences:** women and men of all fitness levels. Prenatal and postpartum programs are planned for a later release.

## Features

### MVP (v1)

- **Accounts and intake:** sign up with email, Google, or Apple; a questionnaire covering goals, experience, equipment, and injuries
- **Video library:** workouts tagged and filterable by goal, duration, equipment, and body area
- **Programs:** structured multi-week programs, starting with combination split days (e.g. Chest & Arms, Back & Glutes)
- **Workout logging:** mark workouts complete, with streaks and a calendar view
- **Trainer matching:** the app suggests a trainer based on intake; members can accept or choose the other trainer
- **Messaging:** in-app chat between members and their trainer, with email notifications
- **Trainer dashboard:** upload and tag videos, build programs, view member logs, and reply to messages
- **Freemium access:** a set of free workouts, with programs and coaching as paid tiers

### Planned

- Payments and subscriptions (Stripe)
- Booked 1:1 video calls
- Custom plans sold per member
- Progress photos and measurements
- Push and email reminders, weekly trainer check-ins
- Prenatal and postpartum programs, with trimester / weeks-postpartum filtering and safety screens
- Pelvic floor and diastasis recti track
- Community challenges

## User roles

| Role | Description |
| --- | --- |
| Member | Browses workouts, follows programs, logs sessions, messages their trainer |
| Trainer | Uploads content, builds programs, coaches assigned members |
| Admin | Manages pricing, members, content review, and settings |

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | [Next.js 16](https://nextjs.org) (App Router, Cache Components) + TypeScript, as an installable PWA |
| UI | [Tailwind CSS 4](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com) components, [Lucide](https://lucide.dev) icons |
| Backend | [Supabase](https://supabase.com): Postgres with row-level security, Auth (email, Google, Apple), Storage, Realtime for chat |
| Video | [Mux](https://mux.com), with signed playback for paid content |
| Email | [Resend](https://resend.com) (planned) |
| Payments | [Stripe](https://stripe.com) (planned) |
| Booking | Embedded calendar link (e.g. Calendly) for v1 |
| Hosting | [Vercel](https://vercel.com) |
| Native apps (later) | [Expo](https://expo.dev) (React Native), sharing the Supabase backend |

## Getting started

### Prerequisites

- Node.js 20.9 or later
- [Docker](https://docs.docker.com/get-docker/), for the local Supabase stack

### Setup

```bash
git clone https://github.com/Ethan-Johnson17/metamorphosisFitness.git
cd metamorphosisFitness
npm install
```

Start the local Supabase stack. This applies the migrations in `supabase/migrations` and loads `supabase/seed.sql`:

```bash
npm run db:start
```

Copy the example environment file, then fill in the API URL and publishable key that `npx supabase status` prints:

```bash
cp .env.example .env.local
```

Run the app at http://localhost:3000:

```bash
npm run dev
```

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run lint` | Lint with ESLint |
| `npm run typecheck` | Type-check with TypeScript |
| `npm run db:start` / `db:stop` | Start or stop the local Supabase stack |
| `npm run db:reset` | Rebuild the local database from migrations and seed data |
| `npm run db:types` | Regenerate `src/lib/supabase/database.types.ts` from the local database |

### Project layout

```
src/
  app/                 Routes (App Router)
    (app)/             Signed-in app screens with the bottom tab bar
    login/             Sign-in
    manifest.ts        PWA manifest
  components/          Shared components; shadcn/ui components in components/ui
  lib/supabase/        Supabase clients (browser, server, proxy) and generated DB types
  proxy.ts             Refreshes the auth session and guards signed-in routes
supabase/
  migrations/          Database schema and row-level security policies
  seed.sql             Local seed data (workout tags)
```

### Data model

- **profiles**: one per user, with `role` (member, trainer, admin), access `tier` (free, programs, coaching) and the assigned trainer. Only admins can change role or tier.
- **trainer_profiles**: public trainer bios used for matching.
- **intake_responses**: the member questionnaire (goals, experience, equipment, injuries).
- **workouts**, **tags**, **workout_tags**: the video library. Each workout has a `required_tier`, and videos are streamed through Mux.
- **programs** → **program_days** (week and day, e.g. "Chest & Arms") → **program_day_workouts**.
- **program_enrollments**, **workout_logs**: progress tracking. `current_streak()` returns the member's streak.
- **conversations**, **messages**: member–trainer chat over Supabase Realtime (coaching tier).

## Roadmap

1. Finalize the product spec and brand
2. Film the launch content library (exercise demos, warm-ups, split-day workouts, free samples)
3. Build the MVP: accounts, intake, library, programs, logging, messaging, trainer dashboard
4. Beta test with a small group of members
5. Add payments, booking, and reminders
6. Add prenatal and postpartum programs once trainer certification and insurance are in place

## Health and safety

This app provides general fitness content and is not medical advice. Members should consult a healthcare provider before starting a new exercise program, especially during pregnancy or after giving birth.

## License

All rights reserved. This project is proprietary and not licensed for reuse.
