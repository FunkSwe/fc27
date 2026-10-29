'use client';

import { useState } from 'react';
import styles from './registration.module.scss';

export default function ContactDetails() {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'success' | 'error'>(
    'idle',
  );

  const copyEmailAddress = async () => {
    setCopyStatus('idle');

    try {
      await navigator.clipboard.writeText('funkcampswe@gmail.com');
      setCopyStatus('success');
    } catch {
      setCopyStatus('error');
    }
  };

  return (
    <section
      id="waiting-list"
      className={styles.contactCard}
      aria-labelledby="contact-heading"
    >
      <h2 id="contact-heading">Email us</h2>
      <p>Questions about Funkcamp? Email us and we will get back to you.</p>
      <a className={styles.emailLink} href="mailto:funkcampswe@gmail.com">
        funkcampswe@gmail.com
      </a>
      <div>
        <button
          type="button"
          className={styles.copyEmailButton}
          onClick={copyEmailAddress}
        >
          Copy email address
        </button>
      </div>
      <p className={styles.copyEmailFeedback} role="status" aria-live="polite">
        {copyStatus === 'success' && 'Email address copied.'}
        {copyStatus === 'error' &&
          'Could not copy automatically. Select the email address above and copy it into your email service.'}
      </p>
      <p>To join the waiting list, email us with your name.</p>
    </section>
  );
}
