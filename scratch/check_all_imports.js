const fs = require('fs');
const code = fs.readFileSync('src/pages/FinanceExtendedPages.jsx', 'utf-8');

const imports = [
  'Grid', 'Card', 'CardContent', 'Typography', 'Box', 'TextField', 'Button',
  'FormControl', 'InputLabel', 'Select', 'MenuItem', 'Table', 'TableBody',
  'TableCell', 'TableContainer', 'TableHead', 'TableRow', 'Chip', 'Alert',
  'Snackbar', 'IconButton', 'Stack', 'Checkbox', 'Tooltip', 'Dialog',
  'DialogTitle', 'DialogContent', 'DialogActions', 'Drawer', 'Avatar',
  'CircularProgress', 'Radio', 'RadioGroup', 'FormControlLabel', 'Paper',
  'LinearProgress', 'Tabs', 'Tab',
  'Close', 'Search', 'FilePresent', 'TrendingUp', 'FileDownload', 'CheckCircle',
  'AccountBalanceWallet', 'HourglassEmpty', 'Visibility', 'Cancel', 'LocalHospital',
  'Event', 'People', 'FilterList', 'HelpOutlined', 'ChevronRight', 'ArrowForward',
  'InfoOutlined', 'FolderOff'
];

imports.forEach(word => {
  const regex = new RegExp('\\b' + word + '\\b', 'g');
  const matches = code.match(regex);
  const count = matches ? matches.length : 0;
  console.log(`${word}: count = ${count}`);
});
