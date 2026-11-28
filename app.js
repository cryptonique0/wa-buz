const PRODUCT_STORAGE_KEY = "second-hour-products-v1";
const CART_STORAGE_KEY = "second-hour-cart-v1";
const ORDER_STORAGE_KEY = "second-hour-orders-v1";
const REVIEW_STORAGE_KEY = "second-hour-reviews-v1";
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=800&q=80";
const INITIAL_PRODUCTS = [
  {
    id: "field-automatic",
    name: "The Field Automatic",
    category: "Automatic",
    condition: "Excellent condition",
    price: 485,
    description: "A dependable everyday automatic with a brushed steel case and a quietly confident dial.",
    image: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "classic-dress",
    name: "The Classic Dress",
    category: "Dress",
    condition: "Very good condition",
    price: 360,
    description: "Slim, understated, and just as at home at dinner as it is on a Monday morning.",
    image: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "divers-edition",
    name: "The Diver's Edition",
    category: "Sport",
    condition: "Excellent condition",
    price: 620,
    description: "A purpose-built sport watch with a bold bezel and a story already underway.",
    image: "https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=800&q=80",
  },
  {
    id: "golden-hour",
    name: "The Golden Hour",
    category: "Dress",
    condition: "Light signs of wear",
    price: 540,
    description: "Warm-toned details and a beautifully balanced profile made for the long run.",
    image: "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80",
  },
];

