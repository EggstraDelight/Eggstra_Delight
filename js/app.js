import { STORE_CONFIG, DELIVERY_ZONES, DEFAULT_PRODUCTS } from "./products.js";
import {
  initDatabase,
  fetchProducts,
  saveProductUpdate,
  createOrder,
  fetchOrders,
  updateOrderStatus,
  findOrdersByQuery,
  createInquiry,
  fetchInquiries
} from "./firebase-config.js";

// ---------- App State ----------
const state = {
  products: [],
  cart: loadCart(),
  activeCategory: "all",
  orders: [],
  inquiries: [],
  adminUnlocked: false
};

const ORDER_STEPS = ["Placed", "Confirmed", "Packed Fresh", "Out for Delivery", "Delivered"];

// ---------- Helpers ----------
function loadCart() {
  try {
    return JSON.parse(localStorage.getItem("eggstra_cart_v1") || "{}");
  } catch {
    return {};
  }
}

function saveCart() {
  localStorage.setItem("eggstra_cart_v1", JSON.stringify(state.cart));
}

function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(message) {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

function generateOrderId() {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `ED-${year}-${rand}`;
}

function getCartDetails() {
  const items = [];
  let subtotal = 0;
  let totalQty = 0;

  for (const [productId, qty] of Object.entries(state.cart)) {
    if (qty <= 0) continue;
    const prod = state.products.find((p) => p.id === productId);
    if (!prod || !prod.inStock) continue;
    const lineTotal = prod.price * qty;
    subtotal += lineTotal;
    totalQty += qty;
    items.push({
      productId: prod.id,
      name: prod.name,
      packSize: prod.packSize,
      price: prod.price,
      qty,
      lineTotal
    });
  }

  const deliveryFee =
    subtotal === 0 ? 0 : subtotal >= STORE_CONFIG.freeDeliveryThreshold ? 0 : STORE_CONFIG.deliveryFee;
  const total = subtotal + deliveryFee;
  return { items, subtotal, deliveryFee, total, totalQty };
}

function buildEggCardSvg(eggCount) {
  const count = Math.min(eggCount <= 6 ? 3 : eggCount <= 12 ? 4 : 5, 5);
  const positions = [
    { cx: 52, cy: 52, rot: -10, fill: "#EED3B3" },
    { cx: 90, cy: 48, rot: -3, fill: "#F7E5CE" },
    { cx: 128, cy: 52, rot: 8, fill: "#E5C39B" },
    { cx: 71, cy: 62, rot: -5, fill: "#F4DEC2" },
    { cx: 109, cy: 62, rot: 5, fill: "#EBCAA2" }
  ].slice(0, count);

  const eggsMarkup = positions
    .map(
      (e) =>
        `<ellipse cx="${e.cx}" cy="${e.cy}" rx="20" ry="26" transform="rotate(${e.rot} ${e.cx} ${e.cy})" fill="${e.fill}" stroke="#C9A276" stroke-width="2" />`
    )
    .join("");

  return `
    <svg width="180" height="104" viewBox="0 0 180 104" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="90" cy="86" rx="68" ry="12" fill="#1F4030" fill-opacity="0.10" />
      ${eggsMarkup}
    </svg>
  `;
}

// ---------- Rendering: Products ----------
function renderProducts() {
  const grid = document.getElementById("productGrid");
  const filtered =
    state.activeCategory === "all"
      ? state.products
      : state.products.filter((p) => p.category === state.activeCategory);

  if (!filtered.length) {
    grid.innerHTML = `<p class="muted-note">No packs available in this category right now.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((product) => {
      const qty = state.cart[product.id] || 0;
      const badgeText = !product.inStock ? "Out of Stock" : product.badge;
      const badgeClass = !product.inStock ? "soldout" : product.badgeType || "";

      const actionHtml = !product.inStock
        ? `<button type="button" class="btn btn-outline btn-block" disabled>Currently Sold Out</button>`
        : qty > 0
        ? `<div class="qty-control">
            <button type="button" data-action="dec" data-id="${product.id}" aria-label="Decrease quantity">−</button>
            <span>${qty} in basket</span>
            <button type="button" data-action="inc" data-id="${product.id}" aria-label="Increase quantity">+</button>
          </div>`
        : `<button type="button" class="btn btn-primary btn-block" data-action="add" data-id="${product.id}">
            Add to Basket
          </button>`;

      return `
        <article class="product-card ${!product.inStock ? "out-of-stock" : ""}">
          <div class="product-media">
            ${badgeText ? `<span class="product-badge ${badgeClass}">${escapeHtml(badgeText)}</span>` : ""}
            ${buildEggCardSvg(product.eggCount)}
          </div>
          <div class="product-body">
            <span class="product-pack">${escapeHtml(product.packSize)}</span>
            <h3 class="product-title">${escapeHtml(product.name)}</h3>
            <p class="product-desc">${escapeHtml(product.description)}</p>
            <div class="product-price-row">
              <div>
                <span class="price-current">${formatINR(product.price)}</span>
                ${product.mrp > product.price ? `<span class="price-mrp">${formatINR(product.mrp)}</span>` : ""}
              </div>
              <span class="price-unit">${escapeHtml(product.unitNote)}</span>
            </div>
            ${actionHtml}
          </div>
        </article>
      `;
    })
    .join("");
}

// ---------- Rendering: Cart ----------
function renderCart() {
  const { items, subtotal, deliveryFee, total, totalQty } = getCartDetails();

  document.getElementById("cartCount").textContent = String(totalQty);
  document.getElementById("cartSubtotal").textContent = formatINR(subtotal);
  document.getElementById("cartDeliveryFee").textContent = deliveryFee === 0 && subtotal > 0 ? "FREE" : formatINR(deliveryFee);
  document.getElementById("cartTotal").textContent = formatINR(total);
  document.getElementById("proceedCheckoutBtn").disabled = items.length === 0;

  const banner = document.getElementById("freeDeliveryBanner");
  if (subtotal >= STORE_CONFIG.freeDeliveryThreshold) {
    banner.textContent = "Awesome! You unlocked FREE hyperlocal delivery.";
    banner.classList.add("unlocked");
  } else {
    const remaining = STORE_CONFIG.freeDeliveryThreshold - subtotal;
    banner.textContent = `Add ${formatINR(remaining)} more to unlock FREE local delivery!`;
    banner.classList.remove("unlocked");
  }

  const container = document.getElementById("cartItemsContainer");
  if (!items.length) {
    container.innerHTML = `
      <div class="cart-empty">
        <p>Your egg basket is empty.</p>
        <p class="muted-note">Pick a fresh country egg pack to get started.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = items
    .map(
      (item) => `
      <div class="cart-item">
        <div>
          <div class="cart-item-title">${escapeHtml(item.name)}</div>
          <div class="cart-item-meta">${escapeHtml(item.packSize)} • ${formatINR(item.price)} each</div>
        </div>
        <div class="cart-qty-mini">
          <button type="button" data-cart-action="dec" data-id="${item.productId}" aria-label="Decrease">−</button>
          <strong>${item.qty}</strong>
          <button type="button" data-cart-action="inc" data-id="${item.productId}" aria-label="Increase">+</button>
        </div>
      </div>
    `
    )
    .join("");
}

function updateCartItem(productId, delta) {
  const current = state.cart[productId] || 0;
  const next = Math.max(0, current + delta);
  if (next === 0) delete state.cart[productId];
  else state.cart[productId] = next;
  saveCart();
  renderProducts();
  renderCart();
}

// ---------- Drawer & Modals ----------
function openCartDrawer() {
  document.getElementById("cartBackdrop").classList.add("open");
  document.getElementById("cartDrawer").classList.add("open");
  document.getElementById("cartDrawer").setAttribute("aria-hidden", "false");
}

function closeCartDrawer() {
  document.getElementById("cartBackdrop").classList.remove("open");
  document.getElementById("cartDrawer").classList.remove("open");
  document.getElementById("cartDrawer").setAttribute("aria-hidden", "true");
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
  }
}

// ---------- PIN Code Checker ----------
function handlePincodeCheck(e) {
  e.preventDefault();
  const raw = document.getElementById("pincodeInput").value.trim();
  const resultEl = document.getElementById("pincodeResult");

  if (!/^\d{6}$/.test(raw)) {
    resultEl.className = "pincode-result err";
    resultEl.textContent = "Please enter a valid 6-digit PIN code.";
    return;
  }

  const zone = DELIVERY_ZONES[raw];
  if (zone) {
    resultEl.className = "pincode-result ok";
    resultEl.textContent = `Delivering to ${zone.area} (${raw}) — ${zone.eta}.`;
    const checkoutPin = document.getElementById("custPincode");
    if (checkoutPin && !checkoutPin.value) checkoutPin.value = raw;
  } else if (raw.startsWith("638") || raw.startsWith("641")) {
    resultEl.className = "pincode-result warn";
    resultEl.textContent = `PIN ${raw} is in our extended Erode / Coimbatore belt. Place your order and we'll confirm your slot!`;
  } else {
    resultEl.className = "pincode-result warn";
    resultEl.textContent = `Currently delivering fresh eggs in Modakurichi, Erode & Coimbatore PIN codes. Use Wholesale for nearby bulk routes.`;
  }
}

// ---------- Checkout Flow ----------
function openCheckoutModal() {
  const { items, subtotal, deliveryFee, total } = getCartDetails();
  if (!items.length) return;

  const summaryHtml = `
    <strong>Order Summary</strong>
    <ul style="margin:8px 0; padding-left:18px;">
      ${items.map((i) => `<li>${escapeHtml(i.name)} (${escapeHtml(i.packSize)}) × ${i.qty} — <strong>${formatINR(i.lineTotal)}</strong></li>`).join("")}
    </ul>
    <div style="display:flex; justify-content:space-between; border-top:1px solid #E5DEC9; padding-top:8px;">
      <span>Delivery: ${deliveryFee === 0 ? "FREE" : formatINR(deliveryFee)}</span>
      <strong>Grand Total: ${formatINR(total)}</strong>
    </div>
  `;
  document.getElementById("checkoutOrderSummary").innerHTML = summaryHtml;
  closeCartDrawer();
  openModal("checkoutModal");
}

function buildReceiptText(order) {
  const lines = [
    `EGGSTRA DELIGHT — ORDER RECEIPT`,
    `FSSAI Reg. No: ${STORE_CONFIG.fssaiNumber}`,
    `----------------------------------------`,
    `Order ID: ${order.orderId}`,
    `Date: ${new Date(order.createdAt).toLocaleString("en-IN")}`,
    `Status: ${order.status}`,
    ``,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Address: ${order.address} (PIN: ${order.pincode})`,
    `Delivery Slot: ${order.deliverySlot}`,
    `Payment: ${order.paymentMethod}`,
    ``,
    `Items:`,
    ...order.items.map((i) => `- ${i.name} (${i.packSize}) x ${i.qty} = Rs.${i.lineTotal}`),
    `----------------------------------------`,
    `Subtotal: Rs.${order.subtotal}`,
    `Delivery: ${order.deliveryFee === 0 ? "FREE" : "Rs." + order.deliveryFee}`,
    `TOTAL: Rs.${order.total}`,
    `----------------------------------------`,
    `Farm Address: ${STORE_CONFIG.address}`,
    `Email: ${STORE_CONFIG.email}`
  ];
  return lines.join("\n");
}

async function handleCheckoutSubmit(e) {
  e.preventDefault();
  const { items, subtotal, deliveryFee, total } = getCartDetails();
  if (!items.length) return;

  const submitBtn = document.getElementById("placeOrderSubmitBtn");
  submitBtn.disabled = true;
  submitBtn.textContent = "Placing Order...";

  const order = {
    orderId: generateOrderId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "Placed",
    customerName: document.getElementById("custName").value.trim(),
    customerPhone: document.getElementById("custPhone").value.trim(),
    customerEmail: document.getElementById("custEmail").value.trim(),
    pincode: document.getElementById("custPincode").value.trim(),
    address: document.getElementById("custAddress").value.trim(),
    deliverySlot: document.getElementById("deliverySlot").value,
    paymentMethod: document.getElementById("paymentMethod").value,
    notes: document.getElementById("orderNotes").value.trim(),
    items,
    subtotal,
    deliveryFee,
    total
  };

  try {
    await createOrder(order);
    state.cart = {};
    saveCart();
    renderProducts();
    renderCart();
    document.getElementById("checkoutForm").reset();
    closeModal("checkoutModal");
    showOrderSuccessModal(order);
    showToast(`Order ${order.orderId} placed successfully!`);
  } catch (err) {
    console.error(err);
    showToast("Could not place order. Please try again.");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Place Order Now";
  }
}

function showOrderSuccessModal(order) {
  const receiptText = buildReceiptText(order);
  const waMessage = encodeURIComponent(receiptText);
  const mailSubject = encodeURIComponent(`New Order ${order.orderId} — Eggstra Delight`);
  const mailBody = encodeURIComponent(receiptText);

  const body = document.getElementById("orderSuccessBody");
  body.innerHTML = `
    <p>Thank you, <strong>${escapeHtml(order.customerName)}</strong>! Your farm-fresh egg order has been recorded.</p>
    <div class="receipt-box">
      <div><strong>Order ID:</strong> <code>${escapeHtml(order.orderId)}</code></div>
      <div><strong>Delivery Slot:</strong> ${escapeHtml(order.deliverySlot)}</div>
      <div><strong>PIN Code:</strong> ${escapeHtml(order.pincode)}</div>
      <div><strong>Total Payable:</strong> <strong>${formatINR(order.total)}</strong> (${escapeHtml(order.paymentMethod)})</div>
    </div>
    <p class="muted-note">Save your Order ID to track live dispatch status anytime on this page.</p>
    <div class="receipt-actions">
      <button type="button" class="btn btn-primary btn-sm" id="downloadReceiptBtn">Download Receipt (.txt)</button>
      <a class="btn btn-amber btn-sm" target="_blank" rel="noopener" href="https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${waMessage}">Confirm on WhatsApp</a>
      <a class="btn btn-outline btn-sm" href="mailto:${STORE_CONFIG.email}?subject=${mailSubject}&body=${mailBody}">Email Order Copy</a>
    </div>
  `;

  document.getElementById("downloadReceiptBtn").addEventListener("click", () => {
    const blob = new Blob([receiptText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${order.orderId}-receipt.txt`;
    a.click();
    URL.revokeObjectURL(url);
  });

  openModal("orderSuccessModal");
}

