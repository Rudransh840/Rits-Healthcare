'use strict';

/**
 * latexGenerator.js
 *
 * Generates an official RITES EHC Authorization Letter using a LaTeX template
 * compiled via pdflatex.
 */

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const util = require('util');
const execPromise = util.promisify(exec);

// ── Paths ────────────────────────────────────────────────────────────────────
const ASSETS_DIR = path.join(__dirname, '../assets');
const TEMP_DIR = path.join(__dirname, '../temp');
const OUTPUT_DIR = path.join(__dirname, '../generated-pdf');

// Ensure output and temp directories exist
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// ── Helper to escape LaTeX special characters ────────────────────────────────
function escapeLatex(text) {
  if (text === null || text === undefined) return '';
  const str = String(text);
  // Replace backslashes first, then other LaTeX special chars
  return str
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/%/g, '\\%')
    .replace(/&/g, '\\&')
    .replace(/\$/g, '\\$')
    .replace(/_/g, '\\_')
    .replace(/#/g, '\\#')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

// Helper to calculate age
function calculateAge(dobString) {
  if (!dobString) return null;
  const birthDate = new Date(dobString);
  const difference = Date.now() - birthDate.getTime();
  const ageDate = new Date(difference);
  return Math.abs(ageDate.getUTCFullYear() - 1970);
}

// Helper to strip LaTeX comments for validation checks
function stripLatexComments(content) {
  return content.split('\n').map(line => {
    let inEscape = false;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '\\') {
        inEscape = !inEscape;
      } else if (line[i] === '%' && !inEscape) {
        return line.substring(0, i);
      } else {
        inEscape = false;
      }
    }
    return line;
  }).join('\n');
}

// Helper to get project-relative path
function getProjectRelativePath(absolutePath) {
  const projectRoot = path.join(__dirname, '../..');
  return path.relative(projectRoot, absolutePath).replace(/\\/g, '/');
}

// Helper to run a command and capture diagnostics
function runCommandWithDiagnostics(command, cwd) {
  return new Promise((resolve) => {
    exec(command, { cwd }, (error, stdout, stderr) => {
      resolve({
        stdout: stdout || '',
        stderr: stderr || '',
        exitCode: error ? (error.code !== undefined ? error.code : 1) : 0,
        error: error
      });
    });
  });
}

// ── Template renderer ─────────────────────────────────────────────────────────
function renderTemplate(template, vars) {
  let rendered = template;
  
  // Replace triple braces first when preceded by a command, e.g., \command{{{KEY}}} -> \command{value}
  rendered = rendered.replace(/(\\[a-zA-Z]+(?:\[[^\]]*\])?)\{\{\{([a-zA-Z0-9_]+)\}\}\}/g, (match, cmd, key) => {
    return vars[key] !== undefined ? `${cmd}{${vars[key]}}` : match;
  });
  
  // Replace remaining triple braces, e.g., {{{KEY}}} -> value
  rendered = rendered.replace(/\{\{\{([a-zA-Z0-9_]+)\}\}\}/g, (match, key) => {
    return vars[key] !== undefined ? vars[key] : match;
  });
  
  // Replace double braces when preceded by a command, e.g., \command{{KEY}} -> \command{value}
  rendered = rendered.replace(/(\\[a-zA-Z]+(?:\[[^\]]*\])?)\{\{([a-zA-Z0-9_]+)\}\}/g, (match, cmd, key) => {
    return vars[key] !== undefined ? `${cmd}{${vars[key]}}` : match;
  });
  
  // Replace remaining double braces, e.g., {{KEY}} -> value
  rendered = rendered.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (match, key) => {
    return vars[key] !== undefined ? vars[key] : match;
  });
  
  return rendered;
}

