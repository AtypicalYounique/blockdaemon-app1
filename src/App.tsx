import { useMemo, useRef, useState, type CSSProperties } from "react";
import { BRAND } from "./brand";

const APP_TITLE = "Blockdaemon Institutional Readiness Audit";
const APP_TAGLINE =
  "A 7 question audit that profiles your team's stack against Blockdaemon's actual institutional surface (Dedicated Nodes on 50+ chains, RPC API metered in compute units, Wallet Transact for transactions and balances, Chain Watch for events, Staking API across PoS networks, MPC Wallets and Vaults) and outputs a Readiness Score, top product recommendations, and a pricing tier (Free, Starter, Growth, Enterprise).";

type Question = { id: string; label: string; type: "pills"; options: string[] };

const Q: Question[] = [
  {
    id: "orgType",
    label: "Which best describes your organization?",
    type: "pills",
    options: [
      "Bank, broker, or asset manager moving onchain",
      "Crypto-native exchange, custodian, or wallet",
      "Fintech adding crypto rails to an existing product",
      "Web3 protocol, foundation, or DAO",
      "Enterprise corporate treasury or payments team",
      "Government, sovereign, or regulated entity",
    ],
  },
  {
    id: "throughput",
    label: "What throughput does your production traffic require?",
    type: "pills",
    options: [
      "Low, under 5 RPS (Free tier territory)",
      "Steady, up to 100 RPS (Starter)",
      "Scaling, up to 200 RPS (Growth)",
      "Heavy, 400+ RPS sustained (Enterprise)",
      "Bursty peaks during settlement windows",
      "Not measured yet",
    ],
  },
  {
    id: "nodeStrategy",
    label: "How do you currently access blockchain nodes?",
    type: "pills",
    options: [
      "Public RPC endpoints",
      "Shared RPC from a generalist provider",
      "Self-hosted nodes on AWS or GCP",
      "Mix of self-hosted and shared providers",
      "Already on dedicated nodes from one vendor",
      "Evaluating dedicated infrastructure now",
    ],
  },
  {
    id: "stakingNeed",
    label: "What is your institutional staking footprint?",
    type: "pills",
    options: [
      "We stake significant client assets (PoS networks)",
      "Considering staking-as-a-service for clients",
      "Run our own validators in-house",
      "We integrate third-party staking (Lido, Figment, Kiln)",
      "Not part of our product offering",
    ],
  },
  {
    id: "custody",
    label: "How do you handle digital asset custody and signing?",
    type: "pills",
    options: [
      "Hardware wallets and multisig (Gnosis Safe, Fireblocks)",
      "Third-party qualified custodian (Coinbase Custody, Anchorage, BitGo)",
      "Self-custody with HSM-based signing",
      "MPC wallet platform already in production",
      "Evaluating MPC versus traditional custody now",
      "Not relevant, we do not hold customer assets",
    ],
  },
  {
    id: "compliance",
    label: "Which compliance posture do you require from infrastructure vendors?",
    type: "pills",
    options: [
      "ISO 27001 and SOC 2 Type II minimum",
      "Tier 3 data centers and dedicated environments",
      "Slashing-risk coverage on staked assets",
      "Custom audits, pen tests, and right-to-audit clauses",
      "Regulatory clearance (FINMA, MAS, BaFin, SEC-registered)",
      "Standard SaaS terms are fine",
    ],
  },
  {
    id: "spend",
    label: "Roughly what does your team spend on Web3 infrastructure today?",
    type: "pills",
    options: [
      "$0 (public endpoints only)",
      "Under $1k per month",
      "$1k to $5k per month",
      "$5k to $25k per month",
      "$25k to $100k per month",
      "$100k+ per month (institutional)",
    ],
  },
];

type Answers = Record<string, string>;

