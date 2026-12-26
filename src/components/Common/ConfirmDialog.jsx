import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
} from '@mui/material';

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
  const color = variant === 'danger' ? 'error' : variant === 'warning' ? 'warning' : 'primary';

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      maxWidth="xs"
      fullWidth
      sx={{ zIndex: 9998 }}
      PaperProps={{
        sx: {
          borderRadius: '14px',
          fontFamily: "'Poppins', sans-serif",
          p: 0.5,
        },
      }}
    >
      <DialogTitle sx={{ fontWeight: 700, fontFamily: "'Poppins', sans-serif", color: '#0f172a' }}>
        {title}
      </DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ fontFamily: "'Poppins', sans-serif", color: '#475569', fontSize: '0.92rem' }}>
          {message}
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button
          onClick={onCancel}
          disabled={loading}
          variant="outlined"
          color="inherit"
          sx={{ textTransform: 'none', fontWeight: 600, fontFamily: "'Poppins', sans-serif", borderRadius: '8px' }}
        >
          {cancelText}
        </Button>
        <Button
          onClick={onConfirm}
          disabled={loading}
          variant="contained"
          color={color}
          sx={{ textTransform: 'none', fontWeight: 600, fontFamily: "'Poppins', sans-serif", borderRadius: '8px' }}
        >
          {loading ? 'Processing...' : confirmText}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmDialog;
