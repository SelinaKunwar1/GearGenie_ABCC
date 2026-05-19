import React from 'react';
import './InventoryDashboard.css';
import { Search, Plus, Filter, MoreVertical, Edit2, Trash2 } from 'lucide-react';

const mockParts = [
  { id: '1', sku: 'P-001', name: 'Brembo Brake Pads', category: 'Spares', price: 45.99, stock: 120, status: 'In Stock' },
  { id: '2', sku: 'P-002', name: 'Oil Filter Bosch', category: 'Maintenance', price: 15.50, stock: 8, status: 'Low Stock' },
  { id: '3', sku: 'P-003', name: 'Michelin Pilot Sport 4', category: 'Wheels', price: 215.00, stock: 45, status: 'In Stock' },
  { id: '4', sku: 'P-004', name: 'NGK Spark Plug', category: 'Engine', price: 12.99, stock: 0, status: 'Out of Stock' },
  { id: '5', sku: 'P-005', name: 'KW V3 Coilover Kit', category: 'Suspension', price: 1450.00, stock: 5, status: 'Low Stock' },
];

const InventoryDashboard: React.FC = () => {
  return (
    <div className="inventory-dashboard">
      <div className="table-header">
        <div className="search-filter">
          <div className="search-bar">
            <Search size={18} color="#6b7280" />
            <input type="text" placeholder="Search parts by name or SKU..." />
          </div>
          <button className="filter-btn"><Filter size={18} /> Filters</button>
        </div>
        <button className="add-btn"><Plus size={18} /> Add New Part</button>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <h4>Total Parts</h4>
          <p className="stat-value">1,245</p>
        </div>
        <div className="stat-card">
          <h4>Low Stock Alerts</h4>
          <p className="stat-value text-warning">23</p>
        </div>
        <div className="stat-card">
          <h4>Out of Stock</h4>
          <p className="stat-value text-danger">5</p>
        </div>
        <div className="stat-card">
          <h4>Inventory Value</h4>
          <p className="stat-value text-success">$145,230</p>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="inventory-table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Part Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {mockParts.map(part => (
              <tr key={part.id}>
                <td><span className="sku-badge">{part.sku}</span></td>
                <td className="font-medium text-dark">{part.name}</td>
                <td>{part.category}</td>
                <td>${part.price.toFixed(2)}</td>
                <td>{part.stock} units</td>
                <td>
                  <span className={`status-badge ${part.status.replace(' ', '-').toLowerCase()}`}>
                    {part.status}
                  </span>
                </td>
                <td className="actions-cell">
                  <button className="icon-action"><Edit2 size={16}/></button>
                  <button className="icon-action danger"><Trash2 size={16}/></button>
                  <button className="icon-action"><MoreVertical size={16}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        <div className="pagination">
          <span className="page-info">Showing 1 to 5 of 1,245 entries</span>
          <div className="page-controls">
            <button disabled>Previous</button>
            <button className="active">1</button>
            <button>2</button>
            <button>3</button>
            <button>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InventoryDashboard;
