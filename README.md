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

Start the local Supabase stack. This applies the migrations in `supabase/migrations` and loads `supabase/seed.sql`, which adds two demo trainers (`alex.trainer@example.com`, `blair.trainer@example.com`), a dozen workouts and two programs. The seed file is for local development only; don't run it in production.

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

### Signing in locally

Email sign-in sends a 6-digit code. Locally, emails are not delivered; open the Mailpit inbox that `npx supabase status` lists to read the code.

Google and Apple sign-in are switched off in `supabase/config.jsonc` until you create OAuth credentials:

1. Create a Google OAuth client and an Apple Services ID, with the redirect URL `<your Supabase URL>/auth/v1/callback`.
2. Locally, set `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` and `SUPABASE_AUTH_EXTERNAL_APPLE_SECRET` (and the Apple `client_id` in the config), then set `"enabled": true` for each provider.
3. In production, turn the providers on under Authentication → Sign In / Providers in the Supabase dashboard, and add `https://<your domain>/auth/callback` to the allowed redirect URLs.

### Video (Mux)

Every workout video is played through Mux with a signed playback policy, so a playback ID alone can't stream a paid video: the server checks the member's plan, then signs a short-lived token. To turn playback on, create a signing key in the Mux dashboard (Settings → Signing Keys) and set `MUX_SIGNING_KEY_ID` and `MUX_SIGNING_PRIVATE_KEY`. Until a workout has a ready video, or while the keys are missing, its page shows "Video coming soon". Uploading videos comes with the trainer dashboard.

### Adding trainers

New accounts are members. To make someone a trainer, have them sign in once, then run this in the SQL editor (Supabase Studio locally, or the dashboard in production):

```sql
update public.profiles set role = 'trainer'
where id = (select id from auth.users where email = 'trainer@example.com');

insert into public.trainer_profiles (profile_id, display_name, bio, specialties, certifications)
select id, 'Alex Rivera', 'Short bio shown to members during matching.',
       '{build-muscle,get-stronger,beginners}', '{NASM-CPT}'
from auth.users where email = 'trainer@example.com';
```

`specialties` drives trainer matching. Use goal slugs (`build-muscle`, `lose-fat`, `get-stronger`, `mobility`, `endurance`) and `beginners`, `advanced` or `injury-recovery`. A trainer dashboard will replace this step.

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run lint` | Lint with ESLint |
| `npm run typecheck` | Type-check with TypeScript |
| `npm test` | Run unit tests (Vitest) |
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
    (app)/workouts/    Video library with filters, and each workout's page
    (app)/programs/    Programs, with progress and the week-by-week plan
    (app)/log/         Streak, calendar and workout history
    intake/            Onboarding questionnaire and trainer match
    auth/callback/     Google and Apple sign-in return here
  components/          Shared components; shadcn/ui components in components/ui
  lib/                 Auth, intake, matching, library filters, program progress,
                       calendar and Mux token helpers (with tests)
  lib/catalog.ts       Cached public catalog: published workouts, programs, tags
  lib/supabase/        Supabase clients (browser, server, proxy) and generated DB types
  proxy.ts             Refreshes the auth session and guards signed-in routes
supabase/
  migrations/          Database schema and row-level security policies
  seed.sql             Local demo data (trainers, workouts, programs)
  templates/           Auth email templates (sign-in code)
```

### Data model

- **profiles**: one per user, with `role` (member, trainer, admin), access `tier` (free, programs, coaching) and the assigned trainer. Only admins can change role or tier.
- **trainer_profiles**: public trainer bios and specialties used for matching. `matchable_trainers()` lists trainers accepting members, with their member counts.
- **intake_responses**: the member questionnaire (goals, experience, schedule, equipment, injuries, pregnancy or postpartum, health notice).
- **workouts**, **tags**, **workout_tags**: the video library. Each workout has a `required_tier`, and videos are streamed through Mux. The tag list ships in a migration. The app caches the published catalog for about a minute, so content changed directly in the database can take that long to appear.
- **programs** → **program_days** (week and day, e.g. "Chest & Arms") → **program_day_workouts**.
- **program_enrollments**, **workout_logs**: progress tracking. Members go through a program at their own pace: a day is done once each of its workouts is logged against it, and the next session is the first day not done. `current_streak()` returns the member's streak in their time zone.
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
