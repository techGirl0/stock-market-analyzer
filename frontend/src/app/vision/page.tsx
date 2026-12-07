import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { NoticeBar } from "@/components/ui/NoticeBar";
import useCaseDiagram from "./images/use-case-diagram.jpg";
import packageDiagram from "./images/package-diagram-mvc.png";
import mockupSearch from "./images/mockup-search.png";
import mockupBrief from "./images/mockup-brief.png";
import mockupChat from "./images/mockup-chat.png";
import mockupPortfolio from "./images/mockup-portfolio.png";
import styles from "./vision.module.css";

export const metadata: Metadata = {
  title: "Vision · WolfStreet Signal",
  description:
    "What WolfStreet Signal is and is not: evidence-based market research for retail investors and fintech learners, without personalized investment advice.",
};

/*
 * SCRUM-130. Content comes from the SRS (documentation/SoftwareRequirementsSpecification.md):
 * the vision statement (2.1), the scope split (1.2, 2.2) and the non-goals (4.2).
 * Images are copies of documentation/Media and are served through next/image.
 */

const PRINCIPLES = [
  {
    title: "Evidence first",
    text: "Every figure comes from available market data, financial news, risk indicators or documented analysis, and cites its source. No hunches, no invented facts, no hidden calculations.",
  },
  {
    title: "Scenarios, not predictions",
    text: "Forecasts are shown as a range of probabilistic scenarios with their assumptions and uncertainty stated, never as a single price target.",
  },
  {
    title: "Your decision stays yours",
    text: "WolfStreet Signal explains what the data shows. It does not give personalized investment advice and does not tell you what to do with your money.",
  },
];

const DOES = [
  "Search stocks by ticker symbol or company name",
  "Show current or most recent market data and price history, with source and age",
  "Generate a sourced research brief: snapshot, news, risk and scenarios",
  "Show a composite risk score, volatility ranges and long-term scenarios",
  "Keep personal watchlists",
  "Track personal portfolios and their calculated value",
  "Answer questions through an AI research assistant",
];

const DONE_NOW = [
  "Search tickers",
  "Generate structured research brief",
  "View composite risk score",
  "View volatility forecasts",
  "Run long-term scenario analysis",
  "Accounts: register account, log in, log out and delete account",
  "Manage watchlists",
  "Chat with AI bot",
];

const NEXT_SEMESTER = [
  "Manage portfolios (UI)",
  "Manage price alerts (UI)",
  "View candlestick graph",
  "View event-driven news feed",
  "Run backtest evaluation",
  "AI learning & adaptive models",
  "Mobile support",
  "Graphical UI & motion effects",
];

const DOES_NOT = [
  "Execute trades or connect to a broker",
  "Connect to bank accounts or handle payments",
  "Give personalized recommendations or price targets",
  "Present forecasts as guaranteed outcomes",
];

const MOCKUPS: { src: StaticImageData; alt: string; title: string; caption: string }[] = [
  {
    src: mockupSearch,
    alt: "Wireframe of the search results: a table of matching stocks with ticker, company, price and daily change.",
    title: "Search",
    caption: "Find a stock by ticker or name and see its latest price and daily change at a glance.",
  },
  {
    src: mockupBrief,
    alt: "Wireframe of a research brief with market snapshot, news sentiment, risk indicators, forecast scenarios and numbered sources.",
    title: "Research brief",
    caption: "One page per stock, where every figure cites its source in brackets and the limits are spelled out.",
  },
  {
    src: mockupChat,
    alt: "Wireframe of the AI chat: a user question and an assistant answer that explains the data with sources.",
    title: "AI research assistant",
    caption: "Ask follow-up questions in plain language; requests for personal advice are politely declined.",
  },
  {
    src: mockupPortfolio,
    alt: "Wireframe of a portfolio: a list of holdings with quantity, price and calculated value.",
    title: "Portfolio",
    caption: "Keep track of your holdings and their current calculated value, privately per account.",
  },
];