const money = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 });
const productGrid = document.querySelector("#product-grid");
const categoryFilters = document.querySelector("#category-filters");
const searchInput = document.querySelector("#product-search");
const emptyState = document.querySelector("#empty-state");
const cartOverlay = document.querySelector("#cart-overlay");
const checkoutOverlay = document.querySelector("#checkout-overlay");
const trackingOverlay = document.querySelector("#tracking-overlay");
const adminOverlay = document.querySelector("#admin-overlay");
const productForm = document.querySelector("#product-form");
const imageInput = document.querySelector("#product-image");
const imageUrlInput = productForm.elements.imageUrl;
const imagePreview = document.querySelector("#image-preview");
const adminMessage = document.querySelector("#admin-message");
let activeCategory = "All";
let toastTimeout;
let revealObserver;

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch (error) {
    console.error(`Unable to read ${key} from local storage.`, error);
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Unable to save ${key} to local storage.`, error);
    showToast("Couldn't save changes. The browser may be out of storage space.");
    return false;
  }
}

let products = readStorage(PRODUCT_STORAGE_KEY, INITIAL_PRODUCTS);
if (!Array.isArray(products)) products = INITIAL_PRODUCTS;
let cart = readStorage(CART_STORAGE_KEY, []);
if (!Array.isArray(cart)) cart = [];
let orders = readStorage(ORDER_STORAGE_KEY, []);
if (!Array.isArray(orders)) orders = [];
let reviews = readStorage(REVIEW_STORAGE_KEY, []);
if (!Array.isArray(reviews)) reviews = [];
products = products.filter(isValidProduct);
cart = cart.filter((id) => products.some((product) => product.id === id));

function isValidProduct(product) {
  return product
    && typeof product.id === "string"
    && typeof product.name === "string"
    && typeof product.category === "string"
    && Number.isFinite(Number(product.price))
    && Number(product.price) > 0;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function productImage(product) {
  return product.image || FALLBACK_IMAGE;
}

function productIsAvailable(product) {
  return product.available !== false;
}

function reviewsForProduct(productId) {
  return reviews.filter((review) => review.productId === productId);
}

function renderProducts() {
  const categories = [...new Set([
    "All",
    "Corporate",
    "Casual",
    ...products.map((product) => product.category).filter(Boolean),
  ])];
  if (!categories.includes(activeCategory)) activeCategory = "All";
  const search = searchInput.value.trim().toLowerCase();
  const visible = products.filter((product) => {
    const matchesCategory = activeCategory === "All" || product.category === activeCategory;
    const matchesSearch = `${product.name} ${product.category} ${product.description || ""}`.toLowerCase().includes(search);
    return matchesCategory && matchesSearch;
  });

  productGrid.innerHTML = visible.map((product) => {
    const productReviews = reviewsForProduct(product.id);
    const average = productReviews.length
      ? productReviews.reduce((sum, review) => sum + Number(review.rating), 0) / productReviews.length
      : 0;
    const available = productIsAvailable(product);
    return `
    <article class="product-card">
      <div class="product-image-wrap">
        <img class="product-image" src="${escapeHtml(productImage(product))}" alt="${escapeHtml(product.name)}" loading="lazy">
        <span class="product-badge">${available ? escapeHtml(product.condition || product.category) : "Sold out"}</span>
        <button class="button button-dark product-add" type="button" data-add="${escapeHtml(product.id)}" ${available ? "" : "disabled"}>${available ? 'Add to bag <span aria-hidden="true">+</span>' : "Unavailable"}</button>
      </div>
      <div class="product-info">
        <p class="product-category">${escapeHtml(product.category)}</p>
        <div class="product-title-line"><h3 class="product-title">${escapeHtml(product.name)}</h3><span class="product-price">${money.format(Number(product.price))}</span></div>
        <p class="product-description">${escapeHtml(product.description || "")}</p>
        <p class="product-reviews">${productReviews.length
          ? `<span aria-label="Average rating ${average.toFixed(1)} out of 5">${"★".repeat(Math.round(average))}${"☆".repeat(5 - Math.round(average))}</span> ${average.toFixed(1)} · ${productReviews.length} ${productReviews.length === 1 ? "rating" : "ratings"}`
          : "Not rated yet"}</p>
      </div>
    </article>
  `;
  }).join("");
  emptyState.hidden = visible.length > 0;

  categoryFilters.innerHTML = categories.map((category) => `
    <button class="filter-button${activeCategory === category ? " is-active" : ""}" type="button" data-category="${escapeHtml(category)}" aria-pressed="${activeCategory === category}">${category === "All" ? "All watches" : escapeHtml(category)}</button>
  `).join("");
  observeRevealElements();
}

function renderCart() {
  const cartProducts = cart.map((id) => products.find((product) => product.id === id)).filter(Boolean);
  const total = cartProducts.reduce((sum, product) => sum + Number(product.price), 0);
  const unavailable = cartProducts.some((product) => !productIsAvailable(product));
  document.querySelector("#cart-count").textContent = String(cartProducts.length);
  document.querySelector("#cart-heading-count").textContent = `(${cartProducts.length})`;
  document.querySelector("#cart-items").innerHTML = cartProducts.map((product) => `
    <div class="cart-item">
      <img src="${escapeHtml(productImage(product))}" alt="">
      <div><p class="cart-item-name">${escapeHtml(product.name)}</p><span class="cart-item-price">${money.format(Number(product.price))}${productIsAvailable(product) ? "" : " · Unavailable"}</span></div>
      <button class="remove-item" type="button" data-remove="${escapeHtml(product.id)}" aria-label="Remove ${escapeHtml(product.name)}">Remove</button>
    </div>
  `).join("");
  document.querySelector("#cart-total").textContent = money.format(total);
  document.querySelector("#cart-empty").hidden = cartProducts.length > 0;
  document.querySelector("#cart-footer").hidden = cartProducts.length === 0;
  document.querySelector("#checkout-button").disabled = unavailable;
  document.querySelector("#cart-availability-note").hidden = !unavailable;
  return cartProducts;
}

function renderInventory() {
  document.querySelector("#inventory-count").textContent = `${products.length} ${products.length === 1 ? "watch" : "watches"}`;
  document.querySelector("#inventory-list").innerHTML = products.length
    ? products.map((product) => `
      <div class="inventory-row">
        <img src="${escapeHtml(productImage(product))}" alt="">
        <div><p class="inventory-row-name">${escapeHtml(product.name)}</p><span class="inventory-row-price">${money.format(Number(product.price))}</span></div>
        <span class="inventory-stock ${productIsAvailable(product) ? "is-available" : "is-sold-out"}">${productIsAvailable(product) ? "Available" : "Sold out"}</span>
        <button type="button" data-edit="${escapeHtml(product.id)}">Edit</button>
        <button type="button" data-toggle-stock="${escapeHtml(product.id)}">${productIsAvailable(product) ? "Mark sold out" : "Mark available"}</button>
        <button type="button" data-delete="${escapeHtml(product.id)}" aria-label="Delete ${escapeHtml(product.name)}">Delete</button>
      </div>
    `).join("")
    : '<p class="inventory-empty">No watches listed yet. Add your first one above.</p>';
}

function persistProducts() {
  if (!saveStorage(PRODUCT_STORAGE_KEY, products)) return false;
  renderProducts();
  renderCart();
  renderInventory();
  return true;
}

function persistCart() {
  saveStorage(CART_STORAGE_KEY, cart);
  renderCart();
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
}

function openOverlay(overlay) {
  overlay.hidden = false;
  document.body.style.overflow = "hidden";
  const closeButton = overlay.querySelector(".icon-button");
  if (closeButton) closeButton.focus();
}

function closeOverlay(name) {
  const overlay = document.querySelector(`#${name}-overlay`);
  if (overlay) overlay.hidden = true;
  if (![cartOverlay, checkoutOverlay, trackingOverlay, adminOverlay].some((item) => !item.hidden)) {
    document.body.style.overflow = "";
  }
}

