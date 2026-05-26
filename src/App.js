import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme/theme';
import LoginPage from './pages/LoginPage';
import ProtectedRoute from './routes/ProtectedRoute';
import {
  EmployeeDashboard,
  SbuDashboard,
  HrDashboard,
  FinanceDashboard,
  AdminDashboard,
} from './pages/DashboardPages';
import ProfilePage from './pages/ProfilePage';
import UploadBillsPage from './pages/UploadBillsPage';
import {
  CheckupRequestPage,
  AddHospitalPage,
  ApproveRejectPage,
  UploadBillPage,
  PrepareBillPage,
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
  OnboardEmployeePage,
  BulkImportPage,
  EmployeeDirectoryPage,
  AccessControlPage,
  FirstLoginWizardPage,
} from './pages/AdminPages';

// Inject IBM Plex fonts
const fontLink = document.createElement('link');
fontLink.rel = 'stylesheet';
fontLink.href =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@300;400;500;600;700&family=IBM+Plex+Serif:ital,wght@0,400;0,600;0,700;1,400;1,600&display=swap';
document.head.appendChild(fontLink);

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* Legacy Dashboards & Fallbacks */}
          <Route path="/employee/dashboard"    element={<ProtectedRoute allowedRoles={['EMPLOYEE']}><EmployeeDashboard /></ProtectedRoute>} />
          <Route path="/employee/profile"      element={<ProtectedRoute allowedRoles={['EMPLOYEE', 'HR', 'FINANCE', 'ADMIN', 'SBU', 'HOSPITAL']}><ProfilePage /></ProtectedRoute>} />
          <Route path="/employee/upload-bills" element={<ProtectedRoute allowedRoles={['EMPLOYEE', 'HR', 'FINANCE', 'ADMIN', 'SBU', 'HOSPITAL']}><UploadBillsPage /></ProtectedRoute>} />
          <Route path="/sbu/dashboard"         element={<ProtectedRoute allowedRoles={['SBU']}><SbuDashboard /></ProtectedRoute>} />
          <Route path="/hr/dashboard"          element={<ProtectedRoute allowedRoles={['HR']}><HrDashboard /></ProtectedRoute>} />
          <Route path="/finance/dashboard"     element={<ProtectedRoute allowedRoles={['FINANCE']}><FinanceDashboard /></ProtectedRoute>} />
          <Route path="/admin/dashboard"       element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />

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
          <Route path="/add-hospital"     element={<ProtectedRoute allowedRoles={['ADMIN']}><AddHospitalPage /></ProtectedRoute>} />
          <Route path="/checkup-request"  element={<ProtectedRoute allowedRoles={['EMPLOYEE', 'HR', 'FINANCE', 'ADMIN', 'SBU', 'HOSPITAL']}><CheckupRequestPage /></ProtectedRoute>} />
          <Route path="/approve-reject"   element={<ProtectedRoute allowedRoles={['HR', 'SBU', 'ADMIN']}><ApproveRejectPage /></ProtectedRoute>} />
          <Route path="/upload-bill"      element={<ProtectedRoute allowedRoles={['EMPLOYEE', 'HR', 'FINANCE', 'ADMIN', 'SBU', 'HOSPITAL']}><UploadBillPage /></ProtectedRoute>} />
          <Route path="/prepare-bill"     element={<ProtectedRoute allowedRoles={['FINANCE', 'ADMIN']}><PrepareBillPage /></ProtectedRoute>} />

          {/* New Admin Account Management Screens */}
          <Route path="/admin/onboard"        element={<ProtectedRoute allowedRoles={['ADMIN']}><OnboardEmployeePage /></ProtectedRoute>} />
          <Route path="/admin/bulk-import"    element={<ProtectedRoute allowedRoles={['ADMIN']}><BulkImportPage /></ProtectedRoute>} />
          <Route path="/admin/directory"      element={<ProtectedRoute allowedRoles={['ADMIN']}><EmployeeDirectoryPage /></ProtectedRoute>} />
          <Route path="/admin/access-control" element={<ProtectedRoute allowedRoles={['ADMIN']}><AccessControlPage /></ProtectedRoute>} />

          {/* First Login Security & Reset Flow */}
          <Route path="/first-login" element={<ProtectedRoute><FirstLoginWizardPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
