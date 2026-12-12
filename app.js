const money = value => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(value);
let products = [];
let cart = [];
let activeProduct = null;
let activeCategory = "All";
let discountCode = "";

const $ = id => document.getElementById(id);

async function loadProducts() {
  const response = await fetch("/api/products");
  const data = await response.json();
  products = data.products;
  renderProducts();
}

function renderProducts() {
  const visible = activeCategory === "All" ? products : products.filter(p => p.category === activeCategory);
  $("product-grid").innerHTML = visible.map(p => `
    <article class="product-card" data-id="${p.id}">
      <div class="product-image-wrap"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="product-tag">${p.category.toUpperCase()}</span></div>
      <div class="product-meta"><h3>${p.name}</h3><strong>${money(p.price)}</strong></div>
      <p class="product-category">${p.stock} pieces available</p>
    </article>`).join("");
  document.querySelectorAll(".product-card").forEach(card => card.addEventListener("click", () => openProduct(card.dataset.id)));
}

$("filters").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === button));
  renderProducts();
});

function openProduct(id) {
  activeProduct = products.find(p => p.id === id);
  $("modal-image").src = activeProduct.image;
  $("modal-image").alt = activeProduct.name;
  $("modal-category").textContent = activeProduct.category.toUpperCase();
  $("modal-name").textContent = activeProduct.name;
  $("modal-price").textContent = money(activeProduct.price);
  $("modal-description").textContent = activeProduct.description;
  $("modal-size").innerHTML = activeProduct.sizes.map(s => `<option>${s}</option>`).join("");
  $("modal-color").innerHTML = activeProduct.colors.map(c => `<option>${c}</option>`).join("");
  $("modal-quantity").value = 1;
  $("modal-quantity").max = activeProduct.stock;
  $("modal-stock").textContent = `${activeProduct.stock} pieces currently available`;
  $("modal-message").textContent = "";
  $("modal-backdrop").classList.add("show");
}
function closeProduct() { $("modal-backdrop").classList.remove("show"); }
$("modal-close").addEventListener("click", closeProduct);
$("modal-backdrop").addEventListener("click", e => { if (e.target === $("modal-backdrop")) closeProduct(); });

$("add-to-bag").addEventListener("click", () => {
  const quantity = Number($("modal-quantity").value);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > activeProduct.stock) {
    $("modal-message").textContent = `Please enter a quantity from 1 to ${activeProduct.stock}.`;
    return;
  }
  const size = $("modal-size").value;
  const color = $("modal-color").value;
  const existing = cart.find(i => i.id === activeProduct.id && i.size === size && i.color === color);
  const newQuantity = (existing?.quantity || 0) + quantity;
  if (newQuantity > activeProduct.stock) {
    $("modal-message").textContent = `Only ${activeProduct.stock} pieces are available in total.`;
    return;
  }
  if (existing) existing.quantity = newQuantity;
  else cart.push({ id: activeProduct.id, quantity, size, color });
  closeProduct();
  renderCart();
  openCart();
});

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  $("cart-count").textContent = count;
  $("drawer-count").textContent = `(${count})`;
  if (!cart.length) {
    $("cart-items").innerHTML = '<p class="empty-cart">Your bag is currently empty.</p>';
  } else {
    $("cart-items").innerHTML = cart.map((item, index) => {
      const p = products.find(product => product.id === item.id);
      return `<div class="cart-item">
        <img src="${p.image}" alt="${p.name}">
        <div><h3>${p.name}</h3><p>${item.color} / ${item.size}</p><strong>${money(p.price * item.quantity)}</strong>
        <div class="qty-controls"><button data-action="minus" data-index="${index}">−</button><span>${item.quantity}</span><button data-action="plus" data-index="${index}">＋</button></div></div>
        <button class="remove-item" data-action="remove" data-index="${index}" aria-label="Remove item">✕</button>
      </div>`;
    }).join("");
  }
  const subtotal = cart.reduce((sum, item) => sum + products.find(p => p.id === item.id).price * item.quantity, 0);
  $("cart-subtotal").textContent = money(subtotal);
}
$("cart-items").addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const index = Number(button.dataset.index);
  const item = cart[index];
  const product = products.find(p => p.id === item.id);
  if (button.dataset.action === "remove") cart.splice(index, 1);
  if (button.dataset.action === "minus") {
    item.quantity--;
    if (item.quantity < 1) cart.splice(index, 1);
  }
  if (button.dataset.action === "plus") {
    if (item.quantity < product.stock) item.quantity++;
    else $("checkout-message").textContent = `Only ${product.stock} pieces of ${product.name} are available.`;
  }
  renderCart();
});

