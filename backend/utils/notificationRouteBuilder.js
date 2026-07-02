const buildHrClaimUrl = (claimId) => `/approve-reject?claimId=${claimId}`;
const buildFinanceClaimUrl = (claimId) => `/finance/reimbursement-review?claimId=${claimId}`;
const buildEmployeeClaimUrl = (claimId) => `/employee/my-claims?claimId=${claimId}`;
const buildEmployeeClarificationUrl = (claimId) => `/employee/resolve-clarification/${claimId}`;

module.exports = {
  buildHrClaimUrl,
  buildFinanceClaimUrl,
  buildEmployeeClaimUrl,
  buildEmployeeClarificationUrl
};