function resetProductForm() {
  productForm.reset();
  productForm.elements.id.value = "";
  imagePreview.hidden = true;
  imagePreview.querySelector("img").src = "";
  document.querySelector("#cancel-edit").hidden = true;
  productForm.querySelector('button[type="submit"]').textContent = "Save watch";
  adminMessage.textContent = "";
}

function showImagePreview(source) {
  imagePreview.querySelector("img").src = source;
  imagePreview.hidden = false;
}

function observeRevealElements() {
  if (!revealObserver) return;
  document.querySelectorAll(".trust-strip, .section-heading, .collection-toolbar, .product-card, .story-section, .returns-section, .site-footer").forEach((element) => {
    if (element.classList.contains("reveal-on-scroll")) return;
    element.classList.add("reveal-on-scroll");
    revealObserver.observe(element);
  });
}

function startRevealAnimations() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -28px 0px" });
  observeRevealElements();
}

document.querySelector("#current-year").textContent = String(new Date().getFullYear());
renderProducts();
renderCart();
renderInventory();
startRevealAnimations();

const heroImage = document.querySelector(".hero-image");
const heroMotionToggle = document.querySelector("#hero-motion-toggle");
heroMotionToggle.addEventListener("click", () => {
  const isPaused = heroImage.classList.toggle("is-paused");
  heroMotionToggle.setAttribute("aria-pressed", String(isPaused));
  heroMotionToggle.setAttribute("aria-label", isPaused ? "Play product animation" : "Pause product animation");
  heroMotionToggle.textContent = isPaused ? "Play" : "Pause";
});

document.querySelector("#cart-toggle").addEventListener("click", () => {
  renderCart();
  openOverlay(cartOverlay);
});

document.querySelectorAll(".admin-trigger").forEach((button) => {
  button.addEventListener("click", () => {
    renderInventory();
    openOverlay(adminOverlay);
  });
});

document.addEventListener("click", (event) => {
  const close = event.target.closest("[data-close]");
  if (close) closeOverlay(close.dataset.close);

  const trackButton = event.target.closest(".track-trigger");
  if (trackButton) {
    const confirmedId = document.querySelector("#confirmation-tracking-id").textContent;
    document.querySelector("#tracking-id-input").value = trackButton.closest("#order-confirmation") ? confirmedId : "";
    closeOverlay("checkout");
    document.querySelector("#tracking-result").hidden = true;
    document.querySelector("#tracking-error").textContent = "";
    openOverlay(trackingOverlay);
  }

  const addButton = event.target.closest("[data-add]");
  if (addButton) {
    const product = products.find((item) => item.id === addButton.dataset.add);
    if (!product || !productIsAvailable(product)) {
      showToast("That watch is no longer available.");
    } else if (!cart.includes(addButton.dataset.add)) {
      cart.push(addButton.dataset.add);
      persistCart();
      showToast("Added to your bag.");
    } else {
      showToast("That watch is already in your bag.");
    }
  }

  const removeButton = event.target.closest("[data-remove]");
  if (removeButton) {
    cart = cart.filter((id) => id !== removeButton.dataset.remove);
    persistCart();
  }

  const editButton = event.target.closest("[data-edit]");
  if (editButton) {
    const product = products.find((item) => item.id === editButton.dataset.edit);
    if (!product) return;
    productForm.elements.id.value = product.id;
    productForm.elements.name.value = product.name;
    productForm.elements.price.value = product.price;
    productForm.elements.category.value = product.category;
    productForm.elements.condition.value = product.condition || "";
    productForm.elements.description.value = product.description || "";
    productForm.elements.available.checked = productIsAvailable(product);
    imageUrlInput.value = product.image && !product.image.startsWith("data:") ? product.image : "";
    imageInput.value = "";
    if (product.image) showImagePreview(product.image);
    document.querySelector("#cancel-edit").hidden = false;
    productForm.querySelector('button[type="submit"]').textContent = "Update watch";
    adminMessage.textContent = "";
    productForm.elements.name.focus();
  }

  const stockButton = event.target.closest("[data-toggle-stock]");
  if (stockButton) {
    products = products.map((product) => product.id === stockButton.dataset.toggleStock
      ? { ...product, available: !productIsAvailable(product) }
      : product);
    if (persistProducts()) showToast("Availability updated.");
  }

  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton) {
    const product = products.find((item) => item.id === deleteButton.dataset.delete);
    if (!product || !window.confirm(`Remove "${product.name}" from the collection?`)) return;
    products = products.filter((item) => item.id !== product.id);
    cart = cart.filter((id) => id !== product.id);
    persistProducts();
    saveStorage(CART_STORAGE_KEY, cart);
    if (productForm.elements.id.value === product.id) resetProductForm();
    showToast("Watch removed from the collection.");
  }
});

