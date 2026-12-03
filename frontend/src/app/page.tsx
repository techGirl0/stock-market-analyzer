import type { Metadata } from "next";
import Link from "next/link";
import { LandingAccountLinks } from "./LandingAccountLinks";
import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: "WolfStreet Signal · Market research, explained",
  description:
    "Search a stock and get a sourced research brief, risk indicators and scenarios, explained in plain language. For retail investors and fintech learners. Not investment advice.",
};

/*
 * SCRUM-131: the front door of the app. The primary action is the search form,
 * which submits to /search?q=... (UC1). It is a plain GET form, so it works for
 * guests and before JavaScript loads. Capability status follows the SRS roadmap
 * on the Vision page: portfolio and price alerts are labelled as coming next.
 */

type Capability = {
  title: string;
  text: string;
  status: "available" | "account" | "next";
  href?: string;
};

const CAPABILITIES: Capability[] = [
  {
    title: "AI research brief",
    text: "One page per stock: market snapshot, recent news, risk indicators and scenarios. Every figure cites its source.",
    status: "available",
    href: "/search",
  },
  {
    title: "AI research chat",
    text: "Ask follow-up questions in plain language, from any page. The assistant explains the data and says what it does not know.",
    status: "available",
    href: "/ai-chat",
  },
  {
    title: "Watchlist",
    text: "Keep the stocks you follow in one list, with their latest price and daily change.",
    status: "account",
    href: "/watchlist",
  },
  {
    title: "Portfolio",
    text: "Record your holdings and see their current calculated value, privately per account.",
    status: "next",
  },
  {
    title: "Price alerts",
    text: "Get an in-app notice when a stock you follow crosses a price level you set.",
    status: "next",
  },
];

const STATUS_LABEL: Record<Capability["status"], string> = {
  available: "Available",
  account: "With a free account",
  next: "Coming next semester",
};

const AUDIENCES = [
  {
    title: "Retail investors",
    text: "You make your own decisions and want the facts behind a stock in one place, with sources you can check, instead of hot tips.",
  },
  {
    title: "Fintech learners",
    text: "You are learning how markets work. Terms like risk score and scenarios are explained where they appear, so you learn while you read.",
  },
];

const STEPS = [
  {
    title: "Search",
    text: "Type a ticker like AAPL or a company name like Microsoft.",
  },
  {
    title: "Read the brief",
    text: "See the latest data, news, risk and scenarios, each with its source and age.",
  },
  {
    title: "Ask and decide",
    text: "Ask the assistant what something means, then make your own call.",
  },
];

const PREVIEW_SECTIONS = [
  { label: "Market snapshot", source: "1" },
  { label: "News and sentiment", source: "2" },
  { label: "Risk indicators", source: "3" },
  { label: "Scenarios", source: "4" },
];

export default function LandingPage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="landing-title">
        <div className={styles.heroText}>
          <p className={styles.eyebrow}>Market research, explained</p>
          <h1 id="landing-title" className={styles.heroTitle}>
            See what the evidence says about a stock.
          </h1>
          <p className={styles.lead}>
            WolfStreet Signal turns market data, financial news and risk indicators into a clear,
            sourced research brief. Built for retail investors and fintech learners who want to
            understand a stock before they decide anything.
          </p>

          <form action="/search" method="get" role="search" className={styles.searchForm}>
            <label htmlFor="landing-search" className={styles.visuallyHidden}>
              Ticker symbol or company name
            </label>
            <input
              id="landing-search"
              name="q"
              type="search"
              required
              maxLength={100}
              autoComplete="off"
              placeholder="Search a ticker or company, e.g. AAPL"
              className={styles.searchInput}
            />
            <button type="submit" className={styles.primaryButton}>
              Search
            </button>
          </form>

          <LandingAccountLinks />

          <p className={styles.disclaimer} role="note">
            <span className={styles.disclaimerMark} aria-hidden="true" />
            <span>
              <strong>Not investment advice.</strong> WolfStreet Signal is for education and
              research. It explains data and scenarios and never tells you what to do with your
              money.
            </span>
          </p>
        </div>

        {/* Shows the shape of a brief, not real data, so nothing here can be read as a signal. */}
        <figure className={styles.preview} aria-label="Illustration of a research brief layout">
          <div className={styles.previewHeader}>
            <span className={styles.previewTicker}>TICKER</span>
            <span className={styles.previewTag}>Research brief</span>
          </div>
          <ul className={styles.previewList}>
            {PREVIEW_SECTIONS.map((s, i) => (
              <li key={s.label} className={styles.previewRow}>
                <span className={styles.previewLabel}>{s.label}</span>
                <span className={styles.previewLines} aria-hidden="true">
                  <span style={{ width: `${88 - i * 9}%` }} />
                  <span style={{ width: `${62 + i * 7}%` }} />
                </span>
                <span className={styles.previewSource}>[{s.source}]</span>
              </li>
            ))}
          </ul>
          <figcaption className={styles.previewCaption}>
            Every section cites its sources and states its limits.
          </figcaption>
        </figure>
      </section>

      <section className={styles.section} aria-labelledby="capabilities-heading">
        <p className={styles.eyebrow}>What you can do</p>
        <h2 id="capabilities-heading" className={styles.sectionTitle}>
          Research tools in one place
        </h2>
        <ul className={styles.capabilities}>
          {CAPABILITIES.map((c) => (
            <li
              key={c.title}
              className={`${styles.card} ${c.status === "next" ? styles.cardMuted : ""}`}
            >
              <span
                className={`${styles.badge} ${c.status === "next" ? styles.badgeNext : styles.badgeLive}`}
              >
                {STATUS_LABEL[c.status]}
              </span>
              <h3 className={styles.cardTitle}>
                {c.href ? (
                  <Link href={c.href} className={styles.cardLink}>
                    {c.title}
                  </Link>
                ) : (
                  c.title
                )}
              </h3>
              <p className={styles.cardText}>{c.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="audience-heading">
        <p className={styles.eyebrow}>Who it is for</p>
        <h2 id="audience-heading" className={styles.sectionTitle}>
          For people who want to understand, not to be told
        </h2>
        <div className={styles.twoColumns}>
          {AUDIENCES.map((a) => (
            <article key={a.title} className={styles.card}>
              <h3 className={styles.cardTitle}>{a.title}</h3>
              <p className={styles.cardText}>{a.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="steps-heading">
        <p className={styles.eyebrow}>How it works</p>
        <h2 id="steps-heading" className={styles.sectionTitle}>
          From ticker to understanding in three steps
        </h2>
        <ol className={styles.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title} className={styles.step}>
              <span className={styles.stepIndex}>0{i + 1}</span>
              <h3 className={styles.cardTitle}>{s.title}</h3>
              <p className={styles.cardText}>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.closing} aria-labelledby="closing-heading">
        <h2 id="closing-heading" className={styles.closingTitle}>
          Start with a stock you are curious about.
        </h2>
        <div className={styles.closingActions}>
          <Link href="/search" className={styles.primaryButton}>
            Search a stock
          </Link>
          <Link href="/vision" className={styles.secondaryButton}>
            Read our vision
          </Link>
        </div>
      </section>
    </div>
  );
}
