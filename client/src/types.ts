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

