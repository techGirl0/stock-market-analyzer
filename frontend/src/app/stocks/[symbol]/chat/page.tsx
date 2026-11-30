import { Suspense } from "react";
import { LoadingState } from "@/components/feedback/LoadingState";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { AI_DATA_SOURCE } from "@/lib/api/ai";
import { ChatView } from "./ChatView";

interface ChatPageProps {
  params: Promise<{ symbol: string }>;
}

export default async function ChatPage({ params }: ChatPageProps) {
  const { symbol } = await params;
  // ChatView reads ?fixture= from the URL, which needs a Suspense boundary.
  const view = (
    <Suspense fallback={<LoadingState label="Loading…" />}>
      <ChatView symbol={decodeURIComponent(symbol).toUpperCase()} />
    </Suspense>
  );
  // The real chat endpoint needs a login; the example data (fixtures) does not.
  return AI_DATA_SOURCE === "api" ? <AuthGuard>{view}</AuthGuard> : view;
}
