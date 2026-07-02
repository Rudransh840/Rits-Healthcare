const db = require('../../backend/config/db');
const jwt = require('jsonwebtoken');

(async () => {
  let cid = null;
  try {
    console.log('Checking database verification...');
    
    // Insert claim
    const [ins] = await db.promise().query(
      "INSERT INTO claims (employee_id, claim_type, amount, status, created_by) VALUES (5, 'Health Checkup', 2000, 'PENDING', 5)"
    );
    cid = ins.insertId;

    const check = async (expectedStatus, expectedOwner) => {
      const [[c]] = await db.promise().query('SELECT * FROM claims WHERE id = ?', [cid]);
      console.log(`Status: ${c.status} (Expected: ${expectedStatus}), Owner: ${c.current_owner} (Expected: ${expectedOwner})`);
      if (c.status !== expectedStatus || c.current_owner !== expectedOwner) {
        throw new Error(`Mismatched DB state! Got status: ${c.status}, owner: ${c.current_owner}`);
      }
    };

    // 1. Initial State
    await check('PENDING', 'HR');

    // 2. HR requests Employee Clarification
    const token = jwt.sign({ id: 2, username: 'HR001', role: 'HR' }, 'rites_enterprise_secret_key_2026');
    let res = await fetch('http://localhost:8090/api/files/approve/' + cid, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ status: 'EMPLOYEE_CLARIFICATION_REQUIRED', remarks: 'Need re-upload' })
    });
    console.log('Approve API call response status:', res.status);
    await check('EMPLOYEE_CLARIFICATION_REQUIRED', 'EMPLOYEE');

    // 3. Employee Resubmits docs
    const form = new FormData();
    form.append('checkupDate', '2026-06-15');
    form.append('spouseName', 'Spouse');
    form.append('hospitalName', 'Fortis');
    form.append('bill', new Blob(['fake bill'], { type: 'application/pdf' }), 'bill.pdf');
    form.append('summaryReport', new Blob(['fake summary'], { type: 'application/pdf' }), 'summary.pdf');

    const employeeToken = jwt.sign({ id: 5, username: 'EMP001', role: 'EMPLOYEE' }, 'rites_enterprise_secret_key_2026');
    let resUpload = await fetch('http://localhost:8090/api/files/upload-checkup-docs/' + cid, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + employeeToken
      },
      body: form
    });
    console.log('Upload checkup docs API call response status:', resUpload.status);
    await check('HR_VERIFICATION_PENDING', 'HR');

    console.log('\n======================================');
    console.log('OWNERSHIP & QUEUE DATABASE TESTS PASSED!');
    console.log('======================================');
  } catch (e) {
    console.error('TEST FAIL:', e.message);
    process.exit(1);
  } finally {
    if (cid) {
      await db.promise().query('DELETE FROM approvals WHERE claim_id = ?', [cid]);
      await db.promise().query('DELETE FROM audit_logs WHERE entity_type = "CLAIM" AND entity_id = ?', [cid]);
      await db.promise().query('DELETE FROM documents WHERE claim_id = ?', [cid]);
      await db.promise().query('DELETE FROM claims WHERE id = ?', [cid]);
    }
    process.exit(0);
  }
})();