// ---------- Order Tracking ----------
async function handleTrackSubmit(e) {
  e.preventDefault();
  const query = document.getElementById("trackInput").value.trim();
  const resultEl = document.getElementById("trackResult");
  if (!query) return;

  resultEl.innerHTML = `<p style="color:#FEF3C7;">Searching orders...</p>`;
  const matches = await findOrdersByQuery(query);

  if (!matches.length) {
    resultEl.innerHTML = `
      <div class="track-card">
        <strong>No matching order found.</strong>
        <p class="muted-note" style="margin-top:4px;">Double-check your Order ID (e.g. ED-2026-1001) or 10-digit mobile number.</p>
      </div>
    `;
    return;
  }

  resultEl.innerHTML = matches
    .map((order) => {
      const currentIdx = ORDER_STEPS.indexOf(order.status);
      const timeline =
        order.status === "Cancelled"
          ? `<div class="error-text">This order was cancelled.</div>`
          : `<div class="track-timeline">
              ${ORDER_STEPS.map(
                (step, idx) => `<div class="track-step ${idx <= currentIdx ? "done" : ""}">${step}</div>`
              ).join("")}
            </div>`;

      return `
        <div class="track-card">
          <div class="track-card-head">
            <strong>${escapeHtml(order.orderId)}</strong>
            <span class="status-pill ${escapeHtml(order.status)}">${escapeHtml(order.status)}</span>
          </div>
          <div style="font-size:0.86rem; color:#5A645F;">
            ${escapeHtml(order.customerName)} • ${escapeHtml(order.deliverySlot)} • <strong>${formatINR(order.total)}</strong>
          </div>
          ${timeline}
        </div>
      `;
    })
    .join("");
}

