import { Suspense } from "react";
import { LoadingState } from "@/components/feedback/LoadingState";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AI_DATA_SOURCE } from "@/lib/api/ai";
import { BriefView } from "./BriefView";

interface BriefPageProps {
  params: Promise<{ symbol: string }>;
}

export default async function BriefPage({ params }: BriefPageProps) {
  const { symbol } = await params;
  // BriefView reads ?fixture= from the URL, which needs a Suspense boundary.
  const view = (
    <Suspense fallback={<LoadingState label="Loading…" />}>
      <BriefView symbol={decodeURIComponent(symbol).toUpperCase()} />
    </Suspense>
  );
  // The real AI endpoints need a login; the example data (fixtures) does not.
  return AI_DATA_SOURCE === "api" ? <AuthGuard>{view}</AuthGuard> : view;
}
