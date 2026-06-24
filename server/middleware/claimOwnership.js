const db = require('../config/db');

/**
 * Helper to check if the user is authorized to perform action on the claim.
 * @param {number|string} claimId 
 * @param {object} user 
 * @returns {Promise<boolean>}
 */
async function checkClaimOwnership(claimId, user) {
  // Admins see and do everything
  if (user.role === 'ADMIN') {
    return true;
  }

  // Fetch the claim details to check type
  const [[claim]] = await db.promise().query(
    'SELECT employee_id, claim_type FROM claims WHERE id = ?',
    [claimId]
  );

  if (!claim) {
    return false;
  }

  // Non-EHC claims are not subject to round-robin isolation
  if (claim.claim_type !== 'Health Checkup') {
    return true;
  }

  // Resolve assignment from ehc_master
  const [[ehcMaster]] = await db.promise().query(
    'SELECT assigned_hr_id, assigned_finance_id FROM ehc_master WHERE claim_id = ?',
    [claimId]
  );

  if (!ehcMaster) {
    return true; // fallback if ehc_master record is missing
  }

  // HR ownership validation
  if (user.role === 'HR') {
    if (ehcMaster.assigned_hr_id && ehcMaster.assigned_hr_id !== user.employee_id) {
      return false;
    }
  }

  // Finance ownership validation
  if (user.role === 'FINANCE_PREPARER') {
    if (ehcMaster.assigned_finance_id && ehcMaster.assigned_finance_id !== user.employee_id) {
      return false;
    }
  }

  return true;
}

/**
 * Middleware to verify user ownership of the claim being acted upon.
 */
const verifyClaimOwnership = async (req, res, next) => {
  try {
    const { id, claimId, voucherId } = req.params;
    let resolvedClaimId = id || claimId;

    if (voucherId) {
      const [[voucher]] = await db.promise().query(
        'SELECT claim_id FROM vouchers WHERE id = ?',
        [voucherId]
      );
      if (!voucher) {
        return res.status(404).json({ message: 'Voucher not found' });
      }
      resolvedClaimId = voucher.claim_id;
    }

    if (!resolvedClaimId) {
      return res.status(400).json({ message: 'Could not resolve claim ID for ownership check.' });
    }

    const isAuthorized = await checkClaimOwnership(resolvedClaimId, req.user);
    if (!isAuthorized) {
      return res.status(403).json({ message: 'Access Denied: You do not have permissions for this action' });
    }

    next();
  } catch (error) {
    console.error('Verify Claim Ownership Error:', error);
    return res.status(500).json({ message: 'Internal server error verifying claim ownership' });
  }
};

module.exports = {
  verifyClaimOwnership,
  checkClaimOwnership
};
