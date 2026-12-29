export interface Part {
    id: number;
    type: string;
    name: string;
    sku: string | null;
    product_url: string | null;
    new_price: number | null;
    merchant: string | null;
}

export interface BuildResponse {
    build_id: number;
    total_new_price: number;
    parts: Part[];
}

export interface UsedListing {
    title: string;
    price: number;
    condition: string;
    item_url: string;
    source: string;
    seller_feedback_percent: number | null;
    seller_sales_count: number | null;
    has_return_policy: boolean | null;
    seller_account_age_years: number | null;
}

export interface TrustBadge {
    signal: string;
    passed: boolean;
    threshold: number | boolean;
    actual: number | boolean
}

export interface TrustResult {
    score: number;
    badges: TrustBadge[]
}

export interface MatchResult {
    tier: string;
    reason: string;
}

export interface ScoredListing {
    listing: UsedListing;
    trust: TrustResult;
    match: MatchResult;
}

export interface RiskFactorOut {
    risk_description: string;
    seller_question: string | null;
}

export interface PartListingsResponse {
    listings: ScoredListing[];
    risk_factors: RiskFactorOut[];
}

export interface RevisedSelection {
    partId: number;
    source: "new" | "used";
    name: string;
    price: number | null;
    link: string | null;
    tier?: string;
    // Additional fields for used items to render like UsedCard
    condition?: string;
    trustBadges?: TrustBadge[];
    savings?: number | null;
    riskFactors?: RiskFactorOut[];
}



