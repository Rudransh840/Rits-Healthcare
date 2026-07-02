const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../../../backend/services/latexGenerator.js');
const fileContent = fs.readFileSync(filePath, 'utf-8');

const lines = fileContent.split(/\r?\n/);

// Remove the debug logs at lines 131-139 (Employee ID parameters etc.)
// Note: array index 131 to 139 (inclusive) in the previous print:
// 131:       // Now log after variables have been initialized
// ...
// 139: 
console.log("Removing debug logs at index 131-139...");
lines.splice(131, 139 - 131 + 1);

// Recalculate line offsets
let newLines = lines.join('\n').split('\n');

// Find: Verify that all approved relationships were resolved...
let verifyIdxStart = -1;
let verifyIdxEnd = -1;
for (let i = 0; i < newLines.length; i++) {
  if (newLines[i].trim().startsWith("// Verify that all approved relationships were resolved")) {
    verifyIdxStart = i;
  }
  if (verifyIdxStart !== -1 && newLines[i].trim() === "});" && verifyIdxEnd === -1) {
    verifyIdxEnd = i;
    break;
  }
}

if (verifyIdxStart !== -1 && verifyIdxEnd !== -1) {
  console.log(`Replacing debug verify loop at index ${verifyIdxStart}-${verifyIdxEnd} with production fallback...`);
  const replacementFallback = `      // Handle unmatched relationships according to production graceful fallback business rules
      approvedRelationships.forEach(rel => {
        if (rel !== 'SELF' && !addedRelationships.has(rel)) {
          console.warn(\`WARNING: Data integrity issue: Failed to resolve approved relationship "\${rel}" to any active dependent record for employee ID: \${employeeId}.\`);
          approvedMembers.push({
            name: '—',
            relationship: rel.charAt(0) + rel.slice(1).toLowerCase(),
            gender: '—',
            age: '—'
          });
        }
      });`;
  newLines.splice(verifyIdxStart, verifyIdxEnd - verifyIdxStart + 1, replacementFallback);
} else {
  console.error("Could not find verify loop to replace!");
  process.exit(1);
}

// Re-split
newLines = newLines.join('\n').split('\n');

// Find "throw dbErr;" in catch block and remove it
let throwIdx = -1;
for (let i = 0; i < newLines.length; i++) {
  if (newLines[i].trim() === "throw dbErr;") {
    throwIdx = i;
    break;
  }
}

if (throwIdx !== -1) {
  console.log(`Removing throw dbErr; at index ${throwIdx}...`);
  newLines.splice(throwIdx, 1);
} else {
  console.error("Could not find throw dbErr; in catch block!");
  process.exit(1);
}

// Re-split
newLines = newLines.join('\n').split('\n');

// Find: console.log("\n========== APPROVED MEMBERS ==========");
let approvedLogStart = -1;
let approvedLogEnd = -1;
for (let i = 0; i < newLines.length; i++) {
  if (newLines[i].trim().includes('APPROVED MEMBERS')) {
    approvedLogStart = i - 1; // get the newline prefix log
  }
  if (approvedLogStart !== -1 && newLines[i].trim().includes('==========================================')) {
    approvedLogEnd = i;
    break;
  }
}

if (approvedLogStart !== -1 && approvedLogEnd !== -1) {
  console.log(`Removing approved log blocks at index ${approvedLogStart}-${approvedLogEnd}...`);
  newLines.splice(approvedLogStart, approvedLogEnd - approvedLogStart + 1);
} else {
  console.error("Could not find approved log blocks to remove!");
  process.exit(1);
}

// Re-split
newLines = newLines.join('\n').split('\n');

// Find: fs.writeFileSync(path.join(TEMP_DIR, "debug_authorization.tex"), ...
let debugTexStart = -1;
let debugTexEnd = -1;
for (let i = 0; i < newLines.length; i++) {
  if (newLines[i].trim().includes('debug_authorization.tex')) {
    debugTexStart = i - 1;
  }
  if (debugTexStart !== -1 && newLines[i].trim().includes('Debug LaTeX written to:')) {
    debugTexEnd = i + 1; // include the empty line or log line
    break;
  }
}

if (debugTexStart !== -1 && debugTexEnd !== -1) {
  console.log(`Removing debug LaTeX writing block at index ${debugTexStart}-${debugTexEnd}...`);
  newLines.splice(debugTexStart, debugTexEnd - debugTexStart + 1);
} else {
  console.error("Could not find debug LaTeX writing block to remove!");
  process.exit(1);
}

fs.writeFileSync(filePath, newLines.join('\n'), 'utf-8');
console.log("Cleanup and production reversion successful!");
process.exit(0);
