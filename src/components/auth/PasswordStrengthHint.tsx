"use client";

import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

const STRENGTH_LABELS = ["Weak", "Fair", "Good", "Strong"];
const STRENGTH_COLORS = ["bg-danger", "bg-warning", "bg-primary", "bg-success"];

function scoreStrength(password: string): number {
  let score = 0;
  if (password.length >= 12) score++;
  if (password.length >= 16) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return Math.min(score, 3);
}

export function PasswordStrengthHint({ password }: { password: string }) {
  if (!password) return null;

  const meetsMinimum = password.length >= 8;
  const strength = scoreStrength(password);

  return (
    <div className="flex flex-col gap-1.5">
      {meetsMinimum && (
        <div className="flex gap-1">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={cn(
                "h-1 flex-1 rounded-full",
                i <= strength ? STRENGTH_COLORS[strength] : "bg-muted",
              )}
            />
          ))}
        </div>
      )}
      <p
        className={cn(
          "flex items-center gap-1.5 text-xs",
          meetsMinimum ? "text-success" : "text-muted-foreground",
        )}
      >
        {meetsMinimum ? <Check className="h-3 w-3" /> : <Circle className="h-3 w-3" />}
        {meetsMinimum
          ? `${STRENGTH_LABELS[strength]} password`
          : `At least 8 characters (${password.length}/8)`}
      </p>
    </div>
  );
}
