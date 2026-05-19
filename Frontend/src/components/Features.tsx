import React from 'react';
import './Features.css';

const Features: React.FC = () => {
  return (
    <section className="features-section">
      <div className="section-header">
        <div className="header-slant left"></div>
        <h2>DRIVEN TO DELIVER QUALITY</h2>
        <div className="header-slant right"></div>
      </div>

      <div className="features-content">
        <div className="features-list left-features">
          <div className="feature-item interactive-hover">
            <h3>Largest Selection</h3>
            <p>of Auto Parts</p>
          </div>
          <div className="feature-item interactive-hover">
            <h3>Expert Customer</h3>
            <p>Support</p>
          </div>
        </div>

        <div className="feature-image">
          <img src="https://images.unsplash.com/photo-1600706432502-77a0e2e32729?q=80&w=500&auto=format&fit=crop" alt="Premium wheel" className="wheel-img" />
        </div>

        <div className="features-list right-features">
          <div className="feature-item interactive-hover">
            <h3>100% Quality</h3>
            <p>Assurance</p>
          </div>
          <div className="feature-item interactive-hover">
            <h3>Fastest Product</h3>
            <p>Delivery</p>
          </div>
        </div>
      </div>

      <div className="premium-brands-header">
        <span className="subtitle">GEARGENIE FOR</span>
        <div className="section-header">
           <div className="header-slant left"></div>
           <h2>PREMIUM BRANDS</h2>
           <div className="header-slant right"></div>
        </div>
      </div>

      <div className="premium-cards">
        <div className="premium-card interactive-hover">
          <img src="https://images.unsplash.com/photo-1592198084033-aade902d1aae?q=80&w=500&auto=format&fit=crop" alt="Ferrari" className="premium-image" />
          <div className="premium-brand">
            <span>Ferrari</span>
          </div>
        </div>
        <div className="premium-card interactive-hover">
          <img src="https://images.unsplash.com/photo-1544636331-e26879cd4d9b?q=80&w=500&auto=format&fit=crop" alt="Lamborghini" className="premium-image" />
          <div className="premium-brand">
            <span>Lamborghini</span>
          </div>
        </div>
        <div className="premium-card interactive-hover">
          <img src="https://images.unsplash.com/photo-1503376712341-ea1c940605bc?q=80&w=500&auto=format&fit=crop" alt="Porsche" className="premium-image" />
          <div className="premium-brand">
            <span>PORSCHE</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Features;
