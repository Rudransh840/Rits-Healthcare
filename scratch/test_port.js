const http = require('http');

http.get('http://localhost:3000', (res) => {
  console.log(`Port 3000 is open. Status code: ${res.statusCode}`);
  process.exit(0);
}).on('error', (err) => {
  console.error(`Port 3000 error: ${err.message}`);
  process.exit(1);
});
