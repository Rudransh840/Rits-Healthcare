const jwt = require('jsonwebtoken');
const db = require('../config/db');
// const User = require('../models/User'); // Retained as backup

const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Access Denied: No Token Provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'rites_enterprise_secret_key_2026');
    
    const [rows] = await db.promise().query(
      'SELECT id, employee_id, name, email, department, role, first_login, profile_completed FROM employees WHERE id = ?',
      [decoded.id]
    );

    if (!rows || rows.length === 0) {
      return res.status(401).json({ message: 'Access Denied: User not found' });
    }

    const employee = rows[0];

    // Map to compatible req.user object matching MongoDB user schema
   req.user = {
    id: employee.id,
    _id: employee.id,
    employee_id: employee.employee_id,
    username: employee.employee_id,
    role: employee.role,
    name: employee.name,
    email: employee.email,
    department: employee.department,
    first_login: employee.first_login,
    profile_completed: employee.profile_completed,
    active: true
};
    next();
  } catch (error) {
    console.error('JWT Verification Error:', error.message);
    return res.status(401).json({ message: 'Access Denied: Invalid or expired token' });
  }
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.map(r => r.toUpperCase()).includes(req.user.role.toUpperCase())) {
      return res.status(403).json({ message: 'Forbidden: You do not have permissions for this action' });
    }
    next();
  };
};

module.exports = {
  verifyToken,
  authorizeRoles,
};
