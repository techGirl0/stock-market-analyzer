import { Suspense } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { LoadingState } from "@/components/feedback/LoadingState";
import { AI_DATA_SOURCE } from "@/lib/api/ai";

/**
 * Shared wrapper for the full-screen AI views (brief, chat): a Suspense
 * boundary (the views read URL parameters) and, in api mode, the login gate.
 * The example data (fixtures) is public; the real endpoints are not.
 */
export function AiPageShell({ children }: { children: React.ReactNode }) {
  const view = (
    <Suspense fallback={<LoadingState label="Loading…" />}>
      {children}
    </Suspense>
  );
  return AI_DATA_SOURCE === "api" ? <AuthGuard>{view}</AuthGuard> : view;
}
