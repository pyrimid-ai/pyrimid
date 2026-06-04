# MCP Paid Tool Example

This example demonstrates how to create and use a paid MCP tool with x402 payment protocol and Pyrimid.

## Overview

The paid MCP tool follows this flow:
1. Client discovers the tool via agent.json or catalog
2. Client calls the paid endpoint without payment
3. Server returns 402 Payment Required with payment metadata
4. Client pays via USDC on Base network
5. Client retries with payment proof
6. Server verifies payment and returns the tool result

## Product: MCP Server Audit

- **Product ID**: `mcp-server-audit`
- **Vendor**: `pyrimid-growth`
- **Price**: $0.10 USDC
- **Network**: Base
- **Affiliate BPS**: 4000 (40%)

## No-Spend Verification

Test the paid endpoint without spending:

```bash
curl -i https://pyrimid.ai/api/v1/paid/mcp-server-audit
```

Expected response:
- Status: 402 Payment Required
- Headers: X-Payment-Required, X-Pyrimid-Network, X-Pyrimid-Product, X-Pyrimid-Vendor
- Body: accepts[], payTo, vendorId, productId, affiliateBps, docs, catalog

## Production Checklist

- [ ] Unpaid previews return 402 with clear payment instructions
- [ ] Product IDs are stable and versioned
- [ ] Rate limiting is implemented
- [ ] Logging does not expose sensitive payment data
- [ ] No-spend verification works before payment integration

## Verification Script

See `scripts/check.mjs` for a no-spend verification script.
