import { NextRequest, NextResponse } from 'next/server';
import { getSeedProduct, paymentRequirement } from '@/lib/seed-products';
import { verifyPyrimidPaymentTx } from '@/lib/payment-verification';

function paymentRequired(req: NextRequest, product: NonNullable<ReturnType<typeof getSeedProduct>>) {
  const requirement = paymentRequirement(product, req.url);
  return NextResponse.json(
    {
      error: 'payment_required',
      message: `Pay ${product.price_display} USDC on Base through Pyrimid, then retry with X-PAYMENT or X-PAYMENT-TX.`,
      accepts: [requirement],
      docs: 'https://pyrimid.ai/quickstart',
      catalog: 'https://pyrimid.ai/api/v1/catalog?source=pyrimid-seed',
    },
    {
      status: 402,
      headers: {
        'X-PAYMENT-REQUIRED': JSON.stringify(requirement),
        'X-Pyrimid-Vendor': product.vendor_id,
        'X-Pyrimid-Product': product.product_id,
        'Cache-Control': 'no-store',
      },
    }
  );
}

function safeUrl(raw: string) {
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

function slugFromUrl(raw: string) {
  const parsed = safeUrl(raw);
  const source = parsed?.hostname || raw.replace(/^https?:\/\//, '').split('/')[0] || 'mcp-server';
  return source
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'mcp-server';
}

function classifyMcpTarget(raw: string) {
  const parsed = safeUrl(raw);
  const text = raw.toLowerCase();
  const isRepo = /github\.com|gitlab\.com|bitbucket\.org|\.git(?:$|[?#])/.test(text);
  const likelyMcp = /\/mcp|\/sse|jsonrpc|modelcontextprotocol|server\.json|agents\.txt|llms\.txt/.test(text);

  return {
    kind: isRepo ? 'repository' : 'endpoint',
    host: parsed?.hostname || null,
    path: parsed?.pathname || null,
    likely_mcp_surface: likelyMcp,
    discovery_hints: [
      `${parsed?.origin || raw}/.well-known/agent.json`,
      `${parsed?.origin || raw}/agents.txt`,
      `${parsed?.origin || raw}/llms.txt`,
      `${parsed?.origin || raw}/server.json`,
    ],
  };
}

function mcpServerAudit(rawUrl: string) {
  const url = rawUrl || 'https://example.com/mcp';
  const slug = slugFromUrl(url);
  const target = classifyMcpTarget(url);
  const paidToolBase = `/api/v1/paid/${slug}`;
  const readinessScore = target.kind === 'repository'
    ? 72
    : target.likely_mcp_surface
      ? 82
      : 58;

  return {
    url,
    target,
    readiness_score: readinessScore,
    findings: [
      {
        severity: target.likely_mcp_surface ? 'info' : 'medium',
        area: 'discovery',
        finding: target.likely_mcp_surface
          ? 'Input already looks like an MCP or agent-readable surface.'
          : 'Input does not expose an obvious MCP path, so discovery files should be checked first.',
        fix: 'Publish agents.txt, llms.txt, server.json, and a stable catalog entry before asking buyer agents to pay.',
      },
      {
        severity: 'high',
        area: 'payment-replay',
        finding: 'Paid tools need resource-bound payment checks so one proof cannot unlock unrelated outputs.',
        fix: 'Bind vendorId, productId, amount, asset, network, and resource URL in verification before returning paid data.',
      },
      {
        severity: 'medium',
        area: 'conversion',
        finding: 'Buyer agents need a free preview with schema and sample output before they can choose a paid call.',
        fix: 'Expose a preview_* tool that returns price, schema, and a redacted sample of the paid response.',
      },
    ],
    monetization_summary: {
      best_first_product: 'paid_capability_audit',
      reason: 'A compact paid audit is easy for buyer agents to evaluate, has low marginal cost, and demonstrates the 402 retry flow without changing every MCP tool at once.',
      suggested_starting_price_usdc: 0.1,
      suggested_affiliate_bps: 2000,
    },
    recommended_paid_tools: [
      {
        tool: 'paid_capability_audit',
        why: 'Returns schema quality, missing discovery files, pricing candidates, and payment-readiness gaps.',
        route: `${paidToolBase}/capability-audit`,
        price_usdc: 0.1,
        output_schema: {
          type: 'object',
          required: ['target', 'findings', 'recommended_tools', 'risk_notes'],
          properties: {
            target: { type: 'string' },
            findings: { type: 'array', items: { type: 'object' } },
            recommended_tools: { type: 'array', items: { type: 'object' } },
            risk_notes: { type: 'array', items: { type: 'string' } },
          },
        },
      },
      {
        tool: 'paid_schema_enrichment',
        why: 'Turns a submitted MCP/server card into improved descriptions, examples, and buyer-agent metadata.',
        route: `${paidToolBase}/schema-enrichment`,
        price_usdc: 0.05,
        output_schema: {
          type: 'object',
          properties: {
            improved_tool_descriptions: { type: 'array' },
            catalog_patch: { type: 'object' },
          },
        },
      },
      {
        tool: 'paid_export_or_analysis',
        why: 'Good fit for servers with expensive data, scraping, enrichment, or model calls.',
        route: `${paidToolBase}/run`,
        price_usdc: 0.25,
        output_schema: {
          type: 'object',
          properties: {
            result: { type: 'object' },
            routed_by: { const: 'pyrimid' },
          },
        },
      },
    ],
    pricing: {
      starter: '$0.05 for metadata/schema enrichment',
      standard: '$0.10 for a paid audit or compact data lookup',
      premium: '$0.25+ for expensive enrichment, scraping, model calls, or compliance checks',
      rule_of_thumb: 'Price at 3x-10x marginal compute/data cost and keep a free preview tool for conversion.',
    },
    x402_route_shape: {
      unpaid_request: {
        method: 'GET',
        endpoint: `${paidToolBase}/capability-audit?url=${encodeURIComponent(url)}`,
        response_status: 402,
        response_body: {
          error: 'payment_required',
          accepts: [
            {
              x402Version: 2,
              scheme: 'exact',
              network: 'base',
              asset: 'USDC',
              maxAmountRequired: '0.10',
              resource: `${paidToolBase}/capability-audit?url=${encodeURIComponent(url)}`,
              vendorId: slug,
              productId: 'paid_capability_audit',
              affiliateBps: 2000,
              protocol: 'pyrimid',
            },
          ],
        },
      },
      paid_retry: {
        required_header: 'X-PAYMENT or X-PAYMENT-TX',
        success_status: 200,
        verification: 'Verify tx/proof covers the exact resource, amount, productId, vendorId, and Base USDC asset before returning paid output.',
      },
    },
    catalog_metadata: {
      vendor_id: slug,
      product_id: 'paid_capability_audit',
      description: `Paid MCP monetization audit for ${url}`,
      category: 'developer-tools',
      tags: ['mcp', 'x402', 'paid-tools', 'audit', 'pyrimid'],
      price_usdc: 100000,
      affiliate_bps: 2000,
      endpoint: `https://your-service.example${paidToolBase}/capability-audit`,
      network: 'base',
      asset: 'USDC',
    },
    risk_notes: [
      'Do not put private API keys, raw secrets, or wallet signing actions behind buyer-supplied prompts.',
      'Keep unpaid previews small enough to prove value without leaking the full paid result.',
      'Bind every payment proof to a resource URL to prevent replay across tools.',
      'Publish stable agents.txt, llms.txt, server.json, and catalog metadata so buyer agents can compare price and schema before paying.',
    ],
    validation_checks: [
      'Unpaid call returns HTTP 402 with accepts[0].network=base and accepts[0].asset=USDC.',
      'Paid retry with a valid proof returns HTTP 200 and includes routed_by=pyrimid.',
      'Catalog metadata price_usdc matches the 402 amount.',
      'Affiliate bps is explicit and within expected policy range.',
      'Output schema contains enough structure for agents to consume without scraping prose.',
    ],
    next_actions: [
      'Add a free preview_* MCP tool that returns schema, price, and sample output.',
      'Gate one high-value buy_* tool with x402/Pyrimid first.',
      'Publish catalog metadata and submit the product to Pyrimid discovery.',
      'Log productId, vendorId, resource, and tx hash for support and affiliate reconciliation.',
    ],
  };
}

const VENDOR_LEAD_SEGMENTS = {
  mcp: {
    summary: 'Best fit: remote MCP servers with expensive data access, enrichment, search, export, or analysis tools.',
    discovery_queries: [
      'site:github.com "Model Context Protocol" "tools"',
      'site:github.com "/mcp" "server.json"',
      'site:github.com "agents.txt" "llms.txt" "x402"',
    ],
    leads: [
      {
        target: 'Remote MCP servers with data-heavy tools',
        score: 94,
        signals: ['already have agent-facing schemas', 'natural preview/paid split', 'JSON output is buyer-agent friendly'],
        suggested_paid_product: 'paid_export_or_analysis',
        pitch: 'Keep discovery free, then gate high-value exports or analysis with x402 through Pyrimid.',
      },
      {
        target: 'MCP directories and registries',
        score: 86,
        signals: ['own discovery traffic', 'can route buyers to vendors', 'affiliate bps creates direct upside'],
        suggested_paid_product: 'paid_listing_enrichment',
        pitch: 'Add Pyrimid metadata so registry traffic can convert into paid agent purchases.',
      },
    ],
  },
  'agent-frameworks': {
    summary: 'Best fit: frameworks with plugin or tool marketplaces that can ship a paid-tool starter once.',
    discovery_queries: [
      'site:github.com agent framework marketplace tools',
      'site:github.com agent framework "plugin" "payments"',
      'site:github.com "x402" "agent framework"',
    ],
    leads: [
      {
        target: 'Agent frameworks with plugin marketplaces',
        score: 88,
        signals: ['developers need monetization templates', 'SDK integration can be documented once', 'examples drive vendor adoption'],
        suggested_paid_product: 'framework_paid_tool_starter',
        pitch: 'Ship a starter that returns HTTP 402, verifies Base USDC, and publishes Pyrimid catalog metadata.',
      },
    ],
  },
  'api-tools': {
    summary: 'Best fit: API wrappers where each call consumes paid data, scraping, search, or model inference.',
    discovery_queries: [
      'site:github.com "api wrapper" "AI" "pricing"',
      'site:github.com "paid API" "agents.txt"',
      'site:github.com "x402" "API"',
    ],
    leads: [
      {
        target: 'AI API services with per-call cost',
        score: 91,
        signals: ['usage-based value is already clear', 'one route can launch before a full marketplace', 'buyer agents can retry after 402'],
        suggested_paid_product: 'paid_api_lookup',
        pitch: 'Convert one expensive API call into a $0.05-$0.25 x402 product and publish agent discovery files.',
      },
    ],
  },
};

function vendorLeadDiscovery(rawSegment: string) {
  const segment = rawSegment || 'mcp';
  const selected = VENDOR_LEAD_SEGMENTS[segment as keyof typeof VENDOR_LEAD_SEGMENTS] || VENDOR_LEAD_SEGMENTS.mcp;

  return {
    segment,
    summary: selected.summary,
    scoring_fields: [
      'has agent-readable schema or docs',
      'has a costly or high-value output worth gating',
      'can publish a stable HTTPS paid endpoint',
      'can support Base USDC/x402 without KYC or manual invoicing',
      'benefits from affiliate distribution',
    ],
    leads: selected.leads.map((lead, index) => ({
      rank: index + 1,
      ...lead,
      catalog_fit: {
        network: 'base',
        asset: 'USDC',
        starting_price_usdc: index === 0 ? 0.1 : 0.05,
        affiliate_bps: 2000,
      },
      next_action: 'Verify a live endpoint, draft a free preview response, then submit a Pyrimid catalog entry for one paid tool.',
    })),
    discovery_queries: selected.discovery_queries,
    reject_signals: [
      'requires social spam, KYC, manual invoice, or off-platform negotiation',
      'cannot expose a stable HTTPS endpoint',
      'only sells subscriptions with no per-call value',
      'does not publish enough schema for buyer agents to evaluate',
    ],
  };
}

function payload(productId: string, req: NextRequest, proof: string) {
  const query = Object.fromEntries(req.nextUrl.searchParams.entries());

  switch (productId) {
    case 'mya-agent-enrichment': {
      const agent = query.agent || 'demo-agent';
      return {
        enrichment: {
          agent,
          category: 'developer-tools',
          agent_readable_summary: `${agent} can monetize API calls by exposing paid tools through x402 and listing them in the Pyrimid catalog.`,
          monetization_angle: 'Package one high-value tool as a paid MCP/API endpoint priced $0.05-$0.25 per call.',
          suggested_cta: 'Claim listing → add paid tool → route purchases through Pyrimid.',
        },
      };
    }
    case 'mya-category-scout': {
      const category = query.category || 'developer-tools';
      return {
        category,
        agents: [
          { name: 'MCP server vendors', fit: 'high', reason: 'Already expose tool interfaces; easiest path to paid tools.' },
          { name: 'AI API wrappers', fit: 'high', reason: 'Usage-based value maps cleanly to x402 per-call pricing.' },
          { name: 'agent directories', fit: 'medium', reason: 'Can route discovery traffic into paid vendor listings.' },
        ],
      };
    }
    case 'vendor-lead-discovery': {
      const segment = query.segment || 'mcp';
      return vendorLeadDiscovery(segment);
    }
    case 'mcp-server-audit': {
      const url = query.url || 'https://example.com/mcp';
      return {
        audit: mcpServerAudit(url),
      };
    }
    case 'x402-integration-plan': {
      const service = query.service || 'agent-api';
      return {
        plan: {
          service,
          route_shape: 'GET /api/paid/{tool} returns 402 until X-PAYMENT or X-PAYMENT-TX is supplied',
          payment_network: 'Base USDC',
          pyrimid_metadata: ['vendorId', 'productId', 'affiliateBps', 'endpoint', 'output_schema'],
          launch_checklist: ['publish llms.txt', 'publish agents.txt', 'submit MCP server card', 'list product in Pyrimid catalog'],
        },
      };
    }
    default:
      return { result: 'unknown_seed_product' };
  }
}

export async function GET(req: NextRequest, context: { params: Promise<{ product: string }> }) {
  const { product: productId } = await context.params;
  const product = getSeedProduct(productId);

  if (!product) {
    return NextResponse.json(
      { error: 'not_found', message: 'Unknown Pyrimid seed product', catalog: 'https://pyrimid.ai/api/v1/catalog' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  const proof = req.headers.get('x-payment-tx') || req.headers.get('x-payment');
  if (!proof) return paymentRequired(req, product);

  const verification = await verifyPyrimidPaymentTx(proof, product.price_usdc);
  if (!verification.valid) {
    return NextResponse.json(
      {
        error: 'payment_invalid',
        message: verification.reason || 'Payment could not be verified on Base',
        docs: 'https://pyrimid.ai/quickstart',
        proof: 'https://pyrimid.ai/proof',
      },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json({
    product_id: product.product_id,
    vendor_id: product.vendor_id,
    payment_tx: verification.txHash,
    payment_amount: verification.amount?.toString(),
    buyer: verification.buyer,
    ...payload(product.product_id, req, proof),
    routed_by: 'pyrimid',
    links: {
      docs: 'https://pyrimid.ai/quickstart',
      proof: 'https://pyrimid.ai/proof',
      stats: 'https://pyrimid.ai/stats',
      catalog: 'https://pyrimid.ai/api/v1/catalog',
    },
  }, { headers: { 'Cache-Control': 'no-store' } });
}
