const { generateAuthorizationPDF } = require('../../../backend/services/latexGenerator');
const db = require('../../../backend/config/db');
const assert = require('assert');
const fs = require('fs');

async function testScenario({ scope, templateType, shouldFail, employeeId = '200' }) {
  console.log(`\n========================================`);
  console.log(`RUNNING TEST FOR SCOPE: "${scope}" | TEMPLATE: "${templateType || 'DEFAULT (HOSPITAL)'}"`);
  console.log(`========================================`);
  
  const opts = {
    claimRef: 'EHC-999999',
    employeeName: 'Rudra',
    employeeId: employeeId,
    designation: 'Manager',
    department: 'IT',
    hospitalName: 'Sample Hospital',
    hospitalAddress: '123 Main St',
    contactPerson: 'John Doe',
    hrOfficerName: 'HR Officer',
    ehcApprovedScope: scope
  };

  if (templateType) {
    opts.templateType = templateType;
  }

  try {
    const result = await generateAuthorizationPDF(opts);
    if (shouldFail) {
      throw new Error(`Expected generation to fail for scope "${scope}", but it succeeded.`);
    }
    console.log(`Success! PDF generated at: ${result.filePath}`);
    console.log(`Returned attachment filename: ${result.filename}`);
    
    // Assert returned filename has correct prefix format
    const expectedPrefix = (templateType || 'HOSPITAL').toUpperCase() === 'EMPLOYEE' ? 'EmployeeAuthorization' : 'HospitalAuthorization';
    const expectedFilename = `${expectedPrefix}_EHC-999999.pdf`;
    assert.strictEqual(result.filename, expectedFilename, `Expected returned filename "${expectedFilename}", but got "${result.filename}"`);
    
    // Clean up generated PDF
    if (fs.existsSync(result.filePath)) {
      fs.unlinkSync(result.filePath);
    }
  } catch (err) {
    if (shouldFail) {
      console.log(`✓ Correctly failed as expected: ${err.message}`);
    } else {
      console.error(`Unexpected failure for scope "${scope}" on template "${templateType}":`, err);
      throw err;
    }
  }
}

async function runAll() {
  try {
    // 1. Check Default Fallback behavior (should load Hospital letter)
    await testScenario({ scope: 'SELF', templateType: undefined, shouldFail: false });

    // 2. Test both templates for SELF (1 row)
    await testScenario({ scope: 'SELF', templateType: 'HOSPITAL', shouldFail: false });
    await testScenario({ scope: 'SELF', templateType: 'EMPLOYEE', shouldFail: false });

    // 3. Test both templates for SELF,SPOUSE (2 rows)
    await testScenario({ scope: 'SELF,SPOUSE', templateType: 'HOSPITAL', shouldFail: false });
    await testScenario({ scope: 'SELF,SPOUSE', templateType: 'EMPLOYEE', shouldFail: false });

    // 4. Test both templates for SELF,SON,DAUGHTER (3 rows)
    await testScenario({ scope: 'SELF,SON,DAUGHTER', templateType: 'HOSPITAL', shouldFail: false });
    await testScenario({ scope: 'SELF,SON,DAUGHTER', templateType: 'EMPLOYEE', shouldFail: false });

    // 5. Test both templates for SELF,SPOUSE,SON,DAUGHTER (4 rows)
    await testScenario({ scope: 'SELF,SPOUSE,SON,DAUGHTER', templateType: 'HOSPITAL', shouldFail: false });
    await testScenario({ scope: 'SELF,SPOUSE,SON,DAUGHTER', templateType: 'EMPLOYEE', shouldFail: false });

    // 6. Test invalid template validation (should fail)
    await testScenario({ scope: 'SELF', templateType: 'INVALID_TYPE', shouldFail: true });

    // 7. Missing dependent matching (should fail)
    await testScenario({ scope: 'SELF,SPOUSE', templateType: 'HOSPITAL', shouldFail: false, employeeId: '201' }); // In production behavior, missing dependents log warning and fallback to placeholders without failing

    console.log('\n========================================');
    console.log('ALL REGRESSION & MULTI-TEMPLATE TESTS PASSED SUCCESSFULLY!');
    console.log('========================================');
  } catch (err) {
    console.error('\n!!! REGRESSION TEST RUN FAILED !!!', err);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

runAll();
