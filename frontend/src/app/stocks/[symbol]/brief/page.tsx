import { AiPageShell } from "@/components/ai/AiPageShell";
import { BriefView } from "./BriefView";

interface BriefPageProps {
  params: Promise<{ symbol: string }>;
}

export default async function BriefPage({ params }: BriefPageProps) {
  const { symbol } = await params;
  return (
    <AiPageShell>
      <BriefView symbol={decodeURIComponent(symbol).toUpperCase()} />
    </AiPageShell>
  );
}
