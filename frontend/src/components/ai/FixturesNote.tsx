import { AI_DATA_SOURCE } from "@/lib/api/ai";

/**
 * The one "this is example data" note. Every AI screen shows it in fixtures
 * mode, so the wording cannot drift between the brief, the chat page and the
 * chat widget. Returns nothing in api mode — including the wrapper, so
 * styled wrappers never render empty.
 */
export function FixturesNote({ className }: { className?: string }) {
  if (AI_DATA_SOURCE !== "fixtures") return null;
  return (
    <span className={className}> Example data (fixtures), not live results.</span>
  );
}
