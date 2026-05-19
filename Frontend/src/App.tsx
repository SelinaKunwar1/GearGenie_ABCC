import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useContext } from 'react';
import './App.css';
import LandingPage from './pages/LandingPage';
import DashboardLayout from './layouts/DashboardLayout';
import InventoryDashboard from './pages/InventoryDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import StaffDashboard from './pages/StaffDashboard';
import CustomerDashboard from './pages/CustomerDashboard';
import { AuthProvider, AuthContext } from './context/AuthContext';

const ProtectedRoute: React.FC<{ children: React.ReactNode, roles: string[] }> = ({ children, roles }) => {
    const { user, loading } = useContext(AuthContext);

    if (loading) return <div>Loading...</div>;

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!roles.includes(user.role)) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="App">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<InventoryDashboard />} />
              <Route path="admin" element={
                <ProtectedRoute roles={['Admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              } />
              <Route path="staff" element={
                <ProtectedRoute roles={['Staff']}>
                  <StaffDashboard />
                </ProtectedRoute>
              } />
              <Route path="customer" element={
                <ProtectedRoute roles={['Customer']}>
                  <CustomerDashboard />
                </ProtectedRoute>
              } />
            </Route>
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
