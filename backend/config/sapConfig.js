require('dotenv').config();

module.exports = {
  mode: (process.env.SAP_MODE || 'MOCK').toUpperCase(),
  apiUrl: process.env.SAP_API_URL || '',
  apiKey: process.env.SAP_API_KEY || '',
  clientId: process.env.SAP_CLIENT_ID || '',
  clientSecret: process.env.SAP_CLIENT_SECRET || '',
  timeout: parseInt(process.env.SAP_TIMEOUT, 10) || 30000,
  authType: (process.env.SAP_AUTH_TYPE || 'API_KEY').toUpperCase()
};
