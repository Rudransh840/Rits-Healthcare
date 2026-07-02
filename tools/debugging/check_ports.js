const jwt = require('jsonwebtoken');
const axios = require('axios');

async function check() {
  const token = jwt.sign(
    { id: 1, role: 'ADMIN', username: 'ADM001' },
    'rites_enterprise_secret_key_2026',
    { expiresIn: '1h' }
  );

  for (const port of [8080, 8090]) {
    try {
      console.log(`Checking API at port ${port}...`);
      const res = await axios.get(`http://localhost:${port}/api/admin/users`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 2000
      });
      console.log(`Port ${port} is active! Returned:`, res.data.map(u => ({ username: u.username, role: u.role })));
    } catch (err) {
      console.log(`Port ${port} request failed:`, err.message);
    }
  }
  process.exit(0);
}

check();
