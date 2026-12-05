# The Malabar Brew

The website and ordering system for The Malabar Brew, a small southern filter coffee café.

It does three jobs in one app:

- a one-page website for the café (`/`)
- a QR menu for each table, where guests order from their own phone (`/table01` to `/table04`)
- a password-protected manager screen for orders, billing, payments and sales (`/manager`)

We built it for one café, not as a platform for many. There is no sign-up, no subscriptions and no multi-restaurant setup. If you want to reuse it for another café, copy the project and change the details.

## What it does

**For guests**
- Scan the QR on your table, type your name, and the menu opens. No app to install.
- Add dishes to a cart and order as many times as you like during the visit. Everything lands on one bill.
- Say or type a dish name ("two cappuccino") and the menu finds it. There is also a small chat helper.
- See the status of each order (waiting, preparing, ready).

**For the manager**
- New orders show up on the dashboard within a few seconds. Mark them preparing, ready, served, or reject them.
- One combined bill per table: pick a discount, add GST if needed, then print it (58mm, 80mm or A4) or save it as a PDF. Print as a customer copy or a restaurant copy, and reprint any time without creating a second invoice.
- Record payment as cash or UPI. Or take the money without making a bill at all. Either way the table clears and the next guest starts with an empty cart.
- Edit the menu: names, prices, veg or non-veg, available or sold out, and photos.
- Sales reports for today, a week, a month or any dates you pick, with cash against UPI, top and least sold items, and a CSV export that opens in Excel.
- Print the table QR codes straight from the panel.

## How it's built

- Next.js 15 (App Router) with TypeScript and Tailwind CSS
- Firebase Cloud Firestore for the data, used only from the server (Firebase Admin SDK)
- Hosting on Vercel or Firebase App Hosting
- Optional: an Anthropic API key for a smarter menu chat. Without it, the helper just matches dish names.

Every page is rendered by the server, so a refresh keeps you on the same address. Unknown addresses show a custom 404 page.

## Getting it running

You need Node.js 20 or newer and a Firebase project.

**1. Set up Firebase**
1. In the Firebase console, open your project and go to Build > Firestore Database > Create database. Pick production mode and a region close to you (Mumbai, `asia-south1`, for India).
2. Go to Project settings > Service accounts > Generate new private key. Save the file as `service-account.json` in this folder. Keep it private. It is already in `.gitignore`.
3. Lock the database so browsers can't read it directly (the app talks to it from the server): `npx firebase-tools deploy --only firestore:rules`

**2. Run it on your computer**
```
npm install
cp .env.example .env.local
npm run dev
```
Fill in `.env.local` (see the table below), then open:
- http://localhost:3000
- http://localhost:3000/table01
- http://localhost:3000/manager

The first visit creates the four tables, the settings and a demo menu in Firestore for you.

## Environment variables

| Name | What it is |
|---|---|
| `FIREBASE_PROJECT_ID` | Your Firebase project id |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to `service-account.json` (local use) |
| `FIREBASE_SERVICE_ACCOUNT` | The whole JSON key on one line (use this on Vercel instead of the file) |
| `MANAGER_PASSWORD` | What you type to log in at `/manager` |
| `SESSION_SECRET` | A long random string (32+ characters). Make one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `GOOGLE_PLACE_ID`, `GOOGLE_PLACES_API_KEY` | Optional. Pulls your rating, reviews, address, hours, phone and map link from Google |
| `NEXT_PUBLIC_SITE_URL` | Optional. Your public address, used in QR codes |
| `ANTHROPIC_API_KEY` | Optional. Smarter menu chat |

Changing `SESSION_SECRET` logs the manager out and changes every table's QR code, so reprint after that.

## Putting it online

**Vercel (works on the free Firebase plan)**
1. Push the project to GitHub and import it in Vercel.
2. Add the environment variables above. Use `FIREBASE_SERVICE_ACCOUNT` for the key.
3. Deploy. You get a free `yourproject.vercel.app` address.
4. Environment variables only reach new deployments, so redeploy after you add or change one.

