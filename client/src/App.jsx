import { Navigate, Route, Routes } from 'react-router';
import StartPage from './shared/auth/StartPage.jsx';
import RequireRole from './shared/auth/RequireRole.jsx';
import UnauthorizedPage from './shared/auth/UnauthorizedPage.jsx';
import CallerLoginPage from './caller/login/CallerLoginPage.jsx';
import SignupPage from './caller/signup/SignupPage.jsx';
import ProfilePage from './caller/profile/ProfilePage.jsx';
import DashboardPage from './caller/dashboard/DashboardPage.jsx';
import DriverLoginPage from './driver/login/DriverLoginPage.jsx';
import DriverSignupPage from './driver/signup/DriverSignupPage.jsx';
import ApplicationSubmitted from './driver/signup/ApplicationSubmitted.jsx';
import DriverApproved from './driver/signup/DriverApproved.jsx';
import ApplicationRejected from './driver/signup/ApplicationRejected.jsx';
import AdminLoginPage from './admin/login/AdminLoginPage.jsx';
import AdminLayout from './admin/dashboard/AdminLayout.jsx';
import OverviewPage from './admin/dashboard/OverviewPage.jsx';
import DriverApprovalsPage from './admin/drivers/DriverApprovalsPage.jsx';
import DriversPage from './admin/drivers/DriversPage.jsx';
import CallersPage from './admin/callers/CallersPage.jsx';
import HospitalsPage from './admin/hospitals/HospitalsPage.jsx';
import CallerBannedPage from './caller/banned/CallerBannedPage.jsx';
import DriverBannedPage from './driver/banned/DriverBannedPage.jsx';

// Page routes: which component shows for which URL, and which role may open it.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<StartPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Caller */}
      <Route path="/caller/login" element={<CallerLoginPage />} />
      <Route path="/caller/signup" element={<SignupPage />} />
      {/* Banned screens: open without a session (it is cleared when the ban is found). */}
      <Route path="/caller/banned" element={<CallerBannedPage />} />
      <Route
        path="/caller/dashboard"
        element={
          <RequireRole allowedRoles={['caller']}>
            <DashboardPage />
          </RequireRole>
        }
      />
      <Route
        path="/caller/profile"
        element={
          <RequireRole allowedRoles={['caller']}>
            <ProfilePage />
          </RequireRole>
        }
      />

      {/* Driver */}
      <Route path="/driver/login" element={<DriverLoginPage />} />
      <Route path="/driver/signup" element={<DriverSignupPage />} />
      <Route path="/driver/application-submitted" element={<ApplicationSubmitted />} />
      <Route path="/driver/approved" element={<DriverApproved />} />
      <Route path="/driver/rejected" element={<ApplicationRejected />} />
      <Route path="/driver/banned" element={<DriverBannedPage />} />

      {/* Admin */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      {/* Every other /admin page sits inside the sidebar layout; admins only. */}
      <Route
        path="/admin"
        element={
          <RequireRole allowedRoles={['admin']}>
            <AdminLayout />
          </RequireRole>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="driver-approvals" element={<DriverApprovalsPage />} />
        <Route path="drivers" element={<DriversPage />} />
        <Route path="callers" element={<CallersPage />} />
        <Route path="hospitals" element={<HospitalsPage />} />
      </Route>

      {/* Unknown address → start page */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
