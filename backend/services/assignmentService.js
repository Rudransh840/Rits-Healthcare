const db = require('../config/db');
const notificationService = require('./notificationService');
const NOTIFICATION_TYPES = require('../constants/notificationTypes');
const notificationRouteBuilder = require('../utils/notificationRouteBuilder');

/**
 * Assigns the next HR user based on dynamic workload.
 *
 * Workload query:
 *   Count claims where:
 *     assigned_hr_id = employee.id
 *     status NOT IN ('PAID', 'REJECTED', 'HR_REJECTED', 'FINANCE_REJECTED', 'CANCELLED', 'CLOSED')
 *
 * Idempotency check:
 *   If assigned_hr_id IS NOT NULL, skip HR assignment.
 *
 * State version check:
 *   HR assignment only if status = 'PENDING'.
 *
 * Exclude claimant:
 *   excludeEmployeeDbId (claimant's integer id) so they don't review their own claim.
 *
 * @param {object} connection - active transaction connection
 * @param {number} excludeEmployeeDbId - employee id to exclude (claimant)
 * @param {number} claimId - the claim's id
 * @returns {Promise<number>} assigned HR employee's primary key (id)
 */
async function assignNextHR(connection, excludeEmployeeDbId, claimId) {
  // 1. Lock the claim row FOR UPDATE and perform idempotency and status checks
  const [[claim]] = await connection.query(
    'SELECT assigned_hr_id, status FROM claims WHERE id = ? FOR UPDATE',
    [claimId]
  );
  if (!claim) {
    throw new Error(`Claim with ID ${claimId} not found.`);
  }

  // Idempotency: If already assigned, return it immediately
  if (claim.assigned_hr_id !== null && claim.assigned_hr_id !== undefined) {
    return claim.assigned_hr_id;
  }

  // Version check: HR assignment only if status = 'PENDING'
  if (claim.status !== 'PENDING') {
    throw new Error(`Assignment aborted: Expected claim status to be 'PENDING', but current status is '${claim.status}'.`);
  }

  // 2. Lock active HR users FOR UPDATE
  const [hrs] = await connection.query(
    'SELECT id, name, employee_id FROM employees WHERE role = "HR" AND is_active = 1 FOR UPDATE'
  );

  if (!hrs || hrs.length === 0) {
    throw new Error('No active HR employees found for assignment.');
  }

  // Self-assignment prevention: remove request creator
  const eligibleHrs = hrs.filter(h => h.id !== excludeEmployeeDbId);
  if (eligibleHrs.length === 0) {
    throw new Error(
      'No eligible HR reviewer is currently available.'
    );
  }

  // 3. Calculate workloads for each eligible HR from the claims table
  const hrIds = eligibleHrs.map(h => h.id);
  const [workloads] = await connection.query(
    `SELECT assigned_hr_id, COUNT(*) as count 
     FROM claims 
     WHERE assigned_hr_id IN (?) 
       AND status NOT IN ('PAID', 'REJECTED', 'HR_REJECTED', 'FINANCE_REJECTED', 'CANCELLED', 'CLOSED') 
     GROUP BY assigned_hr_id`,
    [hrIds]
  );

  const workloadMap = {};
  hrIds.forEach(id => {
    workloadMap[id] = 0;
  });
  workloads.forEach(row => {
    workloadMap[row.assigned_hr_id] = row.count;
  });

  // Find min workload
  let minWorkload = Infinity;
  eligibleHrs.forEach(h => {
    if (workloadMap[h.id] < minWorkload) {
      minWorkload = workloadMap[h.id];
    }
  });

  const minWorkloadHrs = eligibleHrs.filter(h => workloadMap[h.id] === minWorkload);

  // Tie-breaker: random
  const chosenHr = minWorkloadHrs[Math.floor(Math.random() * minWorkloadHrs.length)];

  // Update claim with assigned HR
  await connection.query(
    'UPDATE claims SET assigned_hr_id = ? WHERE id = ?',
    [chosenHr.id, claimId]
  );

  // Update assignment tracker (legacy compatibility)
  await connection.query(
    'UPDATE assignment_tracker SET last_assigned_user_id = ?, updated_at = CURRENT_TIMESTAMP WHERE role_name = "HR"',
    [chosenHr.employee_id]
  );

  // Insert Audit Log
  await connection.query(
    'INSERT INTO audit_logs (employee_id, action, entity_type, entity_id, description) VALUES (?, "HR_ASSIGNED", "CLAIM", ?, ?)',
    [excludeEmployeeDbId, claimId, `Claim assigned dynamically to HR reviewer: ${chosenHr.name} (${chosenHr.employee_id}) with active workload count of ${minWorkload}.`]
  );

  // Insert Notification for assigned HR
  notificationService.createNotification({
    recipientId: chosenHr.id,
    claimId,
    notificationType: NOTIFICATION_TYPES.CLAIM_ASSIGNED,
    title: 'New Claim Assigned',
    message: `You have been assigned a new health checkup claim ID ${claimId} to review.`,
    actionUrl: notificationRouteBuilder.buildHrClaimUrl(claimId)
  });

  return chosenHr.id;
}

/**
 * Assigns the next Finance Preparer user based on dynamic workload.
 *
 * Workload query:
 *   Count claims where:
 *     assigned_finance_preparer_id = employee.id
 *     status IN ('FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED')
 *
 * Idempotency check:
 *   If assigned_finance_preparer_id IS NOT NULL, skip Finance assignment.
 *
 * State version check:
 *   Finance assignment only if status = 'HR_VERIFICATION_PENDING'.
 *
 * Exclude claimant:
 *   excludeEmployeeDbId (claimant's integer id) so they don't process their own claim.
 *
 * @param {object} connection - active transaction connection
 * @param {number} claimId - the claim's id
 * @returns {Promise<number>} assigned Finance employee's primary key (id)
 */
