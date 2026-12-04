
import { useState } from 'react';
import { HALLS } from '../../constants/halls';
import { createHallAdmin } from '../../services/adminService';

function CreateHallAdmin() {
  const [email, setEmail] = useState('');
  const [hallAccess, setHallAccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    setMessage('');
    setError('');

    if (!email.trim() || !hallAccess) {
      setError('Please enter an email address and select a dining hall.');
      return;
    }

    try {
      setLoading(true);

      const result = await createHallAdmin(email.trim(), hallAccess);

      if (result.passwordResetEmailSent) {
        setMessage(
          `Hall Administrator created for ${result.hallAccess}. A password-reset email was sent to ${result.email}.`
        );
      } else {
        setMessage(
          `Hall Administrator created for ${result.hallAccess}, but the password-reset email could not be sent. You can arrange a password reset separately.`
        );
      }

      setEmail('');
      setHallAccess('');
    } catch (err) {
      console.error('Hall Admin creation failed:', err);

      if (err.code === 'auth/email-already-in-use') {
        setError('An account with this email address already exists.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (err.code === 'permission-denied') {
        setError('You do not have permission to create Hall Administrators.');
      } else {
        setError('Unable to create the Hall Administrator. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <h2>Create Hall Administrator</h2>

      <p>
        Create an administrator account and assign it to a dining hall.
        The administrator will receive an email to set their password.
      </p>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="admin-email">Email address</label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="administrator@example.com"
            required
          />
        </div>

        <div>
          <label htmlFor="admin-hall">Assigned dining hall</label>
          <select
            id="admin-hall"
            value={hallAccess}
            onChange={(event) => setHallAccess(event.target.value)}
            required
          >
            <option value="">Select a dining hall</option>

            {HALLS.map((hall) => (
              <option key={hall} value={hall}>
                {hall}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Creating account...' : 'Create Hall Administrator'}
        </button>
      </form>

      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

export default CreateHallAdmin;