// ---------- Wholesale Inquiry ----------
async function handleWholesaleSubmit(e) {
  e.preventDefault();
  const inquiry = {
    id: `WS-${Date.now()}`,
    createdAt: new Date().toISOString(),
    business: document.getElementById("wsBusiness").value.trim(),
    contact: document.getElementById("wsContact").value.trim(),
    phone: document.getElementById("wsPhone").value.trim(),
    volume: document.getElementById("wsVolume").value,
    location: document.getElementById("wsLocation").value.trim(),
    message: document.getElementById("wsMessage").value.trim()
  };

  await createInquiry(inquiry);
  document.getElementById("wholesaleForm").reset();
  document.getElementById("wholesaleFeedback").textContent =
    "Thank you! Your wholesale inquiry has been saved. We will contact you shortly with farm-direct bulk pricing.";
  showToast("Wholesale inquiry submitted!");
}

// ---------- Admin Portal ----------
async function refreshAdminData() {
  state.orders = await fetchOrders();
  state.inquiries = await fetchInquiries();
  renderAdminKpis();
  renderAdminOrders();
  renderAdminInventory();
  renderAdminInquiries();
}

function renderAdminKpis() {
  const validOrders = state.orders.filter((o) => o.status !== "Cancelled");
  const revenue = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const pending = state.orders.filter((o) => !["Delivered", "Cancelled"].includes(o.status)).length;

  document.getElementById("adminKpis").innerHTML = `
    <div class="kpi-card"><span>Total Orders</span><strong>${state.orders.length}</strong></div>
    <div class="kpi-card"><span>Active Revenue</span><strong>${formatINR(revenue)}</strong></div>
    <div class="kpi-card"><span>Pending Dispatch</span><strong>${pending}</strong></div>
    <div class="kpi-card"><span>Wholesale Leads</span><strong>${state.inquiries.length}</strong></div>
  `;
}

