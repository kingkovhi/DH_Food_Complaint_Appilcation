
import CreateHallAdmin from '../../components/admin/CreateHallAdmin.jsx';
import HallAdminList from '../../components/admin/HallAdminList.jsx';

function MainAdminDashboard({ currentUser, onLogout }) {
  return (
    <main>
      <header>
        <h1>Campus Food Voice</h1>
        <p>Main Administrator Dashboard</p>

        <button onClick={onLogout}>
          Logout
        </button>
      </header>

      <section>
        <h2>Welcome, Main Administrator</h2>
        <p>
          Manage student feedback and dining hall administration
          across Rhodes University.
        </p>

        <p><strong>Account:</strong> {currentUser.email}</p>
        <p><strong>Access:</strong> All dining halls</p>
      </section>

      <section>
        <h2>Administration</h2>
        <p>Manage all 13 dining halls.</p>
        <p>Manage Hall Administrator accounts.</p>
        <p>Review student feedback across all halls.</p>
      </section>

      <hr />

      <CreateHallAdmin />

      <hr />

      <HallAdminList />
    </main>
  );
}

export default MainAdminDashboard;
