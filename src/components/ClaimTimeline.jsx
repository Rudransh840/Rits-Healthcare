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

const stepperSteps = [
  "Request Raised",
  "HR Approved",
  "Documents Uploaded",
  "HR Verification",
  "Finance Review (Preparer)",
  "Finance Verification (Checker)",
  "Approved for Payment",
  "Payment Released"
];

export const ClaimTimeline = ({ status, claimType }) => {
  const getTimelineInfo = () => {
    const s = String(status || '').toUpperCase();
    
    let activeStep = 0;
    let isError = false;
    let errorStep = null;
    let optionalText = null;
    let optionalStep = null;

    if (['REQUEST_SUBMITTED', 'SUBMITTED', 'NEW'].includes(s)) {
      activeStep = 0;
    } else if (['HR_APPROVED', 'WAITING_DOCUMENT_UPLOAD'].includes(s)) {
      activeStep = 1;
    } else if (['CLARIFICATION_REQUIRED', 'EMPLOYEE_CLARIFICATION_REQUIRED'].includes(s)) {
      activeStep = 2;
      optionalText = "Employee clarification required";
      optionalStep = 2;
    } else if (['DOCUMENTS_SUBMITTED', 'HR_VERIFICATION_PENDING', 'PENDING', 'UNDER_INTERNAL_REVIEW'].includes(s)) {
      activeStep = 3;
    } else if (s === 'HR_CLARIFICATION_REQUIRED') {
      activeStep = 3;
      optionalText = "HR clarification required";
      optionalStep = 3;
    } else if (s === 'FINANCE_REVIEW_PENDING') {
      activeStep = 4;
    } else if (s === 'FINANCE_PREPARER_CLARIFICATION_REQUIRED') {
      activeStep = 4;
      optionalText = "Finance Preparer clarification required";
      optionalStep = 4;
    } else if (s === 'FINANCE_CHECKER_PENDING') {
      activeStep = 5;
    } else if (['FINANCE_APPROVED', 'APPROVED'].includes(s)) {
      activeStep = 6;
    } else if (['PAID', 'COMPLETED', 'REIMBURSED'].includes(s)) {
      activeStep = 7;
    } else if (s === 'HR_REJECTED') {
      activeStep = 3;
      isError = true;
      errorStep = 3;
      optionalText = "Documents rejected by HR";
      optionalStep = 3;
    } else if (s === 'FINANCE_REJECTED' || s === 'REJECTED') {
      activeStep = 5;
      isError = true;
      errorStep = 5;
      optionalText = "Rejected during Finance Verification";
      optionalStep = 5;
    }

    return { activeStep, isError, errorStep, optionalText, optionalStep };
  };

  const { activeStep, isError, errorStep, optionalText, optionalStep } = getTimelineInfo();
  const stepsList = stepperSteps;

  return (
    <Box sx={{ width: '100%', py: 1 }}>
      <Stepper activeStep={activeStep} orientation="vertical">
        {stepsList.map((label, index) => {
          const labelProps = {};
          if (isError && index === errorStep) {
            labelProps.error = true;
            labelProps.optional = (
              <Typography variant="caption" color="error">
                {optionalText || "Rejected at this stage"}
              </Typography>
            );
          } else if (optionalText && index === optionalStep) {
            labelProps.optional = (
              <Typography variant="caption" sx={{ color: '#E67E22', fontWeight: 600 }}>
                {optionalText}
              </Typography>
            );
          }
          return (
            <Step key={label}>
              <StepLabel {...labelProps}>{label}</StepLabel>
            </Step>
          );
        })}
      </Stepper>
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
      'FINANCE_CHECKER_CLARIFICATION_REQUESTED',
      'CLARIFICATION_REQUIRED',
      'HR_CLARIFICATION_REQUIRED',
      'FINANCE_PREPARER_CLARIFICATION_REQUIRED'
    ].includes(String(h.action_type).toUpperCase())
  );

  let requiredAction = "Please review the comments and submit response/documents.";
  if (s === 'EMPLOYEE_CLARIFICATION_REQUIRED' || s === 'CLARIFICATION_REQUIRED') {
    requiredAction = "Please upload corrected bills/documents and resubmit the claim.";
  } else if (s === 'HR_CLARIFICATION_REQUIRED') {
    requiredAction = "Please address Finance clarification query and forward back.";
  } else if (s === 'FINANCE_PREPARER_CLARIFICATION_REQUIRED') {
    requiredAction = "Please review Checker remarks and respond/forward.";
  }

  if (clarEvent) {
    return {
      requestedBy: clarEvent.action_role || clarEvent.action_by,
      date: clarEvent.timestamp,
      reason: clarEvent.remarks || claim.clarificationRemarks || claim.remarks || "No reason specified.",
      requiredAction
    };
  }

  // Fallback if history is not loaded yet or has no event
  let requestedBy = "HR";
  if (s === 'HR_CLARIFICATION_REQUIRED') {
    requestedBy = "Finance";
  } else if (s === 'FINANCE_PREPARER_CLARIFICATION_REQUIRED') {
    requestedBy = "Finance Checker";
  }

  return {
    requestedBy,
    date: claim.uploadDate || claim.createdAt,
    reason: claim.clarificationRemarks || claim.remarks || "No reason specified.",
    requiredAction
  };
};