**Firebase App Hosting** also works. It needs the Blaze pay-as-you-go plan, and `apphosting.yaml` is already set up. Credentials are automatic there.

When you buy a domain, add it in your host's dashboard, put the address in Manager > Settings > "Website address for QR codes", then print the QR codes.

## Printing the table QR codes

In the manager, open QR codes. Each table gets its own code. Print one table or all of them, or download the PNG for a print shop. Do this after you've opened the page from your live address, otherwise the codes point at localhost and won't work for guests.

## Keeping misuse out

A QR code is just a link, so anyone can type `/table01` if they know it. These layers are here to make that useless:

1. **A secret in every QR.** The printed code opens `/table01?k=...`. The plain `/table01` link only shows the menu. Someone at Table 02 can't guess Table 01's secret.
2. **One phone per table.** The phone that scans first gets its own key and can keep ordering until you confirm payment. Then the key stops working and the next guest gets a new one. A friend's phone is turned away unless you tap "Let another phone join" on the Tables screen. Prefer a free-for-all? Switch to "Everyone at the table can order" in Settings.
3. **One table per phone.** A phone with an open table can't start another.
4. **Location check.** Stand inside the café with your phone, open Settings and tap "Set cafe location". Guests then need to be nearby (150 m by default) to start ordering.
5. **Staff approval.** Until the location is set, new orders wait for you to accept them. You can also make this always on.
6. **Reject and cancel.** Reject any order, or cancel a whole table. Cancelled orders never count as sales.
7. **Limits.** Up to 25 orders per table, ₹5,000 per order, and around 12 new sessions an hour from one network.

None of this can stop someone who photographs another table's QR. If that happens, press "Create new QR codes" in the manager and reprint. Keep an eye on the live orders screen.

## Making it yours

- **Phone, address, hours, map link:** `lib/site.ts`. Leave them empty to use what's on your Google listing.
- **Homepage photos:** drop the image in `public/photos/` and add a line to `GALLERY` in `lib/site.ts`.
- **Favourites and the scrolling menu strip:** `FAVOURITES` and `MARQUEE` in `lib/site.ts`.
- **Dish photos:** save a photo as `public/dishes/<category>.jpg` (also `.jpeg`, `.png` or `.webp`), for example `pizza.jpg`. Categories are `special-tea`, `regular-tea`, `coffee`, `cold-coffee`, `milkshakes`, `mocktails`, `sandwiches`, `burgers`, `pizza`, `maggi`, `fries`, `snacks` and `desserts`. For one dish only, tap its picture in Manager > Menu and upload.
- **Adding a table:** in Firestore, add a document to the `tables` collection with the id `table05` and fields `label` ("Table 05") and `sort` (5). `/table05` works straight away and gets a QR in the manager.
- **Menu and prices:** the starting menu is demo data. Change everything in Manager > Menu.

Use lowercase file names with no spaces. Vercel is case-sensitive.

## Google reviews and address

Turn on the Places API (New) in Google Cloud, create an API key and limit it to that API only (not to websites or IP addresses, since servers call it). Put the key and your Place ID in the environment variables. The page refreshes the data every hour. If something is off, the server log has one line starting with `[google]` saying exactly what Google replied.

## Folder guide

```
app/(site)/        the homepage
app/(menu)/[table] the guest menu
app/manager/       login and the manager screens
app/api/           server routes (orders, billing, reports, settings)
components/        shared pieces (menu, QR cards, invoice)
lib/               Firestore, protection rules, QR codes, site details
public/            logo, photos, dish pictures
```

## What's not here yet

- Quick POS for walk-in sales
- Audit log of who changed what
- Weekly and monthly sales charts (the reports page shows totals and daily breakdowns, and exports CSV)
- Instant updates. Screens refresh every four to five seconds instead.

## Status

This was tested end to end against a stand-in for Firestore, not against a live Firebase project. Before real customers use it, run a full test with your own Firebase project: scan a code, order, bill, pay, and check the report.
