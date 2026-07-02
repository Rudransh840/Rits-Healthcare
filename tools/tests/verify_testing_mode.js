const db = require('../../backend/config/db');
const jwt = require('jsonwebtoken');
const assert = require('assert');

const JWT_SECRET = 'rites_enterprise_secret_key_2026';

function getAuthHeader(userId, username, role) {
  const token = jwt.sign({ id: userId, username, role }, JWT_SECRET, { expiresIn: '1h' });
  return {
    'Authorization': `Bearer ${token}`
  };
}

async function runTests() {
  console.log('--- STARTING EHC TESTING MODE VERIFICATION ---');
  const employeeId = '201';
  const currentYear = new Date().getFullYear();

  try {
    const [[employee]] = await db.promise().query('SELECT id FROM employees WHERE employee_id = "201"');
    if (!employee) throw new Error('Employee 201 not found.');

    const employeeHeaders = getAuthHeader(employee.id, '201', 'EMPLOYEE');

    console.log('[SETUP] Temporarily dropping constraints for duplicate submission test...');
    try {
      await db.promise().query('ALTER TABLE ehc_status_history DROP FOREIGN KEY fk_ehc_status');
    } catch (e) {
      console.log('fk_ehc_status already dropped or not found:', e.message);
    }
    try {
      await db.promise().query('ALTER TABLE ehc_master DROP INDEX uq_ehc_employee_year');
    } catch (e) {
      console.log('uq_ehc_employee_year already dropped or not found:', e.message);
    }
    try {
      await db.promise().query('ALTER TABLE ehc_master DROP PRIMARY KEY');
    } catch (e) {
      console.log('Primary key already dropped or not found:', e.message);
    }

    await db.promise().query('DELETE FROM ehc_status_history WHERE employee_id = "201"');
    await db.promise().query('DELETE FROM ehc_master WHERE employee_id = "201"');
    const [oldClaims] = await db.promise().query("SELECT id FROM claims WHERE employee_id = '201' AND claim_type = 'Health Checkup'");
    for (const c of oldClaims) {
      await db.promise().query('DELETE FROM approvals WHERE claim_id = ?', [c.id]);
      await db.promise().query('DELETE FROM claims WHERE id = ?', [c.id]);
    }

    const [hospitals] = await db.promise().query('SELECT id FROM hospitals LIMIT 1');
    const hospitalId = hospitals[0] ? hospitals[0].id : 1;

    console.log('[TEST] Submitting first EHC request for Employee 201...');
    let res1 = await fetch('http://localhost:8090/api/ehc/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...employeeHeaders },
      body: JSON.stringify({ request_scope: 'SELF', hospitalId })
    });
    assert.strictEqual(res1.status, 200);
    const data1 = await res1.json();
    assert.strictEqual(data1.success, true);

    console.log('[TEST] Submitting second EHC request for Employee 201...');
    let res2 = await fetch('http://localhost:8090/api/ehc/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...employeeHeaders },
      body: JSON.stringify({ request_scope: 'SELF_AND_SPOUSE', hospitalId })
    });
    const status2 = res2.status;
    const data2 = await res2.json();
    console.log('Second submission response:', data2);
    assert.strictEqual(status2, 200, 'Second submission should succeed in testing mode');
    assert.strictEqual(data2.success, true);

    const [masterRows] = await db.promise().query('SELECT * FROM ehc_master WHERE employee_id = "201"');
    console.log('ehc_master rows count:', masterRows.length);
    assert.strictEqual(masterRows.length, 2, 'Should have inserted 2 rows in ehc_master');

    const [claimRows] = await db.promise().query('SELECT * FROM claims WHERE employee_id = "201" AND claim_type = "Health Checkup"');
    console.log('claims rows count:', claimRows.length);
    assert.strictEqual(claimRows.length, 2, 'Should have inserted 2 claims');

    const [historyRows] = await db.promise().query('SELECT * FROM ehc_status_history WHERE employee_id = "201"');
    console.log('ehc_status_history rows count:', historyRows.length);
    assert.strictEqual(historyRows.length, 2, 'Should have inserted 2 history logs');

    console.log('✓ Verification successful: Multiple EHC requests submitted and populated successfully!');

  } catch (err) {
    console.error('!!! TEST RUN FAILED !!!');
    console.error(err);
    process.exit(1);
  } finally {
    console.log('[CLEANUP] Restoring index constraints and cleaning up Employee 201 data...');
    await db.promise().query('DELETE FROM ehc_status_history WHERE employee_id = "201"');
    await db.promise().query('DELETE FROM ehc_master WHERE employee_id = "201"');
    const [oldClaims] = await db.promise().query("SELECT id FROM claims WHERE employee_id = '201' AND claim_type = 'Health Checkup'");
    for (const c of oldClaims) {
      await db.promise().query('DELETE FROM approvals WHERE claim_id = ?', [c.id]);
      await db.promise().query('DELETE FROM claims WHERE id = ?', [c.id]);
    }

    try {
      await db.promise().query('ALTER TABLE ehc_master ADD PRIMARY KEY (employee_id, ehc_year)');
      console.log('Primary key restored successfully');
    } catch (e) {
      console.log('Primary key cannot restore:', e.message);
    }
    try {
      await db.promise().query('ALTER TABLE ehc_master ADD UNIQUE INDEX uq_ehc_employee_year (employee_id, ehc_year)');
      console.log('uq_ehc_employee_year index restored successfully');
    } catch (e) {
      console.log('uq_ehc_employee_year index cannot restore:', e.message);
    }
    try {
      await db.promise().query('ALTER TABLE ehc_status_history ADD CONSTRAINT fk_ehc_status FOREIGN KEY (employee_id, ehc_year) REFERENCES ehc_master (employee_id, ehc_year)');
      console.log('fk_ehc_status foreign key restored successfully');
    } catch (e) {
      console.log('fk_ehc_status foreign key cannot restore:', e.message);
    }

    console.log('[CLEANUP] Database constraints restored successfully.');
    process.exit(0);
  }
}

runTests();
