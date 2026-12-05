// Edit these details for the public homepage.
export const SITE = {
  name: "The Malabar Brew",
  tagline: "Authentic southern filter coffee",
  motto: "Brewed with tradition, served with love.",
  instagram: "https://www.instagram.com/the.malabar.brew/",
  // Leave phone, address, hours and mapsUrl empty to use what is on your Google listing (needs the Places API keys).
  // Or type them here; anything typed here wins.
  phone: "",     // e.g. "+91 98765 43210"
  address: "",   // e.g. "Shop 4, Main Road, City 400000"
  hours: "",     // e.g. "Every day, 8 am to 11 pm"
  mapsUrl: "",   // e.g. the "Share" link from Google Maps
};

export function contact(phone: string) {
  let d = phone.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  const ok = d.length >= 10 && !/x/i.test(phone);
  const full = d.length === 10 ? "91" + d : d;
  return { ok, display: phone, tel: ok ? `tel:+${full}` : "#visit", wa: ok ? `https://wa.me/${full}` : "#visit" };
}

// Strip under the hero. Edit freely.
export const MARQUEE = ["Special Tea", "Filter Coffee", "Cold Coffee", "Milkshakes", "Mocktails", "Sandwiches", "Burgers", "Pizza", "Maggi", "French Fries", "Snacks", "Desserts"];

// Favourites section. Photos come from public/dishes/<cat>.jpg (or .png / .webp). Add src to use any other photo.
export const FAVOURITES: { name: string; note: string; cat: string; src?: string }[] = [
  { name: "Sulaimani Chai", note: "Black tea with lemon and spice", cat: "special-tea", src: "/photos/Sulaimani Chai.jpg" },
  { name: "Cappuccino", note: "Espresso with frothed milk", cat: "coffee", src: "/photos/coffee.jpg" },
  { name: "Hazelnut Cold Coffee", note: "Nutty and chilled", cat: "cold-coffee", src: "/photos/cold-coffee.png" },
  { name: "Farmhouse Pizza", note: "Onion, capsicum, corn", cat: "pizza", src: "/photos/pizza.png" },
  { name: "TMB Special Drink", note: "TMB Special Lemon Drink", cat: "mocktails", src: "/photos/new-drink.jpg" },
  { name: "Chocolate Brownie", note: "Warm and fudgy", cat: "desserts", src: "/photos/desserts.png" },
];

// Photos of the cafe. Put a photo in /public/photos and add a line here.
export const GALLERY = [
  { src: "/photos/iced-coffee.jpg", title: "Iced coffee", note: "Cold, creamy and over ice" },
  { src: "/photos/new-drink.jpg", title: "New on the menu", note: "Our latest cooler" },
  { src: "/photos/storefront.jpg", title: "Come on in", note: "Look for the TMB sign" },
];

// Optional: paste real Google reviews here (copy them from your Google listing). Used only when the live feed has none.
export const REVIEWS: { author: string; rating: number; text: string; when?: string }[] = [];
