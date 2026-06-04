import { NextRequest, NextResponse } from 'next/server';
import { verifyPayment } from '@/lib/payment-verification';
import { getProduct } from '@/lib/seed-products';
import { getCatalog } from '@/lib/catalog';

function paymentRequired(req: NextRequest, product: NonNullable<ReturnType<typeof getProduct>>) {
  const auth = req.headers.get('authorization') || '';
  const payment = req.headers.get('x-payment') || '';
  const signature = req.headers.get('x-signature') || '';

  if (auth.startsWith('Bearer ')) {
    const token = auth.slice(7);
    if (verifyPayment(token, product.price)) {
      return false;
    }
  }

  if (payment && signature) {
    if (verifyPayment(payment, product.price, signature)) {
      return false;
    }
  }

  return true;
}

function classifyTarget(rawUrl: string): string {
  let parsed: URL | undefined;
  try {
    parsed = new URL(rawUrl);
  } catch {
    parsed = undefined;
  }

  const host = parsed?.hostname.toLowerCase() || '';
  const path = parsed?.pathname.toLowerCase() || '';

  if (host === 'github.com') return 'github-repo';
  if (host.includes('npmjs.com') || host.includes('jsr.io')) return 'package-registry';
  if (path.includes('/mcp') || host.includes('mcp')) return 'mcp-endpoint';
  if (path.includes('/api') || host.includes('api.')) return 'api-endpoint';
  return parsed ? 'web-service' : 'unknown';
}

function getTargetSignals(targetType: string): string[] {
  const signals: Record<string, string[]> = {
    'github-repo': ['stars', 'forks', 'recent commits', 'open issues', 'license', 'readme quality'],
    'package-registry': ['downloads', 'version', 'dependencies', 'maintenance', 'documentation'],
    'mcp-endpoint': ['tools available', 'resources', 'prompts', 'protocol version', 'latency'],
    'api-endpoint': ['endpoints', 'rate limits', 'auth methods', 'response time', 'docs'],
    'web-service': ['uptime', 'response time', 'features', 'pricing page', 'status page'],
    'unknown': ['url structure', 'content type', 'response headers'],
  };
  return signals[targetType] || signals['unknown'];
}

function getPaidToolCandidates(targetType: string): string[] {
  const candidates: Record<string, string[]> = {
    'github-repo': ['code-review-agent', 'issue-triage-bot', 'dependency-updater', 'security-scanner'],
    'package-registry': ['package-audit-tool', 'dependency-grapher', 'license-checker', 'vulnerability-scanner'],
    'mcp-endpoint': ['mcp-bridge', 'tool-composer', 'resource-aggregator', 'prompt-enhancer'],
    'api-endpoint': ['api-wrapper', 'data-transformer', 'rate-limit-handler', 'auth-proxy'],
    'web-service': ['monitoring-agent', 'data-extractor', 'form-filler', 'status-checker'],
    'unknown': ['generic-connector', 'exploration-agent', 'discovery-bot'],
  };
  return candidates[targetType] || candidates['unknown'];
}

function getPricingTiers(targetType: string): { tier: string; price: number; features: string[] }[] {
  const baseTiers = [
    { tier: 'free', price: 0, features: ['basic access', 'community support'] },
    { tier: 'pro', price: 10, features: ['full access', 'priority support', 'analytics'] },
    { tier: 'enterprise', price: 100, features: ['unlimited access', 'dedicated support', 'custom integrations', 'SLA'] },
  ];

  const targetFeatures: Record<string, Record<string, string[]>> = {
    'github-repo': {
      free: ['basic repo analysis', 'public repo access'],
      pro: ['advanced analysis', 'private repo access', 'automated PR reviews'],
      enterprise: ['custom workflows', 'team management', 'audit logs'],
    },
    'package-registry': {
      free: ['basic package info', 'public packages'],
      pro: ['dependency analysis', 'vulnerability scanning', 'license compliance'],
      enterprise: ['private registry support', 'custom policies', 'enterprise support'],
    },
    'mcp-endpoint': {
      free: ['basic tool access', 'rate limited'],
      pro: ['full tool access', 'higher rate limits', 'priority queue'],
      enterprise: ['unlimited access', 'dedicated endpoints', 'custom tools'],
    },
    'api-endpoint': {
      free: ['basic endpoints', '100 req/day'],
      pro: ['all endpoints', '10000 req/day', 'API key management'],
      enterprise: ['unlimited requests', 'dedicated infrastructure', 'custom endpoints'],
    },
    'web-service': {
      free: ['basic features', 'community support'],
      pro: ['all features', 'priority support', 'analytics'],
      enterprise: ['custom features', 'dedicated support', 'SLA'],
    },
    'unknown': {
      free: ['basic exploration'],
      pro: ['advanced exploration', 'data export'],
      enterprise: ['custom solutions', 'dedicated support'],
    },
  };

  const features = targetFeatures[targetType] || targetFeatures['unknown'];
  return baseTiers.map(tier => ({
    ...tier,
    features: features[tier.tier] || tier.features,
  }));
}

function getRouteShape(targetType: string): string[] {
  const shapes: Record<string, string[]> = {
    'github-repo': ['GET /repos/:owner/:repo', 'GET /repos/:owner/:repo/contents/*', 'POST /repos/:owner/:repo/issues'],
    'package-registry': ['GET /package/:name', 'GET /package/:name/versions', 'GET /package/:name/dependencies'],
    'mcp-endpoint': ['POST /mcp/tools/:toolName', 'GET /mcp/resources', 'POST /mcp/prompts'],
    'api-endpoint': ['GET /api/v1/:resource', 'POST /api/v1/:resource', 'PUT /api/v1/:resource/:id'],
    'web-service': ['GET /', 'GET /api/health', 'POST /api/webhook'],
    'unknown': ['GET /', 'POST /'],
  };
  return shapes[targetType] || shapes['unknown'];
}