function renderAdminOrders() {
  const search = document.getElementById("adminOrderSearch").value.trim().toLowerCase();
  const statusFilter = document.getElementById("adminStatusFilter").value;
  const tbody = document.getElementById("adminOrdersTableBody");

  const filtered = state.orders.filter((o) => {
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    const hay = `${o.orderId} ${o.customerName} ${o.customerPhone} ${o.pincode}`.toLowerCase();
    return matchStatus && (!search || hay.includes(search));
  });

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:24px; color:#5A645F;">No orders found yet.</td></tr>`;
    return;
  }

  const statuses = ["Placed", "Confirmed", "Packed Fresh", "Out for Delivery", "Delivered", "Cancelled"];

  tbody.innerHTML = filtered
    .map(
      (o) => `
      <tr>
        <td><strong>${escapeHtml(o.orderId)}</strong><br /><small>${new Date(o.createdAt).toLocaleDateString("en-IN")}</small></td>
        <td><strong>${escapeHtml(o.customerName)}</strong><br />${escapeHtml(o.customerPhone)}<br /><small>${escapeHtml(o.address)}</small></td>
        <td>${o.items.map((i) => `${escapeHtml(i.packSize)} × ${i.qty}`).join("<br />")}</td>
        <td><strong>${formatINR(o.total)}</strong><br /><small>${escapeHtml(o.paymentMethod)}</small></td>
        <td>${escapeHtml(o.deliverySlot)}<br /><small>PIN: ${escapeHtml(o.pincode)}</small></td>
        <td>
          <select class="status-select" data-order-status="${escapeHtml(o.orderId)}">
            ${statuses.map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </td>
      </tr>
    `
    )
    .join("");
}

