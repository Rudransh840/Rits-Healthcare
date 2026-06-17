'use strict';

/**
 * authorizationLetterService.js
 *
 * Generates an official RITES Executive Health Checkup Authorization Letter
 * as a PDF file using Puppeteer.
 *
 * Usage:
 *   const { generateAuthorizationPDF } = require('./services/authorizationLetterService');
 *   const { filePath, filename } = await generateAuthorizationPDF({ type: 'EMPLOYEE', ... });
 */

const puppeteer = require('puppeteer');
const fs        = require('fs');
const path      = require('path');

// ── Paths ────────────────────────────────────────────────────────────────────
const TEMPLATE_PATH = path.join(__dirname, '../template/authorizationLetter.html');
const ASSETS_DIR    = path.join(__dirname, '../template/assets');
const OUTPUT_DIR    = path.join(__dirname, '../generated-pdf');
const PDFDocument = require('pdfkit');
// Ensure output directory exists and is a directory
if (fs.existsSync(OUTPUT_DIR)) {
  const stat = fs.statSync(OUTPUT_DIR);
  if (!stat.isDirectory()) {
    fs.unlinkSync(OUTPUT_DIR);
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
} else {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// ── Asset helpers ─────────────────────────────────────────────────────────────
/**
 * Convert a local file to a base64 data URI so Puppeteer can embed it
 * without needing a file:// URL (which can fail on some OS / sandbox configs).
 */
function fileToDataURI(filePath) {
  try {
    const data = fs.readFileSync(filePath);
    const ext  = path.extname(filePath).toLowerCase();
    const mimeMap = {
      '.png' : 'image/png',
      '.jpg' : 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.svg' : 'image/svg+xml',
      '.gif' : 'image/gif',
    };
    const mime = mimeMap[ext] || 'image/png';
    return `data:${mime};base64,${data.toString('base64')}`;
  } catch {
    return ''; // asset missing — degrade gracefully
  }
}

// ── Template renderer ─────────────────────────────────────────────────────────
/**
 * Fills all {{PLACEHOLDER}} tokens in the template with provided values.
 * @param {string} template
 * @param {Object.<string,string>} vars
 * @returns {string}
 */
function renderTemplate(template, vars) {
  return template.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) =>
    vars[key] !== undefined ? vars[key] : ''
  );
}

// ── PDF Generator ─────────────────────────────────────────────────────────────
/**
 * Generate an authorization letter PDF.
 *
 * @param {Object} opts
 * @param {'EMPLOYEE'|'HOSPITAL'} opts.type     - Which variant to generate
 * @param {string}  opts.claimRef              - e.g. "EHC-000042"
 * @param {string}  opts.approvalDate          - e.g. "08 June 2026"
 * @param {string}  opts.employeeName
 * @param {string}  opts.employeeId            - e.g. "EMP001"
 * @param {string}  [opts.designation]         - e.g. "Senior Engineer"
 * @param {string}  opts.department
 * @param {string}  [opts.spouseName]          - only if applicable
 * @param {string}  opts.hospitalName
 * @param {string}  [opts.hospitalAddress]
 * @param {string}  [opts.contactPerson]       - hospital contact person
 * @param {string}  opts.hrOfficerName         - Approving HR officer name
 *
 * @returns {Promise<{filePath: string, filename: string}>}
 */
