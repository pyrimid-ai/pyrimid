#!/usr/bin/env node

/**
 * Verification script for paid MCP tool with x402 and Pyrimid
 * 
 * This script verifies the 402 payment pattern without spending any real USDC.
 * It only calls public endpoints and checks for 402 Payment Required responses.
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const CATALOG_URL = `${BASE_URL}/api/v1/catalog`;
const PREVIEW_URL = `${BASE_URL}/api/tools/mcp-audit/preview?url=https://example.com/mcp`;
const PAID_URL = `${BASE_URL}/api/tools/mcp-audit/paid?url=https://example.com/mcp`;

async function checkCatalog() {
  console.log('\n📋 Checking catalog...');
  const res = await fetch(CATALOG_URL);
  if (!res.ok) {
    throw new Error(`Catalog returned ${res.status}`);
  }
  const catalog = await res.json();
  
  const product = catalog.find(p => p.id === 'mcp-server-audit');
  if (!product) {
    throw new Error('Product mcp-server-audit not found in catalog');
  }
  
  console.log(`  ✅ Product found: ${product.name}`);
  console.log(`     Price: ${product.price}`);
  console.log(`     Asset: ${product.asset}`);
  console.log(`     Network: ${product.network}`);
  console.log(`     Vendor: ${product.vendor}`);
  console.log(`     Affiliate BPS: ${product.affiliateBps}`);
  
  return product;
}

async function checkPreview() {
  console.log('\n🔍 Checking preview endpoint...');
  const res = await fetch(PREVIEW_URL);
  if (!res.ok) {
    throw new Error(`Preview endpoint returned ${res.status}`);
  }
  const data = await res.json();
  
  if (!data.preview) {
    throw new Error('Preview endpoint did not return preview data');
  }
  
  console.log('  ✅ Preview returned successfully');
  console.log(`     Type: ${data.type}`);
  console.log(`     Transport: ${data.transport}`);
  console.log(`     Tools: ${data.tools?.join(', ')}`);
  
  return data;
}

async function checkPaidWithoutPayment() {
  console.log('\n💳 Checking paid endpoint without payment header...');
  const res = await fetch(PAID_URL, {
    headers: {
      'Accept': 'application/json'
    }
  });
  
  if (res.status !== 402) {
    throw new Error(`Expected 402 Payment Required, got ${res.status}`);
  }
  
  const data = await res.json();
  
  if (data.error !== 'payment_required') {
    throw new Error(`Expected payment_required error, got ${data.error}`);
  }
  
  console.log('  ✅ Got 402 Payment Required');
  console.log(`     Product: ${data.product}`);
  console.log(`     Vendor: ${data.vendor}`);
  console.log(`     Network: ${data.network}`);
  console.log(`     Asset: ${data.asset}`);
  console.log(`     Price: ${data.price}`);
  console.log(`     Affiliate BPS: ${data.affiliateBps}`);
  
  // Check headers
  const hasPaymentHeader = res.headers.get('X-PAYMENT-REQUIRED') === 'true';
  const hasAccepts = res.headers.get('X-ACCEPTS') === 'application/json';
  
  console.log(`     X-PAYMENT-REQUIRED header: ${hasPaymentHeader ? '✅' : '❌'}`);
  console.log(`     X-ACCEPTS header: ${hasAccepts ? '✅' : '❌'}`);
  
  return {
    ...data,
    hasPaymentHeader,
    hasAccepts,
    noSpend: true
  };
}

async function main() {
  console.log('🚀 Starting verification...');
  console.log(`   Base URL: ${BASE_URL}`);
  
  try {
    const product = await checkCatalog();
    const preview = await checkPreview();
    const payment = await checkPaidWithoutPayment();
    
    console.log('\n✅ All checks passed!');
    console.log('\n📊 Summary:');
    console.log(JSON.stringify({
      catalogProduct: product.id,
      vendor: product.vendor,
      network: product.network,
      asset: product.asset,
      price: product.price,
      affiliateBps: product.affiliateBps,
      status: 402,
      hasPaymentHeader: payment.hasPaymentHeader,
      hasAccepts: payment.hasAccepts,
      noSpend: true
    }, null, 2));
    
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Verification failed:', err.message);
    process.exit(1);
  }
}

main();
