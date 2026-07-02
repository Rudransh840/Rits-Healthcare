const fs = require('fs');
const code = fs.readFileSync('src/pages/FinanceExtendedPages.jsx', 'utf-8');

const checkList = [
  'FormControl', 'InputLabel', 'Select', 'MenuItem', 'Checkbox',
  'Radio', 'RadioGroup', 'FormControlLabel', 'Close',
  'Cancel', 'LocalHospital', 'Event', 'People'
];

checkList.forEach(word => {
  const regex = new RegExp('\\b' + word + '\\b', 'g');
  const matches = code.match(regex);
  const count = matches ? matches.length : 0;
  console.log(`${word}: count = ${count}`);
});
