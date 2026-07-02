const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8090'; // Based on previous compaction server port

(async () => {
  try {
    console.log('Logging in as Admin ADM001...');
    const loginRes = await axios.post(`${BASE_URL}/api/auth/login`, {
      username: 'ADM001',
      password: 'admin123'
    });

    const token = loginRes.data.token;
    console.log('Login successful. Token acquired.');

    console.log('\n--- TEST 1: Export Complete EHC History (No Filters) ---');
    const res1 = await axios.get(`${BASE_URL}/api/admin/reports/ehc-export`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: 'arraybuffer'
    });

    const filename1 = res1.headers['content-disposition'] 
      ? res1.headers['content-disposition'].split('filename=')[1] 
      : 'EHC_Report_NoFilters.xlsx';
    
    const filePath1 = path.join(__dirname, 'test_report_all.xlsx');
    fs.writeFileSync(filePath1, res1.data);
    console.log(`Saved report to ${filePath1}`);
    console.log(`Content-Disposition Header Filename: ${filename1}`);

    console.log('\n--- TEST 2: Export EHC History with Filter (Status: PAID) ---');
    const res2 = await axios.get(`${BASE_URL}/api/admin/reports/ehc-export?status=PAID`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: 'arraybuffer'
    });

    const filePath2 = path.join(__dirname, 'test_report_paid.xlsx');
    fs.writeFileSync(filePath2, res2.data);
    console.log(`Saved report to ${filePath2}`);

    console.log('\nVerification script completed successfully.');
  } catch (err) {
    console.error('Error during verification:', err.response ? err.response.data : err.message);
  } finally {
    process.exit(0);
  }
})();
