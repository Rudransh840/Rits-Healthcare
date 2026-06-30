const db = require('../config/db');
const CLAIM_TYPES = require('../constants/claimTypes');


/**
 * Generates EHC report data for Admin
 * @param {object} filters - year, employeeId, status
 * @param {object} user - the authenticated user
 * @returns {Promise<object>} sheet configs and filename
 */
async function getAdminEHCReport(filters, user) {
  const { year, employeeId, status } = filters;

  // Build filters for ehc_master
  const masterWhereClauses = [];
  const masterParams = [];
  if (year) {
    masterWhereClauses.push('ehc_year = ?');
    masterParams.push(parseInt(year, 10));
  }
  if (employeeId) {
    masterWhereClauses.push('employee_id = ?');
    masterParams.push(employeeId.trim());
  }
  if (status) {
    masterWhereClauses.push('request_status = ?');
    masterParams.push(status.trim());
  }

  const masterWhereStr = masterWhereClauses.length > 0 
    ? 'WHERE ' + masterWhereClauses.join(' AND ') 
    : '';

  // Build filters for ehc_status_history joined with ehc_master
  const timelineWhereClauses = [];
  const timelineParams = [];
  if (year) {
    timelineWhereClauses.push('h.ehc_year = ?');
    timelineParams.push(parseInt(year, 10));
  }
  if (employeeId) {
    timelineWhereClauses.push('h.employee_id = ?');
    timelineParams.push(employeeId.trim());
  }
  if (status) {
    timelineWhereClauses.push('m.request_status = ?');
    timelineParams.push(status.trim());
  }

  const timelineWhereStr = timelineWhereClauses.length > 0 
    ? 'WHERE ' + timelineWhereClauses.join(' AND ') 
    : '';

  // Fetch EHC summary counts (Grouped by latest status)
  const summaryQuery = `
    SELECT request_status, COUNT(*) as count 
    FROM ehc_master
    ${masterWhereStr}
    GROUP BY request_status
  `;
  const [summaryRows] = await db.promise().query(summaryQuery, masterParams);

  // Fetch EHC timeline history
  const timelineQuery = `
    SELECT 
      h.employee_id,
      m.employee_name,
      m.claim_id,
      h.ehc_year,
      h.status,
      h.remarks,
      h.action_by,
      h.action_role,
      h.created_at
    FROM ehc_status_history h
    LEFT JOIN ehc_master m ON h.employee_id = m.employee_id AND h.ehc_year = m.ehc_year
    ${timelineWhereStr}
    ORDER BY h.employee_id ASC, h.created_at ASC
  `;
  const [timelineRows] = await db.promise().query(timelineQuery, timelineParams);

  // Form rows for Summary Sheet
  const summarySheetRows = summaryRows.map(row => [
    row.request_status || 'N/A',
    parseInt(row.count, 10) || 0
  ]);

  // Form rows for Timeline Sheet
  const timelineSheetRows = timelineRows.map(row => {
    const ts = row.created_at ? new Date(row.created_at).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).replace(',', '') : 'N/A';

    return [
      row.employee_id || 'N/A',
      row.employee_name || 'N/A',
      row.claim_id || 'N/A',
      row.ehc_year || 'N/A',
      row.status || 'N/A',
      row.remarks || 'N/A',
      row.action_by || 'N/A',
      row.action_role || 'N/A',
      ts
    ];
  });

  const d = new Date();
  const YYYY = d.getFullYear();
  const MM = String(d.getMonth() + 1).padStart(2, '0');
  const DD = String(d.getDate()).padStart(2, '0');
  const HH = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const SS = String(d.getSeconds()).padStart(2, '0');
  const filename = `EHC_Report_${YYYY}${MM}${DD}_${HH}${mm}${SS}.xlsx`;

  return {
    filename,
    sheets: [
      {
        name: 'EHC Summary',
        headers: ['EHC Status', 'Total Requests'],
        rows: summarySheetRows,
        isSummary: true,
        addTotalRow: true,
        hasMetadata: true,
        subtitle: 'Executive Health Checkup Report',
        generatedBy: user ? user.username : 'ADMIN',
        filtersText: `Year: ${year || 'ALL'} | Employee: ${employeeId || 'ALL'} | Status: ${status || 'ALL'}`
      },
      {
        name: 'EHC Timeline',
        headers: [
          'Employee ID',
          'Employee Name',
          'Claim ID',
          'EHC Year',
          'Status',
          'Remarks',
          'Action By',
          'Action Role',
          'Timestamp'
        ],
        rows: timelineSheetRows,
        isSummary: false,
        freezeHeader: true
      }
    ]
  };
}

