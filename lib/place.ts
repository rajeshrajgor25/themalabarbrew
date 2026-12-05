import { cache } from "react";
import { REVIEWS } from "./site";

export type Review = { author: string; rating: number; text: string; when?: string };
export type Place = {
  live: boolean; rating?: number; count?: number; reviews: Review[];
  address?: string; hours?: string[]; phone?: string; lat?: number; lng?: number;
  mapsUrl: string; readUrl: string; writeUrl: string;
};

/**
 * One Google Places call gives the homepage its rating, reviews, address, opening hours, phone and map link.
 * Needs GOOGLE_PLACE_ID and GOOGLE_PLACES_API_KEY (Places API (New) enabled). Refreshes every hour.
 * If Google refuses, the exact reason is printed in the server log as "[google] ...".
 */
export const getPlace = cache(async (): Promise<Place> => {
  const id = process.env.GOOGLE_PLACE_ID, key = process.env.GOOGLE_PLACES_API_KEY;
  const mapsUrl = id ? `https://www.google.com/maps/place/?q=place_id:${id}` : "https://www.google.com/search?q=The+Malabar+Brew";
  const readUrl = id ? mapsUrl : "https://www.google.com/search?q=The+Malabar+Brew+reviews";
  const writeUrl = id ? `https://search.google.com/local/writereview?placeid=${id}` : readUrl;
  const base: Place = { live: false, reviews: REVIEWS, mapsUrl, readUrl, writeUrl };
  if (!id || !key) { console.warn(`[google] ${id ? "GOOGLE_PLACES_API_KEY" : "GOOGLE_PLACE_ID"} is missing, so address, hours and reviews cannot load. Add it to the environment variables and redeploy.`); return base; }
  try {
    const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "rating,userRatingCount,reviews,formattedAddress,regularOpeningHours,internationalPhoneNumber,googleMapsUri,location" },
      next: { revalidate: 3600 },
    });
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) { console.error(`[google] Places API said ${r.status} ${j?.error?.status || ""}: ${j?.error?.message || "no message"}`); return base; }
    const reviews: Review[] = (j.reviews || []).slice(0, 6).map((v: any) => ({
      author: v.authorAttribution?.displayName || "Google user", rating: v.rating || 5,
      text: v.text?.text || v.originalText?.text || "", when: v.relativePublishTimeDescription,
    }));
    console.log(`[google] OK: rating ${j.rating}, ${reviews.length} reviews (${reviews.filter((v) => v.text).length} with text), address ${j.formattedAddress ? "found" : "missing"}`);
    return {
      live: true, rating: j.rating, count: j.userRatingCount, reviews: reviews.length ? reviews : REVIEWS,
      address: j.formattedAddress, hours: j.regularOpeningHours?.weekdayDescriptions, phone: j.internationalPhoneNumber,
      lat: j.location?.latitude, lng: j.location?.longitude, mapsUrl: j.googleMapsUri || mapsUrl, readUrl, writeUrl,
    };
  } catch (e: any) {
    console.error("[google] Could not reach Google:", e?.message || e);
    return base;
  }
});
