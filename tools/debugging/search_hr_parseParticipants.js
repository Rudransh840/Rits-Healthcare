const fs = require('fs');
const content = fs.readFileSync('src/pages/HrExtendedPages.jsx', 'utf-8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  if (line.toLowerCase().includes('parseparticipants')) {
    console.log(`L${idx + 1}: ${line.trim()}`);
  }
});
