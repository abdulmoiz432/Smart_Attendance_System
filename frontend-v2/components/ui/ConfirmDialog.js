"use client";
import Modal from "./Modal";
import Button from "./Button";

export default function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmText = "Confirm", danger, loading, children }) {
  return (
    <Modal
      open={open} onClose={onClose} title={title} size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant={danger ? "danger" : "primary"} loading={loading} onClick={onConfirm}>{confirmText}</Button></>}
    >
      {message && <p className="text-sm text-soft">{message}</p>}
      {children}
    </Modal>
  );
}
