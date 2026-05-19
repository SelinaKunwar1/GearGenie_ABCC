import React from 'react';
import './TrendingProducts.css';
import { ShoppingBag, ChevronLeft, ChevronRight, Star } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  rating: number;
  category: 'wheels' | 'spares';
  imageUrl: string;
}

const TRENDING_WHEELS: Product[] = [
  { id: 'w1', name: 'Car Rim Savini Wheels Tire', price: 87.32, rating: 5, category: 'wheels', imageUrl: 'https://images.unsplash.com/photo-1600706432502-77a0e2e32729?w=300&q=80&auto=format&fit=crop' },
  { id: 'w2', name: 'Custom Wheel Car Rim Alloy Wheel', price: 93.32, rating: 5, category: 'wheels', imageUrl: 'https://images.unsplash.com/photo-1617814076367-ee6e88ff1971?w=300&q=80&auto=format&fit=crop' },
  { id: 'w3', name: 'Car Alloy Wheel Rim Spoke', price: 78.32, rating: 5, category: 'wheels', imageUrl: 'https://images.unsplash.com/photo-1552554746-880946d987d6?w=300&q=80&auto=format&fit=crop' },
  { id: 'w4', name: 'Car Alloy Forged Star Rim', price: 102.50, rating: 5, category: 'wheels', imageUrl: 'https://images.unsplash.com/photo-1563200902-69cb45f7bd4c?w=300&q=80&auto=format&fit=crop' },
];

const TRENDING_SPARES: Product[] = [
  { id: 's1', name: 'Brake Pad', price: 31.32, rating: 5, category: 'spares', imageUrl: 'https://images.unsplash.com/photo-1635384180479-7a54a7c06eb6?w=300&q=80&auto=format&fit=crop' },
  { id: 's2', name: 'Coilover', price: 330.50, rating: 5, category: 'spares', imageUrl: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=300&q=80&auto=format&fit=crop' },
  { id: 's3', name: 'Automotive Engine', price: 330.50, rating: 5, category: 'spares', imageUrl: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=300&q=80&auto=format&fit=crop' },
  { id: 's4', name: 'Nissan Brake Caliper', price: 120.00, rating: 5, category: 'spares', imageUrl: 'https://images.unsplash.com/photo-1530046535560-ebdf983f46f4?w=300&q=80&auto=format&fit=crop' },
];

const ProductCard: React.FC<{ product: Product }> = ({ product }) => (
  <div className="product-card interactive-hover">
    <img src={product.imageUrl} alt={product.name} className="product-image" />
    <div className="product-rating">
      {[...Array(product.rating)].map((_, i) => <Star key={i} size={14} fill="#fbbf24" color="#fbbf24" />)}
    </div>
    <h4 className="product-name">{product.name}</h4>
    <div className="product-bottom">
      <span className="product-price">${product.price.toFixed(2)}</span>
      <button className="cart-btn" aria-label="Add to cart">
        <ShoppingBag size={18} />
      </button>
    </div>
  </div>
);

const TrendingProducts: React.FC = () => {
  return (
    <section className="trending-section">
      {/* Trending Wheels */}
      <div className="trending-category">
        <div className="trending-header">
          <h2>Trending Wheels</h2>
          <div className="trending-actions">
            <a href="#" className="view-all">View All Wheels ↗</a>
            <div className="carousel-nav">
               <button><ChevronLeft size={20}/></button>
               <button><ChevronRight size={20}/></button>
            </div>
          </div>
        </div>
        <div className="product-scroll">
          {TRENDING_WHEELS.map(prod => <ProductCard key={prod.id} product={prod} />)}
        </div>
      </div>

      {/* Trending Spares */}
      <div className="trending-category">
         <div className="trending-header">
          <h2>Trending Spares</h2>
          <div className="trending-actions">
            <a href="#" className="view-all">View All Spares ↗</a>
            <div className="carousel-nav">
               <button><ChevronLeft size={20}/></button>
               <button><ChevronRight size={20}/></button>
            </div>
          </div>
        </div>
        <div className="product-scroll">
          {TRENDING_SPARES.map(prod => <ProductCard key={prod.id} product={prod} />)}
        </div>
      </div>
    </section>
  );
};

export default TrendingProducts;
