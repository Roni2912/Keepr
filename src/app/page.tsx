import { LogoMark } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/current-user";

const trustPoints = [
  "Encrypted in transit and at rest",
  "Private by default",
  "Share on your terms",
];

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_55%_at_50%_35%,color-mix(in_oklch,var(--color-primary)_9%,transparent),transparent_70%)]"
      />
      <header className="flex shrink-0 items-center justify-between px-5 py-4 sm:px-8">
        <span className="inline-flex items-center gap-2">
          <LogoMark className="h-6 w-6" />
          <span className="font-display text-base font-semibold tracking-tight text-foreground">
            Keepr
          </span>
        </span>
        <nav className="flex items-center gap-2 sm:gap-4">
          {user ? (
            <ButtonLink href="/dashboard" size="sm" className="h-9 px-4">
              Go to dashboard
            </ButtonLink>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost" size="sm" className="h-9 px-4">
                Sign in
              </ButtonLink>
              <ButtonLink href="/register" size="sm" className="h-9 px-4">
                Get started
              </ButtonLink>
            </>
          )}
        </nav>
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-6 text-center sm:gap-8">
        <div className="flex flex-col items-center gap-4 sm:gap-5">
          <LogoMark className="h-12 w-12 sm:h-16 sm:w-16" />
          <h1 className="font-display text-[clamp(2.25rem,7vw,4.5rem)] leading-[1.05] font-semibold tracking-tight text-foreground">
            Your files,
            <br className="sm:hidden" /> kept safe.
          </h1>
          <p className="max-w-md text-balance text-[clamp(0.95rem,2.2vw,1.125rem)] text-muted-foreground">
            Upload, organize, and share your files with confidence - every
            file private by default, public only when you say so.
          </p>
        </div>

        {user ? (
          <ButtonLink href="/dashboard" size="lg">
            Go to dashboard
          </ButtonLink>
        ) : (
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
            <ButtonLink href="/register" size="lg">
              Get started - it&apos;s free
            </ButtonLink>
            <ButtonLink href="/login" variant="secondary" size="lg">
              Sign in
            </ButtonLink>
          </div>
        )}

        <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground sm:text-sm">
          {trustPoints.map((point) => (
            <li key={point} className="flex items-center gap-1.5">
              <span className="h-1 w-1 shrink-0 rounded-full bg-accent" />
              {point}
            </li>
          ))}
        </ul>
      </main>

      <footer className="flex shrink-0 items-center justify-center border-t border-border bg-secondary/40 px-5 py-3 text-xs text-muted-foreground sm:px-8">
        <span>© {new Date().getFullYear()} Keepr</span>
      </footer>
    </div>
  );
}
