import { NextRequest, NextResponse } from 'next/server';
import { getSeedProduct, paymentRequirement } from '@/lib/seed-products';
import { verifyPyrimidPaymentTx } from '@/lib/payment-verification';

type GitHubRepo = {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  pushed_at: string;
  language: string | null;
  topics?: string[];
};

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

const segmentQueries: Record<string, string> = {
  mcp: 'mcp server tools protocol stars:>10 pushed:>2025-01-01',
  'agent-frameworks': 'agent framework tools sdk stars:>50 pushed:>2025-01-01',
  'api-tools': 'ai api sdk tool calling stars:>25 pushed:>2025-01-01',
  x402: 'x402 payment api base usdc stars:>1 pushed:>2025-01-01',
};

function scoreLead(repo: GitHubRepo, segment: string) {
  const text = `${repo.full_name} ${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
  const signals = [
    text.includes('mcp') && 'MCP/tool protocol signal',
    text.includes('agent') && 'agent-facing developer audience',
    text.includes('api') && 'API surface suitable for per-call pricing',
    text.includes('payment') || text.includes('x402') || text.includes('usdc') ? 'payment/monetization keyword' : '',
    repo.stargazers_count >= 100 ? 'meaningful GitHub demand' : '',
  ].filter(Boolean);

  const score =
    Math.min(40, Math.floor(repo.stargazers_count / 10)) +
    (signals.length * 12) +
    (new Date(repo.pushed_at).getTime() > Date.now() - 1000 * 60 * 60 * 24 * 120 ? 12 : 0);

  return {
    segment,
    target: repo.full_name,
    url: repo.html_url,
    description: repo.description || 'No GitHub description provided.',
    language: repo.language,
    stars: repo.stargazers_count,
    last_pushed_at: repo.pushed_at,
    fit_score: Math.min(100, score),
    signals,
    suggested_pitch: 'List one high-value tool as an x402-paid endpoint and route discovery through the Pyrimid catalog.',
    next_action: `Open an issue or maintainer note proposing a $0.05-$0.25 paid tool for ${repo.name}.`,
  };
}

async function discoverVendorLeads(segment: string) {
  const query = segmentQueries[segment] || segmentQueries.mcp;
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=updated&order=desc&per_page=5`;

  try {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'pyrimid-vendor-lead-discovery',
      },
      next: { revalidate: 300 },
    });

    if (!response.ok) throw new Error(`GitHub search returned ${response.status}`);
    const data = await response.json() as { items?: GitHubRepo[] };
    const leads = (data.items || []).map((repo) => scoreLead(repo, segment));
    if (leads.length > 0) {
      return {
        source: 'github-search',
        search_url: url,
        leads,
      };
    }
  } catch (error) {
    return {
      source: 'fallback',
      warning: error instanceof Error ? error.message : 'GitHub search unavailable',
      search_url: url,
      leads: [
        { segment: 'mcp', target: 'MCP servers with data-heavy tools', fit_score: 86, signals: ['tool schema exists', 'per-call value'], suggested_pitch: 'Add optional x402 payment gate + Pyrimid catalog listing.' },
        { segment: 'agent-frameworks', target: 'Agent frameworks with marketplace/plugin systems', fit_score: 78, signals: ['developer distribution', 'plugin monetization'], suggested_pitch: 'Let builders sell tools to agents with Base USDC settlement.' },
        { segment: 'api-tools', target: 'AI API services with metered usage', fit_score: 74, signals: ['usage-based cost', 'API-native'], suggested_pitch: 'Turn API calls into agent-purchasable products.' },
      ],
    };
  }

  return {
    source: 'fallback',
    search_url: url,
    leads: [
      { segment, target: 'MCP/API vendors with active GitHub repos', fit_score: 70, signals: ['discoverable repo', 'tool/API surface'], suggested_pitch: 'Add a paid x402 route and publish Pyrimid catalog metadata.' },
    ],
  };
}

function auditMcpServer(url: string) {
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return 'unknown-host';
    }
  })();

  return {
    url,
    host,
    recommended_paid_tools: [
      { name: 'deep_search', price_usdc: '0.05', reason: 'Search and synthesis have clear per-call value and bounded output.' },
      { name: 'enrich_record', price_usdc: '0.10', reason: 'Data enrichment maps cleanly to usage-priced API calls.' },
      { name: 'export_report', price_usdc: '0.15', reason: 'Exported artifacts are easy for buyer agents to value and cache.' },
      { name: 'batch_analyze', price_usdc: '0.25', reason: 'Batch compute should be gated separately from free discovery.' },
    ],
    route_shape: {
      free_discovery: '/.well-known/agent.json and MCP server card expose free tool descriptions',
      paid_call: 'GET /api/paid/{tool}?input=... returns 402 until X-PAYMENT or X-PAYMENT-TX is supplied',
      payment: { network: 'base', asset: 'USDC', protocol: 'x402' },
    },
    catalog_metadata: {
      vendor_id: host.replace(/[^a-z0-9]+/gi, '-').toLowerCase(),
      product_id: 'mcp-paid-tool',
      endpoint: `${url.replace(/\/$/, '')}/api/paid/{tool}`,
      affiliate_bps: 3000,
      output_schema: { type: 'object', properties: { result: { type: 'object' }, routed_by: { const: 'pyrimid' } } },
    },
    risk_notes: [
      'Keep free discovery separate from paid execution so agents can inspect before paying.',
      'Return deterministic 402 accepts[] metadata; do not hide pricing in prose.',
      'Verify Base USDC payment server-side before executing expensive work.',
      'Avoid collecting private keys, seed phrases, wallet credentials, or OAuth tokens.',
    ],
    launch_checklist: [
      'Publish .well-known/agent.json with paid tool descriptors.',
      'Publish .well-known/x402.json with accepted network, asset, amount, and payTo address.',
      'Register product metadata in the Pyrimid catalog.',
      'Add affiliateBps so buyer/distribution agents can route traffic.',
      'Log payment tx hash and product id for support without storing secrets.',
    ],
  };
}

async function payload(productId: string, req: NextRequest, proof: string) {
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
      const discovery = await discoverVendorLeads(segment);
      return {
        segment,
        ...discovery,
        qualification_questions: [
          'Does the repo expose an API, MCP server, or agent tool surface?',
          'Is there a per-call cost, scarce data source, or compute-heavy action?',
          'Can one endpoint be priced independently without blocking free discovery?',
        ],
      };
    }
    case 'mcp-server-audit': {
      const url = query.url || 'https://example.com/mcp';
      return {
        audit: auditMcpServer(url),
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
    ...await payload(product.product_id, req, proof),
    routed_by: 'pyrimid',
    links: {
      docs: 'https://pyrimid.ai/quickstart',
      proof: 'https://pyrimid.ai/proof',
      stats: 'https://pyrimid.ai/stats',
      catalog: 'https://pyrimid.ai/api/v1/catalog',
    },
  }, { headers: { 'Cache-Control': 'no-store' } });
}
