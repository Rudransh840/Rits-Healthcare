const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '../../../backend/services/latexGenerator.js');
let text = fs.readFileSync(file, 'utf-8');

// Replace the specific file write block safely
const targetStr = `  fs.writeFileSync(
    path.join(TEMP_DIR, "debug_authorization.tex"),
    renderedContent
);`;

if (text.includes(targetStr)) {
  text = text.replace(targetStr, '');
  fs.writeFileSync(file, text, 'utf-8');
  console.log("Successfully removed debug file write!");
} else {
  // Try with normalized newlines
  const targetNorm = targetStr.replace(/\r\n/g, '\n').trim();
  const textNorm = text.replace(/\r\n/g, '\n');
  if (textNorm.includes(targetNorm)) {
    const newText = textNorm.replace(targetNorm, '');
    fs.writeFileSync(file, newText, 'utf-8');
    console.log("Successfully removed debug file write (normalized)!");
  } else {
    console.log("Debug file write string not found");
  }
}
