import React from 'react';
import {
  Stepper,
  Step,
  StepLabel,
  Box,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Grid,
  Stack,
  TextField
} from '@mui/material';
import Close from '@mui/icons-material/Close';
import CheckCircle from '@mui/icons-material/CheckCircle';
import Info from '@mui/icons-material/Info';
import Cancel from '@mui/icons-material/Cancel';
import HourglassEmpty from '@mui/icons-material/HourglassEmpty';
import Warning from '@mui/icons-material/Warning';

const formatClarificationDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return 'N/A';
  const day = String(date.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const hoursStr = String(hours).padStart(2, '0');
  return `${day}-${month}-${year} ${hoursStr}:${minutes} ${ampm}`;
};

const getFriendlyStatusLabel = (status, claim = null) => {
  switch (String(status || '').toUpperCase()) {
    case 'EMPLOYEE_CLARIFICATION_REQUIRED':
    case 'CLARIFICATION_REQUIRED':
      return 'Action Required – Clarification Requested';
    case 'HR_VERIFICATION_PENDING':
      return 'Awaiting HR Re-Verification';
    case 'FINANCE_PREPARER_CLARIFICATION_REQUIRED':
      return 'Finance Clarification Requested';
    case 'FINANCE_REVIEW_PENDING':
    case 'FINANCE_APPROVED':
      return 'Under Finance Review';
    case 'PENDING':
    case 'NEW':
      return 'Awaiting HR Review';
    case 'HR_APPROVED':
    case 'WAITING_DOCUMENT_UPLOAD':
      return 'Awaiting Document Upload';
    case 'DOCUMENTS_SUBMITTED':
      return 'Documents Submitted';
    case 'HR_REJECTED':
      return 'Rejected by HR';
    case 'FINANCE_REJECTED':
    case 'REJECTED':
      return 'Rejected by Finance';
    case 'APPROVED':
      return 'Approved for Payment';
    case 'VOUCHER_GENERATED':
      return 'Voucher Generated';
    case 'SENT_TO_SAP':
      return 'Sent to SAP';
    case 'PAID':
    case 'COMPLETED': {
      const dest = claim ? (claim.payment_destination || claim.paymentDestination || 'EMPLOYEE') : 'EMPLOYEE';
      return dest.toUpperCase() === 'HOSPITAL' ? 'Payment Released to Hospital' : 'Payment Released to Employee';
    }
    default:
      return status;
  }
};

const getStepStyles = (status) => {
  switch (status) {
    case 'completed':
      return {
        color: '#2ECC71',
        bgColor: '#E8F8F5',
        icon: <CheckCircle sx={{ color: '#2ECC71', fontSize: 18 }} />
      };
    case 'active':
      return {
        color: '#3498DB',
        bgColor: '#EBF5FB',
        icon: <HourglassEmpty sx={{ color: '#3498DB', fontSize: 18 }} />
      };
    case 'clarification':
      return {
        color: '#E67E22',
        bgColor: '#FFF9E6',
        icon: <Warning sx={{ color: '#E67E22', fontSize: 18 }} />
      };
    case 'rejected':
      return {
        color: '#C0392B',
        bgColor: '#FADBD8',
        icon: <Cancel sx={{ color: '#C0392B', fontSize: 18 }} />
      };
    case 'future':
    default:
      return {
        color: '#BDC3C7',
        bgColor: '#F4F6F7',
        icon: <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#BDC3C7' }} />
      };
  }
};

