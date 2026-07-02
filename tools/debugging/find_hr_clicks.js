const fs = require('fs');
const content = fs.readFileSync('c:/Users/rudra/OneDrive/Desktop/Rits Healthcare/src/pages/EnterprisePages.jsx', 'utf8');
const lines = content.split('\n');
for (let idx = 1500; idx < 2400; idx++) {
  const line = lines[idx];
  if (line.includes('TableRow') || line.includes('IconButton') || line.includes('Button') || line.includes('onClick')) {
    if (line.includes('TableCell') || line.includes('Button') || line.includes('onClick')) {
      console.log(`Line ${idx + 1}: ${line.trim()}`);
    }
  }
}
