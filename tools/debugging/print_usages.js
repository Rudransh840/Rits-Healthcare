const fs = require('fs');
const code = fs.readFileSync('src/pages/FinanceExtendedPages.jsx', 'utf-8');
const lines = code.split('\n');

const checkList = [
  'Radio', 'RadioGroup', 'FormControlLabel', 'Close'
];

lines.forEach((line, idx) => {
  checkList.forEach(word => {
    if (line.includes(word)) {
      console.log(`L${idx + 1}: ${line.trim()}`);
    }
  });
});
