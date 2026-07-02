const fs = require('fs');
const code = fs.readFileSync('src/pages/HrExtendedPages.jsx', 'utf-8');

const imports = [
  'Grid', 'Card', 'CardContent', 'Typography', 'Box', 'TextField', 'Button',
  'FormControl', 'InputLabel', 'Select', 'MenuItem', 'Table', 'TableBody',
  'TableCell', 'TableContainer', 'TableHead', 'TableRow', 'Chip', 'Divider',
  'Alert', 'Snackbar', 'IconButton', 'Stack', 'Avatar', 'Tooltip', 'Dialog',
  'DialogTitle', 'DialogContent', 'DialogActions', 'CircularProgress', 'Drawer',
  'Checkbox', 'FormControlLabel',
  'Close', 'Search', 'FilePresent', 'TrendingUp', 'FileDownload', 'Visibility',
  'Email', 'PictureAsPdf', 'Timeline', 'HourglassEmpty', 'FilterList', 'HelpOutlined',
  'Event', 'People', 'LocalHospital', 'CloudUpload', 'CheckCircle'
];

imports.forEach(word => {
  const regex = new RegExp('\\b' + word + '\\b', 'g');
  const matches = code.match(regex);
  const count = matches ? matches.length : 0;
  console.log(`${word}: count = ${count}`);
});
