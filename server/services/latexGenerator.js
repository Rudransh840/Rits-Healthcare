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
const TEMPLATE_PATH = path.join(__dirname, '../templates/authorization_letter.tex');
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

// ── Template renderer ─────────────────────────────────────────────────────────
function renderTemplate(template, vars) {
  return template.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) =>
    vars[key] !== undefined ? vars[key] : ''
  );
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

  console.log('Generating Authorization Letter...');

  // 1. Verify required logo and signature assets exist
  const ritesLogoPath = path.join(ASSETS_DIR, 'rites_logo.png');
  const azadiLogoPath = path.join(ASSETS_DIR, 'azadi_logo.png');
  const g20LogoPath = path.join(ASSETS_DIR, 'g20_logo.png');
  const signaturePath = path.join(ASSETS_DIR, 'signature.png');

  const requiredAssets = [
    { name: 'rites_logo.png', path: ritesLogoPath },
    { name: 'azadi_logo.png', path: azadiLogoPath },
    { name: 'g20_logo.png', path: g20LogoPath },
    { name: 'signature.png', path: signaturePath }
  ];

  for (const asset of requiredAssets) {
    if (!fs.existsSync(asset.path)) {
      throw new Error(`Missing required template asset: ${asset.name}`);
    }
  }

  // ── Retrieve dynamic details from DB ───────────────────────
  let approvedMembers = [];
  let resolvedDesignation = designation || '';

  try {
    const db = require('../config/db');

    // Fetch employee's details (dob, gender, designation)
    const [[empData]] = await db.promise().query(
      'SELECT id, name, gender, DATE_FORMAT(dob, "%Y-%m-%d") AS dob, designation FROM employees WHERE employee_id = ?',
      [employeeId]
    );

    if (empData) {
      console.log("========== EHC PDF DEBUG ==========");
      console.log("Employee DB ID:", empData.id);
      console.log("Employee Code:", employeeId);
      console.log("Employee Name:", empData.name);
      if (!resolvedDesignation || resolvedDesignation === '—' || resolvedDesignation === '') {
        resolvedDesignation = empData.designation || '—';
      }

      // Fetch employee's active dependents
      const [depRows] = await db.promise().query(
        'SELECT name, relationship, DATE_FORMAT(dob, "%Y-%m-%d") AS dob, gender FROM dependents WHERE employee_id = ? AND active = TRUE',
        [employeeId]
      );
      console.log("Dependents fetched:");
      console.dir(depRows, { depth: null });
      const parts = ehcApprovedScope.split(',').map(p => p.trim().toUpperCase());
      console.log("Approved Scope:", parts);
      // Parse approved scope
      // const parts = ehcApprovedScope.split(',').map(p => p.trim().toUpperCase());

      parts.forEach(p => {
        if (p === 'SELF') {
          const age = calculateAge(empData.dob);
          approvedMembers.push({
            name: employeeName || empData.name,
            relationship: 'Self (Employee)',
            gender: empData.gender || '—',
            age: age ? `${age} Y` : '—'
          });
        } else {
          // Find matching dependent relationship
          const match = depRows.find(d => d.relationship.toUpperCase() === p);
          if (match) {
            const age = calculateAge(match.dob);
            approvedMembers.push({
              name: match.name,
              relationship: match.relationship,
              gender: match.gender || '—',
              age: age ? `${age} Y` : '—'
            });
          } else {
            // Fallback
            approvedMembers.push({
              name: '—',
              relationship: p.charAt(0) + p.slice(1).toLowerCase(),
              gender: '—',
              age: '—'
            });
          }
        }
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

  // Load raw LaTeX template
  const rawTemplate = fs.readFileSync(TEMPLATE_PATH, 'utf-8');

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

  // Validate that all placeholders were replaced
  const remainingPlaceholderMatch = renderedContent.match(/\{\{([a-zA-Z0-9_]+)\}\}/);
  if (remainingPlaceholderMatch) {
    throw new Error(`Template placeholder not replaced: ${remainingPlaceholderMatch[0]}`);
  }

  // ── Concurrency-safe filenames ────────────────────────────
  const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;
  const texFilename = `authorization_${uniqueId}.tex`;
  const pdfFilename = `authorization_${uniqueId}.pdf`;

  const tempTexPath = path.join(TEMP_DIR, texFilename);
  const tempPdfPath = path.join(TEMP_DIR, pdfFilename);

  // Write LaTeX file
  fs.writeFileSync(tempTexPath, renderedContent, 'utf-8');

  // Clean-up list
  const fileExtensionsToClean = ['tex', 'aux', 'log', 'out', 'toc', 'synctex.gz'];
  const cleanTempFiles = () => {
    for (const ext of fileExtensionsToClean) {
      const filePath = path.join(TEMP_DIR, `authorization_${uniqueId}.${ext}`);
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

  console.log('Running pdflatex...');
  try {
    // First compile
    await execPromise(compileCmd, { cwd: TEMP_DIR });
    // Second compile to fix layout, alignment and cross-references`
    await execPromise(compileCmd, { cwd: TEMP_DIR });

    // Move generated PDF to output directory
    const finalDestPath = path.join(OUTPUT_DIR, pdfFilename);
    fs.renameSync(tempPdfPath, finalDestPath);

    console.log(`PDF generated: ${finalDestPath}`);
    console.log(`PDF exists: ${fs.existsSync(finalDestPath)}`);

    // Clean all auxiliary files (including the .tex)
    cleanTempFiles();

    return { filePath: finalDestPath, filename: `AuthorizationLetter_${claimRef}.pdf` };

  } catch (compileErr) {
    console.error('LaTeX compiler output / error:', compileErr.message || compileErr);
    if (compileErr.stack) {
      console.error('Stack trace:', compileErr.stack);
    }
    console.error(`Attachment path (failed): ${tempPdfPath}`);
    // Cleanup files on failure
    cleanTempFiles();
    if (fs.existsSync(tempPdfPath)) {
      try {
        fs.unlinkSync(tempPdfPath);
      } catch (e) {}
    }
    throw new Error(`Authorization Letter generation requires pdflatex to be installed and running. Compilation log: ${compileErr.message}`);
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
