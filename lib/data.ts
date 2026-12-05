import { fs } from "./firebase";

export const iso = () => new Date().toISOString();
export const ID = /^[A-Za-z0-9_-]{1,60}$/;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const TABLES: [string, string][] = [["table01", "Table 01"], ["table02", "Table 02"], ["table03", "Table 03"], ["table04", "Table 04"]];
const CATS: [string, string][] = [["special-tea", "Special Tea"], ["regular-tea", "Regular Tea"], ["coffee", "Coffee"], ["cold-coffee", "Cold Coffee"], ["milkshakes", "Milkshakes"], ["mocktails", "Mocktails"], ["sandwiches", "Sandwiches"], ["burgers", "Burgers"], ["pizza", "Pizza"], ["maggi", "Maggi"], ["fries", "French Fries"], ["snacks", "Snacks"], ["desserts", "Desserts"]];
// category, name, description, demo price, veg
const ITEMS: [string, string, string, number, boolean][] = [
  ["special-tea", "Sulaimani Chai", "Black tea with lemon and spice", 40, true], ["special-tea", "Kesar Elaichi Chai", "Saffron and cardamom", 70, true], ["special-tea", "Tulsi Ginger Tea", "Light and soothing", 50, true],
  ["regular-tea", "Cutting Chai", "Classic half-glass chai", 20, true], ["regular-tea", "Lemon Tea", "Hot, fresh and tangy", 30, true],
  ["coffee", "Hot Coffee", "Rich and creamy", 50, true], ["coffee", "Cappuccino", "Espresso with frothed milk", 90, true],
  ["cold-coffee", "Classic Cold Coffee", "Blended with ice cream", 100, true], ["cold-coffee", "Hazelnut Cold Coffee", "Nutty and chilled", 130, true],
  ["milkshakes", "Chocolate Shake", "Thick and chocolatey", 120, true], ["milkshakes", "Oreo Shake", "Crushed cookies, creamy", 140, true],
  ["mocktails", "Virgin Mojito", "Mint, lime and soda", 110, true], ["mocktails", "Blue Lagoon", "Citrus cooler", 120, true],
  ["sandwiches", "Veg Grilled Sandwich", "Toasted with chutney", 80, true], ["sandwiches", "Paneer Tikka Sandwich", "Spiced paneer filling", 110, true], ["sandwiches", "Chicken Grilled Sandwich", "Grilled with mayo", 130, false],
  ["burgers", "Aloo Tikki Burger", "Crispy potato patty", 70, true], ["burgers", "Veg Cheese Burger", "Loaded with cheese", 100, true], ["burgers", "Chicken Burger", "Juicy fried patty", 130, false],
  ["pizza", "Margherita Pizza", "Classic cheese and basil", 150, true], ["pizza", "Farmhouse Pizza", "Onion, capsicum, corn", 220, true],
  ["maggi", "Plain Maggi", "Quick and comforting", 50, true], ["maggi", "Masala Cheese Maggi", "Spiced with cheese", 80, true],
  ["fries", "Salted Fries", "Crisp and golden", 70, true], ["fries", "Peri Peri Fries", "Tossed in peri peri", 90, true],
  ["snacks", "Pazham Pori", "Kerala banana fritters", 30, true], ["snacks", "Veg Spring Roll", "Crunchy with sauce", 80, true],
  ["desserts", "Chocolate Brownie", "Warm and fudgy", 90, true], ["desserts", "Unniyappam", "Jaggery rice fritters", 60, true],
];

let seeded = false;
/** First run: creates 4 tables, settings and the demo menu. Safe to repeat (fixed document ids). */
export async function ensureSeed() {
  if (seeded) return;
  const db = fs();
  if ((await db.collection("categories").limit(1).get()).empty) {
    const b = db.batch();
    b.set(db.collection("settings").doc("main"), { address: "", phone: "", upi_id: "", gst_percent: 5 }, { merge: true });
    TABLES.forEach(([slug, label], i) => b.set(db.collection("tables").doc(slug), { label, sort: i + 1 }));
    CATS.forEach(([slug, name], i) => b.set(db.collection("categories").doc(slug), { name, sort: i + 1 }));
    ITEMS.forEach(([categoryId, name, description, price, veg], i) =>
      b.set(db.collection("menuItems").doc(slugify(name)), { categoryId, name, description, price, veg, available: true, imageUrl: null, sort: i + 1 }));
    await b.commit();
  }
  seeded = true;
}

export const sortBy = <T extends { sort?: number }>(a: T[]) => a.sort((x, y) => (x.sort ?? 0) - (y.sort ?? 0));
export const money = (n: number) => Math.round(n * 100) / 100;
