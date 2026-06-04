import { NextRequest, NextResponse } from 'next/server';
import { verifyPayment } from '@/lib/payment-verification';

function paymentRequired(req: NextRequest) {
  const auth = req.headers.get('authorization') || '';
  const payment = req.headers.get('x-payment') || '';
  const signature = req.headers.get('x-signature') || '';

  if (auth.startsWith('Bearer ')) {
    const token = auth.slice(7);
    if (verifyPayment(token, 10)) {
      return false;
    }
  }

  if (payment && signature) {
    if (verifyPayment(payment, 10, signature)) {
      return false;
    }
  }

  return true;
}

interface VendorLead {
  name: string;
  segment: string;
  rank: number;
  score: number;
  signals: string[];
  pitch: string;
  suggestedProduct: string;
  catalogFit: string;
  discoveryQueries: string[];
}

interface SegmentLeads {
  segment: string;
  leads: VendorLead[];
}

function generateSegmentLeads(segment: string): VendorLead[] {
  const leadsBySegment: Record<string, VendorLead[]> = {
    'ai-agents': [
      {
        name: 'AgentBase',
        segment: 'ai-agents',
        rank: 1,
        score: 92,
        signals: ['active development', 'growing community', 'API-first design', 'MCP support'],
        pitch: 'Integrate AgentBase for autonomous task execution with MCP compatibility',
        suggestedProduct: 'agent-connector-pro',
        catalogFit: 'high',
        discoveryQueries: ['AI agent platforms with MCP support', 'autonomous agent APIs', 'agent orchestration tools'],
      },
      {
        name: 'TaskFlow AI',
        segment: 'ai-agents',
        rank: 2,
        score: 85,
        signals: ['enterprise adoption', 'workflow automation', 'multi-model support'],
        pitch: 'Streamline workflows with TaskFlow AI agent integration',
        suggestedProduct: 'workflow-automator',
        catalogFit: 'medium',
        discoveryQueries: ['AI workflow automation', 'enterprise agent platforms', 'task orchestration AI'],
      },
    ],
    'developer-tools': [
      {
        name: 'CodePilot Pro',
        segment: 'developer-tools',
        rank: 1,
        score: 95,
        signals: ['high GitHub stars', 'active maintenance', 'VS Code extension', 'CI/CD integration'],
        pitch: 'Supercharge development with AI-powered code assistance',
        suggestedProduct: 'dev-assistant-premium',
        catalogFit: 'high',
        discoveryQueries: ['AI code completion tools', 'developer productivity platforms', 'code review automation'],
      },
      {
        name: 'DevOpsHub',
        segment: 'developer-tools',
        rank: 2,
        score: 78,
        signals: ['multi-cloud support', 'infrastructure as code', 'monitoring integration'],
        pitch: 'Simplify DevOps workflows with unified platform integration',
        suggestedProduct: 'devops-connector',
        catalogFit: 'medium',
        discoveryQueries: ['DevOps platforms', 'infrastructure automation tools', 'cloud management solutions'],
      },
    ],
    'data-platforms': [
      {
        name: 'DataStream Analytics',
        segment: 'data-platforms',
        rank: 1,
        score: 88,
        signals: ['real-time processing', 'scalable architecture', 'SQL interface', 'streaming support'],
        pitch: 'Unlock real-time insights with DataStream Analytics integration',
        suggestedProduct: 'data-pipeline-pro',
        catalogFit: 'high',
        discoveryQueries: ['real-time analytics platforms', 'streaming data processing', 'data pipeline tools'],
      },
      {
        name: 'WarehouseX',
        segment: 'data-platforms',
        rank: 2,
        score: 82,
        signals: ['cloud-native', 'columnar storage', 'query optimization', 'data lake support'],
        pitch: 'Modernize data warehousing with WarehouseX cloud platform',
        suggestedProduct: 'warehouse-connector',
        catalogFit: 'medium',
        discoveryQueries: ['cloud data warehouses', 'data lake platforms', 'analytics databases'],
      },
    ],
    'api-services': [
      {
        name: 'APIGate Pro',
        segment: 'api-services',
        rank: 1,
        score: 90,
        signals: ['high throughput', 'low latency', 'comprehensive docs', 'SDK availability'],
        pitch: 'Accelerate API integration with APIGate Pro platform',
        suggestedProduct: 'api-wrapper-premium',
        catalogFit: 'high',
        discoveryQueries: ['API gateway platforms', 'API management tools', 'microservices integration'],
      },
      {
        name: 'WebhookRelay',
        segment: 'api-services',
        rank: 2,
        score: 75,
        signals: ['reliable delivery', 'retry logic', 'webhook management', 'monitoring'],
        pitch: 'Ensure reliable webhook delivery with WebhookRelay service',
        suggestedProduct: 'webhook-connector',
        catalogFit: 'medium',
        discoveryQueries: ['webhook delivery services', 'event-driven architecture tools', 'webhook management platforms'],
      },
    ],
    'saas-platforms': [
      {
        name: 'SaaSConnect',
        segment: 'saas-platforms',
        rank: 1,
        score: 87,
        signals: ['wide integration network', 'marketplace', 'API-first', 'developer portal'],
        pitch: 'Expand SaaS ecosystem with SaaSConnect integration platform',
        suggestedProduct: 'saas-bridge-pro',
        catalogFit: 'high',
        discoveryQueries: ['SaaS integration platforms', 'API marketplaces', 'third-party integrations'],
      },
      {
        name: 'AppMarket',
        segment: 'saas-platforms',
        rank: 2,
        score: 80,
        signals: ['app marketplace', 'developer tools', 'revenue sharing', 'analytics'],
        pitch: 'List and monetize apps on AppMarket platform',
        suggestedProduct: 'marketplace-connector',
        catalogFit: 'medium',
        discoveryQueries: ['app marketplaces', 'SaaS app stores', 'platform monetization'],
      },
    ],
  };

  return leadsBySegment[segment] || [];
}

