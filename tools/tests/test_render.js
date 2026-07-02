const fs = require('fs');
const path = require('path');
const { generateAuthorizationPDF } = require('../../backend/services/latexGenerator');

// Base test options using the same dataset
const baseOpts = {
  claimRef: 'EHC-TEST-999',
  approvalDate: '02 July 2026',
  employeeName: 'John Doe',
  employeeId: 'EMP123',
  designation: 'Senior Software Engineer',
  department: 'Engineering',
  hospitalName: 'Apollo Hospital',
  hospitalAddress: '123 Hospital Lane, Gurugram',
  contactPerson: 'Dr. John Admin',
  hrOfficerName: 'HR Manager',
  ehcApprovedScope: 'SELF'
};

async function testSuccess() {
  console.log('\n========================================');
  console.log('TEST 1: Successful Compilation (Both Templates)');
  console.log('========================================');
  
  // Compile hospital template
  console.log('Compiling hospital template...');
  const hospResult = await generateAuthorizationPDF({ ...baseOpts, templateType: 'HOSPITAL' });
  console.log('Hospital compilation succeeded. PDF generated at:', hospResult.filePath);
  
  // Compile employee template
  console.log('\nCompiling employee template...');
  const empResult = await generateAuthorizationPDF({ ...baseOpts, templateType: 'EMPLOYEE' });
  console.log('Employee compilation succeeded. PDF generated at:', empResult.filePath);
  
  // Check that files are cleaned up on success (except the output PDFs)
  const tempDir = path.join(__dirname, '../../backend/temp');
  const tempFiles = fs.readdirSync(tempDir);
  console.log('Files left in temp dir:', tempFiles);
  
  // Test defaulting to hospital template if templateType is omitted
  console.log('\nCompiling with omitted templateType...');
  const defaultResult = await generateAuthorizationPDF({ ...baseOpts, templateType: undefined });
  console.log('Default compilation succeeded. PDF generated at:', defaultResult.filePath);
}

async function testValidationErrorUnresolved() {
  console.log('\n========================================');
  console.log('TEST 2: Validation Error - Unresolved Placeholders');
  console.log('========================================');
  
  const faultyOpts = { ...baseOpts, templateType: 'EMPLOYEE' };
  const tempPath = path.join(__dirname, '../../backend/templates', 'employee_authorization_letter.tex');
  const originalTemplate = fs.readFileSync(tempPath, 'utf-8');
  
  try {
    fs.writeFileSync(tempPath, originalTemplate + '\n\\noindent {{UNRESOLVED_TEST_PLACEHOLDER}} \n {{{TRIPLE_UNRESOLVED}}}', 'utf-8');
    await generateAuthorizationPDF(faultyOpts);
    throw new Error('FAIL: Expected unresolved placeholders error but succeeded.');
  } catch (err) {
    if (err.message.includes('FAIL: Expected')) {
      throw err;
    }
    console.log('Success: Correctly threw validation error:\n', err.message);
    if (err.message.includes('{{UNRESOLVED_TEST_PLACEHOLDER}}') && err.message.includes('{{{TRIPLE_UNRESOLVED}}}')) {
      console.log('Verification: Both double and triple unresolved placeholders detected together!');
    } else {
      throw new Error('FAIL: Missing specific placeholders in error message.');
    }
  } finally {
    // Restore original template
    fs.writeFileSync(tempPath, originalTemplate, 'utf-8');
    console.log('Restored template successfully.');
  }
}

async function testValidationErrorInvalidTerms() {
  console.log('\n========================================');
  console.log('TEST 3: Validation Error - Invalid values (undefined, null, NaN)');
  console.log('========================================');
  
  const faultyOpts = { ...baseOpts, employeeName: 'John undefined Doe', templateType: 'EMPLOYEE' };
  try {
    await generateAuthorizationPDF(faultyOpts);
    throw new Error('FAIL: Expected invalid term error but succeeded.');
  } catch (err) {
    if (err.message.includes('FAIL: Expected')) {
      throw err;
    }
    console.log('Success: Correctly threw validation error:\n', err.message);
    if (err.message.includes('invalid value: "undefined"')) {
      console.log('Verification: Invalid term detected before compiling!');
    } else {
      throw new Error('FAIL: Expected "undefined" term detection error.');
    }
  }
}

async function testCompilerFailureDiagnostics() {
  console.log('\n========================================');
  console.log('TEST 4: Compiler Failure log parsing & file preservation');
  console.log('========================================');
  
  const tempPath = path.join(__dirname, '../../backend/templates', 'employee_authorization_letter.tex');
  const originalTemplate = fs.readFileSync(tempPath, 'utf-8');
  const tempDir = path.join(__dirname, '../../backend/temp');
  
  try {
    fs.writeFileSync(tempPath, originalTemplate.replace('\\begin{document}', '\\begin{document}\n\\someUnknownMacro'), 'utf-8');
    
    // Make sure temp directory is empty before compiling so we can inspect preserved files
    fs.readdirSync(tempDir).forEach(f => {
      try { fs.unlinkSync(path.join(tempDir, f)); } catch(e) {}
    });
    
    try {
      await generateAuthorizationPDF({ ...baseOpts, templateType: 'EMPLOYEE' });
      throw new Error('FAIL: Expected LaTeX compilation error but succeeded.');
    } catch (err) {
      if (err.message.includes('FAIL: Expected')) {
        throw err;
      }
      console.log('Success: Correctly threw compiler failure error:\n', err.message);
      
      // Check if error contains context lines
      if (err.message.includes('! Undefined control sequence.') && err.message.includes('\\someUnknownMacro')) {
        console.log('Verification: Extracted LaTeX error matches exact compiler issue and contains context lines!');
      } else {
        throw new Error('FAIL: Extracted LaTeX error did not contain expected diagnostic info.');
      }
      
      // Verify files were preserved in temp/
      const tempFiles = fs.readdirSync(tempDir);
      console.log('Preserved files in temp directory on failure:', tempFiles);
      const hasTex = tempFiles.some(f => f.endsWith('.tex'));
      const hasLog = tempFiles.some(f => f.endsWith('.log'));
      const hasAux = tempFiles.some(f => f.endsWith('.aux'));
      const hasFdb = tempFiles.some(f => f.endsWith('.fdb_latexmk'));
      
      if (hasTex && hasLog && hasAux) {
        console.log('Verification: All auxiliary compilation files (.tex, .log, .aux) were preserved on failure!');
      } else {
        throw new Error('FAIL: Diagnostic files were not correctly preserved.');
      }
    }
  } finally {
    // Restore original template
    fs.writeFileSync(tempPath, originalTemplate, 'utf-8');
    console.log('Restored template successfully.');
  }
}

async function runAll() {
  try {
    await testSuccess();
    await testValidationErrorUnresolved();
    await testValidationErrorInvalidTerms();
    await testCompilerFailureDiagnostics();
    console.log('\n========================================');
    console.log('ALL LOCAL INTEGRATION TESTS PASSED SUCCESSFULLY!');
    console.log('========================================');
    process.exit(0);
  } catch (err) {
    console.error('\n!!! Test run failed:', err.message);
    process.exit(1);
  }
}

runAll();
