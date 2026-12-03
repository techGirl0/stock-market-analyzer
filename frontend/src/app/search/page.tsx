import { Suspense } from "react";
import { LoadingState } from "@/components/feedback/LoadingState";
import { NoticeBar } from "@/components/ui/NoticeBar";
import { SearchView } from "./SearchView";
import styles from "./search.module.css";

// SearchView reads the ?q= query from the URL, which Next.js requires
// to be wrapped in a Suspense boundary.
export default function SearchPage() {
  return (
    <>
      <Suspense fallback={<LoadingState label="Loading search…" />}>
        <SearchView />
      </Suspense>
      <div className={styles.notice}>
        <NoticeBar>
          WolfStreet Signal provides market data and analysis for educational purposes only.
          Nothing here constitutes financial advice.
        </NoticeBar>
      </div>
    </>
  );
}
