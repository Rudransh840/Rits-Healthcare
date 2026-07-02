const fs = require('fs');
const content = fs.readFileSync('src/pages/HrExtendedPages.jsx', 'utf-8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  if (line.toLowerCase().includes('fetchclaims') || line.toLowerCase().includes('.map') || line.toLowerCase().includes('ehcapprovedscope')) {
    if (idx > 100 && idx < 500) {
      console.log(`L${idx + 1}: ${line.trim()}`);
    }
  }
});
