# Hardware Hub
**Find the best used-market deals for a PC build — paste a PCPartPicker list, get scored used-market listings for every part.**
Building a PC is expensive, and a lot of that cost is avoidable: many components (GPUs, CPUs, high-performance RAM) sell for far less on the used market. But checking each part by hand — searching a marketplace, filtering out wrong models and accessories, judging whether a seller is trustworthy — is tedious enough that most builders don't bother. Hardware Hub collapses that entire process into a single paste, and across sample builds surfaces roughly **$200–300 in savings per build**.
<!-- Add a screenshot or GIF of the two-column results view here once you have one — recruiters weight this heavily. e.g.: -->
<!-- ![Hardware Hub results view](./docs/screenshot.png) -->
---
## Table of Contents
- [What it does](#what-it-does)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [How it works: the per-part pipeline](#how-it-works-the-per-part-pipeline)
- [Key technical highlights](#key-technical-highlights)
---
## What it does
A builder pastes their PCPartPicker parts list. For every part in the build, Hardware Hub:
- **Searches the live used market** (eBay Browse API) for matching listings.
- **Classifies each listing** as an exact match, a spec-equivalent alternative, or a non-match, using an LLM — with each verdict cached so repeat searches are instant and stable.
- **Scores each seller** on trust signals (feedback, sales volume, returns) with transparent, auditable badges.
- **Flags category-specific risks** to check before buying (e.g. what to verify on a used GPU).
- **Totals the savings** across the whole build — new price vs. best used price — in a live summary bar.
The result is a two-column view: your build as priced new on the left, the best-matched used deal for each part on the right, with savings, trust, and risk surfaced at a glance.
---
## Tech stack
| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS |
| **Backend** | Python, FastAPI, Uvicorn, SQLModel |
| **Data** | PostgreSQL (Supabase), Redis (Upstash) |
| **External APIs** | eBay Browse API (used listings), Groq LLM `gpt-oss-120b` (match classification) |
---
## Architecture
Three tiers: a React client, a FastAPI backend that orchestrates the per-part pipeline, and a data/external layer (Postgres, Redis, eBay, Groq). Redis holds two independent caches — raw eBay listings and per-listing match classifications.
```mermaid
flowchart TB
    subgraph CLIENT["CLIENT · React / TS / Vite / Tailwind"]
        direction LR
        UI["PCPPInput · PartCard ×N · UsedCard ×N · SummaryBar<br/>state + config in App.tsx"]
    end
    subgraph API["API · FastAPI / Uvicorn / SQLModel"]
        direction TB
        POSTbuilds["POST /builds<br/>parse PCPP markdown → persist"]
        GETlistings["GET .../listings — per part<br/>search → classify → score → sort"]
        Adapter["eBay adapter<br/>OAuth cache · flatten to UsedListing"]
        Scoring["Scoring services<br/>score_trust · get_risk_factors · classify_matches"]
    end
    subgraph DATA["DATA + EXTERNAL SERVICES"]
        direction LR
        Supabase[("Supabase · Postgres<br/>builds · policies · thresholds · risks")]
        Upstash[("Upstash · Redis<br/>listings cache TTL 1h<br/>classification cache TTL 30d")]
        eBay["eBay Browse API"]
        Groq["Groq LLM · gpt-oss-120b"]
    end
    UI -->|"POST /builds"| POSTbuilds
    UI -->|"GET .../listings"| GETlistings
    GETlistings --> Adapter
    GETlistings --> Scoring
    POSTbuilds -.->|read/write| Supabase
    Scoring -.->|read policies| Supabase
    Adapter -->|cache first| Upstash
    Adapter -->|on miss| eBay
    Scoring -->|classify uncached only| Upstash
    Scoring -->|on miss| Groq
```
---
## How it works: the per-part pipeline
When a build is submitted, the frontend renders one card per part and fires an **independent, parallel** listings request for each. For a single part, the backend runs a four-stage pipeline:
```mermaid
flowchart TD
    A["1 · User pastes PCPP list"] --> B["2 · POST /builds — parse + persist to Postgres"]
    B --> C["3 · Frontend renders parts, fires 8 requests IN PARALLEL"]
    C --> PIPE
    subgraph PIPE["Per-part pipeline — runs per request, concurrently"]
        direction TB
        F["a · search_listings — check Redis; MISS → eBay + cache"]
        G["b · classify_matches — check cache per listing;<br/>send only uncached to Groq, then cache verdicts"]
        H["c · score_trust + get_risk_factors — deterministic, DB-driven"]
        I["d · filter no_match · sort by tier → trust → price"]
        F --> G --> H --> I
    end
    PIPE --> J["4 · Cards render progressively; SummaryBar totals savings live"]
```
**Why it feels fast:** all eight requests fire at once, so total load time approaches the slowest single request rather than the sum of all eight.
---
## Key technical highlights
The parts of this project that involved real engineering decisions, not just wiring things together.
### 1. Semantic matching with an LLM — used only where it earns its place
Matching a used listing to a reference part is a **semantic** problem, not a textual one: `"GIGABYTE Z790 EAGLE AX ATX Motherboard LGA 1700 DDR5 WiFi 6E"` is the same product as `"Gigabyte Z790 EAGLE AX ATX LGA1700 Motherboard"`, but no exact string match connects them. Fuzzy string matching was tried first and failed — it scored two genuinely equivalent GPUs at **51/100**, below any usable threshold, because equivalent products often share almost no title words.
The solution is a Groq LLM classifier that tiers each listing as `exact`, `spec_equivalent`, or `no_match`, governed by **per-category match policies stored in the database** (e.g. CPUs require an exact model; RAM allows a spec-equivalent from another brand). The LLM is used *only* for this one semantic judgment — everything else is deterministic.
### 2. Deterministic, auditable trust & risk scoring
Unlike matching, seller trust and category risk are **rule evaluations**, so they're computed deterministically from database-defined thresholds — not by an LLM. Each trust badge traces to a specific threshold and weight, so the UI can show *which* checks a seller passed rather than an opaque score. This "right tool for each job" split — LLM for semantic judgment, rules for auditable scoring — is a core design principle of the system.
### 3. A two-layer cache that solves both speed and stability
Redis (Upstash) holds two independent caches, deliberately shaped differently because they solve different problems:
**The listings cache** stores raw eBay results keyed by product ID, all-or-nothing, with a one-hour TTL. Popular parts recur across thousands of builds, so this skips the eBay round-trip on repeat searches:
- **~39× faster** per-part latency on cache hits (**~1.1 s → ~28 ms**).
- **~2.7× faster** full-build loads by parallelizing per-part fetches versus running them sequentially.
**The classification cache** stores each listing's match verdict keyed by product *and* eBay item ID, with a 30-day TTL. This one is a **partial-hit** cache: within a part's batch of listings, only the uncached ones are sent to the LLM, then their verdicts are cached and merged back in original order. It solves two problems at once:
- **Cost / rate limits:** a listing is only ever classified once, so repeat searches skip the LLM entirely and stop consuming the model's rate-limited throughput.
- **Stability:** a temperature-0 hosted LLM still has small run-to-run nondeterminism at the decision boundary, so borderline spec-equivalent listings could flip tier between identical runs. Caching the first verdict **freezes** it — a listing that's been classified once always returns the same tier. Verified by running a previously-unstable SSD four times and getting identical results every run.
Each cache is set at its own **natural freshness boundary** — listings change hourly (1-hour TTL), but a match verdict doesn't go stale (30-day TTL). The two caches have different shapes because eBay data is fetched and reused per-product, while classifications are computed per-batch but reused per-listing (batches reshuffle between searches), which forces the per-listing split-and-merge.
### 4. Diagnosing failures by root cause instead of guessing
Intermittent empty results were initially ambiguous — an empty card could mean a failed search, a rate-limited model, or a genuine non-match, all of which look identical in the UI. Rather than guess, I built a **diagnostic harness** that labels each outcome by cause (empty search vs. rate-limit vs. misclassification vs. success) and runs each part repeatedly. It revealed that exact-match categories classify perfectly and stably, while the real issue was run-to-run *classification instability* on borderline spec-equivalent listings — not a query or prompt problem. This directly motivated the classification cache (highlight #3), and prevented two misdirected fixes.
### 5. Clean architecture decisions
- **Adapter pattern** isolates all eBay-specific logic behind the app's own `UsedListing` type, so the rest of the system is marketplace-agnostic.
- **Policies as data**, not code: match policies, trust thresholds, and risk factors are seeded database rows, so tuning strictness is a data change, not a redeploy.
- **Typed end-to-end:** every API object is a Pydantic model mirrored one-to-one by a TypeScript interface, so a backend shape change surfaces as a frontend type error.