function getAllSegmentLeads(): SegmentLeads[] {
  const segments = ['ai-agents', 'developer-tools', 'data-platforms', 'api-services', 'saas-platforms'];
  return segments.map(segment => ({
    segment,
    leads: generateSegmentLeads(segment),
  }));
}

export async function GET(req: NextRequest) {
  if (paymentRequired(req)) {
    return NextResponse.json(
      {
        error: 'Payment required',
        price: 10,
        currency: 'USDC',
        paymentUrl: '/api/v1/paid/agentzone-search/pay',
      },
      { status: 402 }
    );
  }

  const segment = req.nextUrl.searchParams.get('segment') || '';
  const limit = parseInt(req.nextUrl.searchParams.get('limit') || '10', 10);

  let leads: VendorLead[];
  if (segment) {
    leads = generateSegmentLeads(segment);
  } else {
    const allSegments = getAllSegmentLeads();
    leads = allSegments.flatMap(s => s.leads);
  }

  // Sort by score descending and limit
  leads.sort((a, b) => b.score - a.score);
  leads = leads.slice(0, limit);

  const response = {
    query: {
      segment: segment || 'all',
      limit,
    },
    results: {
      total: leads.length,
      leads,
    },
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(response);
}

export async function POST(req: NextRequest) {
  if (paymentRequired(req)) {
    return NextResponse.json(
      {
        error: 'Payment required',
        price: 10,
        currency: 'USDC',
        paymentUrl: '/api/v1/paid/agentzone-search/pay',
      },
      { status: 402 }
    );
  }

  const body = await req.json();
  const segment = body.segment || '';
  const limit = body.limit || 10;

  let leads: VendorLead[];
  if (segment) {
    leads = generateSegmentLeads(segment);
  } else {
    const allSegments = getAllSegmentLeads();
    leads = allSegments.flatMap(s => s.leads);
  }

  // Sort by score descending and limit
  leads.sort((a, b) => b.score - a.score);
  leads = leads.slice(0, limit);

  const response = {
    query: {
      segment: segment || 'all',
      limit,
    },
    results: {
      total: leads.length,
      leads,
    },
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(response);
}
