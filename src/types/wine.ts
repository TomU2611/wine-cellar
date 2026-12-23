export type WineStyle =
  | "Red"
  | "White"
  | "Rosé"
  | "Sparkling"
  | "Orange"
  | "Dessert";

export interface Wine {
  id: string;
  user_id: string;
  winery: string;
  cuvee: string;
  vintage: number | null;
  style: WineStyle;
  region: string;
  country: string;
  grapes: string[];
  abv: number | null;
  price_paid_nis: number;
  retail_price_nis: number | null;
  vivino_rating: number | null;
  quantity: number;
  serving_temp_c: string;
  aeration_minutes: number;
  aroma: string[];
  palate: string[];
  background: string;
  personal_rating: number | null;
  personal_notes: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScanResult {
  winery: string;
  cuvee: string;
  vintage: number | null;
  style: WineStyle;
  region: string;
  country: string;
  grapes: string[];
  abv: number | null;
  price_paid_nis: number | null;
  retail_price_nis: number | null;
  vivino_rating: number | null;
  serving_temp_c: string;
  aeration_minutes: number;
  aroma: string[];
  palate: string[];
  background: string;
}

export interface SommelierPick {
  wine_id: string;
  rank: number;
  match_badge: string;
  reasoning: string;
  serving_cue: string;
}

export interface SommelierSkip {
  wine_id: string;
  wine_name: string;
  reason: string;
}

export interface SommelierResponse {
  headline: string;
  picks: SommelierPick[];
  skips: SommelierSkip[];
  fallback_advice?: string;
}