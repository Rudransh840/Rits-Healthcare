const { generateAuthorizationPDF } = require('../../../backend/services/latexGenerator');

async function test() {
  try {
    const opts = {
      claimRef: 'EHC-123456',
      employeeName: 'Rudra',
      employeeId: '200',
      designation: 'Manager',
      department: 'IT',
      hospitalName: 'Sample Hospital',
      hospitalAddress: '123 Main St',
      contactPerson: 'John Doe',
      hrOfficerName: 'HR Officer',
      ehcApprovedScope: 'SELF,SPOUSE,SON,DAUGHTER'
    };
    const result = await generateAuthorizationPDF(opts);
    console.log("SUCCESS:", result);
  } catch (err) {
    console.error("FAILURE:", err);
  } finally {
    process.exit(0);
  }
}

test();
