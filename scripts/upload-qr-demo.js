/**
 * Script: upload-qr-demo.js
 * Reads qr.jpg from Downloads, converts to base64, then calls the admin API
 * to update the demo match with the custom QR image.
 */
const fs = require('fs');
const path = require('path');

const QR_FILE = path.join('C:\\Users\\Acer\\Downloads', 'qr.jpg');
const MATCH_ID = 'demo-match-2025';
const API_BASE = 'http://localhost:3000';

async function main() {
  // 1. Read and encode the QR image
  console.log('📂 Reading QR image from:', QR_FILE);
  const imgBuffer = fs.readFileSync(QR_FILE);
  const base64 = `data:image/jpeg;base64,${imgBuffer.toString('base64')}`;
  console.log(`✅ Image loaded — ${(imgBuffer.length / 1024).toFixed(1)} KB`);

  // 2. Login to get token
  console.log('\n🔐 Logging in as admin...');
  const loginRes = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin123' }),
  });
  const loginData = await loginRes.json();
  if (!loginData.success) {
    console.error('❌ Login failed:', loginData.error);
    process.exit(1);
  }
  const token = loginData.data.token;
  console.log('✅ Login successful');

  // 3. Get current match data
  console.log(`\n📋 Fetching match "${MATCH_ID}"...`);
  const matchRes = await fetch(`${API_BASE}/api/admin/matches/${MATCH_ID}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const matchData = await matchRes.json();
  if (!matchData.success) {
    console.error('❌ Match not found:', matchData.error);
    process.exit(1);
  }
  const match = matchData.data;
  console.log(`✅ Match found: "${match.name}"`);

  // 4. PATCH the match with custom QR image
  console.log('\n📤 Uploading custom QR image to match...');
  const patchRes = await fetch(`${API_BASE}/api/admin/matches/${MATCH_ID}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      payment: {
        ...match.payment,
        customQrImage: base64,
      },
    }),
  });
  const patchData = await patchRes.json();
  if (!patchData.success) {
    console.error('❌ Update failed:', patchData.error);
    process.exit(1);
  }

  console.log('✅ Custom QR image saved to match!');
  console.log('\n🌐 View the result at:');
  console.log(`   Vote page: ${API_BASE}/vote/${MATCH_ID}`);
  console.log(`   Admin:     ${API_BASE}/admin`);
}

main().catch(console.error);
