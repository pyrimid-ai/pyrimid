export type VendorLeadSegment = 'mcp' | 'agent-frameworks' | 'api-tools';

export type VendorLead = {
  rank: number;
  segment: VendorLeadSegment;
  target: string;
  fit_score: number;
  score_breakdown: {
    pain: number;
    integration_ease: number;
    buyer_agent_value: number;
    distribution_fit: number;
  };
  why_now: string;
  pyrimid_angle: string;
  suggested_paid_product: string;
  example_discovery_queries: string[];
  first_outreach_angle: string;
  disqualification_flags: string[];
  next_step: string;
};

type LeadTemplate = Omit<VendorLead, 'rank' | 'segment'>;

const SEGMENTS: VendorLeadSegment[] = ['mcp', 'agent-frameworks', 'api-tools'];

const LEADS_BY_SEGMENT: Record<VendorLeadSegment, LeadTemplate[]> = {
  mcp: [
    {
      target: 'MCP servers with data-heavy tools',
      fit_score: 94,
      score_breakdown: { pain: 24, integration_ease: 24, buyer_agent_value: 24, distribution_fit: 22 },
      why_now: 'They already expose tool schemas, so adding a paid HTTP/x402 gate is mostly packaging and verification work.',
      pyrimid_angle: 'List the most expensive tool in the Pyrimid catalog with a visible affiliate split for agent distribution.',
      suggested_paid_product: 'Paid MCP search, enrichment, audit, export, or compliance check priced at $0.05-$0.50 per call.',
      example_discovery_queries: [
        'site:github.com "mcp server" "search" "api key"',
        'site:smithery.ai mcp data enrichment',
        'site:glama.ai mcp analytics api',
      ],
      first_outreach_angle: 'Your MCP server already has agent-readable tools; Pyrimid can add paid-tool discovery and Base USDC settlement without changing the free preview flow.',
      disqualification_flags: ['purely local tools', 'no hosted endpoint', 'no repeatable paid output', 'unclear data rights'],
      next_step: 'Ask for one high-cost tool route and a sample JSON output to turn into a 402-gated endpoint.',
    },
    {
      target: 'Hosted browser/scraping MCP servers',
      fit_score: 89,
      score_breakdown: { pain: 25, integration_ease: 20, buyer_agent_value: 23, distribution_fit: 21 },
      why_now: 'Scraping/browser sessions have direct infra cost and buyers understand per-run pricing.',
      pyrimid_angle: 'Use Pyrimid as the affiliate layer for agents that recommend scraping tools inside workflows.',
      suggested_paid_product: 'Paid scrape-and-summarize or lead-table export with a free schema/sample preview.',
      example_discovery_queries: [
        '"browser mcp" hosted scraping pricing',
        '"MCP" "scrape" "export" "API"',
        '"Playwright MCP" hosted service',
      ],
      first_outreach_angle: 'Agents need safe paid browser runs; a 402 preview/purchase flow lets them quote cost before spending.',
      disqualification_flags: ['ToS-risky scraping only', 'no rate limits', 'no audit log', 'unbounded runtime cost'],
      next_step: 'Confirm they can cap runtime/credits per call and return deterministic JSON receipts.',
    },
    {
      target: 'Vertical research MCP servers',
      fit_score: 84,
      score_breakdown: { pain: 21, integration_ease: 21, buyer_agent_value: 22, distribution_fit: 20 },
      why_now: 'Research outputs can be sold as discrete calls with clear buyer value.',
      pyrimid_angle: 'Catalog the paid research endpoint by vertical so buyer agents can compare price and schema.',
      suggested_paid_product: 'Paid market map, diligence brief, vendor shortlist, or risk scan.',
      example_discovery_queries: [
        '"MCP server" "market research"',
        '"MCP" "due diligence" API',
        '"MCP" "vendor" "research"',
      ],
      first_outreach_angle: 'Your research workflow can keep a free preview while monetizing full JSON reports per call.',
      disqualification_flags: ['manual-only fulfillment', 'no source citations', 'no consistent output schema'],
      next_step: 'Request a repeatable input schema and one redacted paid-output example.',
    },
  ],
  'agent-frameworks': [
    {
      target: 'Agent frameworks with plugin/tool marketplaces',
      fit_score: 91,
      score_breakdown: { pain: 22, integration_ease: 22, buyer_agent_value: 24, distribution_fit: 23 },
      why_now: 'They can embed Pyrimid discovery once and give every builder a paid-tool monetization rail.',
      pyrimid_angle: 'Make Pyrimid the default catalog/payment resolver for paid third-party tools.',
      suggested_paid_product: 'Framework-level paid-tool resolver with affiliate attribution to the framework.',
      example_discovery_queries: [
        '"agent framework" plugin marketplace tools',
        '"AI agent" "tool marketplace" SDK',
        '"agent framework" MCP integrations paid tools',
      ],
      first_outreach_angle: 'Pyrimid can turn your tool ecosystem into an agent-commerce channel with transparent affiliate splits.',
      disqualification_flags: ['closed ecosystem with no external tools', 'no server-side execution path', 'no marketplace/discovery roadmap'],
      next_step: 'Find the plugin/tool owner and propose a resolver demo using one seed paid endpoint.',
    },
    {
      target: 'No-code agent builders',
      fit_score: 86,
      score_breakdown: { pain: 20, integration_ease: 21, buyer_agent_value: 22, distribution_fit: 23 },
      why_now: 'No-code users want monetizable tools but usually do not want to build wallet/payment plumbing.',
      pyrimid_angle: 'Offer a built-in paid action block backed by Pyrimid catalog metadata.',
      suggested_paid_product: 'Paid action templates for enrichment, search, browser runs, and exports.',
      example_discovery_queries: [
        '"no-code agent" marketplace tools',
        '"AI workflow builder" paid actions',
        '"agent builder" "MCP" integrations',
      ],
      first_outreach_angle: 'A paid action block lets builders charge per call while buyer agents receive standard 402 metadata.',
      disqualification_flags: ['no custom HTTP actions', 'consumer-only chatbot positioning', 'no builder monetization'],
      next_step: 'Check whether their action builder supports custom headers and JSON response handling.',
    },
    {
      target: 'Agent hosting/runtime providers',
      fit_score: 82,
      score_breakdown: { pain: 19, integration_ease: 20, buyer_agent_value: 21, distribution_fit: 22 },
      why_now: 'Runtimes can meter paid external actions and expose receipts in execution logs.',
      pyrimid_angle: 'Add Pyrimid receipts to hosted run traces and route affiliate revenue to the runtime or builder.',
      suggested_paid_product: 'Hosted paid-action execution with spend caps, receipts, and catalog search.',
      example_discovery_queries: [
        '"agent runtime" hosted tools marketplace',
        '"agent hosting" MCP tools',
        '"AI agent platform" external actions billing',
      ],
      first_outreach_angle: 'Your runtime already enforces policies; Pyrimid adds a discoverable paid-tool marketplace and x402 receipts.',
      disqualification_flags: ['no external network calls', 'no per-run logs', 'no policy/spend controls'],
      next_step: 'Ask for a sandbox integration path and a demo with a $0.05 seed endpoint.',
    },
  ],
  'api-tools': [
    {
      target: 'AI APIs with clear per-call COGS',
      fit_score: 90,
      score_breakdown: { pain: 24, integration_ease: 23, buyer_agent_value: 22, distribution_fit: 21 },
      why_now: 'Per-call model, enrichment, and data costs map directly to x402 pricing.',
      pyrimid_angle: 'Expose one paid endpoint in Pyrimid so agents can discover and pay without a SaaS signup.',
      suggested_paid_product: 'Single-purpose enrichment, classification, extraction, or scoring API priced per request.',
      example_discovery_queries: [
        '"AI API" enrichment pricing per request',
        '"lead enrichment API" "AI" "pricing"',
        '"classification API" usage based pricing',
      ],
      first_outreach_angle: 'Buyer agents often cannot create SaaS accounts mid-run; x402 lets them pay per call with an auditable receipt.',
      disqualification_flags: ['requires long onboarding', 'contract-only pricing', 'no JSON API', 'no usage caps'],
      next_step: 'Pick one low-risk endpoint and return a 402 preview before requiring any account signup.',
    },
    {
      target: 'Data enrichment vendors',
      fit_score: 87,
      score_breakdown: { pain: 23, integration_ease: 21, buyer_agent_value: 22, distribution_fit: 21 },
      why_now: 'Agents frequently need one-off enrichment and do not want monthly subscriptions.',
      pyrimid_angle: 'Catalog sample enrichment routes and let affiliates recommend the best vendor per workflow.',
      suggested_paid_product: 'Company, contact, agent, repository, or domain enrichment by ID/domain/URL.',
      example_discovery_queries: [
        '"company enrichment API" "pay as you go"',
        '"contact enrichment" "API" "usage"',
        '"domain enrichment API" pricing',
      ],
      first_outreach_angle: 'Pyrimid can open a new buyer-agent channel for one-off enrichment calls with transparent per-call pricing.',
      disqualification_flags: ['PII/consent ambiguity', 'bulk-only minimums', 'no source freshness metadata'],
      next_step: 'Verify allowed use cases, output fields, freshness, and one paid-call price.',
    },
    {
      target: 'Niche compliance/risk APIs',
      fit_score: 83,
      score_breakdown: { pain: 22, integration_ease: 20, buyer_agent_value: 21, distribution_fit: 20 },
      why_now: 'Risk checks are approval-gated by nature and benefit from receipts and audit trails.',
      pyrimid_angle: 'List compact risk-check endpoints with clear schema, disclaimers, and per-call receipts.',
      suggested_paid_product: 'Sanctions, license, vendor-risk, repo-risk, or policy check API.',
      example_discovery_queries: [
        '"risk check API" usage based',
        '"vendor risk API" "pricing"',
        '"compliance API" "pay as you go"',
      ],
      first_outreach_angle: 'Approval-gated agents need auditable paid risk checks before taking external actions.',
      disqualification_flags: ['legal advice positioning', 'no explainability', 'no audit trail', 'enterprise-only procurement'],
      next_step: 'Ask for a narrow non-legal decision-support endpoint and a sample output schema.',
    },
  ],
};

