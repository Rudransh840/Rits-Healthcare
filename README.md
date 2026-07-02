# 🏥 RITES Healthcare Management System

Enterprise Healthcare, Executive Health Checkup (EHC), Medical Reimbursement, Voucher Management, and SAP Integration Platform.

---

# 📌 Overview

RITES Healthcare Management System is an enterprise-grade healthcare administration platform developed for managing:

* Medical Reimbursements
* Executive Health Checkups (EHC)
* Employee Healthcare Benefits
* Voucher Generation & Tracking
* Hospital Coordination
* SAP Financial Integration
* Multi-Level Approval Workflows

The platform centralizes employee healthcare operations, reimbursement processing, approvals, hospital interactions, and financial integrations into a single system.

---

# 🚀 Core Modules

## 👨‍💼 Employee Module

* Raise Medical Reimbursement Requests
* Upload Medical Documents & Bills
* Track Claim Status
* View Healthcare History
* Executive Health Checkup (EHC) Requests
* Voucher Tracking
* Notifications & Updates

---

## 🏢 HR Module

* Initial Claim Review
* Document Verification
* EHC Eligibility Verification
* Clarification Management
* Employee Healthcare Monitoring
* Audit Logs
* Reports & Analytics

---

## 💰 Finance Module

* Reimbursement Review
* Admissible Amount Processing
* Voucher Generation
* SAP Voucher Transmission Monitoring
* Financial Reporting
* Audit Tracking

### Current Workflow

Finance Preparer acts as the final finance authority.

Upon approval:

* Voucher is generated automatically
* Voucher status becomes GENERATED
* Voucher is made available for SAP processing

---

## 🏥 Hospital Module

* Employee Verification
* Appointment Scheduling
* Medical Report Upload
* EHC Coordination
* Hospital Billing Management
* Health Checkup Tracking

---

## ⚙️ Admin Module

* Employee Onboarding
* User & Role Management
* Hospital Management
* City Master Management
* Master Data Administration
* System Configuration
* Access Control Management

---

# 🩺 Executive Health Checkup (EHC)

The EHC module manages annual health checkups for eligible employees and dependents.

### Features

* Annual EHC Request Management
* Employee Eligibility Tracking
* Spouse Eligibility Tracking
* Hospital Assignment
* Appointment Scheduling
* Report Upload & Tracking
* Year-wise EHC History

### Planned EHC Architecture

* EHC Master
* EHC Family Details
* EHC Request Management
* EHC Status History

---

# 🔄 Medical Reimbursement Workflow

Employee Raises Claim
→ HR Approval
→ Employee Uploads Documents
→ HR Verification
→ Finance Review
→ Voucher Generated
→ SAP Processing
→ Payment Confirmation

---

# 🔄 Voucher Workflow

Finance Approval
→ Voucher Generated
→ SAP Pulls Voucher
→ Voucher Sent to SAP
→ SAP Payment Success / Failure
→ Portal Status Updated

### Voucher Format

Example:

```text
VCH-2026-200
```

Where:

* VCH = Voucher Prefix
* 2026 = Financial Year
* 200 = Employee ID

One employee can receive only one voucher per year.

---

# 🔗 SAP Integration

The platform supports SAP-based payment processing.

### SAP Pull Model

SAP pulls pending vouchers using REST APIs.

### SAP Callback Model

SAP sends payment confirmation updates:

* PAYMENT_SUCCESS
* PAYMENT_FAILED

These updates are automatically reflected in the portal.

---

# 👥 User Roles

### Employee

* Submit Claims
* Upload Documents
* Raise EHC Requests
* Track Status

### HR

* Verify Documents
* Approve Claims
* Process EHC Requests

### Finance Preparer

* Review Claims
* Approve Financial Processing
* Generate Vouchers

### Hospital

* Manage Appointments
* Upload Reports
* Verify Employees

### Admin

* Manage Users
* Configure System Masters
* Monitor Operations

---

# 🛠️ Technology Stack

## Frontend

* React.js
* Material UI (MUI)
* Tailwind CSS
* Framer Motion
* React Router
* Axios

---

## Backend

* Node.js
* Express.js
* JWT Authentication
* Multer File Upload
* Nodemailer

---

## Database

* MySQL
* SQL Stored Procedures (Planned)
* Relational Data Model

---

# 🔐 Security Features

* JWT Authentication
* Role-Based Access Control (RBAC)
* Protected Routes
* Secure File Uploads
* Audit Logging
* Activity Tracking
* Session Validation

---

# 📊 Current Implementation Status

## Completed

✅ Multi-Role Authentication

✅ Employee Dashboard

✅ HR Dashboard

✅ Finance Dashboard

✅ Hospital Management

✅ Voucher Management

✅ Clarification Workflow

✅ Reimbursement Workflow

✅ Audit Logging

✅ MySQL Migration

✅ Finance Checker Removal

✅ Voucher Generation Workflow

✅ SAP Voucher Tracking Foundation

