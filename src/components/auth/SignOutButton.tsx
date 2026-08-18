"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/api-client";

export function SignOutButton() {
  const router = useRouter();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  async function handleSignOut() {
    setSubmitting(true);
    const { message, error } = await apiFetch("/api/auth/logout", { method: "POST" });
    toast(message ?? error?.message ?? "Signed out", error ? "error" : "success");
    router.push("/login");
    router.refresh();
  }

  return (
    <Button variant="secondary" size="md" className="h-9 px-4 text-sm" disabled={submitting} onClick={handleSignOut}>
      {submitting ? "Signing out..." : "Sign out"}
    </Button>
  );
}