function openCart() { $("cart-drawer").classList.add("open"); $("overlay").classList.add("show"); }
function closeCart() { $("cart-drawer").classList.remove("open"); $("overlay").classList.remove("show"); }
$("cart-open").addEventListener("click", openCart);
$("cart-close").addEventListener("click", closeCart);
$("overlay").addEventListener("click", closeCart);

$("apply-code").addEventListener("click", () => {
  const entered = $("discount-code").value.trim().toUpperCase();
  if (!entered) { discountCode = ""; $("discount-hint").textContent = "Enter a discount code."; return; }
  if (entered === "THREADS10") {
    discountCode = entered;
    $("discount-hint").textContent = "10% discount code applied at checkout.";
  } else {
    discountCode = "";
    $("discount-hint").textContent = "Invalid code. Try THREADS10.";
  }
});

$("checkout-button").addEventListener("click", async () => {
  if (!cart.length) { $("checkout-message").textContent = "Add an item to your bag first."; return; }
  $("checkout-button").disabled = true;
  $("checkout-button").textContent = "PROCESSING ORDER...";
  $("checkout-message").textContent = "Sending your order to the API and COBOL backend...";
  try {
    const response = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: cart, discountCode })
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || "Checkout failed.");
    const o = data.order;
    $("cart-items").innerHTML = `<div class="order-success"><p class="eyebrow">ORDER CONFIRMED</p><h2>Thank you.</h2><p>Your order has been calculated by the COBOL backend.</p>
      ${o.items.map(i => `<p>${i.name} (${i.size}, ${i.color}) × ${i.quantity} <strong>${money(i.lineTotal)}</strong></p>`).join("")}
      <hr><p>Subtotal <strong>${money(o.subtotal)}</strong></p><p>Discount <strong>−${money(o.discount)}</strong></p><p>Shipping <strong>${money(o.shipping)}</strong></p><h3>Total ${money(o.total)}</h3><small>PROCESSED BY ${o.processedBy}</small></div>`;
    $("checkout-message").textContent = "Success! Your order was processed.";
    cart = [];
    discountCode = "";
    $("discount-code").value = "";
    $("discount-hint").textContent = "Use THREADS10 for 10% off.";
    renderCart();
    $("cart-items").innerHTML = `<div class="order-success"><p class="eyebrow">ORDER CONFIRMED</p><h2>Thank you.</h2><p>Your order was calculated by COBOL.</p>
      ${o.items.map(i => `<p>${i.name} (${i.size}, ${i.color}) × ${i.quantity} <strong>${money(i.lineTotal)}</strong></p>`).join("")}
      <hr><p>Subtotal <strong>${money(o.subtotal)}</strong></p><p>Discount <strong>−${money(o.discount)}</strong></p><p>Shipping <strong>${money(o.shipping)}</strong></p><h3>Total ${money(o.total)}</h3><small>PROCESSED BY ${o.processedBy}</small></div>`;
  } catch (error) {
    $("checkout-message").textContent = error.message;
  } finally {
    $("checkout-button").disabled = false;
    $("checkout-button").innerHTML = 'CHECK OUT <span>↗</span>';
  }
});

loadProducts().catch(() => $("product-grid").innerHTML = '<p>Could not load products. Please refresh the page.</p>');