categoryFilters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderProducts();
});

searchInput.addEventListener("input", renderProducts);

document.querySelector("#checkout-button").addEventListener("click", () => {
  const selectedProducts = renderCart();
  if (!selectedProducts.length) return;
  if (selectedProducts.some((product) => !productIsAvailable(product))) {
    showToast("Remove unavailable watches before continuing.");
    return;
  }
  resetCheckoutForm();
  openOverlay(checkoutOverlay);
});

function passesLuhnCheck(cardNumber) {
  if (!/^\d{13,19}$/.test(cardNumber)) return false;
  let sum = 0;
  const parity = cardNumber.length % 2;
  for (let index = 0; index < cardNumber.length; index += 1) {
    let digit = Number(cardNumber[index]);
    if (index % 2 === parity) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

function resetCheckoutForm() {
  const form = document.querySelector("#checkout-form");
  form.reset();
  document.querySelector("#checkout-title").textContent = "Complete demo order";
  form.hidden = false;
  form.querySelectorAll("[aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
  document.querySelectorAll(".field-error").forEach((error) => { error.textContent = ""; });
  document.querySelector("#checkout-error").textContent = "";
  document.querySelector("#checkout-intro").hidden = false;
  document.querySelector("#demo-payment-warning").hidden = false;
  document.querySelector("#checkout-form-note").hidden = false;
  document.querySelector("#order-storage-note").hidden = false;
  document.querySelector("#order-confirmation").hidden = true;
}

function renderOrderRatings(order, container) {
  container.innerHTML = order.items.map((item) => {
    const savedReview = reviews.find((review) => review.orderId === order.id && review.productId === item.productId);
    if (savedReview) {
      return `<p class="review-thanks"><strong>${escapeHtml(item.name)}</strong> — ${"★".repeat(savedReview.rating)}${"☆".repeat(5 - savedReview.rating)}<br>Thank you for sharing your rating.</p>`;
    }
    return `
      <form class="review-form form-stack" data-review-form data-order-id="${escapeHtml(order.id)}" data-product-id="${escapeHtml(item.productId)}">
        <strong>${escapeHtml(item.name)}</strong>
        <label>Rating<select name="rating" required><option value="">Choose a rating</option><option value="5">5 — Loved it</option><option value="4">4 — Very good</option><option value="3">3 — Good</option><option value="2">2 — Could be better</option><option value="1">1 — Not for me</option></select></label>
        <label>Review <span class="optional">(optional)</span><textarea name="comment" rows="2" maxlength="400" placeholder="How was your experience?"></textarea></label>
        <p class="form-message" role="status"></p>
        <button class="button button-outline" type="submit">Submit rating</button>
      </form>
    `;
  }).join("");
}

function createTrackingId() {
  let trackingId;
  do {
    trackingId = `SH-${crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;
  } while (orders.some((order) => order.trackingId === trackingId));
  return trackingId;
}

document.querySelector("#checkout-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const name = String(formData.get("name") || "").trim().replace(/\s+/g, " ");
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").replace(/[\s()-]/g, "");
  const rawCardNumber = String(formData.get("cardNumber") || "").trim();
  const cardNumber = rawCardNumber.replace(/[\s-]/g, "");
  const nameIsValid = name.length >= 2 && /^[\p{L}\p{M}]+(?:[ .'-][\p{L}\p{M}]+)*$/u.test(name);
  const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  const phoneIsValid = /^(?:(?:\+?234)|0)?[789]\d{9}$/.test(phone);
  const cardIsValid = /^[\d\s-]+$/.test(rawCardNumber)
    && cardNumber === "4242424242424242"
    && passesLuhnCheck(cardNumber);
  const errors = {
    name: nameIsValid ? "" : "Enter a valid name using letters, spaces, apostrophes, or hyphens.",
    email: emailIsValid ? "" : "Enter a valid email address.",
    phone: phoneIsValid ? "" : "Enter a Nigerian number such as 0803 123 4567 or +234 803 123 4567.",
    cardNumber: cardIsValid ? "" : "Use the displayed demo test card: 4242 4242 4242 4242.",
  };
  for (const [field, message] of Object.entries(errors)) {
    const input = form.elements[field];
    const error = document.querySelector(`#${field === "cardNumber" ? "card-number" : `order-${field}`}-error`);
    error.textContent = message;
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
  const invalidField = Object.keys(errors).find((field) => errors[field]);
  if (invalidField) {
    form.elements[invalidField].focus();
    return;
  }

  const selectedProducts = renderCart();
  if (!selectedProducts.length) {
    closeOverlay("checkout");
    showToast("Your bag is empty.");
    return;
  }
  if (selectedProducts.some((product) => !productIsAvailable(product))) {
    document.querySelector("#checkout-error").textContent = "One or more watches are no longer available. Remove them from your bag to continue.";
    renderCart();
    return;
  }

  form.elements.cardNumber.value = "";
  const order = {
    id: crypto.randomUUID(),
    name,
    email,
    phone,
    note: String(formData.get("note") || "").trim(),
    items: selectedProducts.map((product) => ({
      productId: product.id,
      name: product.name,
      price: Number(product.price),
    })),
    total: selectedProducts.reduce((sum, product) => sum + Number(product.price), 0),
    createdAt: new Date().toISOString(),
    paymentConfirmed: false,
    paymentMode: "simulated",
    status: "Processing",
  };
  order.paymentConfirmed = true;
  order.trackingId = createTrackingId();
  const updatedOrders = [order, ...orders];
  const updatedProducts = products.map((product) => selectedProducts.some((item) => item.id === product.id)
    ? { ...product, available: false }
    : product);
  if (!saveStorage(ORDER_STORAGE_KEY, updatedOrders)) {
    document.querySelector("#checkout-error").textContent = "The demo order could not be saved. Please try again.";
    return;
  }
  if (!saveStorage(PRODUCT_STORAGE_KEY, updatedProducts)) {
    saveStorage(ORDER_STORAGE_KEY, orders);
    document.querySelector("#checkout-error").textContent = "The demo order could not be completed. No order was confirmed.";
    return;
  }

  orders = updatedOrders;
  products = updatedProducts;
  cart = cart.filter((id) => !selectedProducts.some((product) => product.id === id));
  persistCart();
  renderProducts();
  renderInventory();
  closeOverlay("cart");
  form.reset();
  form.hidden = true;
  document.querySelector("#checkout-intro").hidden = true;
  document.querySelector("#demo-payment-warning").hidden = true;
  document.querySelector("#checkout-form-note").hidden = true;
  document.querySelector("#order-storage-note").hidden = true;
  document.querySelector("#checkout-error").textContent = "";
  document.querySelector("#confirmation-tracking-id").textContent = order.trackingId;
  renderOrderRatings(order, document.querySelector("#order-rating-forms"));
  document.querySelector("#order-confirmation").hidden = false;
  document.querySelector("#checkout-title").textContent = "Order confirmed";
  document.querySelector("#order-confirmation").scrollIntoView({ block: "nearest" });
});

document.querySelector("#tracking-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const trackingId = document.querySelector("#tracking-id-input").value.trim().toUpperCase();
  const order = orders.find((item) => item.trackingId === trackingId);
  const error = document.querySelector("#tracking-error");
  const result = document.querySelector("#tracking-result");
  if (!order) {
    error.textContent = "We couldn't find that order in this browser. Check the ID and try again.";
    result.hidden = true;
    return;
  }
  error.textContent = "";
  const orderDate = new Date(order.createdAt).toLocaleString();
  result.innerHTML = `
    <div class="tracking-summary">
      <p class="eyebrow">Tracking ${escapeHtml(order.trackingId)}</p>
      <h3>${escapeHtml(order.status)} · Demo</h3>
      <p>Payment confirmed (simulated) · ${escapeHtml(orderDate)}</p>
      <ul>${order.items.map((item) => `<li>${escapeHtml(item.name)} — ${money.format(Number(item.price))}</li>`).join("")}</ul>
      <p class="form-note">This demo does not connect to a delivery carrier. Contact support for shipping updates.</p>
    </div>
    <div class="order-rating-section"><h3>Rate your purchase</h3><div data-rating-container></div></div>
  `;
  renderOrderRatings(order, result.querySelector("[data-rating-container]"));
  result.hidden = false;
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-review-form]");
  if (!form) return;
  event.preventDefault();
  const order = orders.find((item) => item.id === form.dataset.orderId && item.paymentConfirmed);
  const productId = form.dataset.productId;
  const rating = Number(new FormData(form).get("rating"));
  const message = form.querySelector(".form-message");
  if (!order || !order.items.some((item) => item.productId === productId)) {
    message.textContent = "Only a confirmed purchase can be rated.";
    return;
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    message.textContent = "Choose a rating from 1 to 5.";
    return;
  }
  if (reviews.some((review) => review.orderId === order.id && review.productId === productId)) {
    message.textContent = "This purchase has already been rated.";
    return;
  }
  const review = {
    orderId: order.id,
    productId,
    rating,
    comment: String(new FormData(form).get("comment") || "").trim(),
    createdAt: new Date().toISOString(),
  };
  const updatedReviews = [...reviews, review];
  if (!saveStorage(REVIEW_STORAGE_KEY, updatedReviews)) {
    message.textContent = "Your rating couldn't be saved. Please try again.";
    return;
  }
  reviews = updatedReviews;
  renderOrderRatings(order, form.closest("[data-rating-container]"));
  renderProducts();
});

imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    adminMessage.textContent = "Choose an image file to continue.";
    imageInput.value = "";
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    adminMessage.textContent = "That image is larger than 2 MB. Choose a smaller file.";
    imageInput.value = "";
    return;
  }
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    imageUrlInput.value = "";
    showImagePreview(String(reader.result));
    adminMessage.textContent = "";
  });
  reader.addEventListener("error", () => {
    adminMessage.textContent = "The image couldn't be read. Try another file.";
  });
  reader.readAsDataURL(file);
});

