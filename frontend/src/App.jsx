import ChangePassword from "./pages/ChangePassword";
import { Navigate, Route, Routes } from 'react-router-dom';
import PrivateRoute from './components/auth/PrivateRoute.jsx';
import RoleGuard from './components/auth/RoleGuard.jsx';
import { useRole } from './hooks/useRole.js';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import OrgManager from './pages/Admin/OrgManager.jsx';
import WorkshopCreate from './pages/Admin/WorkshopCreate.jsx';
import UserManager from './pages/Admin/UserManager.jsx';
import AuditLog from './pages/Admin/AuditLog.jsx';
import ReportDashboard from './pages/Reports/ReportDashboard.jsx';
import FormFiller from './pages/Submissions/FormFiller.jsx';
import SubmissionDetail from './pages/Submissions/SubmissionDetail.jsx';
import SubmissionList from './pages/Submissions/SubmissionList.jsx';
import AssignedForms from './pages/Submissions/AssignedForms.jsx';
import TemplateBuilder from './pages/Templates/TemplateBuilder.jsx';
import TemplateDetail from './pages/Templates/TemplateDetail.jsx';
import TemplateList from './pages/Templates/TemplateList.jsx';

function App() {
  const { isRB, isWS } = useRole();

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route
  path="/force-change-password"
  element={
    <PrivateRoute>
      <ChangePassword />
    </PrivateRoute>
  }
/>
      <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/templates" element={<PrivateRoute><TemplateList /></PrivateRoute>} />
      <Route path="/templates/new" element={<PrivateRoute><RoleGuard allow={['RB', 'NR']}><TemplateBuilder /></RoleGuard></PrivateRoute>} />
      <Route path="/templates/:id" element={<PrivateRoute><TemplateDetail /></PrivateRoute>} />
      <Route path="/templates/:id/edit" element={<PrivateRoute><RoleGuard allow={['RB', 'NR']}><TemplateBuilder editMode /></RoleGuard></PrivateRoute>} />
      <Route path="/forms" element={<PrivateRoute><RoleGuard allow="WS"><AssignedForms /></RoleGuard></PrivateRoute>} />
      <Route path="/forms/:templateId/fill" element={<PrivateRoute><RoleGuard allow="WS"><FormFiller /></RoleGuard></PrivateRoute>} />
      <Route path="/submissions" element={<PrivateRoute><SubmissionList /></PrivateRoute>} />
      <Route path="/submissions/:id" element={<PrivateRoute><SubmissionDetail /></PrivateRoute>} />
      <Route path="/reports" element={<PrivateRoute><ReportDashboard /></PrivateRoute>} />
      <Route path="/audit" element={<PrivateRoute><RoleGuard allow="RB"><AuditLog /></RoleGuard></PrivateRoute>} />
      <Route path="/admin/orgs" element={<PrivateRoute><RoleGuard allow={['RB', 'NR']}><OrgManager /></RoleGuard></PrivateRoute>} />
      <Route path="/admin/orgs/new-workshop" element={<PrivateRoute><RoleGuard allow="RB"><WorkshopCreate /></RoleGuard></PrivateRoute>} />
      <Route path="/admin/users" element={<PrivateRoute><RoleGuard allow="RB"><UserManager /></RoleGuard></PrivateRoute>} />
      <Route path="*" element={<Navigate to={isRB || isWS ? '/dashboard' : '/dashboard'} replace />} />
    </Routes>
  );
}

export default App;
