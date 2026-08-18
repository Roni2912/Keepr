import { LogoMark } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh w-full flex-col items-center justify-center gap-6 bg-background px-4 text-center">
      <LogoMark className="h-12 w-12" />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold text-foreground">Page not found</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist, or the link may have expired.
        </p>
      </div>
      <ButtonLink href="/">Back to home</ButtonLink>
    </div>
  );
}
