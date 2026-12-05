export default function IntakeLayout({ children }: LayoutProps<"/intake">) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))]">
      {children}
    </main>
  );
}
