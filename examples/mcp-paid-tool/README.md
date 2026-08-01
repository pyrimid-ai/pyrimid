# Paid MCP tool with x402 and Pyrimid metadata

This example is a runnable, dependency-free HTTP server that demonstrates the
vendor boundary an MCP tool can wrap. It returns HTTP 402 until a payment proof
header is present, then returns a JSON result. The server does not pretend to
verify a payment locally; production deployments must verify the proof with an
x402 facilitator before returning paid data.

## Run the example

Requires Node.js 18 or newer:

```bash
node server.mjs
```

Inspect the catalog card:

```bash
curl http://localhost:8787/catalog.json
```

Call the paid endpoint without proof. The response is `402 Payment Required`
and the `X-PAYMENT-REQUIRED` header contains the machine-readable x402 offer:

```bash
curl -i http://localhost:8787/api/paid/search
```

For a local protocol test, send a placeholder proof header. A real buyer must
send a facilitator-verified x402 proof, not this placeholder:

```bash
curl -i \
  -H 'X-PAYMENT: local-demo-proof' \
  http://localhost:8787/api/paid/search
```

## Request lifecycle

1. A buyer discovers the product from `catalog.json` or a Pyrimid catalog card.
2. The buyer calls the paid endpoint and receives `402` plus `accepts[]`.
3. The buyer creates an exact USDC payment on Base and retries with the
   facilitator-issued `X-PAYMENT` proof.
4. The vendor verifies the proof, serves the result, and records the payment
   and affiliate attribution.

The demo price is `50000` atomic USDC units, or `0.05 USDC` because USDC uses
six decimal places. `affiliate_bps: 3000` represents a 30% affiliate share.

## Pyrimid catalog metadata

```json
{
  "vendor_id": "demo-paid-search",
  "product_id": "paid_search",
  "description": "Paid MCP-style search result with a reproducible x402 gate",
  "category": "search-scraping",
  "tags": ["mcp", "search", "x402", "paid-tools"],
  "price_usdc": 50000,
  "affiliate_bps": 3000,
  "endpoint": "https://your-service.com/api/paid/search",
  "network": "base",
  "asset": "USDC"
}
```

## Production checklist

- Replace the demo `payTo` address with the vendor or Pyrimid routing address.
- Verify `X-PAYMENT` with the selected x402 facilitator before serving data.
- Bind catalog metadata to the exact route, network, asset, and price.
- Return the same requirement on every unpaid request so buyer agents can
  retry deterministically.
- Keep API keys and signing keys in environment variables; never commit them.

## Why route through Pyrimid?

- Agents can discover the tool through one catalog.
- Buyers receive a standard x402 payment challenge.
- Affiliates can route demand to the tool without a custom checkout.
- Vendor, affiliate, and protocol settlement can be verified on Base.