async function assignNextFinance(connection, claimId) {
  // 1. Lock the claim row FOR UPDATE and perform idempotency and status checks
  const [[claim]] = await connection.query(
    'SELECT employee_id, assigned_finance_preparer_id, status FROM claims WHERE id = ? FOR UPDATE',
    [claimId]
  );
  if (!claim) {
    throw new Error(`Claim with ID ${claimId} not found.`);
  }

  // Idempotency: If already assigned, return it immediately
  if (claim.assigned_finance_preparer_id !== null && claim.assigned_finance_preparer_id !== undefined) {
    return claim.assigned_finance_preparer_id;
  }

  // Version check: Finance assignment only if status is one of the expected statuses
  if (claim.status !== 'HR_VERIFICATION_PENDING' && claim.status !== 'FINANCE_REVIEW_PENDING' && claim.status !== 'FINANCE_PREPARER_CLARIFICATION_REQUIRED' && claim.status !== 'HR_APPROVED') {
    throw new Error(`Assignment aborted: Expected claim status to be 'HR_VERIFICATION_PENDING', 'FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', or 'HR_APPROVED', but current status is '${claim.status}'.`);
  }

  // Resolve claimant db id
  const [[claimant]] = await connection.query(
    'SELECT id FROM employees WHERE employee_id = ?',
    [claim.employee_id]
  );
  const claimantDbId = claimant ? claimant.id : null;

  // 2. Lock active FINANCE_PREPARER users FOR UPDATE
  const [finances] = await connection.query(
    'SELECT id, name, employee_id FROM employees WHERE role = "FINANCE_PREPARER" AND is_active = 1 FOR UPDATE'
  );

  if (!finances || finances.length === 0) {
    throw new Error('No active Finance Preparer employees found for assignment.');
  }

  // Self-assignment prevention: remove request creator
  const eligibleFinances = claimantDbId
    ? finances.filter(f => f.id !== claimantDbId)
    : finances;

  if (eligibleFinances.length === 0) {
    throw new Error(
      'No eligible Finance reviewer is currently available.'
    );
  }

  // 3. Calculate workloads for each eligible Finance Preparer from the claims table
  const financeIds = eligibleFinances.map(f => f.id);
  const [workloads] = await connection.query(
    `SELECT assigned_finance_preparer_id, COUNT(*) as count 
     FROM claims 
     WHERE assigned_finance_preparer_id IN (?) 
       AND status IN ('FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'HR_APPROVED') 
     GROUP BY assigned_finance_preparer_id`,
    [financeIds]
  );

  const workloadMap = {};
  financeIds.forEach(id => {
    workloadMap[id] = 0;
  });
  workloads.forEach(row => {
    workloadMap[row.assigned_finance_preparer_id] = row.count;
  });

  // Find min workload
  let minWorkload = Infinity;
  eligibleFinances.forEach(f => {
    if (workloadMap[f.id] < minWorkload) {
      minWorkload = workloadMap[f.id];
    }
  });

  const minWorkloadFinances = eligibleFinances.filter(f => workloadMap[f.id] === minWorkload);

  // Tie-breaker: random
  const chosenFinance = minWorkloadFinances[Math.floor(Math.random() * minWorkloadFinances.length)];

  // Update claim with assigned Finance Preparer
  await connection.query(
    'UPDATE claims SET assigned_finance_preparer_id = ? WHERE id = ?',
    [chosenFinance.id, claimId]
  );

  // Update assignment tracker (legacy compatibility)
  await connection.query(
    'UPDATE assignment_tracker SET last_assigned_user_id = ?, updated_at = CURRENT_TIMESTAMP WHERE role_name = "FINANCE_PREPARER"',
    [chosenFinance.employee_id]
  );

  // Insert Audit Log
  const actionTakerDbId = claimantDbId || 1;
  await connection.query(
    'INSERT INTO audit_logs (employee_id, action, entity_type, entity_id, description) VALUES (?, "FINANCE_PREPARER_ASSIGNED", "CLAIM", ?, ?)',
    [actionTakerDbId, claimId, `Claim assigned dynamically to Finance reviewer: ${chosenFinance.name} (${chosenFinance.employee_id}) with active workload count of ${minWorkload}.`]
  );

  // Insert Notification for assigned Finance Preparer
  notificationService.createNotification({
    recipientId: chosenFinance.id,
    claimId,
    notificationType: NOTIFICATION_TYPES.FINANCE_ASSIGNMENT,
    title: 'New Finance Claim Assigned',
    message: `You have been assigned a new claim ID ${claimId} to verify.`,
    actionUrl: notificationRouteBuilder.buildFinanceClaimUrl(claimId)
  });

  return chosenFinance.id;
}

async function lazyAssignUnassignedFinanceClaims() {
  const connection = await db.promise().getConnection();
  try {
    await connection.beginTransaction();

    // Find all claims that are in finance review statuses but have no assignee
    const [claims] = await connection.query(
      `SELECT id FROM claims 
       WHERE status IN ('FINANCE_REVIEW_PENDING', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'HR_APPROVED') 
         AND assigned_finance_preparer_id IS NULL 
       FOR UPDATE`
    );

    for (const c of claims) {
      try {
        await assignNextFinance(connection, c.id);
      } catch (err) {
        console.error(`Failed lazy assignment for claim ${c.id}:`, err.message);
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    console.error('Error during lazy assign of unassigned finance claims:', error);
  } finally {
    connection.release();
  }
}

module.exports = {
  assignNextHR,
  assignNextFinance,
  lazyAssignUnassignedFinanceClaims
};

