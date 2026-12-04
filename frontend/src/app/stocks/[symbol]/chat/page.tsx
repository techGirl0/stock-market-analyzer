import { AiPageShell } from "@/components/ai/AiPageShell";
import { ChatView } from "./ChatView";

interface ChatPageProps {
  params: Promise<{ symbol: string }>;
}

export default async function ChatPage({ params }: ChatPageProps) {
  const { symbol } = await params;
  return (
    <AiPageShell>
      <ChatView symbol={decodeURIComponent(symbol).toUpperCase()} />
    </AiPageShell>
  );
}
