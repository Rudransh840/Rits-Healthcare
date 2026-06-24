const db = require('../config/db');

/**
 * Fetches active employees assigned to a specific role, sorted alphabetically.
 * @param {string} role
 * @returns {Promise<string[]>}
 */
async function getEmployeesByRole(role) {
  const query = `
    SELECT employee_id 
    FROM employees 
    WHERE role = ? 
      AND is_active = 1 
    ORDER BY employee_id
  `;
  const [rows] = await db.promise().query(query, [role]);
  return rows.map(r => r.employee_id);
}

/**
 * Assigns the next HR user in a Round Robin fashion.
 *
 * Self-assignment prevention: pass the request creator's employee_id as
 * excludeEmployeeId so they are never assigned to review their own request.
 * Defaults to null so existing callers (ehcRoutes.js) need no changes.
 *
 * @param {string|null} excludeEmployeeId - employee_id to exclude from the eligible pool
 * @returns {Promise<string>} assigned employee_id
 */
async function assignNextHR(excludeEmployeeId = null) {
  const allHrList = await getEmployeesByRole('HR');
  if (allHrList.length === 0) {
    throw new Error('No active HR employees found for assignment.');
  }

  // Self-assignment prevention: remove the request creator from the eligible pool
  const hrList = excludeEmployeeId
    ? allHrList.filter(id => id !== excludeEmployeeId)
    : allHrList;

  if (hrList.length === 0) {
    throw new Error(
      'No eligible HR employees available for assignment. ' +
      'The only active HR user is the request creator and cannot review their own request. ' +
      'Please ensure at least one other active HR user exists in the system.'
    );
  }

  // Read the assignment tracker for the HR role
  const [trackerRows] = await db.promise().query(
    'SELECT last_assigned_user_id FROM assignment_tracker WHERE role_name = ?',
    ['HR']
  );

  // Round Robin within the eligible pool
  let nextHrId = hrList[0];
  if (trackerRows && trackerRows.length > 0 && trackerRows[0].last_assigned_user_id) {
    const lastId = trackerRows[0].last_assigned_user_id;
    const lastIndex = hrList.indexOf(lastId);
    if (lastIndex !== -1) {
      // Normal case: last assigned is in the eligible pool
      nextHrId = hrList[(lastIndex + 1) % hrList.length];
    } else {
      // last assigned is not in the eligible pool (excluded or deactivated);
      // pick the first eligible user that sorts after lastId, else wrap to first
      const firstAfter = hrList.find(id => id > lastId);
      nextHrId = firstAfter || hrList[0];
    }
  }

  // Persist the new assignment to the tracker
  await db.promise().query(
    'UPDATE assignment_tracker SET last_assigned_user_id = ?, updated_at = CURRENT_TIMESTAMP WHERE role_name = ?',
    [nextHrId, 'HR']
  );

  return nextHrId;
}

/**
 * Assigns the next Finance Preparer user in a Round Robin fashion.
 *
 * Self-assignment prevention: pass the request creator's employee_id as
 * excludeEmployeeId so they are never assigned to process their own request.
 * Defaults to null so existing callers (fileRoutes.js) need no changes.
 *
 * @param {string|null} excludeEmployeeId - employee_id to exclude from the eligible pool
 * @returns {Promise<string>} assigned employee_id
 */
async function assignNextFinance(excludeEmployeeId = null) {
  const allFinList = await getEmployeesByRole('FINANCE_PREPARER');
  if (allFinList.length === 0) {
    throw new Error('No active FINANCE_PREPARER employees found for assignment.');
  }

  // Self-assignment prevention: remove the request creator from the eligible pool
  const finList = excludeEmployeeId
    ? allFinList.filter(id => id !== excludeEmployeeId)
    : allFinList;

  if (finList.length === 0) {
    throw new Error(
      'No eligible Finance Preparer employees available for assignment. ' +
      'The only active Finance user is the request creator and cannot process their own request. ' +
      'Please ensure at least one other active Finance Preparer user exists in the system.'
    );
  }

  // Read the assignment tracker for the FINANCE_PREPARER role
  const [trackerRows] = await db.promise().query(
    'SELECT last_assigned_user_id FROM assignment_tracker WHERE role_name = ?',
    ['FINANCE_PREPARER']
  );

  // Round Robin within the eligible pool
  let nextFinId = finList[0];
  if (trackerRows && trackerRows.length > 0 && trackerRows[0].last_assigned_user_id) {
    const lastId = trackerRows[0].last_assigned_user_id;
    const lastIndex = finList.indexOf(lastId);
    if (lastIndex !== -1) {
      // Normal case: last assigned is in the eligible pool
      nextFinId = finList[(lastIndex + 1) % finList.length];
    } else {
      // last assigned is not in the eligible pool (excluded or deactivated);
      // pick the first eligible user that sorts after lastId, else wrap to first
      const firstAfter = finList.find(id => id > lastId);
      nextFinId = firstAfter || finList[0];
    }
  }

  // Persist the new assignment to the tracker
  await db.promise().query(
    'UPDATE assignment_tracker SET last_assigned_user_id = ?, updated_at = CURRENT_TIMESTAMP WHERE role_name = ?',
    [nextFinId, 'FINANCE_PREPARER']
  );

  return nextFinId;
}

module.exports = {
  assignNextHR,
  assignNextFinance
};
