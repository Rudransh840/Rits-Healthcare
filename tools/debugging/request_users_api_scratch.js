const jwt = require('jsonwebtoken');
const axios = require('axios');

async function testApi() {
  try {
    // Generate an admin token
    // Payload matches what the Express server expects (id: 1, role: 'ADMIN', username: 'ADM001')
    const token = jwt.sign(
      { id: 1, role: 'ADMIN', username: 'ADM001' },
      'rites_enterprise_secret_key_2026',
      { expiresIn: '1h' }
    );

    console.log("Generated Admin JWT token:", token);

    // Call the local Express API
    const response = await axios.get('http://localhost:8090/api/admin/users', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    console.log("HTTP Response Status:", response.status);
    console.log("Returned Users List:");
    console.dir(response.data, { depth: null });
    process.exit(0);
  } catch (err) {
    console.error("API request failed:", err.message);
    if (err.response) {
      console.error("Response data:", err.response.data);
    }
    process.exit(1);
  }
}

testApi();
