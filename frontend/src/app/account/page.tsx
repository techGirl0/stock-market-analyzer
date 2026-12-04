"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/context";
import { AuthGuard } from "@/components/auth/AuthGuard";
import styles from "./account.module.css";

function AccountContent() {
  const { logout, deleteAccount } = useAuth();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleDelete() {
    setDeleteError(null);
    void deleteAccount()
      .then((message) => {
        if (message) setDeleteError(message);
      })
      .catch(() => setDeleteError("Account deletion failed. Please try again."));
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Account</h1>

      <section className={styles.section}>
        <h2 className={styles.sectionHeading}>Session</h2>
        <p className={styles.text}>Sign out of WolfStreet Signal on this device.</p>
        <button type="button" onClick={() => void logout()} className={styles.button}>
          Sign out
        </button>
      </section>

      <section className={`${styles.section} ${styles.dangerSection}`}>
        <h2 className={styles.sectionHeading}>Danger zone</h2>
        <p className={styles.text}>
          Permanently delete your account and all associated data.
        </p>
        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            className={`${styles.button} ${styles.dangerButton}`}
          >
            Delete account
          </button>
        ) : (
          <div className={styles.confirm}>
            <p className={styles.confirmText}>
              Are you sure? This action cannot be undone.
            </p>
            <div className={styles.confirmButtons}>
              <button
                onClick={() => setConfirmDelete(false)}
                className={styles.button}
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className={`${styles.button} ${styles.dangerButton}`}
              >
                Yes, delete my account
              </button>
            </div>
          </div>
        )}
        {deleteError && (
          <p className={styles.errorText} role="alert">
            {deleteError}
          </p>
        )}
      </section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <AuthGuard>
      <AccountContent />
    </AuthGuard>
  );
}