---

## In Progress

🚧 Executive Health Checkup (EHC) Module

🚧 SAP Integration APIs

🚧 Automated Notifications

🚧 Dynamic PDF Generation

🚧 Advanced Reporting & Analytics

🚧 EHC Master & Status Tracking

---

# 📁 Project Structure

```text
Rits Healthcare/
├── frontend/
│   ├── src/                 # React Application Code
│   ├── public/              # Public Assets & index.html
│   ├── package.json         # Frontend configuration
│   └── node_modules/        # Frontend dependencies (Git ignored)
│
├── backend/
│   ├── assets/              # Logos & Signatures for PDF rendering
│   ├── config/              # Configuration (DB connection, etc.)
│   ├── controllers/         # Request handling logic
│   ├── middleware/          # Express middlewares (Auth, Upload)
│   ├── models/              # Model layer (MySQL interaction)
│   ├── routes/              # Express API Routes
│   ├── services/            # Service layer (PDF generation, assignment, etc.)
│   ├── templates/           # LaTeX & Document Templates
│   ├── uploads/             # User uploaded documents (Git ignored)
│   ├── generated-pdf/       # Generated PDF letters (Git ignored)
│   ├── temp/                # Temp files for compilation (Git ignored)
│   ├── server.js            # Express Entrypoint
│   └── package.json         # Backend configuration
│
├── database/
│   ├── migrations/          # SQL database migration scripts
│   ├── schema/              # Database schema scripts & stubs
│   ├── seed/                # Seed scripts & stubs
│   ├── scripts/             # Management scripts & stubs
│   └── backups/             # Database backups & stubs
│
├── tools/
│   ├── debugging/           # Database inspection & diagnostics scripts
│   ├── migrations/          # Database alteration & migrations utilities
│   ├── tests/               # E2E & unit verification tests
│   ├── inspection/          # Table structures & descriptors
│   ├── reports/             # Excel exported reports
│   ├── patches/             # Code-patching tools
│   └── utilities/           # Development & Admin utilities
│
├── docs/                    # Architecture, API & operational manuals
│
├── README.md                # Project documentation
└── .gitignore               # Main ignore configurations
```

---

# ⚙️ Prerequisites

- **Node.js**: v18+ recommended
- **npm**: v9+ recommended
- **MySQL Database**: v8.0+
- **LaTeX Distribution**: MiKTeX or TeX Live (for PDF rendering features)

---

# 🚀 Setup and Installation

### 1. Database Setup

1. Create a MySQL database named `rites_healthcare`.
2. Run database migrations:
   ```bash
   mysql -u root -p rites_healthcare < database/migrations/add_vouchers_table.sql
   ```

### 2. Backend Setup

1. Navigate to the backend directory and install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Configure the environment variables in `backend/.env`.

### 3. Frontend Setup

1. Navigate to the frontend directory and install dependencies:
   ```bash
   cd ../frontend
   npm install
   ```
2. Configure environment variables in `frontend/.env`.

---

# ⚙️ Environment Variables

### Backend (`backend/.env`)

Create a `.env` file under the `backend/` directory:
```env
PORT=8085
MONGO_URI=mongodb://127.0.0.1:27017/rites_healthcare
JWT_SECRET=rites_enterprise_secret_key_2026
UPLOAD_PATH=uploads
EMAIL_USER=rites.healthacaredemo@gmail.com
EMAIL_PASS=meak psci jxwp vxaf
DB_NAME=rites_healthcare
```

### Frontend (`frontend/.env`)

Create a `.env` file under the `frontend/` directory:
```env
REACT_APP_API_URL=http://localhost:8085
REACT_APP_APP_NAME=Rites Healthcare
REACT_APP_COMPANY_NAME=Enterprise Health Management
```

---

# 🏃 Running the Project

### Running the Backend Server
```bash
cd backend
npm start
```

### Running the Frontend Client
```bash
cd frontend
npm start
```

---

# 📦 Production Build

To compile the React production bundle, run:
```bash
cd frontend
npm run build
```
This generates the optimized build folder under `frontend/build/`.

---

# 🏛️ Project Architecture

The platform follows a clean, decoupled architecture:
1. **Frontend (React)**: Handles UI, page routing, and states, communicating asynchronously via Axios clients against API endpoints.
2. **Backend (Express)**: Manages API routes, roles, business logic, file storage, email notifications, and LaTeX-based dynamic document rendering.
3. **Database (MySQL)**: Centralized relational repository for claims, vouchers, employees, and transaction records.
4. **SAP Connector**: Facilitates pulled REST requests and push updates for SAP systems.

---

# 🎯 Project Objective

To provide a centralized healthcare management ecosystem for employees, HR, finance teams, hospitals, and SAP financial systems while ensuring transparency, compliance, auditability, and efficient healthcare service delivery.

---

# 📌 Project Status

🚧 Active Development

Enterprise Internal Healthcare Platform

RITES Limited