async function generateAuthorizationPDF(opts) {
  console.log('[EHC-PDF] Starting PDF generation:', opts.type);
  const {
    type            = 'EMPLOYEE',
    claimRef        = 'EHC-000000',
    approvalDate    = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }),
    employeeName    = '',
    employeeId      = '',
    designation     = '',
    department      = '',
    spouseName      = '',
    hospitalName    = '',
    hospitalAddress = '',
    contactPerson   = '',
    hrOfficerName   = 'HR',
  } = opts;

  // ── Load HTML template and CSS stylesheet ──────────────────
  const rawTemplate = fs.readFileSync(TEMPLATE_PATH, 'utf-8');
  const CSS_PATH    = path.join(__dirname, '../template/authorizationLetter.css');
  const cssContent  = fs.existsSync(CSS_PATH) ? fs.readFileSync(CSS_PATH, 'utf-8') : '';

  // ── Embed logos as base64 data URIs ───────────────────────
  const ritesLogoURI = fileToDataURI(path.join(ASSETS_DIR, 'rites_logo.png'));
  const azadiLogoURI = fileToDataURI(path.join(ASSETS_DIR, 'azadi-logo.png'));
  const g20LogoURI   = fileToDataURI(path.join(ASSETS_DIR, 'g20-logo.png'));

  const year = new Date().getFullYear();

  // ── Dynamic Letter Number ──────────────────────────────────
  const safeId = claimRef.replace(/[^0-9]/g, '') || '000000';
  const letterNumber = `PERS/EHC/${safeId}/${year}`;

  // ── Signature image support ────────────────────────────────
  const sigPath = path.join(ASSETS_DIR, 'hr_signature.png');
  let signatureImageBlock = '<div class="signature-gap"></div>';
  if (fs.existsSync(sigPath)) {
    const signatureImageURI = fileToDataURI(sigPath);
    if (signatureImageURI) {
      signatureImageBlock = `<div class="signature-img-container"><img class="signature-img" src="${signatureImageURI}" alt="Signature"/></div>`;
    }
  }

  // ── Fetch Hospital Phone dynamically from DB if missing ───
  let hospitalPhone = opts.hospitalPhone || '';
  if (!hospitalPhone && hospitalName) {
    try {
      const db = require('../config/db');
      const [rows] = await db.promise().query('SELECT phone FROM hospitals WHERE hospital_name = ?', [hospitalName]);
      if (rows && rows.length > 0) {
        hospitalPhone = rows[0].phone || '';
      }
    } catch (dbErr) {
      console.warn('[EHC-PDF] Could not fetch hospital phone:', dbErr.message);
    }
  }

  const contactMobile = hospitalPhone || '';
  const hospitalPhoneLabel = hospitalPhone ? 'Phone: ' : '';
  const contactMobileLabel = contactMobile ? ' / ' : '';
  const spouseClause = spouseName ? ` and spouse <strong>${spouseName}</strong>` : '';

  // ── Backward compatibility setup ──────────────────────────
  const spouseRow = spouseName
    ? `<tr><td class="label-col">Spouse Name</td><td>${spouseName}</td></tr>`
    : '';

  let addresseeBlock = '';
  let salutationName = '';
  let bodyOpening    = '';
  let bodyAuthorised = '';
  let hospitalTable  = '';
  let bodyClosing    = '';
  let closingLine    = 'Yours sincerely,';

  if (type === 'HOSPITAL') {
    const to   = contactPerson || 'The Hospital Administrator';
    const addr = hospitalAddress ? `<br/>${hospitalAddress.replace(/\n/g, '<br/>')}` : '';

    addresseeBlock = `
      <div class="addressee">
        To,<br/>
        <strong>${to}</strong><br/>
        ${hospitalName}${addr}
      </div>`;

    salutationName = 'Sir/Madam';
    bodyOpening    = `RITES Ltd. has tied up with your esteemed hospital for conducting Executive Health Checkups for its employees. You are requested to arrange Executive Health Checkup for the following employee:`;
    bodyAuthorised = `The employee is authorized to avail the Executive Health Checkup facility at your hospital.`;
    hospitalTable  = '';
    bodyClosing    = `Medical checkup reports may please be handed over to the employee upon completion of the checkup. The bill / invoice may be issued directly to the patient for submission to RITES Healthcare. For any queries, please contact the HR department.`;
    closingLine    = 'Yours faithfully,';
  } else {
    addresseeBlock = '';
    salutationName = employeeName;
    bodyOpening    = `RITES Ltd. has tied up with empanelled hospitals for conducting Executive Health Checkups for its employees. You are hereby authorized to avail the Executive Health Checkup facility at the empanelled hospital indicated below.`;
    bodyAuthorised = `Please carry this authorization letter while visiting the empanelled hospital. The hospital has been duly informed of your visit.`;

    hospitalTable = `
      <table class="details-table">
        <tr><td colspan="2" class="table-header">EMPANELLED HOSPITAL</td></tr>
        <tr>
          <td class="label-col">Hospital Name</td>
          <td>${hospitalName}</td>
        </tr>
        ${hospitalAddress
          ? `<tr><td class="label-col">Address</td><td>${hospitalAddress.replace(/\n/g, '<br/>')}</td></tr>`
          : ''}
      </table>`;

    bodyClosing = `After completion of the health checkup, please upload the required documents (medical bill and summary report) through the <strong>RITES Healthcare portal</strong> to complete the claim process. For any queries, please contact the HR department.`;
    closingLine = 'Yours sincerely,';
  }

  // ── Render HTML with all variables ────────────────────────
  const html = renderTemplate(rawTemplate, {
    CSS_CONTENT         : cssContent,
    RITES_LOGO_PATH     : ritesLogoURI,
    AZADI_LOGO_PATH     : azadiLogoURI,
    G20_LOGO_PATH       : g20LogoURI,
    letterVariantClass  : type === 'HOSPITAL' ? 'hospital' : 'employee',
    
    // Scanned layout dynamic fields
    letterNumber        : letterNumber,
    approvalDate        : approvalDate,
    hospitalName        : hospitalName,
    hospitalAddress     : hospitalAddress || '',
    hospitalPhone       : hospitalPhone,
    hospitalPhoneLabel  : hospitalPhoneLabel,
    contactPerson       : contactPerson || '',
    contactMobile       : contactMobile,
    contactMobileLabel  : contactMobileLabel,
    employeeName        : employeeName,
    employeeId          : employeeId,
    designation         : designation || '—',
    department          : department  || '—',
    spouseName          : spouseName || '',
    spouseClause        : spouseClause,
    hrOfficerName       : hrOfficerName,
    signatureImageBlock : signatureImageBlock,

    // Backward compatible variables
    CLAIM_REF           : claimRef,
    YEAR                : String(year),
    APPROVAL_DATE       : approvalDate,
    ADDRESSEE_BLOCK     : addresseeBlock,
    SALUTATION_NAME     : salutationName,
    BODY_OPENING        : bodyOpening,
    EMPLOYEE_NAME       : employeeName,
    EMPLOYEE_ID         : employeeId,
    DESIGNATION         : designation || '—',
    DEPARTMENT          : department  || '—',
    SPOUSE_ROW          : spouseRow,
    BODY_AUTHORISED     : bodyAuthorised,
    HOSPITAL_TABLE      : hospitalTable,
    BODY_CLOSING        : bodyClosing,
    CLOSING_LINE        : closingLine,
    HR_OFFICER_NAME     : hrOfficerName,
  });

  // ── Launch Puppeteer and render PDF ───────────────────────
  const browser = await puppeteer.launch({
    headless: true,
    args    : ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();

    // Inject HTML directly (avoids any file:// protocol issues)
    await page.setContent(html, { waitUntil: 'networkidle0' });

    // Print A4 portrait PDF
    const pdfBuffer = await page.pdf({
      format          : 'A4',
      printBackground : true,
      margin          : { top: '0', right: '0', bottom: '0', left: '0' },
    });

    // ── Save to output dir ───────────────────────────────────
    const safeRef  = claimRef.replace(/[^a-zA-Z0-9-]/g, '_');
    const filename = `AuthLetter_${safeRef}_${type}_${Date.now()}.pdf`;
    const filePath = path.join(OUTPUT_DIR, filename);

    fs.writeFileSync(filePath, pdfBuffer);
    console.log(`[EHC-PDF] Generated → ${filename}`);
    console.log('[EHC-PDF] Generated PDF:', filePath);

    return { filePath, filename };

  } finally {
    await browser.close();
  }
}

/**
 * Remove a generated PDF from disk after it has been emailed.
 * @param {string} filePath
 */
function cleanupPDF(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`[EHC-PDF] Cleaned up → ${path.basename(filePath)}`);
    }
  } catch (err) {
    console.warn(`[EHC-PDF] Cleanup warning: ${err.message}`);
  }
}

module.exports = { generateAuthorizationPDF, cleanupPDF };
