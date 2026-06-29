const fs = require('fs');
const content = fs.readFileSync('c:/Users/rudra/OneDrive/Desktop/Rits Healthcare/src/pages/EnterprisePages.jsx', 'utf8');
const lines = content.split('\n');
for (let idx = 1246; idx < 2490; idx++) {
  const line = lines[idx];
  if (line.includes('useState') && (line.includes('track') || line.includes('open') || line.includes('claim'))) {
    console.log(`Line ${idx + 1}: ${line.trim()}`);
  }
}
