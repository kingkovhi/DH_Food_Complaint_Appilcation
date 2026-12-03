
function MainAdminDashboard({ currentUser, onLogout }) {
  return (
    <main>
      <header>
        <h1>Campus Food Voice</h1>
        <p>Main Administrator Dashboard</p>
      </header>

      <section>
        <h2>Welcome, Main Administrator</h2>

        <p>
          Manage student feedback and dining hall
          administration across Rhodes University.
        </p>

        <p>
          **Account:** {currentUser.email}
        </p>

        <p>
          **Access:** All dining halls
        </p>
      </section>

      <section>
        <h2>Administration</h2>

        <p>Manage all 13 dining halls.</p>
        <p>Manage Hall Administrator accounts.</p>
        <p>Review student feedback across all halls.</p>
        <p>Monitor feedback and administrator responses.</p>
      </section>

      <button onClick={onLogout}>
        Logout
      </button>
    </main>
  );
}

export default MainAdminDashboard;