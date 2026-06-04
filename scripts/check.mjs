#!/usr/bin/env node

/**
 * No-spend verification script for paid MCP tool
 * Checks that the endpoint returns 402 with proper payment metadata
 * without actually making a payment.
 */

const BASE_URL = process.env.BASE_URL || 'https://pyrimid.ai';
const PRODUCT_ID = 'mcp-server-audit';
const VENDOR_ID = 'pyrimid-growth';
const NETWORK = 'base';
const ASSET = 'USDC';
const EXPECTED_PRICE = 0.10;
const EXPECTED_AFFILIATE_BPS = 4000;

async function check() {
  console.log(`\n🔍 Checking paid endpoint: ${BASE_URL}/api/v1/paid/${PRODUCT_ID}\n`);

  try {
    const response = await fetch(`${BASE_URL}/api/v1/paid/${PRODUCT_ID}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });

    const status = response.status;
    const headers = Object.fromEntries(response.headers.entries());
    
    console.log(`Status: ${status}`);
    console.log(`Headers:`, JSON.stringify(headers, null, 2));

    // Check status is 402
    if (status !== 402) {
      console.error(`❌ Expected status 402, got ${status}`);
      process.exit(1);
    }
    console.log('✅ Status is 402 Payment Required');

    // Check payment headers
    const checks = {
      'X-Payment-Required': headers['x-payment-required'] === 'true',
      'X-Pyrimid-Network': headers['x-pyrimid-network'] === NETWORK,
      'X-Pyrimid-Product': headers['x-pyrimid-product'] === PRODUCT_ID,
      'X-Pyrimid-Vendor': headers['x-pyrimid-vendor'] === VENDOR_ID
    };

    let allHeadersPass = true;
    for (const [header, passed] of Object.entries(checks)) {
      if (passed) {
        console.log(`✅ ${header} present and correct`);
      } else {
        console.error(`❌ ${header} missing or incorrect`);
        allHeadersPass = false;
      }
    }

    if (!allHeadersPass) {
      process.exit(1);
    }

    // Parse and check body
    const body = await response.json();
    console.log(`\nBody:`, JSON.stringify(body, null, 2));

    const bodyChecks = {
      'accepts[] includes USDC': Array.isArray(body.accepts) && body.accepts.includes('USDC'),
      'payTo present': typeof body.payTo === 'string' && body.payTo.length > 0,
      'vendorId correct': body.vendorId === VENDOR_ID,
      'productId correct': body.productId === PRODUCT_ID,
      'affiliateBps correct': body.affiliateBps === EXPECTED_AFFILIATE_BPS,
      'docs present': typeof body.docs === 'string',
      'catalog present': typeof body.catalog === 'string'
    };

    let allBodyPass = true;
    for (const [check, passed] of Object.entries(bodyChecks)) {
      if (passed) {
        console.log(`✅ ${check}`);
      } else {
        console.error(`❌ ${check}`);
        allBodyPass = false;
      }
    }

    if (!allBodyPass) {
      process.exit(1);
    }

    console.log(`\n✅ All checks passed! No spend required.`);
    console.log(`\nResult:`);
    console.log(JSON.stringify({
      catalogProduct: PRODUCT_ID,
      vendor: VENDOR_ID,
      network: NETWORK,
      asset: ASSET,
      price: `$${EXPECTED_PRICE.toFixed(2)}`,
      affiliateBps: EXPECTED_AFFILIATE_BPS,
      status: status,
      hasPaymentHeader: true,
      hasAccepts: true,
      noSpend: true
    }, null, 2));

  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
    process.exit(1);
  }
}

check();
