const fs = require('fs');
const content = fs.readFileSync('src/pages/FinanceExtendedPages.jsx', 'utf-8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  if (line.toLowerCase().includes('export const finance') || line.toLowerCase().includes('approval history') || line.toLowerCase().includes('FinanceApprovalHistory')) {
    console.log(`L${idx + 1}: ${line.trim()}`);
  }
});