// ── PDF Generator ─────────────────────────────────────────────────────────────
async function generateAuthorizationPDF(opts) {
  const {
    claimRef = 'EHC-000000',
    approvalDate = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }),
    employeeName = '',
    employeeId = '',
    designation = '',
    department = '',
    hospitalName = '',
    hospitalAddress = '',
    contactPerson = '',
    hrOfficerName = 'HR',
    ehcApprovedScope = 'SELF',
  } = opts;

  const templateType = (opts.templateType || opts.type || 'HOSPITAL').toUpperCase();
  if (templateType !== 'EMPLOYEE' && templateType !== 'HOSPITAL') {
    throw new Error(`Invalid template type: "${templateType}". Allowed values are EMPLOYEE or HOSPITAL.`);
  }

  console.log('Generating Authorization Letter...');

  // 1. Verify required logo and signature assets exist
  const LOGOS_DIR = path.join(ASSETS_DIR, 'logos');
  const SIGNATURES_DIR = path.join(ASSETS_DIR, 'signatures');

  const ritesLogoPath = path.join(LOGOS_DIR, 'rites_logo.png');
  const azadiLogoPath = path.join(LOGOS_DIR, 'azadi_logo.png');
  const g20LogoPath = path.join(LOGOS_DIR, 'g20_logo.png');
  const signaturePath = path.join(SIGNATURES_DIR, 'signature.png');

  const requiredAssets = [
    { name: 'rites_logo.png', path: ritesLogoPath },
    { name: 'azadi_logo.png', path: azadiLogoPath },
    { name: 'g20_logo.png', path: g20LogoPath },
    { name: 'signature.png', path: signaturePath }
  ];

  const missingAssets = [];
  for (const asset of requiredAssets) {
    if (!fs.existsSync(asset.path)) {
      missingAssets.push(asset);
    }
  }
  if (missingAssets.length > 0) {
    const errorMsg = missingAssets.map(asset => {
      const relPath = getProjectRelativePath(asset.path);
      return `Missing asset:\n${asset.name}\nExpected location:\n${relPath}`;
    }).join('\n\n');
    throw new Error(errorMsg);
  }

  // ── Retrieve dynamic details from DB ───────────────────────
  let approvedMembers = [];
  let resolvedDesignation = designation || '';

  try {
    const db = require('../config/db');

    // Fetch employee's details (dob, gender, designation)
    const [[empData]] = await db.promise().query(
      'SELECT id, name, gender, DATE_FORMAT(dob, "%Y-%m-%d") AS dob, designation, employee_id FROM employees WHERE employee_id = ?',
      [employeeId]
    );

    if (empData) {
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

      // Add employee if SELF is approved
      if (approvedRelationships.has('SELF')) {
        const age = calculateAge(empData.dob);
        approvedMembers.push({
          name: employeeName || empData.name,
          relationship: 'Self (Employee)',
          gender: empData.gender || '—',
          age: age ? `${age} Y` : '—'
        });
      }

      const addedRelationships = new Set();

      // Loop through all fetched dependents once
      depRows.forEach(dependent => {
        const depRel = dependent.relationship ? dependent.relationship.trim().toUpperCase() : '';
        if (approvedRelationships.has(depRel)) {
          if (addedRelationships.has(depRel)) {
            console.warn(`WARNING: Multiple active dependents found for relationship "${dependent.relationship}" of employee "${employeeId}". Using the first active record and skipping duplicate: ${dependent.name}`);
            return;
          }
          addedRelationships.add(depRel);
          const age = calculateAge(dependent.dob);
          approvedMembers.push({
            name: dependent.name,
            relationship: dependent.relationship,
            gender: dependent.gender || '—',
            age: age ? `${age} Y` : '—'
          });
        }
      });

      // Handle unmatched relationships according to production graceful fallback business rules
      approvedRelationships.forEach(rel => {
        if (rel !== 'SELF' && !addedRelationships.has(rel)) {
          console.warn(`WARNING: Data integrity issue: Failed to resolve approved relationship "${rel}" to any active dependent record for employee ID: ${employeeId}.`);
          approvedMembers.push({
            name: '—',
            relationship: rel.charAt(0) + rel.slice(1).toLowerCase(),
            gender: '—',
            age: '—'
          });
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
  }

  // Fallback if approvedMembers is empty
  if (approvedMembers.length === 0) {
    approvedMembers.push({
      name: employeeName || '—',
      relationship: 'Self (Employee)',
      gender: '—',
      age: '—'
    });
  }

  // Generate tabular rows for LaTeX
  const approvedMembersRowsHtml = approvedMembers.map((member, idx) => {
    return `${idx + 1} & \\textbf{${escapeLatex(member.name)}} & ${escapeLatex(member.relationship)} & ${escapeLatex(member.gender)} & ${escapeLatex(member.age)} \\\\ \\hline`;
  }).join('\n');

  // ── Fetch Hospital Phone dynamically ───────────────────────
  let hospitalPhone = opts.hospitalPhone || '';
  if (!hospitalPhone && hospitalName) {
    try {
      const db = require('../config/db');
      const [rows] = await db.promise().query('SELECT phone FROM hospitals WHERE hospital_name = ?', [hospitalName]);
      if (rows && rows.length > 0) {
        hospitalPhone = rows[0].phone || '';
      }
    } catch (err) {
      console.warn('[EHC-LaTeX] Could not fetch hospital phone:', err.message);
    }
  }

  const contactMobile = hospitalPhone || '';
  const hospitalPhoneLabel = hospitalPhone ? 'Phone: ' : '';
  const contactMobileLabel = contactMobile ? ' / ' : '';

  // ── Letter Numbers and Signatures ──────────────────────────
  const safeId = claimRef.replace(/[^0-9]/g, '') || '000000';
  const letterNumber = `PERS/EHC/${safeId}/${new Date().getFullYear()}`;

  // Signature Block
  // Escape backslashes in Windows file paths for LaTeX graphicx
  const signatureImagePath = signaturePath.replace(/\\/g, '/');
  const signatureImageBlock = `\\includegraphics[height=1.2cm]{${signatureImagePath}}\\\\`;

  // Escape logo paths for LaTeX graphicx
  const escRitesLogoPath = ritesLogoPath.replace(/\\/g, '/');
  const escAzadiLogoPath = azadiLogoPath.replace(/\\/g, '/');
  const escG20LogoPath = g20LogoPath.replace(/\\/g, '/');

  // Load raw LaTeX template dynamically
  let templateName;
  switch (templateType) {
    case 'EMPLOYEE':
      templateName = 'employee_authorization_letter.tex';
      break;
    case 'HOSPITAL':
      templateName = 'hospital_authorization_letter.tex';
      break;
    default:
      throw new Error(`Unsupported template type: "${templateType}"`);
  }
  const templatePath = path.join(__dirname, '../templates', templateName);
  if (!fs.existsSync(templatePath)) {
    throw new Error(`Template not found: ${templatePath}`);
  }
  const rawTemplate = fs.readFileSync(templatePath, 'utf-8');

  // Map variables
  const templateVars = {
    RITES_LOGO_PATH: escRitesLogoPath,
    AZADI_LOGO_PATH: escAzadiLogoPath,
    G20_LOGO_PATH: escG20LogoPath,
    REFERENCE_NUMBER: escapeLatex(letterNumber),
    LETTER_DATE: escapeLatex(approvalDate),
    HOSPITAL_NAME: escapeLatex(hospitalName),
    HOSPITAL_ADDRESS: escapeLatex(hospitalAddress),
    HOSPITAL_PHONE: escapeLatex(hospitalPhoneLabel + hospitalPhone),
    ATTENTION_PERSON: escapeLatex(contactPerson + contactMobileLabel + contactMobile),
    VALIDITY_DATE: escapeLatex('One month from date of issue'),
    EMPLOYEE_NAME: escapeLatex(employeeName),
    EMPLOYEE_ID: escapeLatex(employeeId),
    EMPLOYEE_DEPARTMENT: escapeLatex(department || '—'),
    EMPLOYEE_DESIGNATION: escapeLatex(resolvedDesignation),
    APPROVED_MEMBERS_ROWS: approvedMembersRowsHtml,
    SIGNATURE_IMAGE_BLOCK: signatureImageBlock,
    HR_NAME: escapeLatex(hrOfficerName),
    HR_DESIGNATION: escapeLatex('HR Officer / Authorized Signatory'),
    HR_PHONE: escapeLatex('+91-124-2818100'),
    HR_EMAIL: escapeLatex('healthcare.hr@rites.com')
  };

  const renderedContent = renderTemplate(rawTemplate, templateVars);

  // ── Pre-compilation validation ─────────────────────────────
  const validationErrors = [];

  // 1. Detect unresolved placeholders (e.g. {{KEY}} or {{{KEY}}})
  const unresolvedMatches = renderedContent.match(/\{{2,}[^{}]+\}{2,}/g) || [];
  if (unresolvedMatches.length > 0) {
    const uniqueUnresolved = [...new Set(unresolvedMatches)];
    validationErrors.push(`Template contains unresolved placeholders:\n${uniqueUnresolved.join('\n')}`);
  }

  // 2. Check for invalid terms
  const invalidTerms = ['undefined', 'null', 'NaN'];
  for (const term of invalidTerms) {
    if (renderedContent.includes(term)) {
      validationErrors.push(`Rendered LaTeX contains invalid value: "${term}"`);
    }
  }

  // 3. Validate \includegraphics commands
  const imgRegex = /\\includegraphics(?:\[[^\]]*\])?\{([^}]+)\}/g;
  let imgMatch;
  imgRegex.lastIndex = 0;
  while ((imgMatch = imgRegex.exec(renderedContent)) !== null) {
    const imgPath = imgMatch[1].trim();
    if (!imgPath) {
      validationErrors.push("\\includegraphics command has an empty path.");
    } else if (!fs.existsSync(imgPath)) {
      validationErrors.push(`\\includegraphics path does not exist: ${imgPath}`);
    }
  }

  // 4. Validate balanced braces and environments
  try {
    const strippedContent = stripLatexComments(renderedContent);

    // Balanced braces
    let braceCount = 0;
    for (let i = 0; i < strippedContent.length; i++) {
      if (strippedContent[i] === '{') {
        if (i > 0 && strippedContent[i - 1] === '\\') continue;
        braceCount++;
      } else if (strippedContent[i] === '}') {
        if (i > 0 && strippedContent[i - 1] === '\\') continue;
        braceCount--;
        if (braceCount < 0) {
          validationErrors.push("Unbalanced braces: extra closing brace '}' found.");
          break;
        }
      }
    }
    if (braceCount > 0) {
      validationErrors.push(`Unbalanced braces: ${braceCount} unclosed open braces '{' left.`);
    }

    // Balanced environments
    const envStack = [];
    const envRegex = /\\(begin|end)\{([^}]+)\}/g;
    let envMatch;
    envRegex.lastIndex = 0;
    while ((envMatch = envRegex.exec(strippedContent)) !== null) {
      const type = envMatch[1];
      const envName = envMatch[2].trim();
      if (type === 'begin') {
        envStack.push(envName);
      } else {
        if (envStack.length === 0) {
          validationErrors.push(`Extra \\end{${envName}} found without matching \\begin.`);
        } else {
          const lastEnv = envStack.pop();
          if (lastEnv !== envName) {
            validationErrors.push(`Mismatched environment. Expected \\end{${lastEnv}} but found \\end{${envName}}.`);
          }
        }
      }
    }
    if (envStack.length > 0) {
      validationErrors.push(`Unclosed environments: ${envStack.join(', ')}`);
    }
  } catch (err) {
    validationErrors.push(`Brace/Environment syntax check failed: ${err.message}`);
  }

  // 5. Validate participant rows
  const rows = approvedMembersRowsHtml.split('\n').filter(line => line.trim().length > 0);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    let ampCount = 0;
    for (let j = 0; j < row.length; j++) {
      if (row[j] === '&') {
        if (j > 0 && row[j - 1] === '\\') continue;
        ampCount++;
      }
    }
    if (ampCount !== 4) {
      validationErrors.push(`Participant row ${i + 1} does not contain exactly 4 ampersands (found ${ampCount}): "${row.trim()}"`);
    }
  }

  // Throw combined errors if validation failed
  if (validationErrors.length > 0) {
    throw new Error(`LaTeX Validation Failed:\n- ${validationErrors.join('\n- ')}`);
  }

  // ── Concurrency-safe filenames ────────────────────────────
  const prefix = templateType === 'EMPLOYEE' ? 'EmployeeAuthorization' : 'HospitalAuthorization';
  const sanitizedClaimRef = claimRef.replace(/[^a-zA-Z0-9]/g, '');
  const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;
  const baseFilename = `${prefix}_${sanitizedClaimRef}_${uniqueId}`;
  const texFilename = `${baseFilename}.tex`;
  const pdfFilename = `${baseFilename}.pdf`;

  const tempTexPath = path.join(TEMP_DIR, texFilename);
  const tempPdfPath = path.join(TEMP_DIR, pdfFilename);

  // Write LaTeX file
  fs.writeFileSync(tempTexPath, renderedContent, 'utf-8');

  // Clean-up list
  const fileExtensionsToClean = ['tex', 'aux', 'log', 'out', 'toc', 'synctex.gz', 'fls', 'fdb_latexmk'];
  const cleanTempFiles = () => {
    for (const ext of fileExtensionsToClean) {
      const filePath = path.join(TEMP_DIR, `${baseFilename}.${ext}`);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (unlinkErr) {
          // ignore unlink warnings
        }
      }
    }
  };

  // Compile using pdflatex in nonstopmode
  const compileCmd = `pdflatex -interaction=nonstopmode -halt-on-error "${texFilename}"`;

  console.log('Template Type:', templateType);
  console.log('Template Path:', templatePath);
  console.log('Working Directory:', TEMP_DIR);
  console.log('Command:', compileCmd);
  console.log('Generated TEX:', tempTexPath);
  console.log('Expected PDF:', tempPdfPath);
  console.log('Claim Reference:', claimRef);

  let result = await runCommandWithDiagnostics(compileCmd, TEMP_DIR);
  console.log('pdflatex stdout:\n', result.stdout);
  console.log('pdflatex stderr:\n', result.stderr);
  console.log('pdflatex exit code:', result.exitCode);

  let success = result.exitCode === 0;

  if (success) {
    // Second compile to fix layout, alignment and cross-references
    const result2 = await runCommandWithDiagnostics(compileCmd, TEMP_DIR);
    console.log('pdflatex 2nd pass stdout:\n', result2.stdout);
    console.log('pdflatex 2nd pass stderr:\n', result2.stderr);
    console.log('pdflatex 2nd pass exit code:', result2.exitCode);
    if (result2.exitCode !== 0) {
      success = false;
      result = result2;
    }
  }

  if (success) {
    // Verify the PDF actually exists
    if (!fs.existsSync(tempPdfPath)) {
      throw new Error("Compilation completed successfully but no PDF was generated.");
    }

    // Move generated PDF to output directory
    const finalDestPath = path.join(OUTPUT_DIR, pdfFilename);
    fs.renameSync(tempPdfPath, finalDestPath);

    console.log(`PDF generated: ${finalDestPath}`);

    // Clean all auxiliary files (including the .tex) on success
    cleanTempFiles();

    return { filePath: finalDestPath, filename: `${prefix}_${claimRef}.pdf` };

  } else {
    // 5. Parse the LaTeX Log
    let extractedError = 'Unknown LaTeX error';
    const logPath = path.join(TEMP_DIR, `${baseFilename}.log`);
    if (fs.existsSync(logPath)) {
      const logContent = fs.readFileSync(logPath, 'utf-8');
      const lines = logContent.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim().startsWith('!')) {
          const contextLines = lines.slice(i, i + 5);
          extractedError = contextLines.map(l => l.trim()).join('\n');
          break;
        }
      }
    }

    // Preserve all compilation artifacts on failure (do not call cleanTempFiles)
    const errorType = templateType === 'EMPLOYEE' ? 'Employee' : 'Hospital';
    const logRelPath = getProjectRelativePath(logPath);
    const errorMsg = `${errorType} Authorization PDF generation failed.\n\nLaTeX Error:\n\n${extractedError}\n\nLog File:\n\n${logRelPath}`;
    throw new Error(errorMsg);
  }
}

/**
 * Remove a generated PDF from disk.
 * @param {string} filePath
 */
function cleanupPDF(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`[EHC-LaTeX] Cleaned up PDF: ${path.basename(filePath)}`);
    }
  } catch (err) {
    console.warn(`[EHC-LaTeX] PDF cleanup warning: ${err.message}`);
  }
}

module.exports = { generateAuthorizationPDF, cleanupPDF };
