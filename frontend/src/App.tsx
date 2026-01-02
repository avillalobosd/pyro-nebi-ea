import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import CapturistaDashboard from './pages/capturista/CapturistaDashboard';
import VendedorDashboard from './pages/vendedor/VendedorDashboard';
import InstaladorDashboard from './pages/instalador/InstaladorDashboard';
import ProtectedRoute from './components/ProtectedRoute';

import CatalogsPage from './pages/admin/CatalogsPage';
import CRMDashboard from './pages/capturista/CRMDashboard';
import CallsDashboard from './pages/capturista/CallsDashboard';
import NewContractPage from './pages/capturista/NewContractPage';
import CapturistaContractsPage from './pages/capturista/CapturistaContractsPage';
import InstallerAgenda from './pages/instalador/InstallerAgenda';

import { ChatProvider } from './context/ChatContext';
import ChatPage from './pages/chat/ChatPage';
import NotificationListener from './components/NotificationListener';
import { Toaster } from 'sonner';

import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminContractsPage from './pages/admin/AdminContractsPage';
import FormBuilderPage from './pages/admin/FormBuilderPage';

// Placeholder dashboards
const Dashboard = () => <div>Generic Dashboard</div>;
const NotFound = () => <div>404 Not Found</div>;

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ChatProvider>
          <NotificationListener />
          <Toaster position="top-right" richColors />
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route path="/" element={<Navigate to="/login" replace />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/catalogs" element={<CatalogsPage />} />
              <Route path="/admin/users" element={<AdminUsersPage />} />
              <Route path="/admin/contracts" element={<AdminContractsPage />} />
              <Route path="/admin/contracts/view/:id" element={<NewContractPage />} />
              <Route path="/admin/contracts/edit/:id" element={<NewContractPage />} />
              <Route path="/admin/forms" element={<FormBuilderPage />} />
              <Route path="/capturista" element={<CapturistaDashboard />} />
              <Route path="/capturista/calls" element={<CallsDashboard />} />
              <Route path="/capturista/contracts/new" element={<NewContractPage />} />
              <Route path="/capturista/contracts/edit/:id" element={<NewContractPage />} />
              <Route path="/capturista/contracts/view/:id" element={<NewContractPage />} />
              <Route path="/capturista/consultas/contratos" element={<CapturistaContractsPage />} />
              <Route path="/capturista/crm" element={<CRMDashboard />} />
              <Route path="/vendedor" element={<VendedorDashboard />} />
              <Route path="/instalador" element={<InstaladorDashboard />} />
              <Route path="/instalador/calendario" element={<InstallerAgenda />} />

              <Route path="/chat" element={<ChatPage />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </ChatProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
