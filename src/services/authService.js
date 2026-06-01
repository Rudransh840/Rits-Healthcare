import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

// Create Axios instance
const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attach JWT token if present
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('hc_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle 401 globally
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Don't auto-redirect if we are using mock tokens
      const token = localStorage.getItem('hc_token');
      if (token && !token.startsWith('mock-')) {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth Service ────────────────────────────────────────────────────────────

const authService = {
  /**
   * POST /api/auth/login
   * @param {string} username
   * @param {string} password
   * @returns {Promise<{token, role, name, sbu}>}
   */
  login: async (username, password) => {
    try {
      // Attempt real server login first
      const res = await apiClient.post('/api/auth/login', {
        username: username.trim(),
        password
      });
      
      const { token, role, name, sbu, empNo, firstLogin } = res.data;
      
      localStorage.setItem('hc_token', token);
      localStorage.setItem('hc_role', role);
      localStorage.setItem('hc_name', name);
      localStorage.setItem('hc_sbu', sbu);
      localStorage.setItem('hc_username', username.trim().toLowerCase());
      if (empNo) localStorage.setItem('hc_empNo', empNo);
      localStorage.setItem('hc_firstLogin', firstLogin ? 'true' : 'false');
      
      return { token, role, name, sbu, empNo, firstLogin };
    } catch (err) {
      // If server is not reachable, or it's a connection error, fallback to mock data
      const isConnectionError = !err.response;
      
      if (!isConnectionError) {
        // If it is a real response from server (like 401, 403), rethrow it
        throw err;
      }
      
      console.warn('Backend server unreachable. Falling back to frontend mock authentication.');
      
      // ── Mock credentials fallback with LocalStorage persistence ──
      let mockUsers = JSON.parse(localStorage.getItem('hc_mock_users'));
      if (!mockUsers || !mockUsers['finance'] || mockUsers['finance'].password !== 'finance123') {
        mockUsers = {
          'admin':    { password: 'admin123',  role: 'ADMIN',    name: 'Arjun Mehta',    sbu: 'IT',    firstLogin: false, active: true },
          'hr.user':  { password: 'hr1234',    role: 'HR',       name: 'Priya Sharma',   sbu: 'HR',    firstLogin: false, active: true },
          'employee': { password: 'emp123',    role: 'EMPLOYEE', name: 'Rahul Verma',    sbu: 'OPS',   firstLogin: false, active: true },
          'finance':  { password: 'finance123', role: 'FINANCE',  name: 'Neha Gupta',     sbu: 'FIN',   firstLogin: false, active: true },
          'sbu':      { password: 'sbu123',    role: 'SBU',      name: 'Vikram Singh',   sbu: 'MFG',   firstLogin: false, active: true },
          'hospital': { password: 'hosp123',   role: 'HOSPITAL', name: 'Dr. Anita Rao',  sbu: 'MED',   firstLogin: false, active: true },
        };
        localStorage.setItem('hc_mock_users', JSON.stringify(mockUsers));
      }

      let mockEmployees = JSON.parse(localStorage.getItem('hc_mock_employees'));
      if (!mockEmployees) {
        mockEmployees = [
          { empNo: 'employee', name: 'Rahul Verma', email: 'rahul.verma@rites.gov.in', phoneNo: '+91 98765 43210', designation: 'Senior Systems Engineer', sbu: 'OPS', dob: '1990-05-15', doj: '2015-08-12', bloodGroup: 'O+', placeOfPosting: 'Gurugram', empType: 'Regular', maleFemale: 'Male', profileCompleted: 85, dependantDetails: [{ name: 'Meera Verma', relation: 'Spouse', dob: '1992-05-10', gender: 'Female' }], emergencyContact: [], medicalHistory: ['Hypertension (Mild) - Diagnosed 2024', 'Dust Allergy'] },
          { empNo: 'hr.user', name: 'Priya Sharma', email: 'priya.sharma@rites.gov.in', phoneNo: '+91 98765 43211', designation: 'HR Coordinator', sbu: 'HR', dob: '1988-10-22', doj: '2014-04-10', bloodGroup: 'A+', placeOfPosting: 'New Delhi', empType: 'Regular', maleFemale: 'Female', profileCompleted: 70, dependantDetails: [], emergencyContact: [], medicalHistory: [] },
          { empNo: 'finance', name: 'Neha Gupta', email: 'neha.gupta@rites.gov.in', phoneNo: '+91 98765 43212', designation: 'Senior Accounts Auditor', sbu: 'FIN', dob: '1985-02-18', doj: '2012-09-01', bloodGroup: 'B+', placeOfPosting: 'Mumbai', empType: 'Regular', maleFemale: 'Female', profileCompleted: 75, dependantDetails: [], emergencyContact: [], medicalHistory: [] },
        ];
        localStorage.setItem('hc_mock_employees', JSON.stringify(mockEmployees));
      }

      await new Promise(r => setTimeout(r, 600)); // simulate network delay

      const user = mockUsers[username.toLowerCase()];
      if (!user || user.password !== password) {
        const mockErr = new Error('Invalid credentials');
        mockErr.response = { status: 401 };
        throw mockErr;
      }

      if (user.active === false) {
        const mockErr = new Error('User account is inactive');
        mockErr.response = { status: 403, data: { message: 'User account is inactive. Please contact support.' } };
        throw mockErr;
      }

      const token = 'mock-jwt-token-' + Date.now();
      
      localStorage.setItem('hc_token', token);
      localStorage.setItem('hc_role', user.role);
      localStorage.setItem('hc_name', user.name);
      localStorage.setItem('hc_sbu', user.sbu || 'N/A');
      localStorage.setItem('hc_username', username.toLowerCase());
      localStorage.setItem('hc_empNo', username.toLowerCase()); 
      localStorage.setItem('hc_firstLogin', user.firstLogin ? 'true' : 'false');

      return { token, role: user.role, name: user.name, sbu: user.sbu || 'N/A', firstLogin: user.firstLogin };
    }
  },

  logout: () => {
    ['hc_token', 'hc_role', 'hc_name', 'hc_sbu', 'hc_username', 'hc_empNo', 'hc_firstLogin'].forEach((k) => localStorage.removeItem(k));
  },

  getToken: () => localStorage.getItem('hc_token'),
  getRole: () => localStorage.getItem('hc_role'),
  getName: () => localStorage.getItem('hc_name'),
  getSbu: () => localStorage.getItem('hc_sbu'),
  getUsername: () => localStorage.getItem('hc_username'),
  getEmpNo: () => localStorage.getItem('hc_empNo') || localStorage.getItem('hc_username'),
  getFirstLogin: () => localStorage.getItem('hc_firstLogin') === 'true',

  isAuthenticated: () => !!localStorage.getItem('hc_token'),

  getCurrentUser: async () => {
    const res = await apiClient.get('/api/auth/me');
    return res.data;
  },

  // ── Admin Onboarding Services ──
  getUsersList: async () => {
    try {
      const res = await apiClient.get('/api/admin/users');
      return res.data;
    } catch (err) {
      console.warn('Using mock users directory.');
      let mockUsers = JSON.parse(localStorage.getItem('hc_mock_users')) || {};
      let mockEmployees = JSON.parse(localStorage.getItem('hc_mock_employees')) || [];

      return Object.keys(mockUsers).map((username, idx) => {
        const u = mockUsers[username];
        const emp = mockEmployees.find(e => e.empNo.toLowerCase() === username.toLowerCase());
        return {
          _id: `mock-uid-${idx}`,
          username: username,
          role: u.role,
          active: u.active !== false,
          firstLogin: u.firstLogin !== false,
          employeeName: emp ? emp.name : u.name || username.toUpperCase(),
          sbu: emp ? emp.sbu : u.sbu || 'N/A',
          designation: emp ? emp.designation : 'N/A',
          createdAt: new Date().toISOString(),
        };
      });
    }
  },
  
  onboardEmployee: async (data) => {
    try {
      const res = await apiClient.post('/api/admin/employees/onboard', data);
      return res.data;
    } catch (err) {
      console.warn('Using mock employee onboard.');
      let mockUsers = JSON.parse(localStorage.getItem('hc_mock_users')) || {};
      let mockEmployees = JSON.parse(localStorage.getItem('hc_mock_employees')) || [];

      const empNoLower = data.empNo.toLowerCase();
      if (mockUsers[empNoLower]) {
        throw new Error(`Account with Employee ID ${data.empNo} already exists`);
      }

      const tempPassword = (data.password && data.password.trim())
        ? data.password.trim()
        : `RTS2026@Emp${Math.floor(100 + Math.random() * 900)}`;
      
      mockUsers[empNoLower] = {
        password: tempPassword,
        role: data.role.toUpperCase(),
        name: data.name,
        sbu: data.sbu || 'N/A',
        firstLogin: true,
        active: true,
      };

      mockEmployees.push({
        empNo: data.empNo,
        name: data.name,
        email: data.email,
        phoneNo: data.phoneNo || '',
        designation: data.designation || '',
        sbu: data.sbu || '',
        dob: data.dob || '',
        doj: data.doj || '',
        bloodGroup: data.bloodGroup || '',
        placeOfPosting: data.placeOfPosting || '',
        empType: data.empType || '',
        maleFemale: data.maleFemale || '',
        profileCompleted: 15,
        dependantDetails: [],
        emergencyContact: [],
        medicalHistory: [],
      });

      localStorage.setItem('hc_mock_users', JSON.stringify(mockUsers));
      localStorage.setItem('hc_mock_employees', JSON.stringify(mockEmployees));

      return {
        message: 'Employee onboarded successfully (Mock Mode)',
        empNo: data.empNo,
        tempPassword,
        role: data.role,
        loginUrl: '/login',
      };
    }
  },

  bulkImportEmployees: async (employeesList) => {
    try {
      const res = await apiClient.post('/api/admin/employees/bulk-import', { employees: employeesList });
      return res.data;
    } catch (err) {
      console.warn('Using mock bulk import.');
      let mockUsers = JSON.parse(localStorage.getItem('hc_mock_users')) || {};
      let mockEmployees = JSON.parse(localStorage.getItem('hc_mock_employees')) || [];

      const successes = [];
      const failures = [];

      employeesList.forEach(emp => {
        const empNoLower = emp.empNo.toLowerCase();
        if (mockUsers[empNoLower]) {
          failures.push({ empNo: emp.empNo, name: emp.name, reason: 'Employee ID already exists' });
          return;
        }

        const tempPassword = `RTS2026@Emp${Math.floor(100 + Math.random() * 900)}`;
        mockUsers[empNoLower] = {
          password: tempPassword,
          role: 'EMPLOYEE',
          name: emp.name,
          sbu: emp.sbu || '',
          firstLogin: true,
          active: true,
        };

        mockEmployees.push({
          empNo: emp.empNo,
          name: emp.name,
          email: emp.email,
          phoneNo: emp.phoneNo || '',
          designation: emp.designation || '',
          sbu: emp.sbu || '',
          profileCompleted: 15,
        });

        successes.push({ empNo: emp.empNo, name: emp.name, email: emp.email, tempPassword });
      });

      localStorage.setItem('hc_mock_users', JSON.stringify(mockUsers));
      localStorage.setItem('hc_mock_employees', JSON.stringify(mockEmployees));

      return {
        message: 'Bulk onboarding completed (Mock Mode)',
        totalProcessed: employeesList.length,
        successCount: successes.length,
        failedCount: failures.length,
        successes,
        failures,
      };
    }
  },

  resetUserPassword: async (userId, username) => {
    try {
      const res = await apiClient.put(`/api/admin/users/${userId}/reset-password`);
      return res.data;
    } catch (err) {
      console.warn('Using mock reset password.');
      let mockUsers = JSON.parse(localStorage.getItem('hc_mock_users')) || {};
      const key = username.toLowerCase();
      if (!mockUsers[key]) {
        throw new Error('User not found in mock store');
      }

      const tempPassword = `RTS2026@Emp${Math.floor(100 + Math.random() * 900)}`;
      mockUsers[key].password = tempPassword;
      mockUsers[key].firstLogin = true;

      localStorage.setItem('hc_mock_users', JSON.stringify(mockUsers));

      return {
        message: 'Password reset successful (Mock Mode)',
        username,
        tempPassword,
      };
    }
  },

  updateUserRole: async (userId, username, role) => {
    try {
      const res = await apiClient.put(`/api/admin/users/${userId}/role`, { role });
      return res.data;
    } catch (err) {
      console.warn('Using mock update role.');
      let mockUsers = JSON.parse(localStorage.getItem('hc_mock_users')) || {};
      const key = username.toLowerCase();
      if (mockUsers[key]) {
        mockUsers[key].role = role.toUpperCase();
        localStorage.setItem('hc_mock_users', JSON.stringify(mockUsers));
      }
      return { message: 'Role updated successfully', role: role.toUpperCase() };
    }
  },

  toggleUserActive: async (userId, username, active) => {
    try {
      const res = await apiClient.put(`/api/admin/users/${userId}/active`, { active });
      return res.data;
    } catch (err) {
      console.warn('Using mock toggle active status.');
      let mockUsers = JSON.parse(localStorage.getItem('hc_mock_users')) || {};
      const key = username.toLowerCase();
      if (mockUsers[key]) {
        mockUsers[key].active = active;
        localStorage.setItem('hc_mock_users', JSON.stringify(mockUsers));
      }
      return { message: `User account is now ${active ? 'active' : 'inactive'}`, active };
    }
  },

  getAdminStats: async () => {
    try {
      const res = await apiClient.get('/api/admin/stats');
      return res.data;
    } catch (err) {
      console.warn('Using mock admin stats.');
      const mockUsers = JSON.parse(localStorage.getItem('hc_mock_users')) || {};
      const mockEmployees = JSON.parse(localStorage.getItem('hc_mock_employees')) || [];

      const totalUsers = Object.keys(mockUsers).length;
      const activeUsers = Object.values(mockUsers).filter(u => u.active !== false).length;
      const totalEmployees = mockEmployees.length;

      // Filter by roles
      const hrCount = Object.values(mockUsers).filter(u => u.role === 'HR').length;
      const hospCount = Object.values(mockUsers).filter(u => u.role === 'HOSPITAL').length;

      return {
        totalUsers,
        activeUsers,
        totalEmployees,
        hrCount,
        hospCount,
        totalClaims: 2,
        pendingClaims: 1,
        approvedClaims: 1,
        rejectedClaims: 0,
        claimsSumStats: { PENDING: 4500, APPROVED: 8500, REJECTED: 0 },
      };
    }
  },

  completeFirstLogin: async (data) => {
    try {
      const res = await apiClient.post('/api/auth/complete-first-login', data);
      return res.data;
    } catch (err) {
      console.warn('Using mock first login completion.');
      let mockUsers = JSON.parse(localStorage.getItem('hc_mock_users')) || {};
      const key = data.username.toLowerCase();
      if (mockUsers[key]) {
        mockUsers[key].password = data.newPassword;
        mockUsers[key].firstLogin = false;
        localStorage.setItem('hc_mock_users', JSON.stringify(mockUsers));
      }
      
      let mockEmployees = JSON.parse(localStorage.getItem('hc_mock_employees')) || [];
      const empIdx = mockEmployees.findIndex(e => e.empNo.toLowerCase() === key);
      if (empIdx !== -1) {
        mockEmployees[empIdx].email = data.email || mockEmployees[empIdx].email;
        mockEmployees[empIdx].emergencyContact = data.emergencyContact || [];
        mockEmployees[empIdx].dependantDetails = data.dependants || [];
        mockEmployees[empIdx].medicalHistory = data.medicalHistory || [];
        mockEmployees[empIdx].profileCompleted = 75; 
        localStorage.setItem('hc_mock_employees', JSON.stringify(mockEmployees));
      }

      return { message: 'First-login setup and password reset successful' };
    }
  },
};

export { apiClient };
export default authService;
