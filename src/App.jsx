
import { useState } from 'react';

import Login from './pages/Login';
import Register from './pages/Register';
import EmailVerification from './pages/EmailVerification';

import MainAdminDashboard from './pages/dashboards/MainAdminDashboard';
import HallAdminDashboard from './pages/dashboards/HallAdminDashboard';
import StudentDashboard from './pages/dashboards/StudentDashboard';

import { useAuth } from './contexts/useAuth';
import { logoutUser } from './services/authService';

function App() {
  const [page, setPage] = useState('login');

  const {
    currentUser,
    profile,
    loading,
    profileError,
    emailVerified,
    refreshEmailVerification,
  } = useAuth();

  if (loading) {
    return <p>Loading Campus Food Voice...</p>;
  }

  // Authenticated users
  if (currentUser) {
    if (profileError) {
      return (
        <main>
          <h1>Campus Food Voice</h1>
          <p>{profileError}</p>
          <button onClick={logoutUser}>Logout</button>
        </main>
      );
    }

    if (!profile) {
      return (
        <main>
          <h1>Campus Food Voice</h1>
          <p>Loading your account profile...</p>
          <button onClick={logoutUser}>Logout</button>
        </main>
      );
    }

    // Main Administrator
    if (profile.role === 'main') {
      return (
        <MainAdminDashboard
          currentUser={currentUser}
          onLogout={logoutUser}
        />
      );
    }

    // Hall Administrator
    if (profile.role === 'hall') {
      return (
        <HallAdminDashboard
          currentUser={currentUser}
          profile={profile}
          onLogout={logoutUser}
        />
      );
    }

    // Students must verify their email before accessing the app
    if (profile.role === 'student' && !emailVerified) {
      return (
        <EmailVerification
          currentUser={currentUser}
          refreshEmailVerification={refreshEmailVerification}
          onLogout={logoutUser}
        />
      );
    }

    // Verified Student
    if (profile.role === 'student') {
      return (
        <StudentDashboard
          currentUser={currentUser}
          profile={profile}
          onLogout={logoutUser}
        />
      );
    }

    return (
      <main>
        <h1>Campus Food Voice</h1>
        <p>Unknown account type.</p>
        <button onClick={logoutUser}>Logout</button>
      </main>
    );
  }

  // Registration
  if (page === 'register') {
    return (
      <main>
        <Register />

        <button onClick={() => setPage('login')}>
          Already have an account? Login
        </button>
      </main>
    );
  }

  // Login
  return (
    <main>
      <Login />

      <button onClick={() => setPage('register')}>
        Don't have an account? Register
      </button>
    </main>
  );
}

export default App;
