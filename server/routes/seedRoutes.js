const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Employee = require('../models/Employee');
const File = require('../models/File');
const City = require('../models/City');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    // Clear old data if requested
    const clearAll = req.query.clear === 'true';
    if (clearAll) {
      await User.deleteMany({});
      await Employee.deleteMany({});
      await File.deleteMany({});
      await City.deleteMany({});
      console.log('Cleared existing database records for seeding');
    }

    // Standard Users data
    const MOCK_USERS_DATA = [
      { username: 'admin',            password: 'admin123',   role: 'ADMIN' },
      { username: 'hr.user',          password: 'hr1234',     role: 'HR' },
      { username: 'employee',         password: 'emp123',     role: 'EMPLOYEE' },
      { username: 'finance.preparer', password: 'finance123', role: 'FINANCE_PREPARER' },
      { username: 'finance.checker',  password: 'finance123', role: 'FINANCE_CHECKER' },
      { username: 'hospital',         password: 'hosp123',    role: 'HOSPITAL' },
    ];

    // Seed Users
    const seededUsers = [];
    for (const item of MOCK_USERS_DATA) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(item.password, salt);
      
      const existingUser = await User.findOne({ username: item.username });
      if (!existingUser) {
        const newUser = new User({
          username: item.username,
          password: hashedPassword,
          role: item.role,
          active: true,
        });
        
        await newUser.save();
        seededUsers.push(item.username);
      } else {
        // Force update credentials and role to sync with the latest specifications
        existingUser.password = hashedPassword;
        existingUser.role = item.role;
        await existingUser.save();
        seededUsers.push(item.username + ' (updated)');
      }
    }

    // Seed Employee profiles for seeded accounts (linked via empNo/username)
    const MOCK_EMPLOYEES_DATA = [
      {
        empNo: 'employee',
        name: 'Rahul Verma',
        designation: 'Senior Systems Engineer',
        curDiscipline: 'Information Technology',
        oldDiscipline: 'Software Engineering',
        dob: '1990-08-15',
        doj: '2016-04-12',
        payScaleDate: '2022-01-01',
        sbu: 'OPS',
        vertical: 'IT & Digital Solutions',
        verticalHead: 'Sh. Anupam Kumar',
        director: 'Director Projects',
        sbuHead: 'Sh. Sanjeev Bhasin',
        placeOfPosting: 'Gurugram HQ',
        empType: 'Permanent',
        category: 'General',
        qualification: 'B.Tech in Computer Science',
        phoneNo: '+91 98765 43210',
        email: 'rahul.verma@rites.com',
        cluster: 'North Cluster',
        region: 'Haryana',
        sector: 'Infrastructure',
        personnelArea: 'Corporate HQ',
        businessArea: 'IT Services',
        maleFemale: 'Male',
        disable: 'No',
        bloodGroup: 'O+',
        fatherName: 'Late Sh. K.P. Verma',
        spouseName: 'Meera Verma',
        payScaleType: 'IDA',
        payScale: 'E-3 (60000 - 180000)',
        basicPay: '75200',
        permanentAddress: 'Flat 402, Sector 56, Gurugram, Haryana - 122011',
        correspondenceAddress: 'Flat 402, Sector 56, Gurugram, Haryana - 122011',
        gratuityDate: '2026-04-12',
        exServiceMan: 'No',
        functionalOfClassification: 'Group A',
        payScaleGrade: 'E-3',
        sanctionStatus: 'Sanctioned',
        religion: 'Hinduism',
        additionalQualification: 'MBA in Operations',
        dateofRetirement: '2050-08-31',
        modeofInduction: 'Direct Recruitment',
        pan: 'ABCDE1234F',
        profileCompleted: 85,
        dependantDetails: [
          { name: 'Meera Verma', relation: 'Spouse', dob: '1992-05-10', gender: 'Female' },
          { name: 'Aarav Verma', relation: 'Son', dob: '2020-11-22', gender: 'Male' }
        ],
        emergencyContact: [
          { name: 'Meera Verma', relation: 'Spouse', phoneNo: '+91 98765 43211' }
        ],
        medicalHistory: [
          'Hypertension (Mild) - Diagnosed 2024',
          'Dust Allergy'
        ]
      },
      {
        empNo: 'hr.user',
        name: 'Priya Sharma',
        designation: 'Joint General Manager (HR)',
        curDiscipline: 'Human Resources',
        dob: '1982-11-04',
        doj: '2008-07-23',
        sbu: 'HR',
        placeOfPosting: 'Gurugram HQ',
        empType: 'Permanent',
        email: 'priya.sharma@rites.com',
        phoneNo: '+91 99999 88888',
        maleFemale: 'Female',
        bloodGroup: 'A+',
        payScaleGrade: 'E-6',
        profileCompleted: 95,
        dependantDetails: [
          { name: 'Rajesh Sharma', relation: 'Spouse', dob: '1980-01-15', gender: 'Male' }
        ],
        emergencyContact: [
          { name: 'Rajesh Sharma', relation: 'Spouse', phoneNo: '+91 99999 77777' }
        ],
      },
      {
        empNo: 'finance.preparer',
        name: 'Finance Preparer Officer',
        designation: 'Deputy General Manager (Finance)',
        curDiscipline: 'Finance & Accounts',
        dob: '1985-03-22',
        doj: '2012-09-01',
        sbu: 'FIN',
        placeOfPosting: 'Gurugram HQ',
        empType: 'Permanent',
        email: 'finance.preparer@rites.com',
        phoneNo: '+91 88888 77777',
        maleFemale: 'Female',
        bloodGroup: 'B+',
        payScaleGrade: 'E-5',
        profileCompleted: 90,
      },
      {
        empNo: 'finance.checker',
        name: 'Finance Checker Officer',
        designation: 'General Manager (Finance)',
        curDiscipline: 'Finance & Accounts',
        dob: '1980-05-14',
        doj: '2008-03-11',
        sbu: 'FIN',
        placeOfPosting: 'Gurugram HQ',
        empType: 'Permanent',
        email: 'finance.checker@rites.com',
        phoneNo: '+91 88888 66666',
        maleFemale: 'Male',
        bloodGroup: 'A+',
        payScaleGrade: 'E-7',
        profileCompleted: 95,
      },
      {
        empNo: 'admin',
        name: 'Arjun Mehta',
        designation: 'General Manager (IT)',
        curDiscipline: 'Information Technology',
        dob: '1975-05-19',
        doj: '2000-02-15',
        sbu: 'IT',
        placeOfPosting: 'Gurugram HQ',
        empType: 'Permanent',
        email: 'arjun.mehta@rites.com',
        phoneNo: '+91 97777 66666',
        maleFemale: 'Male',
        bloodGroup: 'O+',
        payScaleGrade: 'E-8',
        profileCompleted: 92,
      },
    ];

    const seededEmployees = [];
    for (const item of MOCK_EMPLOYEES_DATA) {
      const existingEmp = await Employee.findOne({ empNo: item.empNo });
      if (!existingEmp) {
        const newEmp = new Employee(item);
        await newEmp.save();
        seededEmployees.push(item.name);
      }
    }

    // Seed some initial medical claims
    const existingClaimsCount = await File.countDocuments();
    if (existingClaimsCount === 0) {
      const claims = [
        new File({
          filename: 'prescription-sample.pdf',
          filetype: 'application/pdf',
          uploadedBy: 'employee',
          filepath: '/uploads/sample-prescription.pdf',
          claimAmount: 4500,
          claimType: 'PRESCRIPTION',
          status: 'PENDING',
          sbu: 'OPS',
        }),
        new File({
          filename: 'dental-bill-2026.png',
          filetype: 'image/png',
          uploadedBy: 'employee',
          filepath: '/uploads/sample-dental.png',
          claimAmount: 8500,
          claimType: 'MEDICAL_BILL',
          status: 'APPROVED',
          remarks: 'Approved after verification of original receipt.',
          sbu: 'OPS',
        }),
        new File({
          filename: 'blood-report-may.pdf',
          filetype: 'application/pdf',
          uploadedBy: 'employee',
          filepath: '/uploads/sample-blood.pdf',
          claimAmount: 0,
          claimType: 'LAB_REPORT',
          status: 'PENDING',
          sbu: 'OPS',
        })
      ];
      for (const c of claims) {
        await c.save();
      }
    }

    // Seed default cities
    const existingCitiesCount = await City.countDocuments();
    let seededCities = [];
    if (existingCitiesCount === 0) {
      const defaultCities = [
        { cityName: 'New Delhi', stateName: 'Delhi', cityCode: 'DEL', status: 'ACTIVE' },
        { cityName: 'Mumbai', stateName: 'Maharashtra', cityCode: 'MUM', status: 'ACTIVE' },
        { cityName: 'Pune', stateName: 'Maharashtra', cityCode: 'PUN', status: 'ACTIVE' },
        { cityName: 'Gurugram', stateName: 'Haryana', cityCode: 'GUR', status: 'ACTIVE' },
        { cityName: 'Noida', stateName: 'Uttar Pradesh', cityCode: 'NOI', status: 'ACTIVE' },
      ];
      for (const city of defaultCities) {
        const newCity = new City(city);
        await newCity.save();
        seededCities.push(city.cityName);
      }
    }

    res.json({
      message: 'Database seeded successfully',
      usersSeeded: seededUsers,
      employeesSeeded: seededEmployees,
      claimsSeeded: existingClaimsCount === 0 ? 3 : 0,
      citiesSeeded: seededCities,
    });
  } catch (error) {
    console.error('Seeding Error:', error);
    res.status(500).json({ message: 'Seeding failed', error: error.message });
  }
});

module.exports = router;