export function normalizeVendorLeadSegment(segment: string | undefined): VendorLeadSegment {
  const normalized = segment?.trim().toLowerCase();
  return SEGMENTS.includes(normalized as VendorLeadSegment) ? (normalized as VendorLeadSegment) : 'mcp';
}

export function getVendorLeadDiscovery(segmentInput: string | undefined, limit = 3) {
  const segment = normalizeVendorLeadSegment(segmentInput);
  const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.floor(limit), 1), 5) : 3;
  const leads = LEADS_BY_SEGMENT[segment]
    .slice()
    .sort((a, b) => b.fit_score - a.fit_score)
    .slice(0, safeLimit)
    .map((lead, index): VendorLead => ({
      rank: index + 1,
      segment,
      ...lead,
    }));

  return {
    requested_segment: segmentInput || segment,
    normalized_segment: segment,
    supported_segments: SEGMENTS,
    scoring_model: {
      max_score: 100,
      components: ['pain', 'integration_ease', 'buyer_agent_value', 'distribution_fit'],
      note: 'Scores prioritize fast x402/Pyrimid integration paths with clear buyer-agent value.',
    },
    leads,
    recommended_next_action: leads[0]?.next_step || 'Pick a hosted API/MCP vendor with one repeatable high-value JSON endpoint.',
  };
}
