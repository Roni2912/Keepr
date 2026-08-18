import { cn } from "@/lib/utils/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("text-primary", className)}
      aria-hidden="true"
    >
      <path
        d="M16 2 4 7v8c0 7.2 5.1 13.9 12 15 6.9-1.1 12-7.8 12-15V7L16 2Z"
        fill="currentColor"
      />
      <path
        d="M12 16.2 15 19l6-6.4"
        stroke="var(--color-primary-foreground)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  className,
  markClassName,
}: {
  className?: string;
  markClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className={cn("h-6 w-6 shrink-0", markClassName)} />
      <span className="font-display font-semibold tracking-tight">
        Keepr
      </span>
    </span>
  );
}