// Higher = more value to consolidate on Blockdaemon
const RISK: Record<string, Record<string, number>> = {
  orgType: {
    "Bank, broker, or asset manager moving onchain": 3,
    "Crypto-native exchange, custodian, or wallet": 2.8,
    "Fintech adding crypto rails to an existing product": 2.4,
    "Web3 protocol, foundation, or DAO": 1.6,
    "Enterprise corporate treasury or payments team": 2.6,
    "Government, sovereign, or regulated entity": 3,
  },
  throughput: {
    "Low, under 5 RPS (Free tier territory)": 0.4,
    "Steady, up to 100 RPS (Starter)": 1.4,
    "Scaling, up to 200 RPS (Growth)": 2.4,
    "Heavy, 400+ RPS sustained (Enterprise)": 3,
    "Bursty peaks during settlement windows": 2.4,
    "Not measured yet": 1.4,
  },
  nodeStrategy: {
    "Public RPC endpoints": 1,
    "Shared RPC from a generalist provider": 2,
    "Self-hosted nodes on AWS or GCP": 2.8,
    "Mix of self-hosted and shared providers": 2.6,
    "Already on dedicated nodes from one vendor": 2,
    "Evaluating dedicated infrastructure now": 3,
  },
  stakingNeed: {
    "We stake significant client assets (PoS networks)": 3,
    "Considering staking-as-a-service for clients": 2.8,
    "Run our own validators in-house": 2,
    "We integrate third-party staking (Lido, Figment, Kiln)": 2.4,
    "Not part of our product offering": 0.4,
  },
  custody: {
    "Hardware wallets and multisig (Gnosis Safe, Fireblocks)": 1.8,
    "Third-party qualified custodian (Coinbase Custody, Anchorage, BitGo)": 1.6,
    "Self-custody with HSM-based signing": 2,
    "MPC wallet platform already in production": 2.4,
    "Evaluating MPC versus traditional custody now": 3,
    "Not relevant, we do not hold customer assets": 0.4,
  },
  compliance: {
    "ISO 27001 and SOC 2 Type II minimum": 2.6,
    "Tier 3 data centers and dedicated environments": 3,
    "Slashing-risk coverage on staked assets": 3,
    "Custom audits, pen tests, and right-to-audit clauses": 2.8,
    "Regulatory clearance (FINMA, MAS, BaFin, SEC-registered)": 3,
    "Standard SaaS terms are fine": 0.6,
  },
  spend: {
    "$0 (public endpoints only)": 1.2,
    "Under $1k per month": 1.4,
    "$1k to $5k per month": 1.8,
    "$5k to $25k per month": 2.4,
    "$25k to $100k per month": 2.6,
    "$100k+ per month (institutional)": 3,
  },
};

const MAX_SCORE = 21;
function score(answers: Answers) {
  let s = 0;
  for (const q of Q) {
    const v = answers[q.id];
    if (!v) continue;
    s += RISK[q.id]?.[v] ?? 0;
  }
  return Math.min(100, Math.round((s / MAX_SCORE) * 100));
}

type Band = { label: string; color: string; tone: "good" | "warn" | "bad" };
function band(pct: number): Band {
  if (pct < 25) return { label: "Light fit, narrow institutional needs", color: "var(--good)", tone: "good" };
  if (pct < 50) return { label: "Moderate fit, a few clear product wins", color: "var(--accent-2)", tone: "good" };
  if (pct < 70) return { label: "Strong fit across multiple Blockdaemon products", color: "var(--accent)", tone: "warn" };
  return { label: "High fit, institutional consolidation likely pays back fast", color: "var(--accent)", tone: "bad" };
}

function planRec(spend: string, throughput: string, compliance: string, pct: number): string {
  if (spend === "$0 (public endpoints only)" && throughput === "Low, under 5 RPS (Free tier territory)") {
    return "Free tier (3M compute units per month, 5 RPS, 1 test key). A reasonable starting point for prototyping against Blockdaemon's full protocol surface.";
  }
  if (compliance === "Regulatory clearance (FINMA, MAS, BaFin, SEC-registered)" || throughput === "Heavy, 400+ RPS sustained (Enterprise)" || spend === "$100k+ per month (institutional)") {
    return "Enterprise tier (400M+ compute units, 400+ RPS, 24/7/365 dedicated support, dedicated Slack, SSO, custom SLAs, volume discounts, no product restrictions, full institutional API suite including NFT API and Historical Staking PRR).";
  }
  if (spend === "$25k to $100k per month" || throughput === "Scaling, up to 200 RPS (Growth)") {
    return "Growth tier (up to 365M compute units per month, 200 RPS, 24hr weekday support, $0.0000200 per compute unit overage rate, 1 test + 10 live keys). Best fit for scaling teams running production volume.";
  }
  if (spend === "$1k to $5k per month" || spend === "$5k to $25k per month" || throughput === "Steady, up to 100 RPS (Starter)") {
    return "Starter tier (up to 65M compute units per month, 100 RPS, 8hr weekday support, $0.0000425 per compute unit overage rate, 1 test + 10 live keys). Good fit for early production teams.";
  }
  return "Starter tier is the most likely entry point. Talk to sales about Growth pricing if your monthly compute units exceed 50M or if you need 200 RPS sustained.";
}