function renderAdminInventory() {
  const tbody = document.getElementById("adminInventoryTableBody");
  tbody.innerHTML = state.products
    .map(
      (p) => `
      <tr>
        <td><strong>${escapeHtml(p.name)}</strong></td>
        <td>${escapeHtml(p.packSize)}</td>
        <td>
          <input type="number" class="price-inline-input" min="1" value="${p.price}" data-price-id="${p.id}" />
        </td>
        <td>
          <span class="status-pill ${p.inStock ? "Delivered" : "Cancelled"}">${p.inStock ? "In Stock" : "Sold Out"}</span>
        </td>
        <td>
          <button type="button" class="btn btn-outline btn-sm" data-toggle-stock="${p.id}">
            ${p.inStock ? "Mark Sold Out" : "Mark In Stock"}
          </button>
          <button type="button" class="btn btn-primary btn-sm" data-save-price="${p.id}">
            Save Price
          </button>
        </td>
      </tr>
    `
    )
    .join("");
}

function renderAdminInquiries() {
  const tbody = document.getElementById("adminInquiriesTableBody");
  if (!state.inquiries.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:#5A645F;">No wholesale inquiries yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = state.inquiries
    .map(
      (inq) => `
      <tr>
        <td>${new Date(inq.createdAt).toLocaleDateString("en-IN")}</td>
        <td><strong>${escapeHtml(inq.business)}</strong></td>
        <td>${escapeHtml(inq.contact)}<br />${escapeHtml(inq.phone)}</td>
        <td>${escapeHtml(inq.volume)}</td>
        <td>${escapeHtml(inq.location)}<br /><small>${escapeHtml(inq.message || "-")}</small></td>
      </tr>
    `
    )
    .join("");
}

function exportOrdersCsv() {
  if (!state.orders.length) {
    showToast("No orders to export yet.");
    return;
  }
  const headers = ["Order ID", "Date", "Customer", "Phone", "PIN", "Address", "Slot", "Payment", "Items", "Total INR", "Status"];
  const rows = state.orders.map((o) => [
    o.orderId,
    new Date(o.createdAt).toLocaleString("en-IN"),
    o.customerName,
    o.customerPhone,
    o.pincode,
    o.address,
    o.deliverySlot,
    o.paymentMethod,
    o.items.map((i) => `${i.name} x${i.qty}`).join(" | "),
    o.total,
    o.status
  ]);

  const csv = [headers, ...rows]
    .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `eggstra-delight-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Orders CSV downloaded!");
}

// ---------- Event Bindings ----------
function bindEvents() {
  document.getElementById("currentYear").textContent = String(new Date().getFullYear());

  // Mobile Menu
  const mobileBtn = document.getElementById("mobileMenuBtn");
  const nav = document.getElementById("mainNav");
  mobileBtn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    mobileBtn.setAttribute("aria-expanded", String(isOpen));
  });
  nav.querySelectorAll("a").forEach((link) =>
    link.addEventListener("click", () => nav.classList.remove("open"))
  );

  // Category Tabs
  document.getElementById("categoryTabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-tab");
    if (!btn) return;
    document.querySelectorAll(".filter-tab").forEach((t) => t.classList.remove("active"));
    btn.classList.add("active");
    state.activeCategory = btn.dataset.category;
    renderProducts();
  });

  // Product Grid Actions
  document.getElementById("productGrid").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "add" || action === "inc") {
      updateCartItem(id, 1);
      if (action === "add") showToast("Added to your egg basket!");
    } else if (action === "dec") {
      updateCartItem(id, -1);
    }
  });

  // Cart Drawer
  document.getElementById("openCartBtn").addEventListener("click", openCartDrawer);
  document.getElementById("closeCartBtn").addEventListener("click", closeCartDrawer);
  document.getElementById("cartBackdrop").addEventListener("click", closeCartDrawer);
  document.getElementById("cartItemsContainer").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cart-action]");
    if (!btn) return;
    updateCartItem(btn.dataset.id, btn.dataset.cartAction === "inc" ? 1 : -1);
  });
  document.getElementById("proceedCheckoutBtn").addEventListener("click", openCheckoutModal);

  // Close Modals
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  // Forms
  document.getElementById("pincodeForm").addEventListener("submit", handlePincodeCheck);
  document.getElementById("checkoutForm").addEventListener("submit", handleCheckoutSubmit);
  document.getElementById("trackForm").addEventListener("submit", handleTrackSubmit);
  document.getElementById("wholesaleForm").addEventListener("submit", handleWholesaleSubmit);

  // Wholesale Open Triggers
  ["openWholesaleBtn", "heroWholesaleBtn", "footerWholesaleBtn"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("click", () => {
        document.getElementById("wholesaleFeedback").textContent = "";
        openModal("wholesaleModal");
      });
    }
  });

  // Admin Portal
  document.getElementById("openAdminBtn").addEventListener("click", async () => {
    openModal("adminModal");
    if (state.adminUnlocked) await refreshAdminData();
  });

  document.getElementById("adminLoginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const entered = document.getElementById("adminPasscodeInput").value;
    const errEl = document.getElementById("adminLoginError");
    if (entered === STORE_CONFIG.adminPasscode) {
      state.adminUnlocked = true;
      errEl.textContent = "";
      document.getElementById("adminPasscodeInput").value = "";
      document.getElementById("adminLoginView").classList.add("hidden");
      document.getElementById("adminDashboardView").classList.remove("hidden");
      await refreshAdminData();
    } else {
      errEl.textContent = "Incorrect passcode. Try again.";
    }
  });

  document.getElementById("adminLogoutBtn").addEventListener("click", () => {
    state.adminUnlocked = false;
    document.getElementById("adminDashboardView").classList.add("hidden");
    document.getElementById("adminLoginView").classList.remove("hidden");
  });

  document.querySelectorAll(".admin-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const target = tab.dataset.adminTab;
      document.getElementById("adminTabOrders").classList.toggle("hidden", target !== "orders");
      document.getElementById("adminTabInventory").classList.toggle("hidden", target !== "inventory");
      document.getElementById("adminTabInquiries").classList.toggle("hidden", target !== "inquiries");
    });
  });

  document.getElementById("adminOrderSearch").addEventListener("input", renderAdminOrders);
  document.getElementById("adminStatusFilter").addEventListener("change", renderAdminOrders);
  document.getElementById("exportCsvBtn").addEventListener("click", exportOrdersCsv);

  // Admin Order Status Change
  document.getElementById("adminOrdersTableBody").addEventListener("change", async (e) => {
    const sel = e.target.closest("[data-order-status]");
    if (!sel) return;
    const orderId = sel.dataset.orderStatus;
    const newStatus = sel.value;
    await updateOrderStatus(orderId, newStatus);
    const localOrder = state.orders.find((o) => o.orderId === orderId);
    if (localOrder) localOrder.status = newStatus;
    renderAdminKpis();
    showToast(`Order ${orderId} marked as "${newStatus}"`);
  });

  // Admin Inventory Updates
  document.getElementById("adminInventoryTableBody").addEventListener("click", async (e) => {
    const toggleBtn = e.target.closest("[data-toggle-stock]");
    const priceBtn = e.target.closest("[data-save-price]");

    if (toggleBtn) {
      const prod = state.products.find((p) => p.id === toggleBtn.dataset.toggleStock);
      if (!prod) return;
      prod.inStock = !prod.inStock;
      await saveProductUpdate(prod);
      renderProducts();
      renderCart();
      renderAdminInventory();
      showToast(`${prod.name} marked ${prod.inStock ? "In Stock" : "Sold Out"}`);
    }

    if (priceBtn) {
      const id = priceBtn.dataset.savePrice;
      const input = document.querySelector(`[data-price-id="${id}"]`);
      const prod = state.products.find((p) => p.id === id);
      const val = Number(input?.value);
      if (!prod || !val || val < 1) return;
      prod.price = val;
      if (prod.eggCount) {
        prod.unitNote = `₹${(val / prod.eggCount).toFixed(1).replace(/\.0$/, "")} / egg`;
      }
      await saveProductUpdate(prod);
      renderProducts();
      renderCart();
      renderAdminInventory();
      showToast(`Updated price for ${prod.name} to ${formatINR(val)}`);
    }
  });
}

// ---------- Boot ----------
async function boot() {
  bindEvents();
  const status = await initDatabase();
  const pill = document.getElementById("dbStatusPill");
  if (pill) pill.textContent = status.label;

  state.products = await fetchProducts(DEFAULT_PRODUCTS);
  renderProducts();
  renderCart();
}

boot();
