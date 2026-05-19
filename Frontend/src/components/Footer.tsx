import React from 'react';
import './Footer.css';
import { MapPin, Mail, Phone } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="footer-section">
      <div className="footer-top">
        <div className="footer-logo">
          <span className="font-bold text-2xl tracking-widest text-white">GearGenie</span>
        </div>
        
        <div className="footer-links-grid">
          <div className="footer-col">
            <h4>My Account</h4>
            <a href="#">Profile</a>
            <a href="#">Order History</a>
            <a href="#">Subscriptions</a>
            <a href="#">Returns</a>
          </div>
          
          <div className="footer-col">
            <h4>Customer Service</h4>
            <a href="#">Privacy Policy</a>
            <a href="#">Terms & Conditions</a>
            <a href="#">Advanced Search</a>
          </div>
          
          <div className="footer-col">
            <h4>Service</h4>
            <a href="#">Specials</a>
            <a href="#">Offers</a>
            <a href="#">About Us</a>
          </div>
          
          <div className="footer-col contact-col">
            <h4>Contact Info</h4>
            <p><MapPin size={16} /> Chicago, USA</p>
            <p><Mail size={16} /> geargenie@gmail.com</p>
            <p><Phone size={16} /> 5511515-5555</p>
          </div>
        </div>
      </div>
      
      <div className="footer-bottom">
        <div className="copyright">© 2026 GearGenie. All rights reserved.</div>
        <div className="social-links">
          <a href="#"><span>FB</span></a>
          <a href="#"><span>TW</span></a>
          <a href="#"><span>IG</span></a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
