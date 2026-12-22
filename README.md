# Eggstra Delight — E-Commerce Storefront & Admin Portal

A fast, zero-build, mobile-first e-commerce web app for **Eggstra Delight** (Free-Range Country Hen Eggs), engineered for **Cloudflare Pages** hosting, **Git** deployment, and **Firebase Firestore** database storage.

## Included Features
- **Storefront & Catalog:** Filterable egg packs (Daily Packs, Farm Trays, Subscriptions, Specialty Kadaknath) with quantity controls and FSSAI trust badge (`22425062000247`).
- **PIN Code Delivery Checker:** Instant local delivery verification for Modakurichi, Erode, and Coimbatore PIN codes.
- **Shopping Cart & Checkout:** Slide-over cart drawer with free delivery threshold (₹300), delivery slot selector, payment options, Order ID generation (`ED-2026-XXXX`), downloadable `.txt` receipt, WhatsApp confirmation button, and email copy link.
- **Live Order Tracking:** Customers can track status (`Placed → Confirmed → Packed Fresh → Out for Delivery → Delivered`) by Order ID or phone number.
- **Wholesale / B2B Inquiry Form:** Saves bulk inquiries directly to Firestore.
- **Owner Admin Portal:** Click **Admin** in the top bar (default passcode: `eggstra2026`) to view revenue KPIs, filter orders, update delivery statuses, toggle product stock, update prices live, and export orders as CSV.
- **Graceful Local Fallback:** Works immediately out of the box using browser `localStorage` until you paste your Firebase credentials.

---

## Project Structure
```text
eggstra-delight-website/
├── index.html             # Complete storefront, modals & admin UI
├── css/
│   └── styles.css         # Farm-to-table responsive stylesheet
├── js/
│   ├── products.js        # Store settings, WhatsApp number, PIN zones & catalog
│   ├── firebase-config.js # Firebase Firestore v10 SDK + localStorage fallback
│   └── app.js             # Cart, checkout, tracking & admin dashboard logic
├── firestore.rules        # Starter Firestore security rules
├── _headers               # Cloudflare Pages security & caching headers
├── .gitignore
└── README.md
```

---

## 1. Quick Local Preview
Because the app uses standard ES Modules (`type="module"`), run any simple local server in the project folder:

```bash
# Using Python 3
python3 -m http.server 8080

# OR using Node.js
npx serve .
```
Open `http://localhost:8080` in your browser.

---

## 2. Customize Your Store Settings
Open `js/products.js` and update:
- `whatsappNumber`: Replace `"919999999999"` with your business WhatsApp number (with `91` country code, no `+`).
- `adminPasscode`: Change `"eggstra2026"` to your preferred private passcode.
- `DELIVERY_ZONES` & `DEFAULT_PRODUCTS`: Add more PIN codes or adjust pack pricing.

---

## 3. Connect Firebase Firestore (Database)
1. Go to [Firebase Console](https://console.firebase.google.com/) and click **Add project** (e.g. `eggstra-delight`).
2. In the left menu, open **Build → Firestore Database → Create database** (choose `asia-south1 (Mumbai)` for lowest latency in Tamil Nadu).
3. Go to **Project Settings → General → Your apps → Web (`</>`)** and register your app.
4. Copy the `firebaseConfig` object into `js/firebase-config.js` replacing the `REPLACE_WITH_...` placeholders.
5. Paste `firestore.rules` into **Firestore Database → Rules** and publish.

> **Security Tip:** Once your store scales, upgrade the Admin Portal to use Firebase Authentication (Email/Password) and restrict `orders` / `products` write rules in `firestore.rules` to your authenticated admin UID.

---

## 4. Push to Git & Deploy on Cloudflare Pages

### Step A — Push Code to GitHub
```bash
cd eggstra-delight-website
git init
git add .
git commit -m "Initial launch: Eggstra Delight e-commerce storefront"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/eggstra-delight-website.git
git push -u origin main
```

### Step B — Connect to Cloudflare Pages
1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Select your `eggstra-delight-website` repository.
3. Configure build settings:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/` *(or `.`)*
4. Click **Save and Deploy**. Cloudflare gives you a free live HTTPS URL (`*.pages.dev`), and every future `git push` automatically deploys in seconds.
5. *(Optional)* Attach a custom domain (e.g. `eggstradelight.in`) under **Custom domains** in Cloudflare Pages.
