/**
 * Firebase Firestore integration for Eggstra Delight
 * --------------------------------------------------
 * 1. Create a Firebase project at https://console.firebase.google.com/
 * 2. Enable Cloud Firestore (Production or Test mode)
 * 3. Register a Web App and paste your firebaseConfig values below.
 *
 * Until real credentials are pasted, the app gracefully runs in
 * "Local Browser Mode" using localStorage so every feature works immediately.
 */

export const FIREBASE_CONFIG = {
  apiKey: "REPLACE_WITH_YOUR_API_KEY",
  authDomain: "REPLACE_WITH_YOUR_PROJECT.firebaseapp.com",
  projectId: "REPLACE_WITH_YOUR_PROJECT_ID",
  storageBucket: "REPLACE_WITH_YOUR_PROJECT.appspot.com",
  messagingSenderId: "REPLACE_WITH_SENDER_ID",
  appId: "REPLACE_WITH_APP_ID"
};

const STORAGE_KEYS = {
  ORDERS: "eggstra_orders_v1",
  PRODUCTS: "eggstra_products_v1",
  INQUIRIES: "eggstra_inquiries_v1"
};

let db = null;
let firestoreFns = null;
let usingFirebase = false;

function isConfigured(cfg) {
  return (
    cfg &&
    cfg.apiKey &&
    !cfg.apiKey.startsWith("REPLACE_WITH") &&
    cfg.projectId &&
    !cfg.projectId.startsWith("REPLACE_WITH")
  );
}

export async function initDatabase() {
  if (!isConfigured(FIREBASE_CONFIG)) {
    usingFirebase = false;
    return { mode: "local", label: "Local Storage Mode (Add Firebase keys to go live)" };
  }

  try {
    const appMod = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js");
    const fsMod = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js");
    const app = appMod.initializeApp(FIREBASE_CONFIG);
    db = fsMod.getFirestore(app);
    firestoreFns = fsMod;
    usingFirebase = true;
    return { mode: "firebase", label: "Firebase Firestore Connected" };
  } catch (err) {
    console.warn("Firebase failed to initialize; falling back to localStorage:", err);
    usingFirebase = false;
    return { mode: "local", label: "Local Fallback Mode (Offline)" };
  }
}

export function isUsingFirebase() {
  return usingFirebase;
}

// ---------- LocalStorage Helpers ----------
function readLocal(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn("LocalStorage write error:", err);
  }
}

// ---------- Products CRUD ----------
export async function fetchProducts(defaultProducts) {
  if (usingFirebase && db && firestoreFns) {
    try {
      const snap = await firestoreFns.getDocs(firestoreFns.collection(db, "products"));
      if (!snap.empty) {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        return list;
      }
      // Seed defaults on first connect
      for (const p of defaultProducts) {
        await firestoreFns.setDoc(firestoreFns.doc(db, "products", p.id), p);
      }
      return defaultProducts;
    } catch (err) {
      console.warn("Firestore fetchProducts failed, using local:", err);
    }
  }
  const saved = readLocal(STORAGE_KEYS.PRODUCTS, null);
  if (saved && saved.length) return saved;
  writeLocal(STORAGE_KEYS.PRODUCTS, defaultProducts);
  return defaultProducts;
}

export async function saveProductUpdate(product) {
  if (usingFirebase && db && firestoreFns) {
    await firestoreFns.setDoc(firestoreFns.doc(db, "products", product.id), product, { merge: true });
    return;
  }
  const list = readLocal(STORAGE_KEYS.PRODUCTS, []);
  const idx = list.findIndex((p) => p.id === product.id);
  if (idx >= 0) list[idx] = product;
  else list.push(product);
  writeLocal(STORAGE_KEYS.PRODUCTS, list);
}

// ---------- Orders CRUD ----------
export async function createOrder(order) {
  if (usingFirebase && db && firestoreFns) {
    await firestoreFns.setDoc(firestoreFns.doc(db, "orders", order.orderId), order);
    return order;
  }
  const orders = readLocal(STORAGE_KEYS.ORDERS, []);
  orders.unshift(order);
  writeLocal(STORAGE_KEYS.ORDERS, orders);
  return order;
}

export async function fetchOrders() {
  if (usingFirebase && db && firestoreFns) {
    const q = firestoreFns.query(
      firestoreFns.collection(db, "orders"),
      firestoreFns.orderBy("createdAt", "desc")
    );
    const snap = await firestoreFns.getDocs(q);
    const list = [];
    snap.forEach((d) => list.push(d.data()));
    return list;
  }
  return readLocal(STORAGE_KEYS.ORDERS, []);
}

export async function updateOrderStatus(orderId, newStatus) {
  if (usingFirebase && db && firestoreFns) {
    await firestoreFns.updateDoc(firestoreFns.doc(db, "orders", orderId), {
      status: newStatus,
      updatedAt: new Date().toISOString()
    });
    return;
  }
  const orders = readLocal(STORAGE_KEYS.ORDERS, []);
  const target = orders.find((o) => o.orderId === orderId);
  if (target) {
    target.status = newStatus;
    target.updatedAt = new Date().toISOString();
    writeLocal(STORAGE_KEYS.ORDERS, orders);
  }
}

export async function findOrdersByQuery(queryText) {
  const clean = queryText.trim().toLowerCase();
  const orders = await fetchOrders();
  return orders.filter(
    (o) =>
      o.orderId.toLowerCase() === clean ||
      (o.customerPhone && o.customerPhone.replace(/\D/g, "").endsWith(clean.replace(/\D/g, "")) && clean.replace(/\D/g, "").length >= 10)
  );
}

// ---------- Wholesale Inquiries ----------
export async function createInquiry(inquiry) {
  if (usingFirebase && db && firestoreFns) {
    await firestoreFns.setDoc(firestoreFns.doc(db, "inquiries", inquiry.id), inquiry);
    return inquiry;
  }
  const list = readLocal(STORAGE_KEYS.INQUIRIES, []);
  list.unshift(inquiry);
  writeLocal(STORAGE_KEYS.INQUIRIES, list);
  return inquiry;
}

export async function fetchInquiries() {
  if (usingFirebase && db && firestoreFns) {
    const q = firestoreFns.query(
      firestoreFns.collection(db, "inquiries"),
      firestoreFns.orderBy("createdAt", "desc")
    );
    const snap = await firestoreFns.getDocs(q);
    const list = [];
    snap.forEach((d) => list.push(d.data()));
    return list;
  }
  return readLocal(STORAGE_KEYS.INQUIRIES, []);
}
