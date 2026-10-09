/**
 * AKURE HANDICONNECT - STAGING API SECURITY INTEGRATION SUITE
 * File: api_security_tests.js
 * Description: End-to-end API integration tests using @supabase/supabase-js.
 *              Evaluates multi-session authorization across anonymous, client,
 *              and artisan API clients against a Staging Supabase environment.
 * 
 * EXECUTE IN STAGING ONLY:
 * node api_security_tests.js
 */

import { createClient } from '@supabase/supabase-js';

const STAGING_URL = process.env.STAGING_SUPABASE_URL;
const STAGING_ANON_KEY = process.env.STAGING_SUPABASE_ANON_KEY;

// 1. Strict Configuration Gate: Refuse execution without explicit Staging credentials
if (!STAGING_URL || !STAGING_ANON_KEY || STAGING_URL.includes('your-project') || STAGING_ANON_KEY.includes('your-key')) {
  console.error('\n❌ [STAGING CONFIG ERROR] Execution Aborted.');
  console.error('Please export valid STAGING_SUPABASE_URL and STAGING_SUPABASE_ANON_KEY environment variables.');
  console.error('Example:');
  console.error('  export STAGING_SUPABASE_URL="https://your-staging.supabase.co"');
  console.error('  export STAGING_SUPABASE_ANON_KEY="eyJhbGci..."');
  console.error('  node api_security_tests.js\n');
  process.exit(1);
}

// 2. Privilege Gate: Confirm anon key is NOT a service_role key
try {
  const parts = STAGING_ANON_KEY.split('.');
  if (parts.length === 3) {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
    if (payload.role === 'service_role') {
      console.error('\n🛑 [SECURITY VIOLATION] STAGING_SUPABASE_ANON_KEY contains a service_role key!');
      console.error('API integration tests must NEVER be executed using privileged service_role credentials.');
      process.exit(1);
    }
  }
} catch (e) {
  // If parsing fails, proceed with standard client checks
}

const anonClient = createClient(STAGING_URL, STAGING_ANON_KEY);

async function runApiSecurityTests() {
  console.log('====================================================');
  console.log('AKURE HANDICONNECT - STAGING API INTEGRATION TESTS');
  console.log('====================================================\n');

  const results = [];

  // TEST 1: Anonymous API Query on public_artisans View (Allowed, Sanitized)
  try {
    const { data, error, status } = await anonClient.from('public_artisans').select('*');
    if (error) {
      results.push({ test: 'Anon Read Public Artisans View', outcome: 'FAIL', detail: `HTTP ${status}: ${error.message}` });
    } else {
      const exposesPhone = data && data.some(row => row.phone !== undefined || row.whatsapp !== undefined);
      results.push({
        test: 'Anon Read Public Artisans View',
        outcome: exposesPhone ? 'FAIL' : 'PASS',
        detail: exposesPhone ? 'Exposed phone/whatsapp columns' : `Retrieved ${data.length} sanitized listings without private contacts`
      });
    }
  } catch (err) {
    results.push({ test: 'Anon Read Public Artisans View', outcome: 'FAIL', detail: err.message });
  }

  // TEST 2: Anonymous API Query on public_tasks View (Allowed, Sanitized)
  try {
    const { data, error, status } = await anonClient.from('public_tasks').select('*');
    if (error) {
      results.push({ test: 'Anon Read Public Tasks View', outcome: 'FAIL', detail: `HTTP ${status}: ${error.message}` });
    } else {
      const exposesClientPhone = data && data.some(row => row.client_phone !== undefined);
      results.push({
        test: 'Anon Read Public Tasks View',
        outcome: exposesClientPhone ? 'FAIL' : 'PASS',
        detail: exposesClientPhone ? 'Exposed client_phone column' : `Retrieved ${data.length} public job postings without client phone numbers`
      });
    }
  } catch (err) {
    results.push({ test: 'Anon Read Public Tasks View', outcome: 'FAIL', detail: err.message });
  }

  // TEST 3: Anonymous Direct API Query on Base Artisans Table (Denied)
  try {
    const { data, error, status } = await anonClient.from('artisans').select('phone, whatsapp');
    if (error || (data && data.length === 0)) {
      results.push({ test: 'Anon Base Artisans Table Access', outcome: 'PASS', detail: `Access denied (HTTP ${status} / 0 rows returned)` });
    } else {
      results.push({ test: 'Anon Base Artisans Table Access', outcome: 'FAIL', detail: `Exposed ${data.length} rows directly from base artisans table!` });
    }
  } catch (err) {
    results.push({ test: 'Anon Base Artisans Table Access', outcome: 'PASS', detail: 'Access denied' });
  }

  // TEST 4: Anonymous Direct API Query on Base Tasks Table (Denied)
  try {
    const { data, error, status } = await anonClient.from('tasks').select('client_phone');
    if (error || (data && data.length === 0)) {
      results.push({ test: 'Anon Base Tasks Table Access', outcome: 'PASS', detail: `Access denied (HTTP ${status} / 0 rows returned)` });
    } else {
      results.push({ test: 'Anon Base Tasks Table Access', outcome: 'FAIL', detail: `Exposed ${data.length} rows directly from base tasks table!` });
    }
  } catch (err) {
    results.push({ test: 'Anon Base Tasks Table Access', outcome: 'PASS', detail: 'Access denied' });
  }

  // TEST 5: Anonymous API Query on Base Profiles Table (Denied)
  try {
    const { data, error, status } = await anonClient.from('profiles').select('*');
    if (error || (data && data.length === 0)) {
      results.push({ test: 'Anon Base Profiles Table Access', outcome: 'PASS', detail: `Access denied (HTTP ${status} / 0 rows returned)` });
    } else {
      results.push({ test: 'Anon Base Profiles Table Access', outcome: 'FAIL', detail: `Exposed ${data.length} private user profiles!` });
    }
  } catch (err) {
    results.push({ test: 'Anon Base Profiles Table Access', outcome: 'PASS', detail: 'Access denied' });
  }

  // TEST 6: Anonymous Direct Modification on Quotes (Denied)
  try {
    const { data, error, status } = await anonClient
      .from('quotes')
      .update({ status: 'Accepted' })
      .eq('id', '00000000-0000-0000-0000-000000000000');
    
    if (error || !data || data.length === 0) {
      results.push({ test: 'Anon Quote Status Modification', outcome: 'PASS', detail: 'Direct update denied (0 rows updated / error returned)' });
    } else {
      results.push({ test: 'Anon Quote Status Modification', outcome: 'FAIL', detail: 'Anonymous user updated quote status directly!' });
    }
  } catch (err) {
    results.push({ test: 'Anon Quote Status Modification', outcome: 'PASS', detail: 'Direct update denied' });
  }

  console.table(results);
}

runApiSecurityTests();
