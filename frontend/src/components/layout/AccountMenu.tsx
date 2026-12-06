"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useAuth } from "@/lib/auth/context";
import { useFocusTrap } from "@/lib/hooks/useFocusTrap";
import styles from "./AccountMenu.module.css";

/**
 * Header account dropdown (SCRUM-141). Replaces the old /account page: the
 * session actions (sign out, delete account) live behind one compact button,
 * the standard place users look for them.
 */
export function AccountMenu() {
  const { email } = useAuth();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const close = useCallback(() => setOpen(false), []);

  // A click anywhere outside the menu closes it.
  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const initial = email ? email.trim().charAt(0).toUpperCase() : null;

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <button
        type="button"
        className={`${styles.trigger} ${open ? styles.triggerOpen : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={email ? `Account menu, signed in as ${email}` : "Account menu"}
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.avatar} aria-hidden="true">
          {initial ?? <PersonIcon />}
          <span className={styles.statusDot} />
        </span>
        <span className={styles.triggerLabel}>Account</span>
        <ChevronIcon />
      </button>
      {open && <AccountPanel id={panelId} email={email} onClose={close} />}
    </div>
  );
}

interface AccountPanelProps {
  id: string;
  email: string | null;
  onClose: () => void;
}

/**
 * The open menu. Mounted only while open, so useFocusTrap captures the
 * trigger button on mount and gives focus back to it on close.
 */
function AccountPanel({ id, email, onClose }: AccountPanelProps) {
  const { logout, deleteAccount } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const headingId = `${id}-heading`;

  useFocusTrap(panelRef, onClose);

  // Move focus into the panel: the first action, or "Cancel" (the safe
  // choice) once the delete confirmation is showing.
  useEffect(() => {
    panelRef.current
      ?.querySelector<HTMLElement>("[data-autofocus]")
      ?.focus();
  }, [confirmDelete]);

  function handleDelete() {
    if (deleting) return;
    setDeleteError(null);
    setDeleting(true);
    void deleteAccount()
      .then((message) => {
        if (message) setDeleteError(message);
      })
      .catch(() => setDeleteError("Account deletion failed. Please try again."))
      .finally(() => setDeleting(false));
  }

  return (
    <div
      id={id}
      ref={panelRef}
      className={styles.panel}
      role="dialog"
      aria-labelledby={headingId}
    >
      <div className={styles.identity}>
        <p id={headingId} className={styles.identityLabel}>
          Signed in as
        </p>
        <p className={styles.identityEmail}>{email ?? "Your account"}</p>
      </div>

      {!confirmDelete ? (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.item}
            onClick={() => void logout()}
            data-autofocus
          >
            <SignOutIcon />
            Sign out
          </button>
          <div className={styles.separator} role="separator" />
          <button
            type="button"
            className={`${styles.item} ${styles.itemDanger}`}
            onClick={() => {
              setDeleteError(null);
              setConfirmDelete(true);
            }}
          >
            <TrashIcon />
            Delete account
          </button>
        </div>
      ) : (
        <div className={styles.confirm}>
          <p className={styles.confirmTitle}>Delete your account?</p>
          <p className={styles.confirmText}>
            Your watchlists and all associated data are removed permanently.
            This cannot be undone.
          </p>
          <div className={styles.confirmButtons}>
            <button
              type="button"
              className={`${styles.button} ${styles.cancel}`}
              onClick={() => {
                if (!deleting) setConfirmDelete(false);
              }}
              // aria-disabled, not disabled: a disabled button drops focus
              // to <body>, which would let Tab escape the focus trap.
              aria-disabled={deleting}
              data-autofocus
            >
              Cancel
            </button>
            <button
              type="button"
              className={`${styles.button} ${styles.danger}`}
              onClick={handleDelete}
              aria-disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete account"}
            </button>
          </div>
        </div>
      )}

      {deleteError && (
        <p className={styles.error} role="alert">
          {deleteError}
        </p>
      )}
    </div>
  );
}

function ChevronIcon() {
  return (
    <svg className={styles.chevron} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="5.5" r="2.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2.75 14c.6-2.6 2.7-4 5.25-4s4.65 1.4 5.25 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M6 2.75H3.75a1 1 0 0 0-1 1v8.5a1 1 0 0 0 1 1H6M10.5 11 13.5 8l-3-3M13.25 8H6.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2.75 4.25h10.5M6.25 4.25V2.75h3.5v1.5M4 4.25l.6 8.6a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9l.6-8.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