function topProducts(answers: Answers): Array<{ name: string; why: string }> {
  const recs: Array<{ name: string; why: string; weight: number }> = [];

  // Dedicated Nodes (always relevant for institutions)
  const dnWeight =
    (RISK.nodeStrategy[answers.nodeStrategy] ?? 0) +
    (RISK.compliance[answers.compliance] ?? 0);
  recs.push({
    name: "Dedicated Nodes (50+ chains, multi-cloud, multi-geo)",
    why: `Your node strategy (${answers.nodeStrategy}) and compliance posture (${answers.compliance}) line up with Blockdaemon's dedicated node service. 250K nodes managed globally, 99.9% uptime SLA, 40+ locations across 6 continents, deployable across AWS/GCP/Azure with a few clicks.`,
    weight: dnWeight,
  });

  // RPC API
  if (
    answers.nodeStrategy === "Public RPC endpoints" ||
    answers.nodeStrategy === "Shared RPC from a generalist provider" ||
    answers.throughput === "Steady, up to 100 RPS (Starter)" ||
    answers.throughput === "Scaling, up to 200 RPS (Growth)" ||
    answers.throughput === "Heavy, 400+ RPS sustained (Enterprise)"
  ) {
    recs.push({
      name: "RPC API (compute-unit metered, 50+ chains)",
      why: `Your throughput need (${answers.throughput}) and current node strategy (${answers.nodeStrategy}) suggest a managed RPC layer. Blockdaemon's RPC API spans all supported protocols on a single billing model with overage rates as low as $0.0000200 per compute unit on Growth.`,
      weight: (RISK.throughput[answers.throughput] ?? 0) + (RISK.nodeStrategy[answers.nodeStrategy] ?? 0),
    });
  }

  // Staking API + MPC
  if (
    answers.stakingNeed === "We stake significant client assets (PoS networks)" ||
    answers.stakingNeed === "Considering staking-as-a-service for clients" ||
    answers.stakingNeed === "We integrate third-party staking (Lido, Figment, Kiln)"
  ) {
    recs.push({
      name: "Staking API (50+ PoS networks, 100% slashing-risk coverage)",
      why: `Your staking footprint (${answers.stakingNeed}) maps onto Blockdaemon's institutional staking. $10B+ assets staked, 100% slashing-risk coverage, MPC-secured validator keys. Replaces the in-house validator and slashing-insurance plumbing.`,
      weight: RISK.stakingNeed[answers.stakingNeed] ?? 1,
    });
  }

  // MPC Wallets and Vaults
  if (
    answers.custody === "MPC wallet platform already in production" ||
    answers.custody === "Evaluating MPC versus traditional custody now" ||
    answers.custody === "Self-custody with HSM-based signing" ||
    answers.custody === "Hardware wallets and multisig (Gnosis Safe, Fireblocks)"
  ) {
    recs.push({
      name: "MPC Wallets and Vaults (institutional self-custody)",
      why: `Your custody approach (${answers.custody}) aligns with Blockdaemon's MPC platform, which removes single points of compromise, supports policy-based approvals, and integrates with Wallet Transact for transaction broadcasting. Securing $110B+ in digital assets across 400+ institutions.`,
      weight: (RISK.custody[answers.custody] ?? 0) * 1.2,
    });
  }

  // Wallet Transact + Chain Watch
  if (
    answers.orgType === "Bank, broker, or asset manager moving onchain" ||
    answers.orgType === "Crypto-native exchange, custodian, or wallet" ||
    answers.orgType === "Fintech adding crypto rails to an existing product"
  ) {
    recs.push({
      name: "Wallet Transact + Chain Watch (transactions, balances, fee estimation, events)",
      why: `Your org type (${answers.orgType}) typically needs unified transaction construction (Wallet Transact: build, sign, broadcast across protocols) and event subscriptions (Chain Watch: blocks, transactions, balance changes) on the same compute-unit budget as RPC.`,
      weight: (RISK.orgType[answers.orgType] ?? 0) + 1,
    });
  }

  // Compliance posture upgrade
  if (
    answers.compliance === "Regulatory clearance (FINMA, MAS, BaFin, SEC-registered)" ||
    answers.compliance === "Tier 3 data centers and dedicated environments" ||
    answers.compliance === "Custom audits, pen tests, and right-to-audit clauses"
  ) {
    recs.push({
      name: "Enterprise compliance posture (ISO 27001, SOC 2 Type II, Tier 3 DC)",
      why: `Your compliance bar (${answers.compliance}) matches Blockdaemon's audited posture, dedicated environments, and institutional-grade SLAs. 24/7/365 dedicated support, dedicated Slack channel, SSO authentication, right-to-audit clauses available on Enterprise.`,
      weight: RISK.compliance[answers.compliance] ?? 1,
    });
  }

  return recs.sort((a, b) => b.weight - a.weight).slice(0, 5);
}

