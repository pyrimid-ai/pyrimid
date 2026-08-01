import { NextRequest, NextResponse } from 'next/server';
import { getSeedProduct, paymentRequirement } from '@/lib/seed-products';
import { verifyPyrimidPaymentTx } from '@/lib/payment-verification';

type TargetType = 'github-repo' | 'package-registry' | 'mcp-endpoint' | 'api-endpoint' | 'web-service' | 'unknown';

type PaidToolCandidate = {
  name: string;
  price_usdc: number;
  reason: string;
};

type Lead = {
  target: string;
  score: number;
  signals: string[];
  pitch: string;
  suggested_product: string;
};

const LEAD_SEGMENTS: Record<string, Lead[]> = {
  mcp: [
    {
      target: 'remote MCP servers with data-heavy tools',
      score: 93,
      signals: ['already expose agent tool schemas', 'clear paid/free tool boundary', 'agent buyers can parse JSON'],
      pitch: 'Keep discovery and previews free, then gate high-cost analysis or export tools with x402 through Pyrimid.',
      suggested_product: 'paid MCP audit, enrichment, or export endpoint',
    },
    {
      target: 'MCP directories and registries',
      score: 84,
      signals: ['own discovery traffic', 'can route buyers to vendors', 'benefit from affiliate bps'],
      pitch: 'Add Pyrimid catalog metadata so directory traffic can convert into paid agent purchases.',
      suggested_product: 'paid listing enrichment or category scout',
    },
  ],
  'agent-frameworks': [
    {
      target: 'agent frameworks with plugin marketplaces',
      score: 88,
      signals: ['builders need monetization templates', 'SDK integration can be documented once', 'affiliate routing fits examples'],
      pitch: 'Ship a paid-tool starter that uses Base USDC 402 responses and a Pyrimid catalog entry.',
      suggested_product: 'framework paid-tool starter template',
    },
  ],
  'api-tools': [
    {
      target: 'AI API services with per-call compute or data cost',
      score: 91,
      signals: ['natural usage-based pricing', 'can start with one paid endpoint', 'agents can retry after 402'],
      pitch: 'Convert one expensive API call into a $0.05-$0.25 x402 product and publish agent discovery files.',
      suggested_product: 'paid API route with preview endpoint',
    },
  ],
};

function classifyTarget(rawUrl: string): TargetType {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return 'unknown';
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) return 'unknown';

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();
  if (host === 'github.com' || host === 'www.github.com') return 'github-repo';
  if (host.endsWith('npmjs.com') || host === 'jsr.io' || host.endsWith('.jsr.io')) return 'package-registry';
  if (path.includes('/mcp') || host.includes('mcp')) return 'mcp-endpoint';
  if (path.includes('/api') || host.startsWith('api.')) return 'api-endpoint';
  return 'web-service';
}

function targetSignals(targetType: TargetType, rawUrl: string) {
  const signals = ['agent-readable JSON response', 'stable HTTPS endpoint'];
  if (targetType === 'github-repo') signals.push('repository can publish .well-known files and install docs');
  if (targetType === 'package-registry') signals.push('package metadata and install instructions are machine-readable');
  if (targetType === 'mcp-endpoint') signals.push('existing tool surface can be split into preview and paid tools');
  if (targetType === 'api-endpoint') signals.push('per-call API value maps directly to x402 pricing');
  if (rawUrl.toLowerCase().includes('github.com/modelcontextprotocol')) signals.push('high MCP ecosystem relevance');
  return signals;
}

