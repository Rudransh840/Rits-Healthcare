import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme/theme';
import LoginPage from './pages/LoginPage';
import authService from './services/authService';
import ProtectedRoute from './routes/ProtectedRoute';
import { getDashboardRoute } from './utils/roleUtils';
import {
  EmployeeDashboard,
  HrDashboard,
  AdminDashboard,
} from './pages/DashboardPages';
import ProfilePage from './pages/ProfilePage';
// import UploadBillsPage from './pages/UploadBillsPage';
import {
  CheckupRequestPage,
  AddHospitalPage,
  UpdateHospitalPage,
  UpdateHospitalRatesPage,
  ApproveRejectPage,
  UploadBillPage,
  UploadCheckupDocsPage,
  EmployeeClaimsPage,
  ResolveClarificationPage,
} from './pages/EnterprisePages';

import {
  HospitalDashboard,
  HospitalVerifyPage,
  HospitalRequestsPage,
  HospitalAppointmentsPage,
  HospitalReportsPage,
  HospitalUploadBillsPage,
  HospitalEmpanelledPage,
  HospitalAnalyticsPage,
  HospitalSettingsPage,
} from './pages/HospitalPages';
import {
  EmployeeDirectoryPage,
  AccessControlPage,
  FirstLoginWizardPage,
  EHCReportsPage,
} from './pages/AdminPages';
import {
  HrIssueLetterPage,
  HrClaimHistoryPage,
  HrClarificationRequestsPage,
  HrDepartmentEmployeesPage,
  HrAuditLogsPage,
  HrAnalyticsPage,
  HrWaitingDocsPage,
} from './pages/HrExtendedPages';
import {
  FinanceExtendedDashboard,
  FinancePendingPage,
  FinanceProcessPage,
  FinanceHistoryPage,
  FinanceSettlementPage,
  FinanceReportsPage,
  FinanceExportPage,
  FinanceReimbursementReviewPage,
  FinanceVouchersPage,
} from './pages/FinanceExtendedPages';
// eslint-disable-next-line no-unused-vars
import CityMasterPage from './pages/CityMasterPage';

// Inject IBM Plex fonts
const fontLink = document.createElement('link');
fontLink.rel = 'stylesheet';
fontLink.href =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@300;400;500;600;700&family=IBM+Plex+Serif:ital,wght@0,400;0,600;0,700;1,400;1,600&display=swap';
document.head.appendChild(fontLink);

