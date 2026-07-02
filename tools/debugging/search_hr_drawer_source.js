const fs = require('fs');
const content = fs.readFileSync('src/pages/HrExtendedPages.jsx', 'utf-8');
const lines = content.split('\n');

lines.forEach((line, idx) => {
  if (line.toLowerCase().includes('selectedreq') && line.toLowerCase().includes('apiclient.get')) {
    console.log(`L${idx + 1}: ${line.trim()}`);
  }
  if (line.toLowerCase().includes('export const hr') || line.toLowerCase().includes('evaluate request:')) {
    console.log(`L${idx + 1}: ${line.trim()}`);
  }
});