const getSteps = (rawStatus, claim) => {
  const s = String(rawStatus || '').toUpperCase();
  const claimData = claim || {};

  // Rejection Details helper
  const rejectionDetails = {
    Rejected_By: claimData.rejectedBy || 'Approver',
    Rejection_Date: claimData.rejectionDate ? formatClarificationDate(claimData.rejectionDate) : 'N/A',
    Rejection_Reason: claimData.rejectionReason || claimData.remarks || 'No reason specified.'
  };

  // Clarification details helper
  const clarificationDetails = {
    Requested_By: s === 'HR_CLARIFICATION_REQUIRED' ? 'Finance Preparer' : s === 'FINANCE_PREPARER_CLARIFICATION_REQUIRED' ? 'Finance Preparer' : 'HR Officer',
    Request_Date: claimData.uploadDate || claimData.createdAt ? formatClarificationDate(claimData.uploadDate || claimData.createdAt) : 'N/A',
    Clarification_Remarks: claimData.clarificationRemarks || claimData.clarification_remarks || 'No remarks provided.'
  };

  // Response details helper
  const responseDetails = {
    Employee_Response: claimData.employee_clarification_response || 'No response provided',
    Response_Date: claimData.clarification_response_date ? formatClarificationDate(claimData.clarification_response_date) : 'N/A'
  };

  // 1. Check Rejections first
  if (s === 'HR_REJECTED') {
    return [
      { label: "Request Raised", status: "completed" },
      { label: "HR Approved", status: "completed" },
      { label: "Documents Uploaded", status: "completed" },
      { label: "HR Verification - Rejected", status: "rejected", details: rejectionDetails }
    ];
  }

  if (s === 'FINANCE_REJECTED' || s === 'REJECTED') {
    return [
      { label: "Request Raised", status: "completed" },
      { label: "HR Approved", status: "completed" },
      { label: "Documents Uploaded", status: "completed" },
      { label: "HR Verified & Forwarded", status: "completed" },
      { label: "Finance Review - Rejected", status: "rejected", details: rejectionDetails }
    ];
  }

  // 2. EMPLOYEE_CLARIFICATION_REQUIRED
  const dest = claimData.payment_destination || claimData.paymentDestination || 'EMPLOYEE';
  const finalLabel = dest.toUpperCase() === 'HOSPITAL' ? 'Payment Released to Hospital' : 'Payment Released to Employee';

  if (['EMPLOYEE_CLARIFICATION_REQUIRED', 'CLARIFICATION_REQUIRED'].includes(s)) {
    return [
      { label: "Request Raised", status: "completed" },
      { label: "HR Approved", status: "completed" },
      { label: "Documents Uploaded", status: "completed" },
      { label: "Clarification Requested by HR", status: "clarification", details: clarificationDetails },
      { label: "Employee Response Pending", status: "active" },
      { label: "Finance Review", status: "future" },
      { label: "Voucher Generated", status: "future" },
      { label: finalLabel, status: "future" }
    ];
  }

  // 3. HR_VERIFICATION_PENDING (after employee response)
  if (s === 'HR_VERIFICATION_PENDING') {
    return [
      { label: "Request Raised", status: "completed" },
      { label: "HR Approved", status: "completed" },
      { label: "Documents Uploaded", status: "completed" },
      { label: "Clarification Requested by HR", status: "completed", details: clarificationDetails },
      { label: "Employee Responded", status: "completed", details: responseDetails },
      { label: "HR Re-Verification", status: "active" },
      { label: "Finance Review", status: "future" },
      { label: "Voucher Generated", status: "future" },
      { label: finalLabel, status: "future" }
    ];
  }

  // 4. FINANCE_PREPARER_CLARIFICATION_REQUIRED or HR_CLARIFICATION_REQUIRED (Finance Clarification)
  if (['FINANCE_PREPARER_CLARIFICATION_REQUIRED', 'HR_CLARIFICATION_REQUIRED'].includes(s)) {
    return [
      { label: "Request Raised", status: "completed" },
      { label: "HR Approved", status: "completed" },
      { label: "Documents Uploaded", status: "completed" },
      { label: "HR Verification", status: "completed" },
      { label: "Finance Clarification Requested", status: "clarification", details: clarificationDetails },
      { label: "HR Response Pending", status: "active" },
      { label: "Voucher Generated", status: "future" },
      { label: finalLabel, status: "future" }
    ];
  }

  // 5. Default 7-step linear flow
  const standardSteps = [
    { label: "Request Raised", match: ['PENDING', 'NEW', 'SUBMITTED'] },
    { label: "HR Approved", match: ['HR_APPROVED', 'WAITING_DOCUMENT_UPLOAD'] },
    { label: "Documents Uploaded", match: ['DOCUMENTS_SUBMITTED'] },
    { label: "HR Verification", match: ['HR_VERIFICATION_PENDING'] },
    { label: "Finance Review", match: ['FINANCE_REVIEW_PENDING', 'FINANCE_APPROVED'] },
    { label: "Voucher Generated", match: ['VOUCHER_GENERATED', 'SENT_TO_SAP'] },
    { label: "Payment Released", match: ['PAID', 'COMPLETED', 'REIMBURSED'] }
  ];

  let activeIdx = -1;
  for (let i = 0; i < standardSteps.length; i++) {
    if (standardSteps[i].match.includes(s)) {
      activeIdx = i;
      break;
    }
  }

  if (activeIdx === -1) {
    activeIdx = 0;
  }

  if (['PAID', 'COMPLETED', 'REIMBURSED'].includes(s)) {
    activeIdx = standardSteps.length; // set activeIdx past standardSteps length to mark all steps as completed
  }

  return standardSteps.map((step, idx) => {
    let status = "future";
    if (idx < activeIdx) status = "completed";
    else if (idx === activeIdx) status = "active";
    return {
      label: step.label,
      status
    };
  });
};

