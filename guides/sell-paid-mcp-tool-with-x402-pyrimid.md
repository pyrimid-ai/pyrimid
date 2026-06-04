# Sell a paid MCP tool or API call with x402 and Pyrimid

This guide shows a practical pattern for turning an MCP tool or ordinary HTTP API route into a paid tool that agents can discover, preview, and buy through Pyrimid using x402-style HTTP 402 payment requirements on Base USDC.

It is intentionally no-spend reproducible: the verification script only calls public discovery and paid seed endpoints until they return `402 Payment Required`. It does not create a wallet, sign a payment, send a transaction, or provide an `X-PAYMENT` header.

## Target reader

Use this if you operate one of these:

- MCP server with a useful premium tool
- API endpoint that returns analysis, lead data, research, signals, or generated assets
- agent service that can expose one paid HTTP route
- developer tool that wants per-call pricing instead of subscriptions

## The product shape

Start with one free preview endpoint and one paid endpoint.

```txt
GET /api/tools/mcp-audit/preview?url=https://example.com/mcp
GET /api/tools/mcp-audit/paid?url=https://example.com/mcp
```

The preview should be safe and useful but incomplete. It can return target type, detected transport, obvious docs links, and a summary of what the paid version unlocks.

The paid endpoint should return the full result only when the caller provides a valid `X-PAYMENT` header signed by Pyrimid.

## Register your product with Pyrimid

You need a catalog entry so agents can discover your tool. The catalog lives at `GET /api/v1/catalog` on the Pyrimid platform. Each product has:

- `id`: unique slug (e.g. `mcp-server-audit`)
- `name`: human-readable name
- `description`: what the agent gets
- `price`: in USDC (e.g. `0.10`)
- `asset`: always `USDC`
- `network`: always `base`
- `vendor`: your identifier (e.g. `pyrimid-growth`)
- `affiliateBps`: affiliate commission in basis points (e.g. `4000` = 40%)
- `endpoint`: the paid URL agents call
- `previewEndpoint`: the free preview URL

## Implement the 402 pattern

When a request arrives at your paid endpoint without a valid `X-PAYMENT` header, respond with:

```
HTTP/1.1 402 Payment Required
Content-Type: application/json
X-PAYMENT-REQUIRED: true
X-ACCEPTS: application/json

{
  "error": "payment_required",
  "product": "mcp-server-audit",
  "vendor": "pyrimid-growth",
  "network": "base",
  "asset": "USDC",
  "price": "$0.10",
  "affiliateBps": 4000,
  "paymentUrl": "https://pyrimid.ai/pay/mcp-server-audit"
}
```

When the request includes a valid `X-PAYMENT` header (signed by Pyrimid), verify it and return the full result.

## Verification script

Create a script that:

1. Fetches the catalog to confirm your product is listed
2. Calls the preview endpoint and checks it returns useful data
3. Calls the paid endpoint WITHOUT a payment header and confirms it returns `402 Payment Required`
4. Reports the result as JSON

## Example: MCP server audit tool

Here's a concrete example using an MCP server audit tool:

### Preview endpoint (`GET /api/tools/mcp-audit/preview`)

```json
{
  "url": "https://example.com/mcp",
  "type": "MCP Server",
  "transport": "SSE",
  "tools": ["get_weather", "search_web"],
  "preview": true,
  "message": "Full audit includes security analysis, rate limits, and uptime history. Purchase for $0.10 USDC."
}
```

### Paid endpoint (`GET /api/tools/mcp-audit/paid`)

With valid `X-PAYMENT` header:

```json
{
  "url": "https://example.com/mcp",
  "type": "MCP Server",
  "transport": "SSE",
  "tools": ["get_weather", "search_web"],
  "security": {
    "auth": "none",
    "rateLimit": "100 req/min",
    "uptime": "99.9%"
  },
  "recommendations": [
    "Add API key authentication",
    "Implement rate limiting"
  ],
  "auditDate": "2025-01-15T10:00:00Z"
}
```

Without `X-PAYMENT` header:

```json
{
  "error": "payment_required",
  "product": "mcp-server-audit",
  "vendor": "pyrimid-growth",
  "network": "base",
  "asset": "USDC",
  "price": "$0.10",
  "affiliateBps": 4000,
  "paymentUrl": "https://pyrimid.ai/pay/mcp-server-audit"
}
```

## Well-known files

Place these files at `/.well-known/` for agent discovery:

### `agent.json`

```json
{
  "name": "MCP Server Audit",
  "description": "Audit any MCP server for security, performance, and reliability",
  "url": "https://your-domain.com",
  "endpoints": {
    "preview": "/api/tools/mcp-audit/preview",
    "paid": "/api/tools/mcp-audit/paid"
  },
  "payment": {
    "network": "base",
    "asset": "USDC",
    "price": "0.10",
    "vendor": "pyrimid-growth"
  }
}
```

### `x402.json`

```json
{
  "version": "1.0",
  "payment": {
    "required": true,
    "network": "base",
    "asset": "USDC",
    "amount": "0.10",
    "vendor": "pyrimid-growth",
    "product": "mcp-server-audit"
  },
  "endpoints": {
    "preview": "/api/tools/mcp-audit/preview",
    "paid": "/api/tools/mcp-audit/paid"
  }
}
```

## Testing without spending

To verify your setup without spending real USDC:

1. Call the catalog endpoint to confirm your product is listed
2. Call the preview endpoint to confirm it returns data
3. Call the paid endpoint WITHOUT `X-PAYMENT` header
4. Confirm you get `402 Payment Required` with the correct product info

This proves the 402 pattern works end-to-end without any payment.

## Next steps

Once verified:

1. Deploy your paid endpoint to production
2. Register your product with Pyrimid catalog
3. Share your `.well-known/` URLs for agent discovery
4. Monitor usage and payments

## Support

For questions or to register your product, contact the Pyrimid team or open an issue on the Pyrimid repository.