function brief(answers: Answers, pct: number, b: Band, products: ReturnType<typeof topProducts>, plan: string) {
  const lines: string[] = [];
  lines.push(`Blockdaemon Institutional Readiness Audit`);
  lines.push(`Readiness score: ${pct} / 100 · ${b.label}`);
  lines.push(`Recommended Blockdaemon tier: ${plan}`);
  lines.push(``);
  lines.push(`Profile:`);
  for (const q of Q) {
    if (answers[q.id]) lines.push(`  • ${q.label.replace(/\?$/, "")}: ${answers[q.id]}`);
  }
  lines.push(``);
  lines.push(`Top Blockdaemon products to evaluate:`);
  products.forEach((p, i) => lines.push(`  ${i + 1}. ${p.name} · ${p.why}`));
  lines.push(``);
  lines.push(`What this suggests: directional product fit based on institutional patterns, not a measurement of your real bill, latency, or compliance review.`);
  lines.push(`Useful next step: pick the top 2 recommendations and run a side-by-side proof of concept against your current vendors.`);
  return lines.join("\n");
}

export default function App() {
  const [answers, setAnswers] = useState<Answers>({});
  const [showResult, setShowResult] = useState(false);
  const [toast, setToast] = useState(false);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const set = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));
  const allAnswered = Q.every((q) => answers[q.id]);

  const pct = useMemo(() => score(answers), [answers]);
  const b = useMemo(() => band(pct), [pct]);
  const products = useMemo(() => topProducts(answers), [answers]);
  const plan = useMemo(
    () => planRec(answers.spend ?? "", answers.throughput ?? "", answers.compliance ?? "", pct),
    [answers.spend, answers.throughput, answers.compliance, pct]
  );

  const onGenerate = () => {
    setShowResult(true);
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  const onCopy = async () => {
    const text = brief(answers, pct, b, products, plan);
    try {
      await navigator.clipboard.writeText(text);
      setToast(true);
      setTimeout(() => setToast(false), 1600);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setToast(true);
      setTimeout(() => setToast(false), 1600);
    }
  };

  const reset = () => {
    setAnswers({});
    setShowResult(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const ringStyle: CSSProperties = {
    ["--score" as any]: pct,
    ["--ring-color" as any]: b.color,
  };

  return (
    <div className="wrap">
      <header className="brand-bar">
        <a
          href={BRAND.homepage}
          target="_blank"
          rel="noopener noreferrer"
          className="brand-logo"
          aria-label={BRAND.company}
        >
          <span dangerouslySetInnerHTML={{ __html: BRAND.logoSvg }} />
        </a>
        <span className="brand-chip">Independent audit</span>
      </header>
      <div className="eyebrow">For institutions evaluating Blockdaemon · 7 question audit</div>
      <h1>{APP_TITLE}</h1>
      <p className="lede">{APP_TAGLINE}</p>

      <div className="card form-card">
        {Q.map((q) => (
          <div key={q.id} style={{ marginBottom: 16 }}>
            <label>{q.label}</label>
            <div className="pillgroup">
              {q.options.map((opt) => (
                <button
                  key={opt}
                  className={"pill " + (answers[q.id] === opt ? "active" : "")}
                  onClick={() => set(q.id, opt)}
                  type="button"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}

        <div style={{ display: "flex", gap: 10, marginTop: 14, alignItems: "center", flexWrap: "wrap" }}>
          <button
            className="btn"
            disabled={!allAnswered}
            onClick={onGenerate}
            style={{ opacity: allAnswered ? 1 : 0.45, cursor: allAnswered ? "pointer" : "not-allowed" }}
          >
            Generate audit
          </button>
          <button className="btn secondary" onClick={reset}>
            Reset
          </button>
          <span style={{ color: "var(--muted)", fontSize: 12 }}>
            {allAnswered ? "Ready." : `${Object.keys(answers).length}/${Q.length} answered`}
          </span>
        </div>
      </div>

      {showResult && allAnswered && (
        <div ref={resultRef}>
          <div className="pdf-date">
            Generated {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
          </div>

          <div className="card">
            <h2>Your inputs</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, lineHeight: 1.6 }}>
              {Q.map((q) =>
                answers[q.id] ? (
                  <div key={q.id}>
                    <strong>{q.label.replace(/\?$/, "")}:</strong> {answers[q.id]}
                  </div>
                ) : null
              )}
            </div>
          </div>

          <div className="card">
            <div className="score-block">
              <div className="score-ring" style={ringStyle}>
                <div>{pct}</div>
              </div>
              <div>
                <div className={"tag " + b.tone}>{b.label}</div>
                <h2 style={{ marginTop: 8 }}>Blockdaemon institutional readiness score</h2>
                <div style={{ color: "var(--muted)", fontSize: 13, lineHeight: 1.5 }}>
                  Higher means more of Blockdaemon's institutional product surface (Dedicated Nodes, RPC API, Staking API, MPC Wallets and Vaults, Wallet Transact, Chain Watch) maps onto problems you already have. Lower means a narrower fit.
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h2>Recommended Blockdaemon tier</h2>
            <div style={{ fontSize: 14, lineHeight: 1.6 }}>{plan}</div>
            <div style={{ color: "var(--muted)", fontSize: 12, lineHeight: 1.5, marginTop: 10 }}>
              Published tiers: Free (3M compute units, 5 RPS, self-serve), Starter (up to 65M CU, 100 RPS, $0.0000425 per CU overage, 8hr weekday support), Growth (up to 365M CU, 200 RPS, $0.0000200 per CU overage, 24hr weekday support), Enterprise (400M+ CU, 400+ RPS, custom SLAs, 24/7/365 dedicated support, SSO, dedicated Slack, no product restrictions).
            </div>
          </div>

          <div className="card">
            <h2>Top Blockdaemon products to evaluate</h2>
            <ul className="ticks">
              {products.length === 0 && <li>No major patterns flagged. Start with RPC API as a baseline.</li>}
              {products.map((p, i) => (
                <li key={i}>
                  <strong>{p.name}.</strong> {p.why}
                </li>
              ))}
            </ul>
          </div>

          <div className="row">
            <div className="card tight">
              <h2>What this suggests</h2>
              <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>
                Where Blockdaemon's institutional surface maps onto problems you already have. Consolidating dedicated nodes, RPC, indexed data, staking, and MPC custody on one ISO 27001 / SOC 2 Type II audited platform usually beats stitching together five vendors with different paper trails.
              </div>
            </div>
            <div className="card tight">
              <h2>What this does not prove</h2>
              <div style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>
                That Blockdaemon is cheaper than your current stack on absolute dollars, that their MPC fits your specific signing policy, or that their compliance binder satisfies your specific regulator. Run a side-by-side POC and a vendor due-diligence pass on the top 2 products before committing.
              </div>
            </div>
          </div>

          <div className="card">
            <h2>Questions worth asking next</h2>
            <ul className="ticks">
              <li>What share of our current node spend is shared RPC that should be promoted to dedicated nodes for SLA reasons?</li>
              <li>If we moved to Growth at $0.0000200 per compute unit, what is our predicted monthly bill versus current node infrastructure and provider fees?</li>
              <li>Does our staking footprint qualify for slashing-risk coverage, and how does that change our risk model versus running validators in-house?</li>
              <li>Can MPC Wallets replace our Fireblocks or qualified-custodian dependency for a subset of treasury or operational wallets?</li>
              <li>Does Blockdaemon's ISO 27001 + SOC 2 Type II posture and 6-continent Tier 3 footprint clear our compliance review without custom addenda?</li>
            </ul>
          </div>

          <div className="card actions-card">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button className="btn" onClick={onCopy}>
                Copy this brief
              </button>
              <button className="btn secondary" onClick={() => window.print()}>
                Download PDF
              </button>
              <button className="btn secondary" onClick={reset}>
                Run again with new inputs
              </button>
            </div>
          </div>

          <div className="pdf-footer">
            An independent tool by Ryan Lacerda. Not affiliated with {BRAND.company}. Visit {BRAND.company.toLowerCase()} at {BRAND.homepage}.
          </div>
        </div>
      )}

      <div className="footer-note">
        This is a directional, pattern-based audit built around Blockdaemon's publicly documented institutional surface (Dedicated Nodes on 50+ chains, RPC API metered in compute units, Wallet Transact, Chain Watch, Staking API across PoS networks, MPC Wallets and Vaults, ISO 27001 + SOC 2 Type II, Tier 3 data centers, 99.9% uptime SLA, 40+ locations across 6 continents, $110B+ assets secured for 400+ institutional customers). It does not measure your real stack. Treat it as a conversation starter, not a verdict.
        <div className="branding">Built as a value-first artifact. No accounts, no data collected, runs locally in your browser.</div>
      </div>

      <footer className="attribution">{BRAND.attribution}</footer>

      <div className={"toast " + (toast ? "show" : "")}>Brief copied to clipboard</div>
    </div>
  );
}
