import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  CircularProgress,
  Stack,
  Divider,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  LocationCity,
  FactCheck,
  Close,
  Search,
  Cancel,
} from '@mui/icons-material';

import DashboardLayout from '../layouts/DashboardLayout';
import cityService from '../services/cityService';

export const CityMasterPage = () => {
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  
  // Stats
  const [totalCount, setTotalCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [inactiveCount, setInactiveCount] = useState(0);

  // Dialog forms
  const [openDialog, setOpenDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentId, setCurrentId] = useState(null);

  const [form, setForm] = useState({
    cityName: '',
    stateName: '',
    cityCode: '',
    status: 'ACTIVE'
  });

  const [formErrors, setFormErrors] = useState({});
  const [submitLoading, setSubmitLoading] = useState(false);

  // Toasts
  const [toast, setToast] = useState({
    open: false,
    message: '',
    severity: 'success'
  });

  // Fetch all cities on load
  const loadCities = async () => {
    setLoading(true);
    console.log('[DEBUG] Loading cities list from API...');
    try {
      const data = await cityService.getCities();
      setCities(data);
      calculateStats(data);
      console.log(`[DEBUG] Loaded ${data.length} cities successfully`);
    } catch (err) {
      console.error('[DEBUG] Failed to load cities:', err.message);
      showToast('Failed to load cities list.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCities();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const calculateStats = (list) => {
    setTotalCount(list.length);
    setActiveCount(list.filter(c => c.status === 'ACTIVE').length);
    setInactiveCount(list.filter(c => c.status === 'INACTIVE').length);
  };

  const showToast = (message, severity = 'success') => {
    setToast({
      open: true,
      message,
      severity
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    if (formErrors[name]) {
      setFormErrors(err => ({ ...err, [name]: '' }));
    }
  };

  const handleOpenAdd = () => {
    setForm({
      cityName: '',
      stateName: '',
      cityCode: '',
      status: 'ACTIVE'
    });
    setFormErrors({});
    setEditMode(false);
    setOpenDialog(true);
  };

  const handleOpenEdit = (city) => {
    setForm({
      cityName: city.cityName,
      stateName: city.stateName,
      cityCode: city.cityCode,
      status: city.status
    });
    setFormErrors({});
    setCurrentId(city._id);
    setEditMode(true);
    setOpenDialog(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!form.cityName.trim()) errors.cityName = 'City Name is required';
    if (!form.stateName.trim()) errors.stateName = 'State Name is required';
    if (!form.cityCode.trim()) {
      errors.cityCode = 'City Code is required';
    } else if (form.cityCode.trim().length > 10) {
      errors.cityCode = 'City Code must be 10 characters or less';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitLoading(true);
    console.log(`[DEBUG] Submitting City form - Mode: ${editMode ? 'EDIT' : 'ADD'}`, form);

    try {
      if (editMode) {
        const res = await cityService.updateCity(currentId, form);
        showToast(res.message || 'City updated successfully');
      } else {
        const res = await cityService.createCity(form);
        showToast(res.message || 'City added successfully');
      }
      setOpenDialog(false);
      await loadCities(); // instantly refresh
    } catch (err) {
      console.error('[DEBUG] Form submission failed:', err.message);
      showToast(err.message || 'Failed to submit form details.', 'error');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id, cityName) => {
    if (!window.confirm(`Are you sure you want to delete the city "${cityName}"?`)) return;

    console.log(`[DEBUG] Deleting city ID: ${id}`);
    try {
      const res = await cityService.deleteCity(id);
      showToast(res.message || 'City deleted successfully');
      await loadCities();
    } catch (err) {
      console.error('[DEBUG] Failed to delete city:', err.message);
      showToast('Failed to delete city.', 'error');
    }
  };

  const filteredCities = cities.filter(c => {
    const term = search.toLowerCase();
    return (
      c.cityName.toLowerCase().includes(term) ||
      c.stateName.toLowerCase().includes(term) ||
      c.cityCode.toLowerCase().includes(term)
    );
  });

  return (
    <DashboardLayout title="City & Location Master Administration">
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5, width: '100%' }}>
        
        {/* Banner */}
        <Box 
          sx={{ 
            background: 'linear-gradient(135deg, #0A1E36 0%, #061E30 100%)', 
            borderRadius: 3, 
            p: 3, 
            color: '#FFFFFF', 
            border: '1px solid rgba(255,255,255,0.08)' 
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>City & Location Master</Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
            Administer geographical boundaries, register unique city codes, and populate dynamic states catalogs for hospital empanelment validation.
          </Typography>
        </Box>

        {/* Stats Grid */}
        <Grid container spacing={3}>
          {[
            { title: 'Total Registered Cities', value: totalCount, icon: <LocationCity sx={{ fontSize: 24, color: '#0A3D62' }} />, color: '#EAF2F8', border: 'rgba(10,61,98,0.15)' },
            { title: 'Active Cities', value: activeCount, icon: <FactCheck sx={{ fontSize: 24, color: '#27AE60' }} />, color: '#E8F8F5', border: 'rgba(39,174,96,0.15)' },
            { title: 'Inactive Cities', value: inactiveCount, icon: <Cancel sx={{ fontSize: 24, color: '#C0392B' }} />, color: '#FADBD8', border: 'rgba(192,57,43,0.15)' },
          ].map((item, idx) => (
            <Grid item xs={12} sm={4} key={idx}>
              <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)' }}>
                <CardContent sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ width: 44, height: 44, borderRadius: 2.5, bgcolor: item.color, border: `1px solid ${item.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {item.icon}
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', textTransform: 'uppercase' }}>{item.title}</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.25 }}>{item.value}</Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Cities Table Directory */}
        <Card variant="outlined" sx={{ borderRadius: 3, borderColor: 'rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <Box sx={{ p: 2.5, borderBottom: '1px solid rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0A1E36' }}>Geographical Registry Ledger</Typography>
            
            <Stack direction="row" spacing={2} alignItems="center">
              <TextField
                placeholder="Search code, city, state..."
                size="small"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{ startAdornment: <Search sx={{ fontSize: 18, mr: 0.5, color: 'text.secondary' }} /> }}
              />
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={handleOpenAdd}
                sx={{
                  bgcolor: '#0A3D62',
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  py: 1,
                  px: 2.5,
                  borderRadius: 2,
                  '&:hover': { bgcolor: '#061E30' }
                }}
              >
                Add City
              </Button>
            </Stack>
          </Box>

          <TableContainer>
            <Table size="medium">
              <TableHead sx={{ bgcolor: '#0A1E36' }}>
                <TableRow>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>City Code</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>City Name</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>State Name</TableCell>
                  <TableCell sx={{ color: '#fff', fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="center" sx={{ color: '#fff', fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={28} sx={{ color: '#0A3D62' }} />
                      <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>Contacting database...</Typography>
                    </TableCell>
                  </TableRow>
                ) : filteredCities.length > 0 ? (
                  filteredCities.map((row) => (
                    <TableRow key={row._id} hover>
                      <TableCell sx={{ fontWeight: 700, color: '#0A3D62' }}>{row.cityCode}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{row.cityName}</TableCell>
                      <TableCell>{row.stateName}</TableCell>
                      <TableCell>
                        <Chip
                          label={row.status}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.64rem',
                            fontWeight: 800,
                            bgcolor: row.status === 'ACTIVE' ? '#E8F8F5' : '#FADBD8',
                            color: row.status === 'ACTIVE' ? '#1E8449' : '#C0392B',
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Tooltip title="Edit City Record">
                            <IconButton size="small" onClick={() => handleOpenEdit(row)} sx={{ color: '#0A3D62', bgcolor: 'rgba(10,61,98,0.04)' }}>
                              <Edit sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Delete City Record">
                            <IconButton size="small" onClick={() => handleDelete(row._id, row.cityName)} sx={{ color: '#C0392B', bgcolor: 'rgba(192,57,43,0.04)' }}>
                              <Delete sx={{ fontSize: 16 }} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                      <Typography variant="body2" color="text.secondary">No city records found matching the criteria.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      </Box>

      {/* CRUD dialog popup */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ bgcolor: '#0A1E36', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{editMode ? 'Modify City Details' : 'Add New City'}</Typography>
          <IconButton size="small" onClick={() => setOpenDialog(false)} sx={{ color: '#fff' }}><Close sx={{ fontSize: 18 }} /></IconButton>
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent sx={{ p: 3, mt: 1 }}>
            <Stack spacing={2.5}>
              <TextField
                required
                fullWidth
                name="cityCode"
                label="City Code"
                placeholder="e.g. MUM"
                value={form.cityCode}
                onChange={handleInputChange}
                error={!!formErrors.cityCode}
                helperText={formErrors.cityCode}
                size="small"
                disabled={editMode}
                inputProps={{ style: { textTransform: 'uppercase' } }}
              />
              <TextField
                required
                fullWidth
                name="cityName"
                label="City Name"
                placeholder="e.g. Mumbai"
                value={form.cityName}
                onChange={handleInputChange}
                error={!!formErrors.cityName}
                helperText={formErrors.cityName}
                size="small"
              />
              <TextField
                required
                fullWidth
                name="stateName"
                label="State Name"
                placeholder="e.g. Maharashtra"
                value={form.stateName}
                onChange={handleInputChange}
                error={!!formErrors.stateName}
                helperText={formErrors.stateName}
                size="small"
              />
              
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select
                  name="status"
                  value={form.status}
                  label="Status"
                  onChange={handleInputChange}
                >
                  <MenuItem value="ACTIVE">ACTIVE</MenuItem>
                  <MenuItem value="INACTIVE">INACTIVE</MenuItem>
                </Select>
              </FormControl>
            </Stack>
          </DialogContent>
          
          <Divider />
          
          <DialogActions sx={{ p: 2, bgcolor: '#F8FAFC' }}>
            <Button onClick={() => setOpenDialog(false)} variant="outlined" color="primary" sx={{ textTransform: 'none', borderRadius: 1.5 }}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submitLoading}
              sx={{
                bgcolor: '#0A3D62',
                textTransform: 'none',
                px: 3,
                borderRadius: 1.5,
                '&:hover': { bgcolor: '#061E30' }
              }}
            >
              {submitLoading ? <CircularProgress size={20} color="inherit" /> : editMode ? 'Save Details' : 'Add City'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Snackbar feedback */}
      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast(t => ({ ...t, open: false }))}>
        <Alert severity={toast.severity} onClose={() => setToast(t => ({ ...t, open: false }))} sx={{ fontWeight: 600 }}>
          {toast.message}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
};
export default CityMasterPage;
