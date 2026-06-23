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

# 🚀 Installation

## Frontend

```bash
npm install
npm start
```

## Backend

```bash
cd server
npm install
npm run dev
```

---

# ⚙️ Environment Variables

```env
PORT=8080

JWT_SECRET=your_secret_key

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=rites_healthcare

EMAIL_USER=your_email
EMAIL_PASSWORD=your_password
```

---

# 🎯 Project Objective

To provide a centralized healthcare management ecosystem for employees, HR, finance teams, hospitals, and SAP financial systems while ensuring transparency, compliance, auditability, and efficient healthcare service delivery.

---

# 📌 Project Status

🚧 Active Development

Enterprise Internal Healthcare Platform

RITES Limited
