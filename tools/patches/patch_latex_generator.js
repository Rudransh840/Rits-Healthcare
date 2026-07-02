const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../../../backend/services/latexGenerator.js');
let content = fs.readFileSync(filePath, 'utf-8');

// 1. Define the replacement for the participant matching block
const targetMatchingBlock = `    if (empData) {
      if (!resolvedDesignation || resolvedDesignation === '—' || resolvedDesignation === '') {
        resolvedDesignation = empData.designation || '—';
      }
       console.log("======================================");
      console.log("Employee ID parameter:", employeeId);
      console.log("Approved Scope:", ehcApprovedScope);
      console.log("Parsed Scope:", parts);

      console.log("Dependents returned:");
      console.dir(depRows, { depth: null });

      console.log("======================================");
      
      const parts = ehcApprovedScope.split(',').map(p => p.trim().toUpperCase());

      // Fetch employee's active dependents sorted deterministically by ID ascending
      const [depRows] = await db.promise().query(
        'SELECT id, employee_id, name, relationship, DATE_FORMAT(dob, "%Y-%m-%d") AS dob, gender, active FROM dependents WHERE employee_id = ? AND active = 1 ORDER BY id ASC',
        [employeeId]
      );

      parts.forEach(p => {
        if (p === 'SELF') {
          const age = calculateAge(empData.dob);
          approvedMembers.push({
            name: employeeName || empData.name,
            relationship: 'Self (Employee)',
            gender: empData.gender || '—',
            age: age ? \`\${age} Y\` : '—'
          });
        } else {
          console.log("\\nChecking relationship:", p);

          depRows.forEach(d => {
          console.log({
            dbRelationship: d.relationship,
            normalizedDb: d.relationship?.trim().toUpperCase(),
            lookingFor: p
          });
        });
          // Find matching dependent relationship with trimmed/uppercase normalization
          const matches = depRows.filter(d => {
            const normalizedDbRel = d.relationship ? d.relationship.trim().toUpperCase() : '';
            return normalizedDbRel === p;
          });

          if (matches.length > 0) {
            // Deterministic selection: first active record ordered by ID ascending
            const match = matches[0];
            const age = calculateAge(match.dob);
            approvedMembers.push({
              name: match.name,
              relationship: match.relationship,
              gender: match.gender || '—',
              age: age ? \`\${age} Y\` : '—'
            });
          } else {
            const normalizedDbRels = depRows.map(d => d.relationship ? d.relationship.trim().toUpperCase() : '');
            // Throw descriptive error / fail PDF generation in debug mode rather than silently generating placeholder
            throw new Error(\`Failed to resolve approved relationship: "\${p}" to a valid active dependent record for employee ID: \${employeeId}. Available database relationships: \${JSON.stringify(normalizedDbRels)}\`);
          }
        }
      });

      // Deterministic sort: Self (Employee) -> Spouse -> Son -> Daughter -> Others
      const RELATIONSHIP_ORDER = {
        'SELF (EMPLOYEE)': 1,
        'SPOUSE': 2,
        'SON': 3,
        'DAUGHTER': 4
      };

      approvedMembers.sort((a, b) => {
        const orderA = RELATIONSHIP_ORDER[a.relationship.toUpperCase()] || 99;
        const orderB = RELATIONSHIP_ORDER[b.relationship.toUpperCase()] || 99;
        if (orderA !== orderB) {
          return orderA - orderB;
        }
        // If same relationship type or both "other", sort alphabetically by relationship and then name
        const relComp = a.relationship.localeCompare(b.relationship);
        if (relComp !== 0) return relComp;
        return a.name.localeCompare(b.name);
      });
    }
  } catch (dbErr) {
    console.warn('[EHC-LaTeX] Database fetch warning:', dbErr.message);
    throw dbErr;
  }`;

