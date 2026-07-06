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

  // Fetch the claim details to check type and assigned owners
  const [[claim]] = await db.promise().query(
    'SELECT employee_id, claim_type, assigned_hr_id, assigned_finance_preparer_id FROM claims WHERE id = ?',
    [claimId]
  );

  if (!claim) {
    return false;
  }

  // Finance ownership validation for all claim types
  if (user.role === 'FINANCE_PREPARER') {
    if (claim.assigned_finance_preparer_id !== null && claim.assigned_finance_preparer_id !== undefined) {
      if (claim.assigned_finance_preparer_id !== user.id) {
        return false;
      }
    }
  }

  // HR ownership validation (EHC only)
  if (claim.claim_type === 'Health Checkup') {
    // Resolve assignment from ehc_master
    const [[ehcMaster]] = await db.promise().query(
      'SELECT assigned_hr_id, assigned_finance_id FROM ehc_master WHERE claim_id = ?',
      [claimId]
    );

    if (ehcMaster) {
      if (user.role === 'HR') {
        if (ehcMaster.assigned_hr_id && ehcMaster.assigned_hr_id !== user.id) {
          return false;
        }
      }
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
    const bodyVoucherId = req.body ? req.body.voucherId : null;
    const resolvedVoucherId = voucherId || bodyVoucherId;
    let resolvedClaimId = id || claimId;

    if (resolvedVoucherId) {
      const [[voucher]] = await db.promise().query(
        'SELECT claim_id FROM vouchers WHERE id = ?',
        [resolvedVoucherId]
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
