const express = require("express");
const path = require("path");
const { spawn } = require("child_process");

const app = express();
const PORT = process.env.PORT || 3000;
const COBOL_PROGRAM = path.join(__dirname, "cobol", "order_processor");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const products = [
  { id: "tee-001", name: "Everyday Essential Tee", category: "Shirts", price: 599, stock: 20, sizes: ["S", "M", "L", "XL"], colors: ["White", "Black", "Beige"], description: "A relaxed everyday cotton tee.", image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&q=85" },
  { id: "tee-002", name: "Classic Heavyweight Tee", category: "Shirts", price: 799, stock: 14, sizes: ["S", "M", "L", "XL"], colors: ["Black", "White", "Olive"], description: "A structured tee with a premium feel.", image: "https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=900&q=85" },
  { id: "pant-001", name: "Relaxed Straight Pants", category: "Pants", price: 1299, stock: 12, sizes: ["S", "M", "L", "XL"], colors: ["Black", "Charcoal", "Beige"], description: "An easy fit made for everyday movement.", image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=900&q=85" },
  { id: "pant-002", name: "Everyday Wide-Leg Trousers", category: "Pants", price: 1499, stock: 9, sizes: ["S", "M", "L", "XL"], colors: ["Charcoal", "Beige"], description: "Clean lines and a comfortable wide-leg cut.", image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=900&q=85" },
  { id: "jacket-001", name: "Minimal Zip Jacket", category: "Jackets", price: 1899, stock: 8, sizes: ["S", "M", "L", "XL"], colors: ["Black", "Stone"], description: "A versatile layer for cooler days.", image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=900&q=85" },
  { id: "jacket-002", name: "Daily Overshirt", category: "Jackets", price: 1599, stock: 10, sizes: ["S", "M", "L", "XL"], colors: ["Olive", "Beige", "Black"], description: "Wear it open or buttoned up.", image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=900&q=85" },
  { id: "acc-001", name: "Canvas Everyday Tote", category: "Accessories", price: 399, stock: 25, sizes: ["One Size"], colors: ["Natural", "Black"], description: "A simple carryall for daily essentials.", image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=900&q=85" },
  { id: "acc-002", name: "Ribbed Everyday Cap", category: "Accessories", price: 449, stock: 18, sizes: ["One Size"], colors: ["Black", "Beige"], description: "A low-profile finishing touch.", image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=900&q=85" }
];

// Public catalog endpoint. The browser uses this data to render the store.
app.get("/api/products", (_req, res) => res.json({ products }));

app.post("/api/checkout", async (req, res) => {
  try {
    const { items, discountCode = "" } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "Your cart is empty." });
    }

    // Validate product IDs and size/color choices before passing the order to COBOL.
    const normalized = [];
    for (const item of items) {
      const product = products.find(p => p.id === item.id);
      const quantity = Number(item.quantity);
      if (!product) return res.status(400).json({ success: false, message: "A product in your cart could not be found." });
      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ success: false, message: `Enter a valid quantity for ${product.name}.` });
      }
      if (!product.sizes.includes(item.size) || !product.colors.includes(item.color)) {
        return res.status(400).json({ success: false, message: `Choose a valid size and color for ${product.name}.` });
      }
      normalized.push({ product, quantity, size: item.size, color: item.color });
    }

    const code = String(discountCode).trim().toUpperCase();
    const discountPercent = code === "THREADS10" ? 10 : 0;
    if (code && code !== "THREADS10") {
      return res.status(400).json({ success: false, message: "That discount code is not valid. Try THREADS10." });
    }

    // COBOL receives item price, requested quantity, and current stock for every line.
    // COBOL validates stock and calculates subtotal, discount, shipping, and grand total.
    const inputLines = [
      String(normalized.length),
      ...normalized.map(({ product, quantity }) => `${product.price}|${quantity}|${product.stock}`),
      String(discountPercent),
      "99" // Flat shipping fee in PHP.
    ];
    const input = inputLines.join("\n") + "\n";

    const child = spawn(COBOL_PROGRAM, [], { cwd: __dirname });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", chunk => stdout += chunk.toString());
    child.stderr.on("data", chunk => stderr += chunk.toString());
    child.on("error", err => {
      console.error("Could not start COBOL program:", err.message);
      if (!res.headersSent) res.status(500).json({
        success: false,
        message: "The COBOL program is not compiled yet. Run: npm run compile:cobol"
      });
    });
    child.on("close", code => {
      if (res.headersSent) return;
      if (code !== 0) {
        console.error("COBOL error:", stderr);
        return res.status(500).json({ success: false, message: "COBOL order processing failed. Check the server terminal." });
      }
      const result = stdout.trim().split("|");
      if (result[0] !== "OK" || result.length < 5) {
        return res.status(400).json({ success: false, message: result.slice(1).join("|") || "Order validation failed in COBOL." });
      }
      const [_, subtotal, discount, shipping, total] = result;
      return res.json({
        success: true,
        message: "Your order was successfully processed by the COBOL backend.",
        order: {
          items: normalized.map(({ product, quantity, size, color }) => ({
            id: product.id, name: product.name, price: product.price,
            quantity, size, color, lineTotal: product.price * quantity
          })),
          subtotal: Number(subtotal),
          discount: Number(discount),
          shipping: Number(shipping),
          total: Number(total),
          discountCode: code || null,
          processedBy: "COBOL"
        }
      });
    });
    child.stdin.end(input);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Unexpected server error." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`THREADS is running at http://localhost:${PORT}`);
});