const replacementMatchingBlock = `    if (empData) {
      if (!resolvedDesignation || resolvedDesignation === '—' || resolvedDesignation === '') {
        resolvedDesignation = empData.designation || '—';
      }

      // Initialize approved scope Set first
      const approvedRelationships = new Set(
        ehcApprovedScope
          .split(',')
          .map(r => r.trim().toUpperCase())
      );

      // Fetch employee's active dependents sorted deterministically by ID ascending
      const [depRows] = await db.promise().query(
        'SELECT id, employee_id, name, relationship, DATE_FORMAT(dob, "%Y-%m-%d") AS dob, gender, active FROM dependents WHERE employee_id = ? AND active = 1 ORDER BY id ASC',
        [employeeId]
      );

      // Now log after variables have been initialized
      console.log("======================================");
      console.log("Employee ID parameter:", employeeId);
      console.log("Approved Scope:", ehcApprovedScope);
      console.log("Parsed Scope Set:", approvedRelationships);
      console.log("Dependents returned:");
      console.dir(depRows, { depth: null });
      console.log("======================================");

      // Add employee if SELF is approved
      if (approvedRelationships.has('SELF')) {
        const age = calculateAge(empData.dob);
        approvedMembers.push({
          name: employeeName || empData.name,
          relationship: 'Self (Employee)',
          gender: empData.gender || '—',
          age: age ? \`\${age} Y\` : '—'
        });
      }

      const addedRelationships = new Set();

      // Loop through all fetched dependents once
      depRows.forEach(dependent => {
        const depRel = dependent.relationship ? dependent.relationship.trim().toUpperCase() : '';
        if (approvedRelationships.has(depRel)) {
          if (addedRelationships.has(depRel)) {
            console.warn(\`WARNING: Multiple active dependents found for relationship "\${dependent.relationship}" of employee "\${employeeId}". Using the first active record and skipping duplicate: \${dependent.name}\`);
            return;
          }
          addedRelationships.add(depRel);
          const age = calculateAge(dependent.dob);
          approvedMembers.push({
            name: dependent.name,
            relationship: dependent.relationship,
            gender: dependent.gender || '—',
            age: age ? \`\${age} Y\` : '—'
          });
        }
      });

      // Verify that all approved relationships were resolved (throw descriptive error in debug phase)
      approvedRelationships.forEach(rel => {
        if (rel !== 'SELF' && !addedRelationships.has(rel)) {
          const normalizedDbRels = depRows.map(d => d.relationship ? d.relationship.trim().toUpperCase() : '');
          const errMsg = \`Failed to resolve approved relationship: "\${rel}" to a valid active dependent record for employee ID: \${employeeId}. Available database relationships: \${JSON.stringify(normalizedDbRels)}\`;
          console.error(errMsg);
          throw new Error(errMsg);
        }
      });

      // Deterministic sort: Self (Employee) -> Spouse -> Son -> Daughter -> Others
      const RELATIONSHIP_ORDER = {
        'SELF (EMPLOYEE)': 1,
        'SPOUSE': 2,
        'SON': 3,
        'DAUGHTER': 4
      };

      approvedMembers.sort((a, b) => {
        const orderA = RELATIONSHIP_ORDER[a.relationship.toUpperCase()] || 99;
        const orderB = RELATIONSHIP_ORDER[b.relationship.toUpperCase()] || 99;
        if (orderA !== orderB) {
          return orderA - orderB;
        }
        // If same relationship type or both "other", sort alphabetically by relationship and then name
        const relComp = a.relationship.localeCompare(b.relationship);
        if (relComp !== 0) return relComp;
        return a.name.localeCompare(b.name);
      });
    }
  } catch (dbErr) {
    console.warn('[EHC-LaTeX] Database fetch warning:', dbErr.message);
    throw dbErr;
  }`;

// 2. Define the replacement for the output rows generation block
const targetOutputBlock = `  // Generate tabular rows for LaTeX
  console.log("\\n========== APPROVED MEMBERS ==========");
  console.dir(approvedMembers, { depth: null });
  console.log("======================================");

  const approvedMembersRowsHtml = approvedMembers.map((member, idx) => {
    console.log("\\n========== GENERATED LATEX ROWS ==========");
    console.log(approvedMembersRowsHtml);
    console.log("==========================================");
    return \`\${idx + 1} & \\\\textbf{\${escapeLatex(member.name)}} & \${escapeLatex(member.relationship)} & \${escapeLatex(member.gender)} & \${escapeLatex(member.age)} \\\\\\\\ \\\\hline\`;
  }).join('\\n');`;

const replacementOutputBlock = `  // Generate tabular rows for LaTeX
  const approvedMembersRowsHtml = approvedMembers.map((member, idx) => {
    return \`\${idx + 1} & \\\\textbf{\${escapeLatex(member.name)}} & \${escapeLatex(member.relationship)} & \${escapeLatex(member.gender)} & \${escapeLatex(member.age)} \\\\\\\\ \\\\hline\`;
  }).join('\\n');

  console.log("\\n========== APPROVED MEMBERS ==========");
  console.dir(approvedMembers, { depth: null });
  console.log("======================================");

  console.log("\\n========== GENERATED LATEX ROWS ==========");
  console.log(approvedMembersRowsHtml);
  console.log("==========================================");`;

// Normalize carriage returns for matching
function normalizeText(text) {
  return text.replace(/\r\n/g, '\n').trim();
}

const normContent = normalizeText(content);
const normTargetMatching = normalizeText(targetMatchingBlock);
const normTargetOutput = normalizeText(targetOutputBlock);

if (!normContent.includes(normTargetMatching)) {
  console.error("Error: Could not find target matching block in file.");
  process.exit(1);
}

if (!normContent.includes(normTargetOutput)) {
  console.error("Error: Could not find target output block in file.");
  process.exit(1);
}

let patchedContent = content.replace(/\r\n/g, '\n');
patchedContent = patchedContent.replace(normTargetMatching, normalizeText(replacementMatchingBlock));
patchedContent = patchedContent.replace(normTargetOutput, normalizeText(replacementOutputBlock));

// Write back with original or normalized CRLF if on Windows
fs.writeFileSync(filePath, patchedContent, 'utf-8');
console.log("Successfully patched latexGenerator.js!");
process.exit(0);