function getCatalogMetadata(targetType: string): Record<string, unknown> {
  const metadata: Record<string, Record<string, unknown>> = {
    'github-repo': {
      category: 'source-control',
      tags: ['git', 'code', 'collaboration'],
      ecosystem: 'developer-tools',
    },
    'package-registry': {
      category: 'package-management',
      tags: ['npm', 'javascript', 'dependencies'],
      ecosystem: 'developer-tools',
    },
    'mcp-endpoint': {
      category: 'ai-integration',
      tags: ['mcp', 'ai', 'tools'],
      ecosystem: 'ai-agents',
    },
    'api-endpoint': {
      category: 'api-services',
      tags: ['rest', 'api', 'integration'],
      ecosystem: 'web-services',
    },
    'web-service': {
      category: 'web-services',
      tags: ['saas', 'web', 'service'],
      ecosystem: 'web-services',
    },
    'unknown': {
      category: 'unknown',
      tags: ['generic'],
      ecosystem: 'unknown',
    },
  };
  return metadata[targetType] || metadata['unknown'];
}

function getRisks(targetType: string): string[] {
  const risks: Record<string, string[]> = {
    'github-repo': ['abandoned project', 'license issues', 'security vulnerabilities', 'API changes'],
    'package-registry': ['malicious packages', 'dependency conflicts', 'breaking changes', 'supply chain attacks'],
    'mcp-endpoint': ['protocol changes', 'service downtime', 'rate limiting', 'data privacy'],
    'api-endpoint': ['API versioning', 'rate limits', 'auth changes', 'deprecation'],
    'web-service': ['service shutdown', 'pricing changes', 'data loss', 'compliance issues'],
    'unknown': ['unknown service', 'unreliable', 'security risks'],
  };
  return risks[targetType] || risks['unknown'];
}

function getIntegrationSteps(targetType: string): string[] {
  const steps: Record<string, string[]> = {
    'github-repo': [
      '1. Clone the repository',
      '2. Install dependencies',
      '3. Configure environment variables',
      '4. Set up CI/CD pipeline',
      '5. Deploy to production',
    ],
    'package-registry': [
      '1. Install the package via npm/yarn/pnpm',
      '2. Import in your project',
      '3. Configure as needed',
      '4. Run tests',
      '5. Deploy',
    ],
    'mcp-endpoint': [
      '1. Discover available tools via MCP protocol',
      '2. Authenticate with the endpoint',
      '3. Integrate tools into your agent',
      '4. Test tool invocations',
      '5. Monitor usage and costs',
    ],
    'api-endpoint': [
      '1. Get API key',
      '2. Read API documentation',
      '3. Make test requests',
      '4. Implement in your application',
      '5. Handle errors and rate limits',
    ],
    'web-service': [
      '1. Sign up for the service',
      '2. Configure webhook endpoints',
      '3. Integrate with your system',
      '4. Test the integration',
      '5. Monitor and maintain',
    ],
    'unknown': [
      '1. Explore the URL',
      '2. Identify the service type',
      '3. Determine integration approach',
      '4. Implement integration',
      '5. Test and validate',
    ],
  };
  return steps[targetType] || steps['unknown'];
}

export async function GET(
  req: NextRequest,
  { params }: { params: { product: string } }
) {
  const product = getProduct(params.product);
  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  if (paymentRequired(req, product)) {
    return NextResponse.json(
      {
        error: 'Payment required',
        product: product.name,
        price: product.price,
        currency: 'USDC',
        paymentUrl: `/api/v1/paid/${params.product}/pay`,
      },
      { status: 402 }
    );
  }

  const url = req.nextUrl.searchParams.get('url') || '';
  const targetType = classifyTarget(url);

  const response = {
    product: product.name,
    price: product.price,
    currency: 'USDC',
    target: {
      url,
      type: targetType,
      signals: getTargetSignals(targetType),
      paidToolCandidates: getPaidToolCandidates(targetType),
      pricingTiers: getPricingTiers(targetType),
      routeShape: getRouteShape(targetType),
      catalogMetadata: getCatalogMetadata(targetType),
      risks: getRisks(targetType),
      integrationSteps: getIntegrationSteps(targetType),
    },
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(response);
}

export async function POST(
  req: NextRequest,
  { params }: { params: { product: string } }
) {
  const product = getProduct(params.product);
  if (!product) {
    return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  }

  if (paymentRequired(req, product)) {
    return NextResponse.json(
      {
        error: 'Payment required',
        product: product.name,
        price: product.price,
        currency: 'USDC',
        paymentUrl: `/api/v1/paid/${params.product}/pay`,
      },
      { status: 402 }
    );
  }

  const body = await req.json();
  const url = body.url || '';
  const targetType = classifyTarget(url);

  const response = {
    product: product.name,
    price: product.price,
    currency: 'USDC',
    target: {
      url,
      type: targetType,
      signals: getTargetSignals(targetType),
      paidToolCandidates: getPaidToolCandidates(targetType),
      pricingTiers: getPricingTiers(targetType),
      routeShape: getRouteShape(targetType),
      catalogMetadata: getCatalogMetadata(targetType),
      risks: getRisks(targetType),
      integrationSteps: getIntegrationSteps(targetType),
    },
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(response);
}