export const ClaimDetailsDialog = ({ open, onClose, claim }) => {
  const [history, setHistory] = React.useState([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (open && claim) {
      setLoading(true);
      const token = localStorage.getItem('token');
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

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>Claim Status Tracking</Typography>
        <IconButton size="small" onClick={onClose} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 3, mt: 1.5 }}>
        {isRejected && (
          <Box sx={{ p: 2, bgcolor: '#FDEDEC', borderLeft: '4px solid #C0392B', borderRadius: '4px', mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#C0392B', mb: 0.5 }}>
              Claim Rejected
            </Typography>
            <Typography variant="body2" sx={{ color: '#7F8C8D', mb: 0.5 }}>
              <strong>Rejected By:</strong> {claim.rejectedBy || 'Approver'}
            </Typography>
            <Typography variant="body2" sx={{ color: '#7F8C8D', mb: 0.5 }}>
              <strong>Rejected On:</strong> {claim.rejectionDate ? new Date(claim.rejectionDate).toLocaleString('en-IN') : 'N/A'}
            </Typography>
            <Typography variant="body2" sx={{ color: '#2C3E50', fontStyle: 'italic' }}>
              <strong>Reason:</strong> "{claim.rejectionReason || claim.remarks}"
            </Typography>
          </Box>
        )}

        {clarInfo && (
          <Box sx={{ p: 2, bgcolor: '#FFF9E6', borderLeft: '4px solid #F39C12', borderRadius: '4px', mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#D35400', mb: 0.5 }}>
              Clarification Requested
            </Typography>
            <Typography variant="body2" sx={{ color: '#7F8C8D', mb: 0.5 }}>
              <strong>Requested By:</strong> {clarInfo.requestedBy}
            </Typography>
            <Typography variant="body2" sx={{ color: '#7F8C8D', mb: 0.5 }}>
              <strong>Date:</strong> {clarInfo.date ? new Date(clarInfo.date).toLocaleString('en-IN') : 'N/A'}
            </Typography>
            <Typography variant="body2" sx={{ color: '#2C3E50', mb: 0.5 }}>
              <strong>Reason:</strong> "{clarInfo.reason}"
            </Typography>
            <Typography variant="body2" sx={{ color: '#C0392B', mt: 1, fontWeight: 600 }}>
              <strong>Required Action:</strong> {clarInfo.requiredAction}
            </Typography>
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
                  {claim.claimAmount || claim.amount ? formatCurrency(claim.claimAmount || claim.amount) : 'N/A'}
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
                  {claim.status || 'PENDING'}
                </Typography>
              </Box>
            </Stack>
          </Grid>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
              Status Timeline
            </Typography>
            <ClaimTimeline status={claim.rawStatus || claim.status} claimType={claim.claimType || claim.type} />
            {isRejected && (
              <Box sx={{ mt: 2, p: 1.5, border: '1px solid #E57373', borderRadius: 1, bgcolor: '#FFF5F5' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#C0392B', mb: 1 }}>
                  Rejection Details
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Rejected By:</strong> {claim.rejectedBy || 'Approver'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Date:</strong> {claim.rejectionDate ? new Date(claim.rejectionDate).toLocaleString('en-IN') : 'N/A'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Reason:</strong> {claim.rejectionReason || claim.remarks}
                </Typography>
              </Box>
            )}
          </Grid>
          
          <Grid item xs={12}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0A3D62', mt: 2, mb: 2, borderBottom: '2px solid #F4F6F7', pb: 0.5 }}>
              Approval & Clarification History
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
                          {h.action_type}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {new Date(h.timestamp).toLocaleString('en-IN')}
                        </Typography>
                      </Box>
                      <Typography variant="caption" display="block" sx={{ fontWeight: 600, color: '#7F8C8D', mb: 0.5 }}>
                        By: {h.action_by} ({h.action_role})
                      </Typography>
                      {h.remarks && (
                        <Typography variant="body2" sx={{ color: '#2C3E50', mt: 0.5, fontStyle: 'italic' }}>
                          "{h.remarks}"
                        </Typography>
                      )}
                    </Box>
                  ))}
                </Stack>
              </Box>
            )}
          </Grid>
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