const DashboardRedirect = () => {
  const role = authService.getRole();
  return <Navigate to={getDashboardRoute(role)} replace />;
};

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardRedirect /></ProtectedRoute>} />

          {/* Legacy Dashboards & Fallbacks */}
          <Route path="/employee/dashboard"    element={<ProtectedRoute allowedRoles={['EMPLOYEE']}><EmployeeDashboard /></ProtectedRoute>} />
          <Route path="/employee-dashboard"    element={<ProtectedRoute allowedRoles={['EMPLOYEE']}><EmployeeDashboard /></ProtectedRoute>} />
          <Route path="/employee/profile"      element={<ProtectedRoute allowedRoles={['EMPLOYEE', 'HR', 'FINANCE_PREPARER', 'ADMIN', 'HOSPITAL']}><ProfilePage /></ProtectedRoute>} />
          <Route path="/employee/upload-bills" element={<ProtectedRoute allowedRoles={['EMPLOYEE', 'HR', 'FINANCE_PREPARER', 'ADMIN', 'HOSPITAL']}><UploadBillPage /></ProtectedRoute>} />
          <Route path="/hr/dashboard"          element={<ProtectedRoute allowedRoles={['HR']}><HrDashboard /></ProtectedRoute>} />
          <Route path="/finance/dashboard"     element={<ProtectedRoute allowedRoles={['FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><FinanceExtendedDashboard /></ProtectedRoute>} />
          <Route path="/finance-dashboard"     element={<ProtectedRoute allowedRoles={['FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><FinanceExtendedDashboard /></ProtectedRoute>} />
          <Route path="/admin/dashboard"       element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin-dashboard"       element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />

          {/* RITES Empanelled Hospital Portal Screens */}
          <Route path="/hospital/dashboard"          element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalDashboard /></ProtectedRoute>} />
          <Route path="/hospital/verify"             element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalVerifyPage /></ProtectedRoute>} />
          <Route path="/hospital/checkup-requests"   element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalRequestsPage /></ProtectedRoute>} />
          <Route path="/hospital/appointments"       element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalAppointmentsPage /></ProtectedRoute>} />
          <Route path="/hospital/reports"            element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalReportsPage /></ProtectedRoute>} />
          <Route path="/hospital/upload-bills"       element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalUploadBillsPage /></ProtectedRoute>} />
          <Route path="/hospital/billing-status"     element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalUploadBillsPage /></ProtectedRoute>} />
          <Route path="/hospital/approved-hospitals" element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalEmpanelledPage /></ProtectedRoute>} />
          <Route path="/hospital/claim-status"       element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalUploadBillsPage /></ProtectedRoute>} />
          <Route path="/hospital/analytics"          element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalAnalyticsPage /></ProtectedRoute>} />
          <Route path="/hospital/settings"           element={<ProtectedRoute allowedRoles={['HOSPITAL']}><HospitalSettingsPage /></ProtectedRoute>} />

          {/* New Enterprise/Government UI Screens */}
          <Route path="/add-hospital"             element={<ProtectedRoute allowedRoles={['ADMIN']}><AddHospitalPage /></ProtectedRoute>} />
          <Route path="/update-hospital"          element={<ProtectedRoute allowedRoles={['ADMIN']}><UpdateHospitalPage /></ProtectedRoute>} />
          <Route path="/update-hospital-rates"    element={<ProtectedRoute allowedRoles={['ADMIN']}><UpdateHospitalRatesPage /></ProtectedRoute>} />
          <Route path="/checkup-request"  element={<ProtectedRoute allowedRoles={['EMPLOYEE', 'HR', 'FINANCE_PREPARER', 'ADMIN', 'HOSPITAL']}><CheckupRequestPage /></ProtectedRoute>} />
          <Route path="/employee/upload-checkup" element={<ProtectedRoute allowedRoles={['EMPLOYEE', 'HR', 'FINANCE_PREPARER', 'ADMIN', 'HOSPITAL']}><UploadCheckupDocsPage /></ProtectedRoute>} />
          <Route path="/approve-reject"   element={<ProtectedRoute allowedRoles={['HR', 'ADMIN']}><ApproveRejectPage /></ProtectedRoute>} />
          <Route path="/employee/my-claims" element={<ProtectedRoute allowedRoles={['EMPLOYEE', 'HR', 'FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><EmployeeClaimsPage /></ProtectedRoute>} />
          <Route path="/employee/resolve-clarification/:claimId" element={<ProtectedRoute allowedRoles={['EMPLOYEE', 'HR', 'FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><ResolveClarificationPage /></ProtectedRoute>} />


          {/* New HR Extended Pages (Role-based Protected Routes for HR and ADMIN only) */}
          <Route path="/hr/waiting-documents"        element={<ProtectedRoute allowedRoles={['HR', 'ADMIN']}><HrWaitingDocsPage /></ProtectedRoute>} />
          <Route path="/hr/issue-letter"             element={<ProtectedRoute allowedRoles={['HR', 'ADMIN']}><HrIssueLetterPage /></ProtectedRoute>} />
          <Route path="/hr/claim-history"            element={<ProtectedRoute allowedRoles={['HR', 'ADMIN']}><HrClaimHistoryPage /></ProtectedRoute>} />
          <Route path="/hr/clarification-requests"   element={<ProtectedRoute allowedRoles={['HR', 'ADMIN']}><HrClarificationRequestsPage /></ProtectedRoute>} />
          <Route path="/hr/department-employees"     element={<ProtectedRoute allowedRoles={['HR', 'ADMIN']}><HrDepartmentEmployeesPage /></ProtectedRoute>} />
          <Route path="/hr/audit-logs"               element={<ProtectedRoute allowedRoles={['HR', 'ADMIN']}><HrAuditLogsPage /></ProtectedRoute>} />
          <Route path="/hr/analytics"                element={<ProtectedRoute allowedRoles={['HR', 'ADMIN']}><HrAnalyticsPage /></ProtectedRoute>} />

          {/* New Finance Extended Pages (Role-based Protected Routes for FINANCE and ADMIN only) */}
          <Route path="/finance/reimbursement-review" element={<ProtectedRoute allowedRoles={['FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><FinanceReimbursementReviewPage /></ProtectedRoute>} />
          <Route path="/finance/pending"             element={<ProtectedRoute allowedRoles={['FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><FinancePendingPage /></ProtectedRoute>} />
          <Route path="/finance/process"             element={<ProtectedRoute allowedRoles={['FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><FinanceProcessPage /></ProtectedRoute>} />
          <Route path="/finance/history"             element={<ProtectedRoute allowedRoles={['FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><FinanceHistoryPage /></ProtectedRoute>} />
          <Route path="/finance/settlement"          element={<ProtectedRoute allowedRoles={['FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><FinanceSettlementPage /></ProtectedRoute>} />
          <Route path="/finance/reports"             element={<ProtectedRoute allowedRoles={['FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><FinanceReportsPage /></ProtectedRoute>} />
          <Route path="/finance/export"              element={<ProtectedRoute allowedRoles={['FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><FinanceExportPage /></ProtectedRoute>} />
          <Route path="/finance/vouchers"            element={<ProtectedRoute allowedRoles={['FINANCE_PREPARER', 'FINANCE_CHECKER', 'ADMIN']}><FinanceVouchersPage /></ProtectedRoute>} />

          {/* New Admin Account Management Screens */}
          <Route path="/admin/directory"      element={<ProtectedRoute allowedRoles={['ADMIN']}><EmployeeDirectoryPage /></ProtectedRoute>} />
          <Route path="/admin/access-control" element={<ProtectedRoute allowedRoles={['ADMIN']}><AccessControlPage /></ProtectedRoute>} />
          <Route path="/admin/city-master"    element={<ProtectedRoute allowedRoles={['ADMIN']}><CityMasterPage /></ProtectedRoute>} />
          <Route path="/admin/ehc-reports"    element={<ProtectedRoute allowedRoles={['ADMIN']}><EHCReportsPage /></ProtectedRoute>} />

          {/* First Login Security & Reset Flow */}
          <Route path="/first-login" element={<ProtectedRoute><FirstLoginWizardPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
