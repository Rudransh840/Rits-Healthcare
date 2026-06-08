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
  Stack
} from '@mui/material';
import Close from '@mui/icons-material/Close';

const stepperSteps = [
  'Request Submitted',
  'HR Approved',
  'Documents Uploaded',
  'HR Verified',
  'Finance Review',
  'Approved',
  'Paid'
];

export const ClaimTimeline = ({ status, claimType }) => {
  const isEHC = claimType === 'Health Checkup' || claimType === 'checkup';

  const getTimelineInfo = () => {
    const s = String(status || '').toUpperCase();
    
    if (['PAID', 'COMPLETED', 'REIMBURSED'].includes(s)) {
      return { activeStep: 7, isError: false, errorStep: null };
    }
    
    if (isEHC) {
      if (s === 'PENDING') {
        return { activeStep: 0, isError: false, errorStep: null };
      }
      if (s === 'HR_REJECTED' || s === 'SBU_REJECTED') {
        return { activeStep: 1, isError: true, errorStep: 1 };
      }
      if (s === 'WAITING_DOCUMENT_UPLOAD') {
        return { activeStep: 2, isError: false, errorStep: null };
      }
      if (s === 'DOCUMENTS_SUBMITTED') {
        return { activeStep: 3, isError: false, errorStep: null };
      }
      if (s === 'FINANCE_REVIEW_PENDING') {
        return { activeStep: 4, isError: false, errorStep: null };
      }
      if (s === 'FINANCE_APPROVED' || s === 'APPROVED') {
        return { activeStep: 5, isError: false, errorStep: null };
      }
      if (s === 'FINANCE_REJECTED' || s === 'REJECTED') {
        return { activeStep: 4, isError: true, errorStep: 4 };
      }
    } else {
      // Medical Bill
      if (s === 'PENDING') {
        return { activeStep: 0, isError: false, errorStep: null };
      }
      if (s === 'HR_REJECTED' || s === 'SBU_REJECTED') {
        return { activeStep: 1, isError: true, errorStep: 1 };
      }
      if (s === 'HR_APPROVED' || s === 'APPROVED') {
        return { activeStep: 4, isError: false, errorStep: null };
      }
      if (s === 'FINANCE_APPROVED') {
        return { activeStep: 5, isError: false, errorStep: null };
      }
      if (s === 'FINANCE_REJECTED' || s === 'REJECTED') {
        return { activeStep: 4, isError: true, errorStep: 4 };
      }
    }
    
    return { activeStep: 0, isError: false, errorStep: null };
  };

  const { activeStep, isError, errorStep } = getTimelineInfo();

  return (
    <Box sx={{ width: '100%', py: 1 }}>
      <Stepper activeStep={activeStep} orientation="vertical">
        {stepperSteps.map((label, index) => {
          const labelProps = {};
          if (isError && index === errorStep) {
            labelProps.error = true;
            labelProps.optional = (
              <Typography variant="caption" color="error">
                Rejected at this stage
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

export const ClaimDetailsDialog = ({ open, onClose, claim }) => {
  if (!claim) return null;

  const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>Claim Status Tracking</Typography>
        <IconButton size="small" onClick={onClose} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: 3, mt: 1.5 }}>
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
