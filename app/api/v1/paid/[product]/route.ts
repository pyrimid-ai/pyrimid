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
      const segment = String(query.segment || 'mcp').toLowerCase();
      const segmentProfiles: Record<string, { query: string; targets: Array<{ name: string; fit: number; reason: string; offer: string }> }> = {
        mcp: {
          query: 'topic:mcp OR "Model Context Protocol" payments OR api',
          targets: [
            {
              name: 'MCP servers with paid or data-heavy tools',
              fit: 92,
              reason: 'They already expose machine-callable tools, so adding x402 pricing is a small protocol step instead of a product rewrite.',
              offer: 'Add one paid high-value tool, publish agents.txt/llms.txt, then list the endpoint in Pyrimid with affiliateBps.',
            },
            {
              name: 'MCP directories and registries',
              fit: 84,
              reason: 'They sit on discovery traffic and can monetize tool routing without owning every vendor endpoint.',
              offer: 'Use PyrimidResolver for paid-tool recommendations and attach a registry-level affiliate ID.',
            },
          ],
        },
        'agent-frameworks': {
          query: '"agent framework" marketplace OR tools TypeScript Python',
          targets: [
            {
              name: 'Agent frameworks with plugin or tool marketplaces',
              fit: 89,
              reason: 'A framework-level resolver can route many downstream agents through Pyrimid with one SDK integration.',
              offer: 'Embed PyrimidResolver as an optional paid-tool fallback and expose affiliate attribution in config.',
            },
            {
              name: 'Vertical agent templates',
              fit: 78,
              reason: 'Templates for finance, research, sales, or support often need paid APIs and can benefit from default curated products.',
              offer: 'Ship a curated product list for the vertical and include purchase headers with a template affiliate ID.',
            },
          ],
        },
        'api-tools': {
          query: '"API" "per call" "AI" pricing OR credits',
          targets: [
            {
              name: 'AI API wrappers with visible compute cost',
              fit: 86,
              reason: 'Usage-based APIs map cleanly to x402 402 challenges and per-call USDC pricing.',
              offer: 'Gate the premium route with Pyrimid middleware and list the endpoint as an agent-buyable product.',
            },
            {
              name: 'Data enrichment APIs',
              fit: 81,
              reason: 'Lead, wallet, domain, and document enrichment APIs are easy for buyer agents to value before purchase.',
              offer: 'Expose a paid sample endpoint, publish output_schema, and set affiliateBps high enough to motivate distribution.',
            },
          ],
        },
      };
      const profile = segmentProfiles[segment] || segmentProfiles.mcp;
      return {
        segment,
        scoring_criteria: [
          'machine-callable API or tool surface',
          'clear per-call value or compute/data cost',
          'public docs that buyer agents can parse',
          'low integration lift for x402 402 responses',
          'distribution benefit from affiliate routing',
        ],
        github_search_query: profile.query,
        leads: profile.targets.map((target, index) => ({
          rank: index + 1,
          target: target.name,
          fit_score: target.fit,
          why_now: target.reason,
          recommended_offer: target.offer,
          first_contact: `You already have an agent-callable surface. Pyrimid can turn one high-value endpoint into a paid x402 product and let affiliate agents route buyers to it.`,
          evidence_to_collect: ['pricing page or cost signal', 'API/tool docs', 'auth model', 'sample response', 'existing agent users'],
        })),
        next_action: 'Run the GitHub search query, pick repos with recent commits and public API docs, then pitch one narrow paid endpoint rather than a full marketplace rewrite.',
      };
    }
    case 'mcp-server-audit': {
      const url = String(query.url || 'https://example.com/mcp');
      const host = (() => {
        try {
          return new URL(url).hostname;
        } catch {
          return 'unknown-host';
        }
      })();
      return {
        audit: {
          url,
          host,
          monetization_score: host === 'unknown-host' ? 52 : 78,
          recommended_paid_tools: [
            { tool: 'search', price: '$0.01-$0.05', rationale: 'Low-cost discovery call that can stay cheap enough for agent loops.' },
            { tool: 'enrich', price: '$0.05-$0.25', rationale: 'Adds proprietary or compute-heavy value after a free search result.' },
            { tool: 'export', price: '$0.02-$0.10', rationale: 'Turns accumulated state into a reusable artifact.' },
            { tool: 'analyze', price: '$0.10-$0.50', rationale: 'Best candidate for paid calls when it uses model, data, or long-running compute.' },
          ],
          pricing_model: 'Keep discovery free, gate enriched or compute-heavy calls behind x402, and price in small Base USDC increments so buyer agents can retry safely.',
          buyer_agent_contract: {
            unpaid_response: 'HTTP 402 with x402 accepts[] metadata and Cache-Control: no-store',
            paid_retry_headers: ['X-PAYMENT', 'X-PAYMENT-TX', 'X-Affiliate-ID'],
            discovery_files: ['/.well-known/agent.json', '/agents.txt', '/llms.txt'],
          },
          integration_steps: [
            'Add 402 response with x402 accepts[] metadata',
            'Register vendor/product in Pyrimid catalog',
            'Expose tool schema in MCP server card',
            'Add affiliateBps for distribution agents',
          ],
          blockers_to_check: [
            'private-key custody must stay outside the MCP server',
            'free tools should not be accidentally blocked by affiliate middleware',
            'paid endpoints need deterministic output_schema for buyer agents',
            'errors should distinguish missing payment from invalid payment proof',
          ],
          minimum_pr_scope: 'Add one paid tool path plus docs and smoke tests before attempting full-server monetization.',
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
