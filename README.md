# Metamorphosis Fitness

A mobile-friendly fitness app where two certified personal trainers publish workout videos and structured programs, and members can get personal coaching from either trainer.

> **Status:** Planning / early development. Not yet ready for use.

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

## Tech stack (planned)

| Layer | Choice |
| --- | --- |
| Frontend | Mobile-first web app (installable PWA); native apps later |
| Backend | Managed database with built-in auth and file storage |
| Video | Hosted streaming service (Mux, Vimeo, or Cloudflare Stream) |
| Payments | Stripe |
| Booking | Embedded calendar link (e.g. Calendly) for v1 |

Specific frameworks will be confirmed when development starts.

## Getting started

Setup instructions will be added once the initial codebase is in place.

```bash
# Clone the repository
git clone https://github.com/Ethan-Johnson17/metamorphosisFitness.git
cd metamorphosisFitness
```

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