export default function VisionPage() {
  return (
    <div className={styles.page}>
      {/* Hero: SRS 2.1, paraphrased for the web */}
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Our vision</p>
        <h1 className={styles.heroTitle}>Understand a stock. Then decide for yourself.</h1>
        <p className={styles.lead}>
          WolfStreet Signal is a research companion for retail investors and fintech learners. It
          turns market data, financial news and risk indicators into clear, sourced explanations,
          so you can see what the evidence says and make your own informed decisions.
        </p>
        <div className={styles.heroActions}>
          <Link href="/search" className={styles.primaryButton}>
            Search a stock
          </Link>
          <a href="#how-it-is-built" className={styles.secondaryButton}>
            How it is built
          </a>
        </div>
      </header>

      <div className={styles.stance} role="note">
        <span className={styles.stanceMark} aria-hidden="true" />
        <p>
          <strong>No personalized investment advice.</strong> WolfStreet Signal is for education
          and research. It explains data and scenarios; it never tells you what to do with your
          money, and its results can be uncertain or incomplete.
        </p>
      </div>

      {/* Principles */}
      <section className={styles.section} aria-labelledby="principles-heading">
        <h2 id="principles-heading" className={styles.sectionTitle}>
          Three principles behind every answer
        </h2>
        <div className={styles.principles}>
          {PRINCIPLES.map((p, i) => (
            <article key={p.title} className={styles.card}>
              <span className={styles.cardIndex}>0{i + 1}</span>
              <h3 className={styles.cardTitle}>{p.title}</h3>
              <p className={styles.cardText}>{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Scope: what it is and is not (SRS 1.2 and 4.2) */}
      <section className={styles.section} aria-labelledby="scope-heading">
        <h2 id="scope-heading" className={styles.sectionTitle}>
          What WolfStreet Signal is, and what it is not
        </h2>
        <div className={styles.twoColumns}>
          <div className={styles.card}>
            <h3 className={styles.listTitle}>It helps you</h3>
            <ul className={`${styles.list} ${styles.listDoes}`}>
              {DOES.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className={styles.card}>
            <h3 className={styles.listTitle}>It will not</h3>
            <ul className={`${styles.list} ${styles.listDoesNot}`}>
              {DOES_NOT.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Use case diagram (SRS 2.2) */}
      <section className={styles.section} aria-labelledby="use-cases-heading">
        <p className={styles.eyebrow}>What you can do</p>
        <h2 id="use-cases-heading" className={styles.sectionTitle}>
          Built around what users need
        </h2>
        <p className={`${styles.body} ${styles.sectionIntro}`}>
          Guests can search tickers, generate structured research briefs, view composite risk
          scores, volatility forecasts and long-term scenario analysis, register an account and
          log in. Authenticated users inherit all guest actions and can also manage watchlists,
          chat with the AI bot, log out and delete their account.
        </p>
        <ul className={styles.legend} aria-label="Diagram scope legend">
          <li>
            <span className={`${styles.swatch} ${styles.swatchSolid}`} aria-hidden="true" />
            Solid oval in bold dashed box: Semester 1 scope — shown in live demo
          </li>
          <li>
            <span className={`${styles.swatch} ${styles.swatchDashed}`} aria-hidden="true" />
            Dashed oval: Next semester (not in demo)
          </li>
          <li>
            <span className={`${styles.swatch} ${styles.swatchDotted}`} aria-hidden="true" />
            Dotted oval: Deferred (administration)
          </li>
        </ul>
        <figure className={styles.figure}>
          <div className={styles.figureFrame}>
            <a href={useCaseDiagram.src} target="_blank" rel="noopener noreferrer">
              <Image
                src={useCaseDiagram}
                alt="Use case diagram for WolfStreet Signal with three actors: Guest User, Authenticated User (inheriting from Guest User) and Admin. Semester 1 scope shown in live demo (solid ovals): Guest User performs search tickers, generate structured research brief, view composite risk score, view volatility forecasts, run long-term scenario analysis, register account and log in; Authenticated User performs manage watchlists, chat with AI bot, log out and delete account. Next semester not in demo (dashed ovals): view candlestick graph, view event-driven news feed, run backtest evaluation, mobile support, graphical UI and motion effects, manage portfolios (UI), manage price alerts (UI), and AI learning and adaptive models. Deferred administration (dotted ovals): Admin manages LLM and stock data API."
                sizes="(max-width: 1280px) 100vw, 1200px"
                className={styles.image}
              />
            </a>
          </div>
          <figcaption className={styles.caption}>
            Use case diagram from the requirements specification (SRS section 2.2).{" "}
            <a href={useCaseDiagram.src} target="_blank" rel="noopener noreferrer">
              Open full size
            </a>
            .
          </figcaption>
        </figure>
      </section>

      {/* Mockups */}
      <section className={styles.section} aria-labelledby="looks-heading">
        <p className={styles.eyebrow}>What it looks like</p>
        <h2 id="looks-heading" className={styles.sectionTitle}>
          From wireframe to working screen
        </h2>
        <p className={`${styles.body} ${styles.sectionIntro}`}>
          These are the original wireframes the screens were designed from. The live app has since
          moved to the dark design you are looking at now, but the structure stayed the same. The
          portfolio screen is planned for next semester.
        </p>
        <div className={styles.gallery}>
          {MOCKUPS.map((m) => (
            <figure key={m.title} className={styles.figure}>
              <div className={styles.figureFrame}>
                <Image
                  src={m.src}
                  alt={m.alt}
                  sizes="(max-width: 860px) 100vw, 600px"
                  className={styles.image}
                />
              </div>
              <figcaption className={styles.caption}>
                <strong>{m.title}.</strong> {m.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Architecture */}
      <section className={styles.section} aria-labelledby="how-it-is-built">
        <p className={styles.eyebrow}>How it is built</p>
        <h2 id="how-it-is-built" className={styles.sectionTitle}>
          A clear separation of responsibilities
        </h2>
        <p className={`${styles.body} ${styles.sectionIntro}`}>
          The FastAPI backend follows a Model–View–Controller structure. Controllers (orange)
          receive requests, services and models (green) hold the business logic and data, and
          schemas (blue) define exactly what the Next.js frontend receives. External market data
          sits behind a connector, so providers can be replaced without touching the rest.
        </p>
        <figure className={styles.figure}>
          <div className={styles.figureFrame}>
            <Image
              src={packageDiagram}
              alt="Package diagram of the backend. Controller packages for portfolio, watchlists, alerts and auth call service packages, which use model packages and return schema packages. The instruments service calls the market data connector."
              sizes="(max-width: 1280px) 100vw, 1200px"
              className={styles.image}
            />
          </div>
          <figcaption className={styles.caption}>
            Package diagram generated from the backend code (Software Architecture Document).
          </figcaption>
        </figure>
      </section>

      {/* Now and next (SRS 1.2 and 2.2.1) */}
      <section className={styles.section} aria-labelledby="roadmap-heading">
        <h2 id="roadmap-heading" className={styles.sectionTitle}>
          Now, and next semester
        </h2>
        <div className={styles.twoColumns}>
          <div className={styles.card}>
            <h3 className={styles.listTitle}>Done this semester</h3>
            <ul className={`${styles.list} ${styles.listDoes}`}>
              {DONE_NOW.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className={styles.card}>
            <h3 className={styles.listTitle}>Next semester</h3>
            <ul className={`${styles.list} ${styles.listNext}`}>
              {NEXT_SEMESTER.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className={`${styles.body} ${styles.footnote}`}>
          Deferred administration use cases: Manage LLM and Manage stock data API.
        </p>
      </section>

      <div className={styles.closing}>
        <NoticeBar>
          WolfStreet Signal provides market data and analysis for educational purposes only.
          Nothing here constitutes financial advice. Forecasts are scenarios, not guarantees.
        </NoticeBar>
      </div>
    </div>
  );
}
