const fs = require('fs');
const content = fs.readFileSync('src/pages/HrExtendedPages.jsx', 'utf-8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  if (idx >= 1374 && idx < 1850) {
    if (line.includes('handle') || line.includes('Clarify') || line.includes('Reject') || line.includes('button') || line.includes('Button')) {
      console.log(`L${idx + 1}: ${line.trim()}`);
    }
  }
});
