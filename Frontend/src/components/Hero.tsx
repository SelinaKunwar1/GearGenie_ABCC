import React, { useContext } from 'react'; 
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import './Hero.css';

const Hero: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);

  return (
    <div className="hero-section">
      <header className="navbar">
        <div className="logo" style={{cursor: 'pointer'}} onClick={() => navigate('/')}>
          <span className="font-bold text-xl tracking-widest">GearGenie</span>
        </div>
        <nav className="nav-links">
          <a href="#" className="active">Home</a>
          <a href="#">Catalog</a>
          <a href="#">Elements</a>
          <a href="#">Blog</a>
          <a href="#">Portfolio</a>
        </nav>
        <div className="nav-actions">
          <span className="search-box" style={{marginRight: '1rem'}}>Search <i className="icon-search"></i></span>
          {user ? (
            <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                <button onClick={() => navigate(`/dashboard/${user.role.toLowerCase()}`)} style={{background: '#0d112d', color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', border: 'none'}}>Dashboard</button>
                <button onClick={logout} style={{background: '#e2e8f0', color: '#0d112d', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', border: 'none'}}>Logout</button>
            </div>
          ) : (
            <button onClick={() => navigate('/login')} style={{background: '#0d112d', color: '#fff', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', border: 'none'}}>Login</button>
          )}
        </div>
      </header>

      <main className="hero-content">
        <div className="hero-text">
          <h1>MAKE<span>STORE</span></h1>
          <h1>SELL<span>PARTS</span></h1>
          <h1>EARN<span>MONEY</span></h1>
        </div>
        <div className="hero-image">
          <img src="https://images.unsplash.com/photo-1614200187524-dc4b892acf16?q=80&w=1000&auto=format&fit=crop" alt="Silver sports car" className="hero-car-img" />
        </div>
      </main>

      <section className="categories">
        {['Cars', 'Motorcycles', 'Snow Mobiles', 'ATVS', 'Scooters'].map(cat => (
          <div key={cat} className="category-card interactive-hover">
            <div className="category-icon skeleton-icon"></div>
            <span>{cat}</span>
          </div>
        ))}
      </section>
    </div>
  );
};

export default Hero;
