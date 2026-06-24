/**
 * Maps user roles to their respective dashboard routes.
 */
export const ROLE_ROUTES = {
  EMPLOYEE: '/employee-dashboard',
  HR: '/approve-reject',
  FINANCE: '/finance/reimbursement-review',
  FINANCE_PREPARER: '/finance/reimbursement-review',
  FINANCE_CHECKER: '/finance/reimbursement-review',
  ADMIN: '/admin-dashboard',
  HOSPITAL: '/hospital/dashboard',
};

/**
 * Returns the dashboard path for the given role.
 * Falls back to /login if the role is unrecognised.
 */
export const getDashboardRoute = (role) => {
  if (!role) return '/login';
  return ROLE_ROUTES[role.toUpperCase()] || '/login';
};

/**
 * Role display metadata for UI labels / chips.
 */
export const ROLE_META = {
  EMPLOYEE: { label: 'Employee', color: '#2874A6' },
  HR: { label: 'Human Resources', color: '#6C3483' },
  FINANCE: { label: 'Finance', color: '#B7770D' },
  FINANCE_PREPARER: { label: 'Finance Preparer', color: '#8E44AD' },
  FINANCE_CHECKER: { label: 'Finance Checker', color: '#E67E22' },
  ADMIN: { label: 'Administrator', color: '#C0392B' },
  HOSPITAL: { label: 'Hospital Staff', color: '#0E6655' },
};

export const getRoleMeta = (role) =>
  ROLE_META[role?.toUpperCase()] || { label: role, color: '#566573' };
