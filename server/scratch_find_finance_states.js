const fs = require('fs');
const content = fs.readFileSync('c:/Users/rudra/OneDrive/Desktop/Rits Healthcare/src/pages/FinanceExtendedPages.jsx', 'utf8');
const lines = content.split('\n');
lines.forEach((line, idx) => {
  if (line.includes('useState') && (line.includes('claim') || line.includes('req') || line.includes('selected'))) {
    console.log(`Line ${idx + 1}: ${line.trim()}`);
  }
});