export const ClaimTimeline = ({ status, claimType, claim = null }) => {
  const stepsList = getSteps(status, claim);

  return (
    <Box sx={{ width: '100%', py: 1.5 }}>
      {stepsList.map((step, idx) => {
        const { color, bgColor, icon } = getStepStyles(step.status);
        const isLast = idx === stepsList.length - 1;
        
        return (
          <Box key={idx} sx={{ display: 'flex', position: 'relative', mb: isLast ? 0 : 2.5 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mr: 2, minWidth: 24 }}>
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                width: 24, 
                height: 24, 
                borderRadius: '50%', 
                bgcolor: step.status === 'future' ? '#ECEFF1' : bgColor 
              }}>
                {icon}
              </Box>
              {!isLast && (
                <Box sx={{ 
                  width: '2px', 
                  flexGrow: 1, 
                  bgcolor: step.status === 'completed' ? '#2ECC71' : '#ECEFF1',
                  my: 0.5 
                }} />
              )}
            </Box>
            
            <Box sx={{ flexGrow: 1, pb: isLast ? 0 : 0.5 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: step.status === 'future' ? 'text.secondary' : '#2C3E50' }}>
                {step.label}
              </Typography>
              
              {step.details && (
                <Box sx={{ 
                  mt: 1, 
                  p: 1.5, 
                  borderRadius: 2, 
                  bgcolor: step.status === 'rejected' ? '#FDEDEC' : step.status === 'clarification' ? '#FFF9E6' : '#F8FAFC',
                  borderLeft: `4px solid ${color}`,
                  border: `1px solid rgba(0,0,0,0.04)`,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.01)'
                }}>
                  {Object.entries(step.details).map(([key, val]) => (
                    <Box key={key} sx={{ mb: 0.75, '&:last-child': { mb: 0 } }}>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ textTransform: 'uppercase', fontWeight: 700, fontSize: '0.62rem' }}>
                        {key.replace(/_/g, ' ')}
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#2C3E50', whiteSpace: 'pre-wrap' }}>
                        {val}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
};

export const ClarificationDialog = ({ open, onClose, onSubmit, title = "Request Clarification", targetLabel = "employee" }) => {
  const [remarks, setRemarks] = React.useState('');
  const [error, setError] = React.useState(false);

  const handleSubmit = () => {
    if (!remarks.trim()) {
      setError(true);
      return;
    }
    onSubmit(remarks);
    setRemarks('');
    setError(false);
  };

  const handleClose = () => {
    setRemarks('');
    setError(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>{title}</Typography>
        <IconButton size="small" onClick={handleClose} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 3, mt: 1.5 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Please provide clear clarification remarks/instructions for the {targetLabel}.
        </Typography>
        <TextField
          autoFocus
          margin="dense"
          label="Clarification Remarks"
          type="text"
          fullWidth
          variant="outlined"
          multiline
          rows={4}
          value={remarks}
          onChange={(e) => {
            setRemarks(e.target.value);
            if (e.target.value.trim()) setError(false);
          }}
          error={error}
          helperText={error ? "Clarification remarks are mandatory." : ""}
        />
      </DialogContent>
      <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
        <Button onClick={handleClose} variant="outlined" color="primary" sx={{ textTransform: 'none' }}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" color="warning" sx={{ textTransform: 'none', fontWeight: 600 }}>
          Request Clarification
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const getLatestClarification = (history, claim) => {
  const s = String(claim.rawStatus || claim.status || '').toUpperCase();
  const isClarReq = ['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED', 'HR_CLARIFICATION_REQUIRED', 'FINANCE_PREPARER_CLARIFICATION_REQUIRED'].includes(s);
  if (!isClarReq) return null;

  // Search history for the latest clarification request action
  const clarEvent = [...history].reverse().find(h => 
    h && h.action_type && [
      'EMPLOYEE_CLARIFICATION_REQUESTED',
      'FINANCE_PREPARER_CLARIFICATION_REQUESTED',
      'CLARIFICATION_REQUIRED',
      'HR_CLARIFICATION_REQUIRED',
      'FINANCE_PREPARER_CLARIFICATION_REQUIRED'
    ].includes(String(h.action_type).toUpperCase())
  );

  let requestedBy = "HR Officer";
  let requestedRole = "HR";
  let date = claim.uploadDate || claim.createdAt;
  let remarks = claim.clarificationRemarks || claim.clarification_remarks || claim.remarks || "No remarks provided.";

  if (clarEvent) {
    requestedBy = clarEvent.action_by;
    requestedRole = clarEvent.action_role;
    date = clarEvent.timestamp;
    remarks = clarEvent.remarks || remarks;
  } else {
    // defaults based on status
    if (s === 'HR_CLARIFICATION_REQUIRED') {
      requestedBy = "Finance Preparer";
      requestedRole = "FINANCE";
    }
  }

  return {
    requestedBy,
    requestedRole,
    date,
    remarks
  };
};

export const ClaimDetailsDialog = ({ open, onClose, claim }) => {
  const [history, setHistory] = React.useState([]);
  const [loading, setLoading] = React.useState(false);

  const userRole = localStorage.getItem('hc_role') || '';
  const isPrivileged = ['ADMIN', 'HR', 'FINANCE_PREPARER', 'FINANCE'].includes(userRole.toUpperCase());

  React.useEffect(() => {
    if (open && claim) {
      setLoading(true);
      const token = localStorage.getItem('token') || localStorage.getItem('hc_token');
      fetch(`/api/files/claims/${claim.id || claim._id}/history`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setHistory(data);
        }
      })
      .catch(err => console.error('Error fetching claim history:', err))
      .finally(() => setLoading(false));
    }
  }, [open, claim]);

  if (!claim) return null;

  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  const isRejected = ['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(String(claim.rawStatus || claim.status || '').toUpperCase());
  const clarInfo = getLatestClarification(history, claim);

  let rejectInfo = null;
  if (isRejected) {
    const rejectEvent = [...history].reverse().find(h =>
      h && h.action_type && ['HR_REJECTED', 'FINANCE_REJECTED', 'REJECTED'].includes(String(h.action_type).toUpperCase())
    );
    let rejectedBy = claim.rejectedBy || "Approver";
    let rejectedRole = String(claim.rawStatus || '').toUpperCase().includes('HR') ? 'HR' : 'Finance';
    let rejectionDate = claim.rejectionDate || claim.approvalDate || new Date();
    let rejectionReason = claim.rejectionReason || claim.remarks || "No reason specified.";

    if (rejectEvent) {
      rejectedBy = rejectEvent.action_by;
      rejectedRole = rejectEvent.action_role;
      rejectionDate = rejectEvent.timestamp;
      rejectionReason = rejectEvent.remarks || rejectionReason;
    }

    rejectInfo = {
      rejectedBy,
      rejectedRole,
      rejectionDate,
      rejectionReason
    };
  }

  const formatHistoryActionLabel = (actionType) => {
    const a = String(actionType || '').toUpperCase();
    switch (a) {
      case 'EMPLOYEE_CLARIFICATION_RESPONDED':
        return 'Employee Responded to Clarification';
      case 'EMPLOYEE_CLARIFICATION_REQUESTED':
        return 'HR Requested Clarification';
      case 'FINANCE_PREPARER_CLARIFICATION_REQUESTED':
        return 'Finance Requested Clarification';
      case 'HR_RESOLVED':
        return 'HR Resolved Clarification';
      case 'FINANCE_APPROVED':
        return 'Finance Approved Claim';
      case 'PAYMENT_RELEASED':
        return 'Payment Released';
      case 'SUBMITTED':
      case 'REQUEST_SUBMITTED':
        return 'Claim Submitted';
      case 'HR_APPROVED':
        return 'HR Approved Claim';
      case 'DOCUMENTS_SUBMITTED':
        return 'Documents Submitted';
      case 'HR_REJECTED':
        return 'HR Rejected Claim';
      case 'FINANCE_REJECTED':
        return 'Finance Rejected Claim';
      default:
        return a
          .replace(/_/g, ' ')
          .toLowerCase()
          .replace(/\b\w/g, c => c.toUpperCase());
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>Claim Status Tracking</Typography>
        <IconButton size="small" onClick={onClose} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 3, mt: 1.5 }}>
        {isRejected && rejectInfo && (
          <Box sx={{ p: 2, bgcolor: '#FDEDEC', borderLeft: '4px solid #E74C3C', borderRadius: '4px', mb: 2.5, border: '1px solid rgba(231,76,60,0.12)' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#C0392B', mb: 1.5 }}>
              Claim Rejected
            </Typography>
            <Stack spacing={1}>
              <Typography variant="body2" sx={{ color: '#2C3E50' }}>
                <strong>Rejected By:</strong> {rejectInfo.rejectedBy}
              </Typography>
              <Typography variant="body2" sx={{ color: '#2C3E50' }}>
                <strong>Rejected Role:</strong> {rejectInfo.rejectedRole || 'Approver'}
              </Typography>
              <Typography variant="body2" sx={{ color: '#2C3E50' }}>
                <strong>Rejection Date:</strong> {formatClarificationDate(rejectInfo.rejectionDate)}
              </Typography>
              <Typography variant="body2" sx={{ color: '#2C3E50', whiteSpace: 'pre-wrap' }}>
                <strong>Rejection Reason:</strong> "{rejectInfo.rejectionReason}"
              </Typography>
            </Stack>
          </Box>
        )}

        {clarInfo && (
          <Box sx={{ p: 2, bgcolor: '#FFF9E6', borderLeft: '4px solid #E67E22', borderRadius: '4px', mb: 2.5, border: '1px solid rgba(230,126,34,0.12)' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#D35400', mb: 1.5 }}>
              Clarification Requested
            </Typography>
            <Stack spacing={1}>
              <Typography variant="body2" sx={{ color: '#2C3E50' }}>
                <strong>Requested By:</strong> {clarInfo.requestedBy}
              </Typography>
              <Typography variant="body2" sx={{ color: '#2C3E50' }}>
                <strong>Requested Role:</strong> {clarInfo.requestedRole || 'Approver'}
              </Typography>
              <Typography variant="body2" sx={{ color: '#2C3E50' }}>
                <strong>Clarification Date:</strong> {formatClarificationDate(clarInfo.date)}
              </Typography>
              <Typography variant="body2" sx={{ color: '#2C3E50', whiteSpace: 'pre-wrap' }}>
                <strong>Clarification Remarks:</strong> "{clarInfo.remarks}"
              </Typography>
            </Stack>
          </Box>
        )}

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
              Claim Information
            </Typography>
            <Stack spacing={1.5}>
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">CLAIM ID</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{claim.id || claim._id}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">CATEGORY</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{claim.claimType || claim.type || 'N/A'}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">AMOUNT</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#C0392B' }}>
                  {claim.paymentAmount || claim.paidAmount || claim.hrRecommendedAmount || claim.admissibleAmount || claim.claimAmount || claim.amount ? formatCurrency(claim.paymentAmount || claim.paidAmount || claim.hrRecommendedAmount || claim.admissibleAmount || claim.claimAmount || claim.amount) : 'N/A'}
                </Typography>
              </Box>
              {claim.hospitalName || claim.hospital ? (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">HOSPITAL</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{claim.hospitalName || claim.hospital}</Typography>
                </Box>
              ) : null}
              <Box>
                <Typography variant="caption" color="text.secondary" display="block">CURRENT STATUS</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#008080' }}>
                  {getFriendlyStatusLabel(claim.rawStatus || claim.status, claim)}
                </Typography>
              </Box>
              {claim.voucherNumber && (
                <>
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">VOUCHER NUMBER</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{claim.voucherNumber}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">VOUCHER STATUS</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{claim.voucherStatus || 'GENERATED'}</Typography>
                  </Box>
                  {claim.sapReference && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">SAP REFERENCE</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{claim.sapReference}</Typography>
                    </Box>
                  )}
                  {claim.paymentDate && (
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">PAYMENT DATE</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {new Date(claim.paymentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </Typography>
                    </Box>
                  )}
                  <Box>
                    <Typography variant="caption" color="text.secondary" display="block">PAYMENT DESTINATION</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {(claim.paymentDestination || claim.payment_destination) === 'HOSPITAL' ? 'Direct Hospital Payment' : 'Employee Reimbursement'}
                    </Typography>
                  </Box>
                </>
              )}
              {isPrivileged && claim.assigned_hr_id && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">ASSIGNED HR</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{claim.assigned_hr_id}</Typography>
                </Box>
              )}
              {isPrivileged && claim.assigned_finance_id && (
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">ASSIGNED FINANCE OFFICER</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{claim.assigned_finance_id}</Typography>
                </Box>
              )}
            </Stack>
          </Grid>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
              Status Timeline
            </Typography>
            <ClaimTimeline status={claim.rawStatus || claim.status} claimType={claim.claimType || claim.type} claim={claim} />
          </Grid>
          
          {isPrivileged && (
            <Grid item xs={12}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mt: 2, mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
                Approval & Owner History
              </Typography>
              {loading ? (
                <Typography variant="body2" color="text.secondary">Loading history...</Typography>
              ) : history.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No history events logged yet.</Typography>
              ) : (
                <Box sx={{ maxHeight: 200, overflowY: 'auto', pr: 1 }}>
                  <Stack spacing={2}>
                    {history.map((h) => (
                      <Box key={h.id} sx={{ p: 1.5, bgcolor: '#F8FAFC', borderRadius: 1.5, borderLeft: '4px solid #3498DB' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#2C3E50' }}>
                            {formatHistoryActionLabel(h.action_type)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatClarificationDate(h.timestamp)}
                          </Typography>
                        </Box>
                        <Typography variant="caption" display="block" sx={{ fontWeight: 600, color: '#7F8C8D', mb: 0.5 }}>
                          By: {h.action_by} ({h.action_role})
                        </Typography>
                        {h.remarks && (
                          <Typography variant="body2" sx={{ color: '#2C3E50', mt: 0.5, fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>
                            "{h.remarks}"
                          </Typography>
                        )}
                      </Box>
                    ))}
                  </Stack>
                </Box>
              )}
            </Grid>
          )}
        </Grid>
      </DialogContent>
      <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
        <Button onClick={onClose} variant="outlined" color="primary" sx={{ textTransform: 'none' }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const RejectionDialog = ({ open, onClose, onSubmit }) => {
  const [remarks, setRemarks] = React.useState('');
  const [error, setError] = React.useState('');

  const handleSubmit = () => {
    if (!remarks.trim()) {
      setError("Rejection reason is required.");
      return;
    }
    if (remarks.trim().length < 10) {
      setError("Rejection remarks must be at least 10 characters long.");
      return;
    }
    onSubmit(remarks);
    setRemarks('');
    setError('');
  };

  const handleClose = () => {
    setRemarks('');
    setError('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ bgcolor: '#C0392B', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>Reject Claim</Typography>
        <IconButton size="small" onClick={handleClose} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 3, mt: 1.5 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Please provide a reason for rejecting this claim. This remarks will be visible to the employee.
        </Typography>
        <TextField
          autoFocus
          margin="dense"
          label="Reason for Rejection *"
          type="text"
          fullWidth
          variant="outlined"
          multiline
          rows={4}
          value={remarks}
          onChange={(e) => {
            setRemarks(e.target.value);
            if (e.target.value.trim().length >= 10) setError('');
          }}
          error={Boolean(error)}
          helperText={error}
        />
      </DialogContent>
      <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
        <Button onClick={handleClose} variant="outlined" color="secondary" sx={{ textTransform: 'none' }}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained" color="error" sx={{ textTransform: 'none', fontWeight: 600 }}>
          Reject Claim
        </Button>
      </DialogActions>
    </Dialog>
  );
};
