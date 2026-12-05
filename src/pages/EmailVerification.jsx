
import { useState } from 'react';

import { resendVerificationEmail } from '../services/authService';

function EmailVerification({
  currentUser,
  refreshEmailVerification,
  onLogout,
}) {
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Resend the verification email
  async function handleResend() {
    setError('');
    setMessage('');

    try {
      setLoading(true);

      await resendVerificationEmail(currentUser);

      setMessage(
        'A new verification email has been sent. Please check your inbox.'
      );
    } catch (err) {
      console.error('Verification email failed:', err);

      if (err.code === 'auth/too-many-requests') {
        setError('Too many attempts. Please try again later.');
      } else {
        setError('Unable to send the verification email. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  // Check whether the user has verified their email
  async function handleCheckVerification() {
    setError('');
    setMessage('');

    try {
      setChecking(true);

      const verified = await refreshEmailVerification();

      if (verified) {
        setMessage('Email verified successfully! Loading your dashboard...');
      } else {
        setError(
          'Your email is not verified yet. Please open the verification link in your email first.'
        );
      }
    } catch (err) {
      console.error('Verification check failed:', err);

      setError('Unable to check verification status. Please try again.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <main>
      <header>
        <h1>Campus Food Voice</h1>
        <h2>Verify your email address</h2>
      </header>

      <section>
        <p>
          We sent a verification link to:
        </p>

        <p>
          <strong>{currentUser.email}</strong>
        </p>

        <p>
          Please check your inbox and click the verification
          link before accessing your Student Dashboard.
        </p>

        <button
          onClick={handleCheckVerification}
          disabled={checking || loading}
        >
          {checking ? 'Checking...' : 'I Have Verified My Email'}
        </button>

        <p>Didn't receive the email?</p>

        <button
          onClick={handleResend}
          disabled={loading || checking}
        >
          {loading ? 'Sending...' : 'Resend Verification Email'}
        </button>

        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
      </section>

      <hr />

      <button onClick={onLogout}>Logout</button>
    </main>
  );
}

export default EmailVerification;
