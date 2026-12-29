import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
} from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

const ConfirmDialog = ({
  open,
  title = 'Confirmation',
  message = 'Are you sure you want to continue?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning';

  const iconBg = isDanger ? '#fef2f2' : isWarning ? '#fff7ed' : '#eff6ff';
  const iconBorder = isDanger ? '#fecaca' : isWarning ? '#fed7aa' : '#bfdbfe';
  const iconColor = isDanger ? '#dc2626' : isWarning ? '#ea580c' : '#12417D';
  const accentBar = isDanger ? '#dc2626' : isWarning ? '#ea580c' : '#12417D';
  const btnBg = isDanger ? '#dc2626' : isWarning ? '#ea580c' : '#12417D';
  const btnHoverBg = isDanger ? '#b91c1c' : isWarning ? '#c2410c' : '#0d3160';

  const IconComponent = isDanger
    ? DeleteOutlineRoundedIcon
    : isWarning
      ? WarningAmberRoundedIcon
      : InfoOutlinedIcon;

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      maxWidth="xs"
      fullWidth
      sx={{ zIndex: 9998 }}
      slotProps={{
        backdrop: {
          sx: {
            backgroundColor: 'rgba(15, 23, 42, 0.48)',
            backdropFilter: 'blur(4px)',
          },
        },
        paper: {
          sx: {
            borderRadius: '20px',
            fontFamily: "'Poppins', sans-serif",
            overflow: 'hidden',
            boxShadow: '0 20px 50px rgba(15, 23, 42, 0.22)',
            border: '1px solid #e2e8f0',
          },
        },
      }}
    >
      {/* Top Accent Strip */}
      <Box sx={{ height: '4px', width: '100%', backgroundColor: accentBar }} />

      <DialogContent sx={{ px: 3.5, pt: 3.5, pb: 2.5, textAlign: 'center' }}>
        <Box
          sx={{
            width: 58,
            height: 58,
            borderRadius: '50%',
            backgroundColor: iconBg,
            border: `1.5px solid ${iconBorder}`,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 2,
          }}
        >
          <IconComponent sx={{ fontSize: 30, color: iconColor }} />
        </Box>

        <Typography
          component="h2"
          sx={{
            fontFamily: "'Poppins', sans-serif",
            fontSize: '1.18rem',
            fontWeight: 700,
            color: '#0f172a',
            mb: 1,
            letterSpacing: '-0.01em',
          }}
        >
          {title}
        </Typography>

        <Typography
          sx={{
            fontFamily: "'Poppins', sans-serif",
            fontSize: '0.88rem',
            lineHeight: 1.6,
            color: '#64748b',
          }}
        >
          {message}
        </Typography>
      </DialogContent>

      <DialogActions sx={{ px: 3.5, pb: 3, pt: 0.5, gap: 1.25 }}>
        <Button
          onClick={onCancel}
          disabled={loading}
          fullWidth
          variant="outlined"
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.88rem',
            fontFamily: "'Poppins', sans-serif",
            borderRadius: '999px',
            py: 1.05,
            borderColor: '#cbd5e1',
            color: '#334155',
            backgroundColor: '#ffffff',
            '&:hover': {
              backgroundColor: '#f1f5f9',
              borderColor: '#94a3b8',
            },
          }}
        >
          {cancelText}
        </Button>
        <Button
          onClick={onConfirm}
          disabled={loading}
          fullWidth
          variant="contained"
          disableElevation
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.88rem',
            fontFamily: "'Poppins', sans-serif",
            borderRadius: '999px',
            py: 1.05,
            backgroundColor: btnBg,
            color: '#ffffff',
            '&:hover': {
              backgroundColor: btnHoverBg,
            },
          }}
        >
          {loading ? 'Processing...' : confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmDialog;