import React from 'react';
import Hero from '../components/Hero';
import Features from '../components/Features';
import TrendingProducts from '../components/TrendingProducts';
import BlogSection from '../components/BlogSection';
import Footer from '../components/Footer';

const LandingPage: React.FC = () => {
  return (
    <>
      <Hero />
      <Features />
      <TrendingProducts />
      <BlogSection />
      <Footer />
    </>
  );
};

export default LandingPage;