imageUrlInput.addEventListener("input", () => {
  imageInput.value = "";
  if (imageUrlInput.value) showImagePreview(imageUrlInput.value);
  else {
    imagePreview.hidden = true;
    imagePreview.querySelector("img").src = "";
  }
});

document.querySelector("#remove-image").addEventListener("click", () => {
  imageInput.value = "";
  imageUrlInput.value = "";
  imagePreview.hidden = true;
  imagePreview.querySelector("img").src = "";
});

document.querySelector("#cancel-edit").addEventListener("click", resetProductForm);

productForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(productForm);
  const id = String(formData.get("id") || "");
  const existing = products.find((item) => item.id === id);
  const uploadedImage = imagePreview.hidden ? "" : imagePreview.querySelector("img").src;
  const product = {
    id: id || crypto.randomUUID(),
    name: String(formData.get("name")).trim(),
    category: String(formData.get("category")).trim(),
    condition: String(formData.get("condition")).trim() || "Carefully inspected",
    price: Number(formData.get("price")),
    available: formData.has("available"),
    description: String(formData.get("description")).trim(),
    image: uploadedImage || String(formData.get("imageUrl") || "").trim() || existing?.image || "",
  };

  if (!isValidProduct(product) || !product.description) {
    adminMessage.textContent = "Add a name, category, positive price, and description.";
    return;
  }
  if (existing) {
    products = products.map((item) => item.id === id ? product : item);
  } else {
    products = [product, ...products];
  }
  if (!persistProducts()) return;
  resetProductForm();
  adminMessage.textContent = existing ? "Watch updated." : "Watch added to your collection.";
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeOverlay("cart");
    closeOverlay("checkout");
    closeOverlay("tracking");
    closeOverlay("admin");
  }
});

document.querySelectorAll(".product-image, .cart-item img, .inventory-row img").forEach((image) => {
  image.addEventListener("error", () => {
    image.src = FALLBACK_IMAGE;
  });
});
