import { createServer } from 'node:http';

const port = Number(process.env.PORT || 8787);
const priceAtomicUsdc = 50000; // 0.05 USDC, 6-decimal USDC amount.

const catalogMetadata = {
  vendor_id: 'demo-paid-search',
  product_id: 'paid_search',
  description: 'Paid MCP-style search result with a reproducible x402 gate',
  category: 'search-scraping',
  tags: ['mcp', 'search', 'x402', 'paid-tools'],
  price_usdc: priceAtomicUsdc,
  affiliate_bps: 3000,
  endpoint: `http://localhost:${port}/api/paid/search`,
  network: 'base',
  asset: 'USDC',
};

function paymentRequirement() {
  return {
    x402Version: 2,
    accepts: [{
      scheme: 'exact',
      network: 'base',
      asset: 'USDC',
      amount: String(priceAtomicUsdc),
      payTo: '0x0000000000000000000000000000000000000001',
      resource: '/api/paid/search',
      description: 'One paid search result',
    }],
  };
}

function sendJson(response, status, body, extraHeaders = {}) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  response.end(JSON.stringify(body, null, 2));
}

const server = createServer((request, response) => {
  if (request.method === 'GET' && request.url === '/catalog.json') {
    return sendJson(response, 200, catalogMetadata);
  }

  if (request.method === 'GET' && request.url === '/api/paid/search') {
    const payment = request.headers['x-payment'] || request.headers['x-payment-tx'];
    if (!payment) {
      return sendJson(response, 402, {
        error: 'payment_required',
        message: 'Send a verified x402 payment proof and retry this request.',
        accepts: paymentRequirement().accepts,
      }, {
        'x-payment-required': JSON.stringify(paymentRequirement()),
      });
    }

    return sendJson(response, 200, {
      product_id: catalogMetadata.product_id,
      query: 'example',
      results: [{ title: 'Paid result', source: 'demo', relevance: 1 }],
      payment_proof_received: true,
    });
  }

  return sendJson(response, 404, { error: 'not_found' });
});

server.listen(port, () => {
  console.log(`Paid MCP-style demo listening on http://localhost:${port}`);
});
