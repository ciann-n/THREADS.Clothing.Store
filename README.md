# THREADS — Clothing Store

A minimalist clothing e-commerce student project. The frontend uses HTML/CSS/JavaScript, the API uses Node.js + Express, and **COBOL performs the order calculations and stock-quantity validation**.

## Features

- Product catalog: shirts, pants, jackets, and accessories
- Product size and color selection
- Shopping bag with quantity controls
- Quantity and available-stock validation
- `THREADS10` discount code (10% off)
- Checkout API sends order lines to the COBOL program
- COBOL calculates subtotal, discount, shipping, and grand total
- API returns COBOL's result to the browser

## Requirements

- Node.js 18 or newer
- GnuCOBOL (`cobc`)
- Git

## Run in GitHub Codespaces

1. Open this repository in GitHub Codespaces.
2. Open the terminal.
3. Install JavaScript dependencies:

   ```bash
   npm install
   ```

4. Compile the COBOL program:

   ```bash
   npm run compile:cobol
   ```

5. Start the application:

   ```bash
   npm start
   ```

6. Open port `3000` when Codespaces prompts you.

The devcontainer configuration installs GnuCOBOL automatically when the Codespace is created. If you are using another environment, install GnuCOBOL first.

## How the three components work

1. **Frontend:** `public/app.js` requests the product catalog from `GET /api/products`. At checkout it sends selected product IDs, quantities, sizes, colors, and the discount code to `POST /api/checkout`.
2. **API:** `server.js` validates product IDs and size/color choices, looks up trusted product prices and stock, then starts the compiled COBOL program. It sends each line as `price|quantity|stock`.
3. **COBOL:** `cobol/order_processor.cbl` reads every order line, checks that the quantity is at least one and does not exceed available stock, calculates the subtotal, applies the discount percentage, adds shipping, and prints the result.
4. **API response:** Express parses the COBOL result and returns a JSON order summary to the frontend.

The browser does **not** calculate the checkout total. Its displayed cart subtotal is only a preview; the final checkout amount comes from COBOL.

## Test the application

- Add a shirt, choose a size and color, and add a quantity.
- Add another product.
- Enter `THREADS10` and click Apply.
- Checkout and check the final order summary.
- Try an invalid discount code.
- Try entering a quantity larger than the stock to see the validation.

## Example COBOL input

For two products, a 10% discount, and ₱99 shipping:

```text
2
599|1|20
1299|2|12
10
99
```

COBOL returns a pipe-delimited result beginning with `OK`, followed by subtotal, discount, shipping, and total. Express converts this into the JSON response displayed by the website.

## Project structure

```text
threads-clothing-store/
├── .devcontainer/
│   └── devcontainer.json
├── cobol/
│   └── order_processor.cbl
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── package.json
├── server.js
└── README.md
```

## Important notes before submission

- This is a learning/demo project, not a production payment system.
- Product data is currently stored in `server.js`; a database can be added later.
- Orders are processed for demonstration; no real payment or order persistence is implemented.
- Test the COBOL compilation and checkout flow in your Codespace before submitting.
- Add screenshots and explain the UI → API → COBOL flow in your GitHub README.
