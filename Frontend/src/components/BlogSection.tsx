import React from 'react';
import './BlogSection.css';

const BlogSection: React.FC = () => {
  return (
    <section className="blog-section">
      <div className="blog-hero interactive-hover">
        <img src="https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?q=80&w=1200&auto=format&fit=crop" alt="Smoky drifting car" className="blog-hero-image" />
        <div className="blog-hero-overlay">
          <span className="blog-subtitle">TRUE MEN EMBRACE THE GRIT.</span>
          <h2>SAFETY GEAR FOR SMOKY DRIVES</h2>
          <button className="btn-primary">LEARN MORE</button>
        </div>
      </div>

      <div className="blog-articles">
        {[
          { date: 'November 25, 2024', title: 'Top 5 Car Maintenance Tips For Winter', desc: 'As temperatures drop, it\'s essential to prepare...', img: 'https://images.unsplash.com/photo-1487754180451-c456f719a1fc?w=400&q=80&auto=format&fit=crop' },
          { date: 'October 15, 2024', title: 'How To Identify Genuine Spare Parts For Your Car', desc: 'Counterfeit parts can compromise your car\'s safety...', img: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=400&q=80&auto=format&fit=crop' },
          { date: 'August 20, 2024', title: '5 Signs It\'s Time To Replace Your Car Battery', desc: 'Don\'t let a weak battery leave you stranded...', img: 'https://images.unsplash.com/photo-1625907409278-d4508493e8f8?w=400&q=80&auto=format&fit=crop' }
        ].map((article, i) => (
          <div key={i} className="blog-card interactive-hover">
            <img src={article.img} alt={article.title} className="blog-card-image" />
            <div className="blog-card-content">
              <span className="blog-date">{article.date}</span>
              <h3>{article.title}</h3>
              <p>{article.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default BlogSection;