/**
 * Generates approved claims report data for the logged-in Finance Preparer
 * @param {object} filters - fromDate, toDate, status
 * @param {object} user - the authenticated Finance user
 * @returns {Promise<object>} sheet config and filename
 */
async function getFinanceApprovedClaims(filters, user) {
  const preparerId = user ? user.id : null;
  const employeeId = user ? (user.employee_id || user.username) : null;

  const statusList = ['FINANCE_APPROVED', 'VOUCHER_GENERATED', 'SENT_TO_SAP', 'PAID'];

  let query = `
    SELECT 
      c.id AS claim_id,
      c.employee_id,
      e.name AS employee_name,
      COALESCE(c.hospital_name, h.hospital_name, 'N/A') AS hospital_name,
      c.claim_type,
      c.amount AS claim_amount,
      c.admissible_amount AS approved_amount,
      c.finance_remarks,
      c.payment_destination,
      c.status AS payment_status,
      (
        SELECT MAX(approved_at) 
        FROM approvals 
        WHERE claim_id = c.id AND action_taken = 'FINANCE_PREPARER_APPROVED'
      ) AS finance_approval_date
    FROM claims c
    JOIN employees e ON c.employee_id = e.employee_id
    LEFT JOIN hospitals h ON c.hospital_id = h.id
    WHERE c.assigned_finance_preparer_id = ?
      AND c.claim_type = ?
      AND c.status IN (?)
      AND c.employee_id != ?
  `;
  const params = [preparerId, CLAIM_TYPES.HEALTH_CHECKUP, statusList, employeeId];

  if (filters.fromDate) {
    query += ` AND COALESCE((SELECT MAX(approved_at) FROM approvals WHERE claim_id = c.id AND action_taken = 'FINANCE_PREPARER_APPROVED'), c.created_at) >= ?`;
    params.push(`${filters.fromDate} 00:00:00`);
  }

  if (filters.toDate) {
    query += ` AND COALESCE((SELECT MAX(approved_at) FROM approvals WHERE claim_id = c.id AND action_taken = 'FINANCE_PREPARER_APPROVED'), c.created_at) <= ?`;
    params.push(`${filters.toDate} 23:59:59`);
  }

  query += ` ORDER BY c.id DESC`;

  const [rows] = await db.promise().query(query, params);

  const mappedRows = rows.map(row => {
    const approvalDateFormatted = row.finance_approval_date ? new Date(row.finance_approval_date).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).replace(',', '') : 'N/A';

    return [
      row.claim_id || 'N/A',
      row.employee_id || 'N/A',
      row.employee_name || 'N/A',
      row.hospital_name || 'N/A',
      row.claim_type || 'N/A',
      row.claim_amount !== null ? parseFloat(row.claim_amount) : 0,
      row.approved_amount !== null ? parseFloat(row.approved_amount) : 0,
      row.finance_remarks || 'N/A',
      row.payment_destination || 'N/A',
      row.payment_status || 'N/A',
      approvalDateFormatted
    ];
  });

  const d = new Date();
  const YYYY = d.getFullYear();
  const MM = String(d.getMonth() + 1).padStart(2, '0');
  const DD = String(d.getDate()).padStart(2, '0');
  const filename = `My_Approved_Claims_${YYYY}-${MM}-${DD}.xlsx`;

  return {
    filename,
    sheets: [
      {
        name: 'Approved Claims',
        headers: [
          'Claim ID',
          'Employee ID',
          'Employee Name',
          'Hospital',
          'Checkup Type',
          'Claimed Amount',
          'Approved Amount',
          'Finance Remarks',
          'Payment Destination',
          'Claim Status',
          'Finance Approval Date'
        ],
        rows: mappedRows,
        isSummary: false,
        freezeHeader: true,
        hasMetadata: true,
        subtitle: 'My Approved Claims Report',
        generatedBy: user ? (user.name || user.username) : 'FINANCE',
        filtersText: `From: ${filters.fromDate || 'ALL'} | To: ${filters.toDate || 'ALL'}`
      }
    ]
  };
}

module.exports = {
  getAdminEHCReport,
  getFinanceApprovedClaims
};