function paidToolCandidates(targetType: TargetType): PaidToolCandidate[] {
  const candidates: PaidToolCandidate[] = [
    {
      name: 'preview_summary',
      price_usdc: 0,
      reason: 'Free discovery output lets buyer agents decide whether the paid result is worth a call.',
    },
    {
      name: 'implementation_plan',
      price_usdc: 100000,
      reason: 'Actionable integration steps are a compact $0.10 paid result with low buyer risk.',
    },
  ];

  if (targetType === 'github-repo' || targetType === 'package-registry') {
    candidates.push({
      name: 'repo_monetization_audit',
      price_usdc: 250000,
      reason: 'Repository analysis can inspect README, package metadata, tools, and route candidates.',
    });
  }

  if (targetType === 'mcp-endpoint') {
    candidates.push({
      name: 'tool_pricing_matrix',
      price_usdc: 50000,
      reason: 'Existing tools can be ranked into free preview, low-cost paid, and premium paid tiers.',
    });
  }

  return candidates;
}

function catalogTemplate(targetType: TargetType, rawUrl: string) {
  return {
    vendor_id: 'vendor-slug-or-wallet',
    product_id: `${targetType.replace(/[^a-z0-9]+/g, '-')}-paid-tool`,
    endpoint: rawUrl,
    method: 'GET',
    network: 'base',
    asset: 'USDC',
    price_usdc: 100000,
    affiliate_bps: 2000,
    tags: ['mcp', 'x402', 'paid-tools', targetType],
    output_schema: {
      type: 'object',
      properties: {
        result: { type: 'object' },
        routed_by: { const: 'pyrimid' },
      },
      required: ['result'],
    },
  };
}

function normaliseSegment(rawSegment: string | undefined) {
  const segment = rawSegment?.trim().toLowerCase() || 'mcp';
  return Object.hasOwn(LEAD_SEGMENTS, segment) ? segment : 'mcp';
}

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
      const segment = normaliseSegment(query.segment);
      const leads = LEAD_SEGMENTS[segment];
      return {
        segment,
        leads: leads.map((lead, index) => ({
          rank: index + 1,
          ...lead,
          next_action: 'Find one live endpoint, draft a paid preview route, and submit catalog metadata to Pyrimid.',
          catalog_fit: {
            network: 'base',
            asset: 'USDC',
            recommended_price_usdc: index === 0 ? 100000 : 50000,
            affiliate_bps: 2000,
          },
        })),
        discovery_queries: [
          `site:github.com ${segment} "mcp" "tools"`,
          `site:github.com ${segment} "x402" OR "402 Payment Required"`,
          `site:github.com ${segment} "agents.txt" OR "llms.txt"`,
        ],
      };
    }
    case 'mcp-server-audit': {
      const url = query.url || 'https://example.com/mcp';
      const target_type = classifyTarget(url);
      return {
        audit: {
          url,
          target_type,
          readiness_score: target_type === 'unknown' ? 35 : target_type === 'web-service' ? 62 : 78,
          matched_signals: targetSignals(target_type, url),
          recommended_paid_tools: paidToolCandidates(target_type),
          pricing: {
            trial: '$0.02-$0.05 for low-cost lookups',
            standard: '$0.10-$0.25 for audits, enrichment, and export jobs',
            premium: '$0.50+ only when the endpoint performs expensive compute or uses paid data',
          },
          route_shape: {
            preview: '/api/preview/{tool}?target=...',
            paid: '/api/paid/{tool}?target=...',
            unpaid_behavior: 'return HTTP 402 with X-PAYMENT-REQUIRED and accepts[] metadata',
          },
          catalog_metadata: catalogTemplate(target_type, url),
          risks: [
            'Avoid gating all discovery; agents need a free preview to decide.',
            'Do not log X-PAYMENT headers or signed payment payloads.',
            'Keep product_id stable because buyer agents may cache it.',
          ],
          integration_steps: [
            'Publish a free preview route and a paid route with identical input parameters.',
            'Return deterministic JSON and document the output schema in catalog metadata.',
            'Add 402 response with x402 accepts[] metadata and Pyrimid vendor/product ids.',
            'Publish .well-known/agent.json, .well-known/x402.json, agents.txt, and llms.txt.',
            'Register the vendor/product in Pyrimid catalog and set affiliate_bps for distribution agents.',
          ],
        },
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
