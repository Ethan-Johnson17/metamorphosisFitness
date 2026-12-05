import Link from "next/link";
import { CalendarCheck, Dumbbell, MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Dumbbell,
    title: "Follow-along workouts",
    body: "Videos filtered by your goal, time, equipment and body area.",
  },
  {
    icon: CalendarCheck,
    title: "Multi-week programs",
    body: "Structured split-day plans, with streaks to keep you on track.",
  },
  {
    icon: MessageCircle,
    title: "A real trainer",
    body: "Get matched with a certified trainer and message them in the app.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-6 pt-[max(3rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <p className="text-sm font-medium uppercase tracking-widest text-primary">Metamorphosis Fitness</p>
      <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight">
        Train with a plan. Change with a coach.
      </h1>
      <p className="mt-4 text-muted-foreground">
        Workouts and programs from two certified personal trainers, for every fitness level.
      </p>

      <div className="mt-8 flex flex-col gap-3">
        <Button asChild size="lg">
          <Link href="/login">Get started</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/workouts">Browse free workouts</Link>
        </Button>
      </div>

      <ul className="mt-12 flex flex-col gap-6">
        {features.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <div>
              <h2 className="font-medium">{title}</h2>
              <p className="text-sm text-muted-foreground">{body}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-auto pt-12 text-xs text-muted-foreground">
        General fitness content, not medical advice. Check with a healthcare provider before starting a new
        exercise program, especially during pregnancy or after giving birth.
      </p>
    </main>
  );
}
