import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import './FeedbackProvider.css';

const FeedbackContext = createContext(null);

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const confirmResolverRef = useRef(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type, message, duration = 3800) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  const notify = useMemo(
    () => ({
      success: (message) => addToast('success', message, 3500),
      error: (message) => addToast('error', message, 5000),
      info: (message) => addToast('info', message, 3500),
    }),
    [addToast]
  );

  const confirm = useCallback((options) => {
    const config =
      typeof options === 'string'
        ? { title: 'Confirm Action', message: options }
        : options || {};

    return new Promise((resolve) => {
      confirmResolverRef.current = resolve;
      setConfirmState({
        title: config.title || 'Confirm Action',
        message: config.message || 'Are you sure you want to proceed?',
        subMessage: config.subMessage || '',
        confirmText: config.confirmText || 'Confirm',
        cancelText: config.cancelText || 'Cancel',
        variant: config.variant || 'danger',
      });
    });
  }, []);

  const handleConfirmChoice = (result) => {
    if (confirmResolverRef.current) {
      confirmResolverRef.current(result);
      confirmResolverRef.current = null;
    }
    setConfirmState(null);
  };

  const value = useMemo(() => ({ notify, confirm }), [notify, confirm]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      {/* Toast Notifications */}
      <div className="tutas-toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div key={toast.id} className={`tutas-toast tutas-toast-${toast.type}`}>
            <span className="tutas-toast-icon">
              {toast.type === 'success' ? '✓' : toast.type === 'error' ? '!' : 'i'}
            </span>
            <span className="tutas-toast-message">{toast.message}</span>
            <button
              type="button"
              className="tutas-toast-close"
              onClick={() => dismissToast(toast.id)}
              aria-label="Close notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Confirmation Dialog */}
      {confirmState && (
        <div
          className="tutas-confirm-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('tutas-confirm-overlay')) {
              handleConfirmChoice(false);
            }
          }}
        >
          <div className="tutas-confirm-card" role="dialog" aria-modal="true">
            <div className="tutas-confirm-header">
              <div className={`tutas-confirm-badge ${confirmState.variant}`}>
                {confirmState.variant === 'danger' ? '!' : '?'}
              </div>
              <div>
                <h3>{confirmState.title}</h3>
                <p>{confirmState.message}</p>
              </div>
            </div>
            {confirmState.subMessage && (
              <p className="tutas-confirm-sub">{confirmState.subMessage}</p>
            )}
            <div className="tutas-confirm-actions">
              <button
                type="button"
                className="tutas-confirm-btn-cancel"
                onClick={() => handleConfirmChoice(false)}
              >
                {confirmState.cancelText}
              </button>
              <button
                type="button"
                className={`tutas-confirm-btn-ok ${confirmState.variant}`}
                onClick={() => handleConfirmChoice(true)}
              >
                {confirmState.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error('useFeedback must be used within a FeedbackProvider');
  }
  return ctx;
}
