const db = require('../../../backend/config/db');
const { generateAuthorizationPDF } = require('../../../backend/services/latexGenerator');

async function test() {
  try {
    const claimId = 336;
    
    const [[claim]] = await db.promise().query(
      'SELECT * FROM claims WHERE id = ?',
      [claimId]
    );
    if (!claim) {
      throw new Error(`Claim ${claimId} not found`);
    }

    const [[hospital]] = await db.promise().query(
      'SELECT hospital_name, email, contact_person, address FROM hospitals WHERE id = ?',
      [claim.hospital_id]
    );

    const [[employee]] = await db.promise().query(
      'SELECT id, name, email, department, employee_id, designation FROM employees WHERE employee_id = ?',
      [claim.employee_id]
    );

    const approvalDate = new Date().toLocaleDateString('en-IN', {
      day: '2-digit', month: 'long', year: 'numeric'
    });
    const claimRef = `EHC-${String(claim.id).padStart(6, '0')}`;
    const hospitalNameResolved = (hospital && hospital.hospital_name) || claim.hospital_name || 'Assigned Hospital';
    const hospitalAddr = (hospital && hospital.address) || '';

    const [[ehcMasterRec]] = await db.promise().query(
      'SELECT approved_scope, request_scope FROM ehc_master WHERE claim_id = ?',
      [claim.id]
    );
    const ehcApprovedScope = ehcMasterRec ? (ehcMasterRec.approved_scope || ehcMasterRec.request_scope || 'SELF') : 'SELF';

    const pdfBaseOpts = {
      claimRef,
      approvalDate,
      employeeName: employee ? employee.name : 'RITES Employee',
      employeeId: employee ? employee.employee_id : '',
      designation: employee ? (employee.designation || '') : '',
      department: employee ? (employee.department || '') : '',
      spouseName: claim.spouse_name || '',
      hospitalName: hospitalNameResolved,
      hospitalAddress: hospitalAddr,
      contactPerson: hospital ? (hospital.contact_person || '') : '',
      hrOfficerName: 'Test Approver',
      ehcApprovedScope: ehcApprovedScope,
    };

    console.log("Calling generateAuthorizationPDF with opts:", pdfBaseOpts);
    const res = await generateAuthorizationPDF(pdfBaseOpts);
    console.log("PDF Generation result:", res);

  } catch (err) {
    console.error("Test error:", err);
  } finally {
    process.exit(0);
  }
}

test();
