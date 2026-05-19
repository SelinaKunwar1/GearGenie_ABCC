import React, { useContext, useEffect, useState } from 'react';
import { Outlet, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './DashboardLayout.css';
import { 
  Users, 
  Package, 
  FileText, 
  Settings, 
  LogOut,
  Car,
  Bell
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const DashboardLayout: React.FC = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [lowStockAlertCount, setLowStockAlertCount] = useState(0);

  const isAdminSectionActive = (section: string) => {
    if (location.pathname !== '/dashboard/admin') {
      return false;
    }

    const params = new URLSearchParams(location.search);
    const activeSection = params.get('section') || 'parts';
    return activeSection === section;
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  useEffect(() => {
    if (user?.role !== 'Admin') {
      setLowStockAlertCount(0);
      return;
    }

    const loadLowStockCount = async () => {
      try {
        const response = await axios.get('http://localhost:5198/api/notifications/low-stock');
        setLowStockAlertCount(response.data?.count ?? 0);
      } catch {
        setLowStockAlertCount(0);
      }
    };

    loadLowStockCount();
  }, [location.key, user?.role]);

  return (
    <div className="dashboard-container">
      <aside className="sidebar">
        <div className="sidebar-logo cursor-pointer" onClick={() => navigate('/')}>
          <span className="brand-title">GEARGENIE</span>
          <span className="brand-subtitle">Enterprise Logistics</span>
        </div>
        
        <nav className="sidebar-nav">
          <div className="nav-section">MAIN MENU</div>
          <NavLink to={`/dashboard/${user?.role?.toLowerCase()}`} className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}><Package size={18}/><span>My Dashboard</span></NavLink>

          {user?.role === 'Admin' && (
            <>
              <div className="nav-section">ADMIN OPERATIONS</div>
              <Link to="/dashboard/admin?section=parts" className={isAdminSectionActive('parts') ? 'nav-item active' : 'nav-item'}><Car size={18}/><span>Parts</span></Link>
              <Link to="/dashboard/admin?section=vendors" className={isAdminSectionActive('vendors') ? 'nav-item active' : 'nav-item'}><Users size={18}/><span>Vendors</span></Link>
              <Link to="/dashboard/admin?section=staff" className={isAdminSectionActive('staff') ? 'nav-item active' : 'nav-item'}><Users size={18}/><span>Staff</span></Link>
              <Link to="/dashboard/admin?section=invoices" className={isAdminSectionActive('invoices') ? 'nav-item active' : 'nav-item'}><FileText size={18}/><span>Purchase Invoices</span></Link>
              <Link to="/dashboard/admin?section=part-requests" className={isAdminSectionActive('part-requests') ? 'nav-item active' : 'nav-item'}><Package size={18}/><span>Part Requests</span></Link>
              <div className="nav-section">ADMIN</div>
              <Link to="/dashboard/admin?section=reports" className={isAdminSectionActive('reports') ? 'nav-item active' : 'nav-item'}><FileText size={18}/><span>Financial Reports</span></Link>
              <NavLink to="/dashboard/settings" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}><Settings size={18}/><span>System Settings</span></NavLink>
            </>
          )}

          {user?.role === 'Staff' && (
            <>
              <div className="nav-section">STAFF</div>
              <Link to="/dashboard/staff?section=sales" className={location.pathname === '/dashboard/staff' && (new URLSearchParams(location.search).get('section') || 'sales') === 'sales' ? 'nav-item active' : 'nav-item'}><FileText size={18}/><span>Sales & Invoices</span></Link>
              <Link to="/dashboard/staff?section=customers" className={location.pathname === '/dashboard/staff' && new URLSearchParams(location.search).get('section') === 'customers' ? 'nav-item active' : 'nav-item'}><Users size={18}/><span>Customers & CRM</span></Link>
              <Link to="/dashboard/staff?section=part-requests" className={location.pathname === '/dashboard/staff' && new URLSearchParams(location.search).get('section') === 'part-requests' ? 'nav-item active' : 'nav-item'}><Package size={18}/><span>Part Requests</span></Link>
              <Link to="/dashboard/staff?section=reports" className={location.pathname === '/dashboard/staff' && new URLSearchParams(location.search).get('section') === 'reports' ? 'nav-item active' : 'nav-item'}><FileText size={18}/><span>Customer Reports</span></Link>
            </>
          )}

          {user?.role === 'Customer' && (
            <>
              <div className="nav-section">CUSTOMER</div>
              <Link to="/dashboard/customer?section=profile" className={location.pathname === '/dashboard/customer' && new URLSearchParams(location.search).get('section') === 'profile' ? 'nav-item active' : 'nav-item'}><Users size={18}/><span>Profile & Vehicle</span></Link>
              <Link to="/dashboard/customer?section=appointments" className={location.pathname === '/dashboard/customer' && new URLSearchParams(location.search).get('section') === 'appointments' ? 'nav-item active' : 'nav-item'}><Car size={18}/><span>Appointments</span></Link>
              <Link to="/dashboard/customer?section=requests" className={location.pathname === '/dashboard/customer' && new URLSearchParams(location.search).get('section') === 'requests' ? 'nav-item active' : 'nav-item'}><Package size={18}/><span>Part Requests</span></Link>
              <Link to="/dashboard/customer?section=reviews" className={location.pathname === '/dashboard/customer' && new URLSearchParams(location.search).get('section') === 'reviews' ? 'nav-item active' : 'nav-item'}><FileText size={18}/><span>Reviews</span></Link>
              <Link to="/dashboard/customer?section=history" className={location.pathname === '/dashboard/customer' && new URLSearchParams(location.search).get('section') === 'history' ? 'nav-item active' : 'nav-item'}><FileText size={18}/><span>Purchase History</span></Link>
            </>
          )}
        </nav>

        <div className="sidebar-footer" style={{ marginTop: 'auto', marginBottom: '1rem', marginLeft: '1rem' }}>
          <button className="logout-btn" onClick={handleLogout} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}><LogOut size={18}/> Logout</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <h2>Dashboard Overview</h2>
          <div className="topbar-actions">
            <button className="action-btn" title="Low stock alerts">
              <Bell size={20}/>
              {user?.role === 'Admin' && lowStockAlertCount > 0 && <span className="badge">{lowStockAlertCount}</span>}
            </button>
            <div className="user-profile">
              <div className="avatar">{user?.email?.[0]?.toUpperCase() || 'U'}</div>
              <span>{user?.email || 'User'}</span>
            </div>
          </div>
        </header>

        <div className="content-area">
           {/* Outlet renders the matched child route component */}
           <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
