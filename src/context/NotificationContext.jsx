import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { Snackbar, Alert } from '@mui/material';
import ConfirmDialog from '../components/Common/ConfirmDialog';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const [toast, setToast] = useState({
    open: false,
    message: '',
    severity: 'info',
  });

  const [dialog, setDialog] = useState({
    open: false,
    title: 'Confirmation',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    variant: 'danger',
  });

  const resolverRef = useRef(null);

  const showToast = useCallback((message, severity = 'info') => {
    setToast({ open: true, message: String(message || ''), severity });
  }, []);

  const handleCloseToast = (_, reason) => {
    if (reason === 'clickaway') return;
    setToast((prev) => ({ ...prev, open: false }));
  };

  const confirm = useCallback((options = {}) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        open: true,
        title: options.title || 'Confirmation',
        message: options.message || 'Are you sure you want to continue?',
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        variant: options.variant || 'danger',
      });
    });
  }, []);

  const handleConfirm = () => {
    setDialog((prev) => ({ ...prev, open: false }));
    if (resolverRef.current) {
      resolverRef.current(true);
      resolverRef.current = null;
    }
  };

  const handleCancel = () => {
    setDialog((prev) => ({ ...prev, open: false }));
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
  };

  return (
    <NotificationContext.Provider value={{ showToast, confirm }}>
      {children}

      <Snackbar
        open={toast.open}
        autoHideDuration={4500}
        onClose={handleCloseToast}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ zIndex: 9999 }}
      >
        <Alert
          onClose={handleCloseToast}
          severity={toast.severity}
          variant="filled"
          sx={{
            width: '100%',
            fontFamily: "'Poppins', sans-serif",
            fontWeight: 500,
            borderRadius: '10px',
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.18)',
          }}
        >
          {toast.message}
        </Alert>
      </Snackbar>

      <ConfirmDialog
        open={dialog.open}
        title={dialog.title}
        message={dialog.message}
        confirmText={dialog.confirmText}
        cancelText={dialog.cancelText}
        variant={dialog.variant}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return ctx;
};
