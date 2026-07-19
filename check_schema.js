const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const [key, ...val] = line.split('=');
  if (key && val.length > 0) env[key.trim()] = val.join('=').trim();
});

async function run() {
  const payload = {
    student_id: '12345678-1234-1234-1234-123456789012',
    trainer_id: '12345678-1234-1234-1234-123456789012',
    score_amount: 10
  };
  const res = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/score_transactions`, {
    method: 'POST',
    headers: {
      'apikey': env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    },
    body: JSON.stringify(payload)
  });
  console.log(await res.text());
}
run();
