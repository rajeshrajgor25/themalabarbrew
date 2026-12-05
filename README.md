# The Malabar Brew

One Next.js app with **Firebase** (project `themalabarbrew-0`, Cloud Firestore). One domain, three experiences:

| Route | What it is |
|---|---|
| `/` | Static one-page cafe website (about, favourites, Google reviews, contact) |
| `/table01` to `/table04` | Customer QR menu and ordering, one session per table |
| `/manager` | Password-protected manager dashboard (login is shown at the same URL) |
| anything else | Custom 404 page |

Every route is server-rendered, so opening a URL directly or refreshing always stays on that route.

## 1. Set up Firebase (once)

1. Open the Firebase console, project **themalabarbrew-0**.
2. **Build > Firestore Database > Create database**. Choose production mode and a nearby region (for India: `asia-south1`, Mumbai).
3. **Project settings > Service accounts > Generate new private key**. Save the file as `service-account.json` in this folder. Never share it or put it on GitHub (it is already in `.gitignore`).
4. Lock the database so browsers cannot read it directly (the app uses the server key): `npx firebase-tools deploy --only firestore:rules`

## 2. Run on your computer

```
npm install
cp .env.example .env.local     # set MANAGER_PASSWORD and SESSION_SECRET
npm run dev
```
Open http://localhost:3000, http://localhost:3000/table01 and http://localhost:3000/manager.
The first visit automatically creates the 4 tables, settings and the demo menu in Firestore.

## 3. Put it online

**Option A: Firebase App Hosting** (same Firebase project; needs the Blaze pay-as-you-go plan, a small cafe stays inside the free usage)
1. Push this folder to a GitHub repository.
2. Firebase console > **App Hosting > Get started**, connect the repository and pick this folder.
3. Add the secrets: `firebase apphosting:secrets:set MANAGER_PASSWORD` and `firebase apphosting:secrets:set SESSION_SECRET` (names already listed in `apphosting.yaml`).
Credentials are automatic on Firebase, so you do not upload the service account key.

**Option B: Vercel** (works with the free Spark plan)
Import the repository and add environment variables: `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT` (paste the whole JSON key on one line), `MANAGER_PASSWORD`, `SESSION_SECRET`.

You get a free web address first (for example `...web.app` or `...vercel.app`). After you buy a domain, connect it in the hosting dashboard, optionally set `NEXT_PUBLIC_SITE_URL`, then print the QR codes from `/manager/qr`. Printed QR codes contain the full address, so print them after the final domain is connected.

## Homepage details
- **Address, opening hours, phone and map link** come from your Google listing automatically (see Google below). To override any of them, type it in `lib/site.ts`; whatever is typed there wins.
- **Favourites and the menu strip:** edit `FAVOURITES` and `MARQUEE` in `lib/site.ts`. Favourite photos come from `public/dishes/<category>.jpg` (or `.png`, `.webp`).
- **Gallery photos:** put a photo in `public/photos/` and add one line to `GALLERY` in `lib/site.ts`.

## Google (rating, reviews, address, hours, phone, map)
Set `GOOGLE_PLACE_ID` and `GOOGLE_PLACES_API_KEY` (Places API (New) enabled; key restricted to that API only, not to websites or IP addresses). The page refreshes this every hour. The server log prints one line starting with `[google]` that says exactly what happened, for example `OK: rating 4.9, 5 reviews (5 with text)` or Google's error message. Until it works, the homepage shows reviews pasted into `REVIEWS` in `lib/site.ts`, or a simple "see our reviews on Google" card.
On Vercel, add these as Environment Variables and then **Redeploy**. Changes to variables only apply to new deployments.

## Stopping people from ordering for the wrong table, or from outside the cafe
A QR code is only a link, so a typed link and a scanned link look the same. The app therefore puts a **secret code in each table's QR** (Manager > QR codes). Layers (Manager > Settings > Ordering protection):
1. **Secret code per table.** The QR opens `/table01?k=...`. Typing `/table01` only shows the menu with a "scan the QR code" notice. Someone at Table 02 cannot guess Table 01's code, so they cannot order there. If a QR is photographed or leaked, press "Create new QR codes", then reprint. Changing `SESSION_SECRET` also changes all codes.
2. **One phone per table, with a device key.** The phone that scans first starts the table session and receives its own secret key, which is stored on that phone. Only that phone can order (as many times as it likes) until you confirm payment; then the key stops working and the next customer's scan creates a new session with a new key. A friend's phone at the same table is refused unless you tap "Let another phone join" on the dashboard Tables screen (it lets one more phone in within 10 minutes), or you choose "Everyone at the table can order" in Settings. The same phone scanning again gets back in automatically.
3. **One table per phone.** A phone with an open order at Table 02 cannot start a session at Table 01.
4. **Location check.** Stand inside the cafe, open Settings on your phone, tap "Set cafe location". Guests must then allow location and be within the allowed distance (default 150 m).
5. **Staff approval.** Until the location check is set up, every new order waits as "Needs approval" until you tap Accept.
6. **Reject and cancel.** Reject any waiting order, cancel an order, or cancel a whole session from the bill page. Cancelled orders never count in sales.
7. **Limits.** 25 orders per table, ₹5,000 per order, about 12 new sessions per hour from one network.
Remaining gap: someone who photographs another table's QR (or a guest who shares their own table's full link with a friend) can still order, so keep an eye on the live orders screen.

## Real photos for menu items
Each menu item shows, in this order: the photo you upload in **Manager > Menu** (tap the picture), then `public/dishes/<category>.jpg`, then the illustrated `<category>.svg`. For example, drop `pizza.jpg` or `special-tea.jpg` into `public/dishes/` and every item in that category uses it, and you can delete the matching `.svg`. Category names: special-tea, regular-tea, coffee, cold-coffee, milkshakes, mocktails, sandwiches, burgers, pizza, maggi, fries, snacks, desserts.

## Adding a table
In Firestore, add a document in the `tables` collection with id `table05` and fields `label` (`Table 05`) and `sort` (5). `/table05` works immediately and gets its own QR on `/manager/qr`.

## Daily use
- Customers scan, enter their name, order as many times as they like (voice order and AI chat included).
- Manager: **Live orders** (mark preparing, ready, served) and **Tables** (open a table to bill it).
- Billing: Generate invoice (once) > Print (58mm, 80mm, A4; customer or restaurant copy; reprint any time) > Confirm Cash/UPI payment, which closes the session and frees the table. "Payment without bill" records money without an invoice.
- Reports count confirmed payments only. Item analytics use the items copied into each payment, so nothing is counted twice.

## Dish photos
`public/dishes/*.svg` are illustrated placeholders per category. In **Manager > Menu**, tap an item's picture to upload a real photo. Photos are shrunk and stored in Firestore, so no paid Storage bucket is needed.

## Known limits
Live updates use 4 to 5 second polling. Reports export CSV (opens in Excel) and PDF via the print dialog. Quick POS and audit logs are not built yet.
"# themalabarbrew" 
