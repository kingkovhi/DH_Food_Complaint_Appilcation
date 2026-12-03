
import { useState } from 'react';

import {
  registerUser,
  resendVerificationEmail,
} from '../services/authService';

import { createUserProfile } from '../services/userService';
import { HALLS } from '../constants/halls';

function Register() {
  const [formData, setFormData] = useState({
    fullName: '',
    studentNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
    assignedHall: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setSuccess('');

    const {
      fullName,
      studentNumber,
      email,
      password,
      confirmPassword,
      assignedHall,
    } = formData;

    if (
      !fullName.trim() ||
      !studentNumber.trim() ||
      !assignedHall
    ) {
      setError('Please complete all your personal details.');
      return;
    }

    if (!HALLS.includes(assignedHall)) {
      setError('Please select a valid dining hall.');
      return;
    }

    if (password.length < 6) {
      setError('Your password must contain at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      // Step 1: Create Firebase Authentication account
      const userCredential = await registerUser(email.trim(), password);
      const user = userCredential.user;

      // Step 2: Create the student's Firestore profile
      await createUserProfile(user, {
        fullName,
        studentNumber,
        assignedHall,
      });

      // Step 3: Send email verification
      try {
        await resendVerificationEmail(user);

        setSuccess(
          'Account created! Please check your email to verify your account.'
        );
      } catch (verificationError) {
        console.error('Verification email error:', verificationError);

        setSuccess(
          'Your account was created, but the verification email could not be sent. You can request another email later.'
        );
      }

      // Step 4: Reset the form
      setFormData({
        fullName: '',
        studentNumber: '',
        email: '',
        password: '',
        confirmPassword: '',
        assignedHall: '',
      });

    } catch (registrationError) {
      console.error('Registration error:', registrationError);

      if (registrationError.code === 'auth/email-already-in-use') {
        setError('An account with this email already exists.');
      } else if (registrationError.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (registrationError.code === 'auth/weak-password') {
        setError('Please choose a stronger password.');
      } else if (registrationError.code === 'permission-denied') {
        setError(
          'Your account may have been created, but your student profile could not be saved. Please contact support.'
        );
      } else {
        setError('Registration failed. Please try again.');
      }

    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1>Create your account</h1>
      <p>Join Campus Food Voice.</p>

      <form onSubmit={handleSubmit}>

        <div>
          <label htmlFor="fullName">Full name</label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            value={formData.fullName}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="studentNumber">Student number</label>
          <input
            id="studentNumber"
            name="studentNumber"
            type="text"
            value={formData.studentNumber}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>

        <div>
          <label htmlFor="assignedHall">Dining hall</label>

          <select
            id="assignedHall"
            name="assignedHall"
            value={formData.assignedHall}
            onChange={handleChange}
            required
          >
            <option value="">Select your dining hall</option>

            {HALLS.map((hall) => (
              <option key={hall} value={hall}>
                {hall}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            value={formData.password}
            onChange={handleChange}
            minLength={6}
            required
          />
        </div>

        <div>
          <label htmlFor="confirmPassword">Confirm password</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
          />
        </div>

        {error && <p role="alert">{error}</p>}
        {success && <p role="status">{success}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Creating account...' : 'Register'}
        </button>

      </form>
    </div>
  );
}

export default Register;