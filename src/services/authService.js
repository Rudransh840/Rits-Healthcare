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

// Request interceptor - attach JWT token if present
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

// Response interceptor - handle 401 globally
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const token = localStorage.getItem('hc_token');
      if (token && !token.startsWith('mock-')) {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

const authService = {
  /**
   * POST /api/auth/login
   * @param {string} username
   * @param {string} password
   * @returns {Promise<{token, role, name, sbu}>}
   */
  login: async (username, password) => {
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

  // Admin Onboarding Services
  getUsersList: async () => {
    const res = await apiClient.get('/api/admin/users');
    return res.data;
  },
  
  onboardEmployee: async (data) => {
    const res = await apiClient.post('/api/admin/employees/onboard', data);
    return res.data;
  },

  bulkImportEmployees: async (employeesList) => {
    const res = await apiClient.post('/api/admin/employees/bulk-import', { employees: employeesList });
    return res.data;
  },

  resetUserPassword: async (userId, username) => {
    const res = await apiClient.put(`/api/admin/users/${userId}/reset-password`);
    return res.data;
  },

  updateUserRole: async (userId, username, role) => {
    const res = await apiClient.put(`/api/admin/users/${userId}/role`, { role });
    return res.data;
  },

  toggleUserActive: async (userId, username, active) => {
    const res = await apiClient.put(`/api/admin/users/${userId}/active`, { active });
    return res.data;
  },

  getAdminStats: async () => {
    const res = await apiClient.get('/api/admin/stats');
    return res.data;
  },

  completeFirstLogin: async (data) => {
    const res = await apiClient.post('/api/auth/complete-first-login', data);
    return res.data;
  },
};

export { apiClient };
export default authService;
