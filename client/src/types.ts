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

