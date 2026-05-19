import React, { useContext, useEffect, useState } from 'react';
import axios from 'axios';
import { useLocation, Link } from 'react-router-dom';
import { 
  Bell, Check, Pencil, Plus, Trash2, Search, Filter, 
  Download, Activity, AlertTriangle, FileText, Package, Users
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './AdminDashboard.css';

type Vendor = { vendorId: number; name: string; contact: string; email: string; address: string; };
type Part = { partId: number; name: string; category: string; description: string; quantityInStock: number; sellingPrice: number; costPrice: number; vendorId: number; vendorName: string; };
type Staff = { id: number; name: string; email: string; role: string; isActive: boolean; };
type PurchaseInvoiceItem = { purchaseInvoiceItemId: number; partId: number; partName: string; quantity: number; unitCost: number; };
type PurchaseInvoice = { invoiceId: number; vendorId: number; vendorName: string; date: string; totalAmount: number; items: PurchaseInvoiceItem[]; };
type AdminTab = 'parts' | 'vendors' | 'staff' | 'invoices' | 'part-requests' | 'dashboard' | 'reports';

const AdminDashboard: React.FC = () => {
    const { user } = useContext(AuthContext);
    const location = useLocation();
    const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
    const [msg, setMsg] = useState('');

    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [parts, setParts] = useState<Part[]>([]);
    const [staffList, setStaffList] = useState<Staff[]>([]);
    const [purchaseInvoices, setPurchaseInvoices] = useState<PurchaseInvoice[]>([]);
    const [partRequests, setPartRequests] = useState<any[]>([]);

    const [vendorForm, setVendorForm] = useState({ name: '', contact: '', email: '', address: '' });
    const [showAddVendor, setShowAddVendor] = useState(false);
    const [showAddInvoice, setShowAddInvoice] = useState(false);
    const [showAddStaff, setShowAddStaff] = useState(false);
    const [partForm, setPartForm] = useState({ name: '', category: '', description: '', quantityInStock: 0, sellingPrice: 0, costPrice: 0, vendorId: 0 });
    const [staffForm, setStaffForm] = useState({ name: '', email: '', password: '' });
    const [invoiceForm, setInvoiceForm] = useState({ vendorId: 0, date: new Date().toISOString().split('T')[0], items: [{ partId: 0, quantity: 1, unitCost: 0 }] });

    const [editingVendorId, setEditingVendorId] = useState<number | null>(null);
    const [vendorEditForm, setVendorEditForm] = useState({ name: '', contact: '', email: '', address: '' });
    const [editingPartId, setEditingPartId] = useState<number | null>(null);
    const [partEditForm, setPartEditForm] = useState({ name: '', category: '', description: '', quantityInStock: 0, sellingPrice: 0, costPrice: 0, vendorId: 0 });
    const [editingStaffId, setEditingStaffId] = useState<number | null>(null);
    const [staffEditForm, setStaffEditForm] = useState({ name: '', email: '', isActive: true });

    const [reportPeriod, setReportPeriod] = useState<'daily'|'monthly'|'yearly'>('monthly');
    const [reportData, setReportData] = useState<any[]>([]);

    const api = 'http://localhost:5198';

    useEffect(() => { loadAll(); }, []);
    useEffect(() => {
        const section = new URLSearchParams(location.search).get('section');
        setActiveTab((section as AdminTab) || 'dashboard');
    }, [location.search]);

    const loadReports = async (period: string) => {
        try {
            const res = await axios.get(`${api}/api/reports/admin/financials/${period}`);
            setReportData(res.data);
        } catch (err) {
            console.error(err);
            setMsg('Failed to load reports.');
        }
    };

    useEffect(() => {
        if (activeTab === 'reports') {
            loadReports(reportPeriod);
        }
    }, [activeTab, reportPeriod]);

    const loadAll = async () => {
        try {
            const [vendorsRes, partsRes, staffRes, invoicesRes, partRequestsRes] = await Promise.all([
                axios.get(`${api}/api/vendors`), axios.get(`${api}/api/parts`),
                axios.get(`${api}/api/staff`), axios.get(`${api}/api/purchaseinvoices`).catch(() => ({ data: [] })),
                axios.get(`${api}/api/customers/part-requests/all`).catch(() => ({ data: [] }))
            ]);
            setVendors(vendorsRes.data); setParts(partsRes.data); setStaffList(staffRes.data); setPurchaseInvoices(invoicesRes.data);
            setPartRequests(partRequestsRes.data);
            if(vendorsRes.data.length > 0 && partForm.vendorId === 0) setPartForm(p => ({...p, vendorId: vendorsRes.data[0].vendorId}));
            if(vendorsRes.data.length > 0 && invoiceForm.vendorId === 0) setInvoiceForm(p => ({...p, vendorId: vendorsRes.data[0].vendorId}));
        } catch (err) { console.error(err); setMsg('Failed to load data.'); }
    };

    const updatePartRequestStatus = async (requestId: number, status: string) => {
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            await axios.put(`${api}/api/customers/part-requests/${requestId}/status`, { status }, { headers });
            setMsg(`Part request marked as ${status}.`);
            loadAll();
        } catch (error) {
            setMsg('Failed to update part request.');
        }
    };

    const handleCreateVendor = async (e: React.FormEvent) => {
        e.preventDefault(); setMsg('');
        try { await axios.post(`${api}/api/vendors`, vendorForm); setVendorForm({ name: '', contact: '', email: '', address: '' }); setMsg('Vendor created.'); setShowAddVendor(false); loadAll(); } 
        catch (err: any) { setMsg(typeof err.response?.data === 'string' ? err.response.data : 'Failed to create vendor (check inputs)'); }
    };

    const handleCreatePart = async (e: React.FormEvent) => {
        e.preventDefault(); setMsg('');
        if (!partForm.vendorId) return setMsg('Select a vendor.');
        
        // Ensure description is not empty since the backend requires it
        const payload = { ...partForm };
        if (!payload.description) payload.description = payload.name;
        
        try { await axios.post(`${api}/api/parts`, payload); setPartForm({ name: '', category: '', description: '', quantityInStock: 0, sellingPrice: 0, costPrice: 0, vendorId: vendors[0]?.vendorId || 0 }); setMsg('Part created.'); loadAll(); } 
        catch (err: any) { setMsg(typeof err.response?.data === 'string' ? err.response.data : 'Failed to create part (check inputs)'); }
    };

    const handleCreateStaff = async (e: React.FormEvent) => {
        e.preventDefault(); setMsg('');
        try { await axios.post(`${api}/api/staff`, staffForm); setStaffForm({ name: '', email: '', password: '' }); setMsg('Staff created.'); loadAll(); } 
        catch (err: any) { setMsg(typeof err.response?.data === 'string' ? err.response.data : 'Failed to create staff (check inputs)'); }
    };

    const handleCreateInvoice = async (e: React.FormEvent) => {
        e.preventDefault(); setMsg('');
        if (!invoiceForm.vendorId) return setMsg('Select a vendor.');
        try { await axios.post(`${api}/api/purchaseinvoices`, { vendorId: invoiceForm.vendorId, date: new Date(invoiceForm.date).toISOString(), items: invoiceForm.items }); 
        setInvoiceForm({ vendorId: vendors[0]?.vendorId || 0, date: new Date().toISOString().split('T')[0], items: [{ partId: parts[0]?.partId || 0, quantity: 1, unitCost: 0 }] }); setMsg('Invoice saved.'); setShowAddInvoice(false); loadAll(); } 
        catch (err: any) { setMsg(typeof err.response?.data === 'string' ? err.response.data : 'Failed to save invoice (check inputs)'); }
    };

    const saveVendorEdit = async (id: number) => {
        try { await axios.put(`${api}/api/vendors/${id}`, vendorEditForm); setEditingVendorId(null); setMsg('Vendor updated.'); loadAll(); } 
        catch (err: any) { setMsg(typeof err.response?.data === 'string' ? err.response.data : 'Failed to update vendor (check inputs)'); }
    };

    const savePartEdit = async (id: number) => {
        try { await axios.put(`${api}/api/parts/${id}`, partEditForm); setEditingPartId(null); setMsg('Part updated.'); loadAll(); } 
        catch (err: any) { setMsg(typeof err.response?.data === 'string' ? err.response.data : 'Failed to update part (check inputs)'); }
    };

    const saveStaffEdit = async (id: number) => {
        try { await axios.put(`${api}/api/staff/${id}`, staffEditForm); setEditingStaffId(null); setMsg('Staff updated.'); loadAll(); } 
        catch (err: any) { setMsg(typeof err.response?.data === 'string' ? err.response.data : 'Failed to update staff (check inputs)'); }
    };

    const lowStockParts = parts.filter(p => p.quantityInStock < 10);
    const totalInventoryValue = parts.reduce((acc, p) => acc + (p.quantityInStock * p.costPrice), 0);

    return (
        <div className="adm">
            {msg && <div className={`adm-status ${typeof msg === 'string' && (msg.toLowerCase().includes('fail') || msg.toLowerCase().includes('error')) ? 'error' : 'ok'}`}>{typeof msg === 'string' ? msg : 'An error occurred. Please check your inputs.'}</div>}

            {activeTab === 'dashboard' && (
                <>
                    <div className="adm-page-header">
                        <div>
                            <h1>Dashboard</h1>
                            <p>Real-time overview of your inventory ecosystem.</p>
                        </div>
                        <Link to="?section=invoices"><button className="adm-btn-primary"><Plus size={16} /> Create Purchase Invoice</button></Link>
                    </div>

                    <div className="adm-kpi-grid">
                        <div className="adm-kpi">
                            <div className="adm-kpi-body">
                                <span className="adm-kpi-label">Total Inventory Value</span>
                                <span className="adm-kpi-value">${(totalInventoryValue/1000).toFixed(1)}k</span>
                                <span className="adm-kpi-sub up">↗ +2.4% from last month</span>
                            </div>
                            <div className="adm-kpi-icon kpi-blue"><Package size={20}/></div>
                        </div>
                        <div className="adm-kpi">
                            <div className="adm-kpi-body">
                                <span className="adm-kpi-label">Low Stock Items</span>
                                <span className="adm-kpi-value">{lowStockParts.length}</span>
                                <span className="adm-kpi-sub down">↘ {lowStockParts.length} items needing attention</span>
                            </div>
                            <div className="adm-kpi-icon kpi-red"><AlertTriangle size={20}/></div>
                        </div>
                        <div className="adm-kpi">
                            <div className="adm-kpi-body">
                                <span className="adm-kpi-label">Total Vendors</span>
                                <span className="adm-kpi-value">{vendors.length}</span>
                                <span className="adm-kpi-sub neutral">Active suppliers</span>
                            </div>
                            <div className="adm-kpi-icon kpi-amber"><Users size={20}/></div>
                        </div>
                        <div className="adm-kpi">
                            <div className="adm-kpi-body">
                                <span className="adm-kpi-label">Total Parts</span>
                                <span className="adm-kpi-value">{parts.length}</span>
                                <span className="adm-kpi-sub up">↗ active SKUs</span>
                            </div>
                            <div className="adm-kpi-icon kpi-green"><Activity size={20}/></div>
                        </div>
                    </div>

                    <div className="adm-card">
                        <div className="adm-card-header">
                            <h2 className="adm-card-title">Low Stock Alerts</h2>
                            <Link to="?section=parts" className="adm-card-link">View All Alerts</Link>
                        </div>
                        <div className="adm-table-wrap">
                            <table className="adm-table adm-alerts-table">
                                <thead><tr><th>SKU</th><th>Part Name</th><th>Category</th><th>Current Qty</th><th>Reorder Point</th><th>Status</th><th>Action</th></tr></thead>
                                <tbody>
                                    {lowStockParts.map(p => (
                                        <tr key={p.partId}>
                                            <td><span className="sku-text">SKU-{p.partId.toString().padStart(4, '0')}</span></td>
                                            <td className="part-name">{p.name}</td>
                                            <td><span className="adm-badge badge-category">{p.category}</span></td>
                                            <td className="qty-cell qty-critical">{p.quantityInStock}</td>
                                            <td className="reorder-pt">10</td>
                                            <td><span className="adm-badge badge-critical"><div className="badge-dot"></div> Critical</span></td>
                                            <td><button className="adm-icon-btn"><FileText size={16} /></button></td>
                                        </tr>
                                    ))}
                                    {lowStockParts.length === 0 && <tr><td colSpan={7} style={{textAlign: 'center', padding: '2rem'}}>No low stock items.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'vendors' && (
                <>
                    <div className="adm-page-header">
                        <div>
                            <h1>Vendor Management</h1>
                            <p>Manage and track your active suppliers and part distributors.</p>
                        </div>
                        <button className="adm-btn-primary" onClick={() => setShowAddVendor(!showAddVendor)}><Plus size={16} /> Add Vendor</button>
                    </div>

                    <div className="adm-stats-strip">
                        <div className="adm-stat-card">
                            <div className="adm-stat-icon"><Users size={20}/></div>
                            <div className="adm-stat-body"><p className="adm-stat-label">Total Vendors</p><h3 className="adm-stat-value">{vendors.length}</h3></div>
                        </div>
                        <div className="adm-stat-card">
                            <div className="adm-stat-icon"><Package size={20}/></div>
                            <div className="adm-stat-body"><p className="adm-stat-label">Active Parts Suppliers</p><h3 className="adm-stat-value">{vendors.length}</h3></div>
                        </div>
                        <div className="adm-stat-card">
                            <div className="adm-stat-icon" style={{background: '#fffbeb', color: '#d97706'}}><FileText size={20}/></div>
                            <div className="adm-stat-body"><p className="adm-stat-label">Pending Reviews</p><h3 className="adm-stat-value">12</h3></div>
                        </div>
                    </div>

                    {showAddVendor && (
                        <div className="adm-form-panel" style={{marginBottom: '1.25rem'}}>
                            <h3>Add New Vendor</h3>
                            <form onSubmit={handleCreateVendor} style={{display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end'}}>
                                <div className="adm-field" style={{flex: 1, minWidth: '150px'}}><label>Name</label><input value={vendorForm.name} onChange={e=>setVendorForm({...vendorForm, name: e.target.value})} required/></div>
                                <div className="adm-field" style={{flex: 1, minWidth: '150px'}}><label>Contact</label><input value={vendorForm.contact} onChange={e=>setVendorForm({...vendorForm, contact: e.target.value})} required/></div>
                                <div className="adm-field" style={{flex: 1, minWidth: '150px'}}><label>Email</label><input type="email" value={vendorForm.email} onChange={e=>setVendorForm({...vendorForm, email: e.target.value})} required/></div>
                                <div className="adm-field" style={{flex: 1, minWidth: '150px'}}><label>Address</label><input value={vendorForm.address} onChange={e=>setVendorForm({...vendorForm, address: e.target.value})} required/></div>
                                <button type="submit" className="adm-btn-primary" style={{marginBottom: '0.1rem'}}>Save</button>
                                <button type="button" className="adm-btn-secondary" style={{marginBottom: '0.1rem'}} onClick={() => setShowAddVendor(false)}>Cancel</button>
                            </form>
                        </div>
                    )}

                    <div className="adm-card">
                        <div className="adm-toolbar">
                            <div className="adm-search-wrap">
                                <Search size={16} className="adm-search-icon" />
                                <input type="text" className="adm-search" placeholder="Search vendors, contacts..." />
                            </div>
                            <div className="adm-toolbar-right">
                                <button className="adm-btn-secondary"><Filter size={16} /> Filter</button>
                                <button className="adm-btn-secondary"><Download size={16} /> Export</button>
                            </div>
                        </div>
                        <div className="adm-table-wrap">
                            <table className="adm-table">
                                <thead><tr><th>Vendor Details</th><th>Contact Person</th><th>Category</th><th>Status</th><th>Actions</th></tr></thead>
                                <tbody>
                                    {vendors.map(v => (
                                        <tr key={v.vendorId}>
                                            <td>
                                                <div style={{display: 'flex', alignItems: 'center', gap: '0.8rem'}}>
                                                    <div className="adm-stat-icon" style={{width: 32, height: 32, borderRadius: 6}}><Users size={14}/></div>
                                                    <div>
                                                        {editingVendorId === v.vendorId ? <input className="adm-inline-input" value={vendorEditForm.name} onChange={e=>setVendorEditForm({...vendorEditForm, name: e.target.value})}/> : <div className="part-name">{v.name}</div>}
                                                        <div className="sub-text">ID: VND-{v.vendorId.toString().padStart(4, '0')}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                {editingVendorId === v.vendorId ? <input className="adm-inline-input" value={vendorEditForm.contact} onChange={e=>setVendorEditForm({...vendorEditForm, contact: e.target.value})}/> : <div className="part-name">{v.contact}</div>}
                                                <div className="sub-text">{editingVendorId === v.vendorId ? <input className="adm-inline-input" value={vendorEditForm.email} onChange={e=>setVendorEditForm({...vendorEditForm, email: e.target.value})}/> : v.email}</div>
                                            </td>
                                            <td><span className="adm-badge badge-parts">Parts</span></td>
                                            <td><span className="adm-badge badge-active"><div className="badge-dot"></div> Active</span></td>
                                            <td>
                                                <div className="action-group">
                                                    {editingVendorId === v.vendorId ? (
                                                        <><button className="adm-action-btn save" onClick={() => saveVendorEdit(v.vendorId)}><Check size={15}/> Save</button>
                                                        <button className="adm-action-btn cancel" onClick={() => setEditingVendorId(null)}>✕ Cancel</button></>
                                                    ) : (
                                                        <><button className="adm-action-btn edit" onClick={() => {setEditingVendorId(v.vendorId); setVendorEditForm(v);}}><Pencil size={15}/> Edit</button>
                                                        <button className="adm-action-btn delete" onClick={async () => { if(window.confirm('Delete this vendor?')) { try { await axios.delete(`${api}/api/vendors/${v.vendorId}`); setMsg('Vendor deleted.'); loadAll(); } catch(err: any) { setMsg(err.response?.data || 'Failed to delete vendor.'); } } }}><Trash2 size={15}/> Delete</button></>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {vendors.length === 0 && <tr><td colSpan={5} style={{textAlign: 'center', padding: '2rem'}}>No vendors found.</td></tr>}
                                </tbody>
                            </table>
                            <div style={{padding: '1rem 1.25rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#64748b'}}>
                                <span>Showing 1 to {vendors.length} of {vendors.length} entries</span>
                                <div style={{display: 'flex', gap: '0.2rem'}}>
                                    <button className="adm-icon-btn" style={{width: 28, height: 28, fontSize: '1rem'}}>‹</button>
                                    <button className="adm-icon-btn" style={{width: 28, height: 28, background: '#1e40af', color: '#fff', borderColor: '#1e40af'}}>1</button>
                                    <button className="adm-icon-btn" style={{width: 28, height: 28}}>2</button>
                                    <button className="adm-icon-btn" style={{width: 28, height: 28}}>3</button>
                                    <button className="adm-icon-btn" style={{width: 28, height: 28, fontSize: '1rem'}}>›</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'parts' && (
                <>
                    <div className="adm-page-header">
                        <div>
                            <h1>Parts Catalog</h1>
                            <p>Manage inventory, track stock levels, and request items.</p>
                        </div>
                    </div>

                    <div className="adm-split" style={{gridTemplateColumns: '1fr'}}>
                        <div className="adm-form-panel" style={{flexDirection: 'row', alignItems: 'flex-end', flexWrap: 'wrap'}}>
                            <div style={{flex: 1, minWidth: '200px'}}><h3>Add New Part</h3><p>Enter part details to add to catalog.</p></div>
                            <div className="adm-field"><input placeholder="Name" value={partForm.name} onChange={e=>setPartForm({...partForm, name: e.target.value})} required/></div>
                            <div className="adm-field"><input placeholder="Category" value={partForm.category} onChange={e=>setPartForm({...partForm, category: e.target.value})} required/></div>
                            <div className="adm-field"><input placeholder="Description" value={partForm.description} onChange={e=>setPartForm({...partForm, description: e.target.value})} /></div>
                            <div className="adm-field"><input type="number" placeholder="Qty" value={partForm.quantityInStock || ''} onChange={e=>setPartForm({...partForm, quantityInStock: +e.target.value})} required/></div>
                            <div className="adm-field"><input type="number" placeholder="Cost ($)" value={partForm.costPrice || ''} onChange={e=>setPartForm({...partForm, costPrice: +e.target.value})} required/></div>
                            <div className="adm-field"><input type="number" placeholder="Sell ($)" value={partForm.sellingPrice || ''} onChange={e=>setPartForm({...partForm, sellingPrice: +e.target.value})} required/></div>
                            <div className="adm-field">
                                <select value={partForm.vendorId} onChange={e=>setPartForm({...partForm, vendorId: +e.target.value})}>
                                    <option value={0}>Vendor</option>{vendors.map(v => <option key={v.vendorId} value={v.vendorId}>{v.name}</option>)}
                                </select>
                            </div>
                            <button className="adm-btn-primary" onClick={handleCreatePart}><Plus size={16}/> Add Part</button>
                        </div>

                        <div className="adm-card">
                            <div className="adm-filter-row">
                                <div className="adm-search-wrap" style={{flex: '1 1 100%', maxWidth: 'none', marginBottom: '0.5rem'}}>
                                    <Search size={16} className="adm-search-icon" />
                                    <input type="text" className="adm-search" placeholder="Search inventory..." />
                                </div>
                                <div className="adm-select-wrap">
                                    <span className="adm-select-label">Category</span>
                                    <select className="adm-select"><option>All Categories</option><option>Braking System</option><option>Electrical</option></select>
                                </div>
                                <div className="adm-select-wrap">
                                    <span className="adm-select-label">Stock Status</span>
                                    <select className="adm-select"><option>All Statuses</option><option>In Stock</option><option>Low Stock</option></select>
                                </div>
                            </div>
                            <div className="adm-table-wrap">
                                <table className="adm-table">
                                    <thead><tr><th>Part Name & SKU</th><th>Category</th><th>Price</th><th>Stock Level</th><th>Actions</th></tr></thead>
                                    <tbody>
                                        {parts.map(p => (
                                            <tr key={p.partId}>
                                                <td>
                                                    {editingPartId === p.partId ? <input className="adm-inline-input" value={partEditForm.name} onChange={e=>setPartEditForm({...partEditForm, name: e.target.value})}/> : <div className="part-name">{p.name}</div>}
                                                    <div className="sub-text">SKU: PRT-{p.partId.toString().padStart(4, '0')}</div>
                                                </td>
                                                <td>{editingPartId === p.partId ? <input className="adm-inline-input" value={partEditForm.category} onChange={e=>setPartEditForm({...partEditForm, category: e.target.value})}/> : p.category}</td>
                                                <td>${editingPartId === p.partId ? <input className="adm-inline-input" type="number" value={partEditForm.sellingPrice} onChange={e=>setPartEditForm({...partEditForm, sellingPrice: +e.target.value})}/> : p.sellingPrice.toFixed(2)}</td>
                                                <td>
                                                    {editingPartId === p.partId ? <input className="adm-inline-input" type="number" value={partEditForm.quantityInStock} onChange={e=>setPartEditForm({...partEditForm, quantityInStock: +e.target.value})}/> : (
                                                        <span className={`adm-badge ${p.quantityInStock > 10 ? 'badge-in-stock' : p.quantityInStock > 0 ? 'badge-warning' : 'badge-critical'}`}>
                                                            {p.quantityInStock > 10 ? 'In Stock' : p.quantityInStock > 0 ? 'Low Stock' : 'Out of Stock'} ({p.quantityInStock})
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    <div className="action-group">
                                                        {editingPartId === p.partId ? (
                                                            <><button className="adm-action-btn save" onClick={() => savePartEdit(p.partId)}><Check size={15}/> Save</button>
                                                            <button className="adm-action-btn cancel" onClick={() => setEditingPartId(null)}>✕ Cancel</button></>
                                                        ) : (
                                                            <><button className="adm-action-btn edit" onClick={() => {setEditingPartId(p.partId); setPartEditForm(p);}}><Pencil size={15}/> Edit</button>
                                                            <button className="adm-action-btn delete" onClick={async () => { if(window.confirm('Delete this part?')) { try { await axios.delete(`${api}/api/parts/${p.partId}`); setMsg('Part deleted.'); loadAll(); } catch(err: any) { setMsg(err.response?.data || 'Failed to delete part.'); } } }}><Trash2 size={15}/> Delete</button>
                                                            {p.quantityInStock < 10 && <button className="adm-btn-request">Request Part</button>}</>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'invoices' && (
                <>
                    {!showAddInvoice ? (
                        <>
                            <div className="adm-page-header">
                                <div>
                                    <h1>Purchase Invoices</h1>
                                    <p>Manage incoming inventory and vendor billing.</p>
                                </div>
                                <button className="adm-btn-primary" onClick={() => setShowAddInvoice(true)}><Plus size={16} /> New Invoice</button>
                            </div>
                            <div className="adm-card">
                                <div className="adm-table-wrap">
                                    <table className="adm-table">
                                        <thead><tr><th>ID</th><th>Vendor</th><th>Date</th><th>Total</th><th>Items</th></tr></thead>
                                        <tbody>
                                            {purchaseInvoices.map(inv => (
                                                <tr key={inv.invoiceId}>
                                                    <td><span className="sku-text">INV-{inv.invoiceId.toString().padStart(4, '0')}</span></td>
                                                    <td className="part-name">{inv.vendorName}</td>
                                                    <td>{new Date(inv.date).toLocaleDateString()}</td>
                                                    <td className="qty-ok">${inv.totalAmount.toFixed(2)}</td>
                                                    <td>{inv.items.length} items</td>
                                                </tr>
                                            ))}
                                            {purchaseInvoices.length === 0 && <tr><td colSpan={5} style={{textAlign: 'center', padding: '2rem'}}>No invoices found.</td></tr>}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="adm-page-header">
                                <div>
                                    <h1 style={{fontSize: '1.4rem'}}>New Purchase Invoice</h1>
                                    <p>Record incoming inventory and generate vendor payable.</p>
                                </div>
                                <div style={{textAlign: 'right'}}>
                                    <p style={{margin:0, fontSize:'0.7rem', fontWeight:700, textTransform:'uppercase'}}>Invoice Date</p>
                                    <p style={{margin:0, fontSize:'0.9rem', fontWeight:600}}>{new Date().toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'})}</p>
                                </div>
                            </div>
                            <div className="adm-invoice-container">
                                <div style={{display: 'flex', flexDirection: 'column', gap: '1.25rem'}}>
                                    <div className="adm-card" style={{padding: '1.5rem'}}>
                                        <h3 style={{margin:'0 0 1rem', fontSize:'1rem', display:'flex', alignItems:'center', gap:'0.5rem'}}><Package size={18} color="#1e40af"/> Vendor Information</h3>
                                        <div style={{display: 'flex', gap: '1rem'}}>
                                            <div className="adm-field" style={{flex: 1}}>
                                                <select value={invoiceForm.vendorId} onChange={e=>setInvoiceForm({...invoiceForm, vendorId: +e.target.value})} style={{padding: '0.75rem'}}>
                                                    <option value={0}>Vendor Name</option>{vendors.map(v => <option key={v.vendorId} value={v.vendorId}>{v.name}</option>)}
                                                </select>
                                            </div>
                                            <div className="adm-field" style={{flex: 1}}>
                                                <input type="text" placeholder="Vendor Ref / Invoice #" style={{padding: '0.75rem'}} />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="adm-card" style={{padding: '1.5rem'}}>
                                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem'}}>
                                            <h3 style={{margin:0, fontSize:'1rem', display:'flex', alignItems:'center', gap:'0.5rem'}}><FileText size={18} color="#1e40af"/> Line Items</h3>
                                            <button type="button" className="adm-card-link" style={{background:'transparent', border:'none', fontSize:'0.8rem'}} onClick={() => setInvoiceForm({...invoiceForm, items: [...invoiceForm.items, {partId:0, quantity:1, unitCost:0}]})}>+ Add Row</button>
                                        </div>
                                        <div className="adm-search-wrap" style={{width: '100%', maxWidth: 'none', marginBottom: '1rem'}}>
                                            <input type="text" className="adm-search" placeholder="Scan barcode or search part name/SKU..." style={{padding: '0.75rem 0.75rem 0.75rem 1rem'}} />
                                        </div>
                                        <div style={{display: 'grid', gridTemplateColumns: '2fr 0.7fr 1fr 0.8fr 40px', gap: '0.75rem', paddingBottom: '0.75rem', borderBottom: '2px solid #e2e8f0', fontSize: '0.72rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em'}}>
                                            <span>Part Details</span>
                                            <span>Qty</span>
                                            <span>Unit Price</span>
                                            <span>Total</span>
                                            <span></span>
                                        </div>
                                        <div className="adm-invoice-items">
                                            {invoiceForm.items.map((item, idx) => {
                                                const rowTotal = item.quantity * item.unitCost;
                                                return (
                                                    <div key={idx} className="adm-invoice-row">
                                                        <select value={item.partId} onChange={e => { const items = [...invoiceForm.items]; items[idx].partId = +e.target.value; setInvoiceForm({...invoiceForm, items}); }}>
                                                            <option value={0}>Select Part</option>
                                                            {parts.map(p => <option key={p.partId} value={p.partId}>{p.name}</option>)}
                                                        </select>
                                                        <input type="number" min="1" value={item.quantity} onChange={e => { const items = [...invoiceForm.items]; items[idx].quantity = +e.target.value; setInvoiceForm({...invoiceForm, items}); }}/>
                                                        <div style={{display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 600, color: '#475569'}}>$ <input type="number" min="0" step="0.01" value={item.unitCost} onChange={e => { const items = [...invoiceForm.items]; items[idx].unitCost = +e.target.value; setInvoiceForm({...invoiceForm, items}); }}/></div>
                                                        <div className="adm-invoice-total-cell">${rowTotal.toFixed(2)}</div>
                                                        <button type="button" className="adm-action-btn delete" style={{padding: '0.4rem', justifyContent: 'center'}} onClick={() => { const items = invoiceForm.items.filter((_, i) => i !== idx); setInvoiceForm({...invoiceForm, items}); }}><Trash2 size={15}/></button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                                <div className="adm-summary-box">
                                    <h3>Purchase Summary</h3>
                                    <div className="adm-summary-row">
                                        <span>Subtotal ({invoiceForm.items.reduce((acc, i) => acc + i.quantity, 0)} items)</span>
                                        <span>${invoiceForm.items.reduce((acc, i) => acc + (i.quantity * i.unitCost), 0).toFixed(2)}</span>
                                    </div>
                                    <div className="adm-summary-row"><span>Shipping & Handling</span><span>$0.00</span></div>
                                    <div className="adm-summary-row"><span>Tax (0%)</span><span>$0.00</span></div>
                                    <div className="adm-summary-row total">
                                        <span>Total Amount</span>
                                        <span>${invoiceForm.items.reduce((acc, i) => acc + (i.quantity * i.unitCost), 0).toFixed(2)}</span>
                                    </div>
                                    <button className="adm-btn-confirm" onClick={handleCreateInvoice}><Check size={18}/> Generate & Confirm Invoice</button>
                                    <button className="adm-btn-draft" onClick={() => setShowAddInvoice(false)}>Cancel / Save as Draft</button>
                                    <p className="adm-summary-note">Inventory will be updated automatically upon confirmation.</p>
                                </div>
                            </div>
                        </>
                    )}
                </>
            )}

            {activeTab === 'staff' && (
                <>
                    <div className="adm-page-header">
                        <div>
                            <h1>Staff Management</h1>
                            <p>Manage employee access, roles, and organizational structure.</p>
                        </div>
                        <button className="adm-btn-primary" onClick={() => setShowAddStaff(!showAddStaff)}><Plus size={16} /> New Staff</button>
                    </div>

                    <div className="adm-stats-strip">
                        <div className="adm-stat-card">
                            <div className="adm-stat-icon" style={{background: '#eff6ff', color: '#1e40af'}}><Users size={20}/></div>
                            <div className="adm-stat-body"><p className="adm-stat-label">Total Staff</p><h3 className="adm-stat-value">{staffList.length}</h3></div>
                        </div>
                        <div className="adm-stat-card">
                            <div className="adm-stat-icon" style={{background: '#f0fdf4', color: '#16a34a'}}><Check size={20}/></div>
                            <div className="adm-stat-body"><p className="adm-stat-label">Active Now</p><h3 className="adm-stat-value">{staffList.filter(s => s.isActive).length}</h3></div>
                        </div>
                        <div className="adm-stat-card">
                            <div className="adm-stat-icon" style={{background: '#fffbeb', color: '#d97706'}}><Activity size={20}/></div>
                            <div className="adm-stat-body"><p className="adm-stat-label">Open Roles</p><h3 className="adm-stat-value">2</h3></div>
                        </div>
                    </div>

                    {showAddStaff && (
                        <div className="adm-form-panel" style={{marginBottom: '1.25rem'}}>
                            <h3>Add New Staff</h3>
                            <form onSubmit={(e) => { handleCreateStaff(e); setShowAddStaff(false); }} style={{display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end'}}>
                                <div className="adm-field" style={{flex: 1, minWidth: '150px'}}><label>Name</label><input value={staffForm.name} onChange={e=>setStaffForm({...staffForm, name: e.target.value})} required/></div>
                                <div className="adm-field" style={{flex: 1, minWidth: '150px'}}><label>Email</label><input type="email" value={staffForm.email} onChange={e=>setStaffForm({...staffForm, email: e.target.value})} required/></div>
                                <div className="adm-field" style={{flex: 1, minWidth: '150px'}}><label>Password</label><input type="password" value={staffForm.password} onChange={e=>setStaffForm({...staffForm, password: e.target.value})} required/></div>
                                <button type="submit" className="adm-btn-primary" style={{marginBottom: '0.1rem'}}>Save Staff</button>
                                <button type="button" className="adm-btn-secondary" style={{marginBottom: '0.1rem'}} onClick={() => setShowAddStaff(false)}>Cancel</button>
                            </form>
                        </div>
                    )}

                    <div className="adm-card">
                        <div className="adm-toolbar">
                            <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
                                <button className="adm-btn-secondary"><Filter size={16} /> Filter</button>
                                <span style={{fontSize: '0.85rem', color: '#64748b'}}>Showing {staffList.length} of {staffList.length} staff</span>
                            </div>
                            <div className="adm-search-wrap">
                                <Search size={16} className="adm-search-icon" />
                                <input type="text" className="adm-search" placeholder="Search staff, roles..." />
                            </div>
                        </div>
                        <div className="adm-table-wrap">
                            <table className="adm-table">
                                <thead><tr><th style={{width: '40px'}}><input type="checkbox"/></th><th>Name</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
                                <tbody>
                                    {staffList.map((s, i) => {
                                        const initials = s.name.substring(0, 2).toUpperCase();
                                        const avatarColors = ['adm-avatar', 'adm-avatar green', 'adm-avatar amber', 'adm-avatar gray'];
                                        const avatarClass = avatarColors[i % avatarColors.length];
                                        return (
                                        <tr key={s.id}>
                                            <td><input type="checkbox"/></td>
                                            <td>
                                                <div style={{display: 'flex', alignItems: 'center', gap: '0.8rem'}}>
                                                    <div className={avatarClass}>{initials}</div>
                                                    <div>
                                                        {editingStaffId === s.id ? <input className="adm-inline-input" value={staffEditForm.name} onChange={e=>setStaffEditForm({...staffEditForm, name: e.target.value})}/> : <div className="part-name">{s.name}</div>}
                                                        <div className="sub-text">{s.email}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td><span className="adm-badge badge-category">{s.role || 'Staff'}</span></td>
                                            <td>{editingStaffId === s.id ? <select className="adm-inline-input" value={staffEditForm.isActive?'true':'false'} onChange={e=>setStaffEditForm({...staffEditForm, isActive: e.target.value === 'true'})}><option value="true">Active</option><option value="false">Inactive</option></select> : <span className={`adm-badge ${s.isActive ? 'badge-active' : 'badge-inactive'}`}>{s.isActive ? 'Active' : 'Inactive'}</span>}</td>
                                            <td>
                                                <div className="action-group">
                                                    {editingStaffId === s.id ? (
                                                        <><button className="adm-action-btn save" onClick={() => saveStaffEdit(s.id)}><Check size={15}/> Save</button>
                                                        <button className="adm-action-btn cancel" onClick={() => setEditingStaffId(null)}>✕ Cancel</button></>
                                                    ) : (
                                                        <><button className="adm-action-btn edit" onClick={() => {setEditingStaffId(s.id); setStaffEditForm(s);}}><Pencil size={15}/> Edit</button>
                                                        <button className="adm-action-btn delete" onClick={async () => { if(window.confirm('Delete this staff member?')) { try { const res = await axios.delete(`${api}/api/staff/${s.id}`); setMsg(res.data.message || 'Staff deleted.'); loadAll(); } catch(err: any) { setMsg(err.response?.data || 'Failed to delete staff.'); } } }}><Trash2 size={15}/> Delete</button></>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )})}
                                    {staffList.length === 0 && <tr><td colSpan={5} style={{textAlign: 'center', padding: '2rem'}}>No staff members found.</td></tr>}
                                </tbody>
                            </table>
                            <div style={{padding: '1rem 1.25rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#64748b'}}>
                                <span>Page 1 of 1</span>
                                <div style={{display: 'flex', gap: '0.5rem'}}>
                                    <button className="adm-btn-secondary" style={{padding: '0.4rem 0.8rem'}}>Previous</button>
                                    <button className="adm-btn-secondary" style={{padding: '0.4rem 0.8rem'}}>Next</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'reports' && (
                <>
                    <div className="adm-page-header">
                        <div>
                            <h1>Financial Reports</h1>
                            <p>Analyze revenue, cost of goods sold, and profit margins.</p>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <select 
                                className="adm-select" 
                                value={reportPeriod} 
                                onChange={(e) => setReportPeriod(e.target.value as any)}
                            >
                                <option value="daily">Daily</option>
                                <option value="monthly">Monthly</option>
                                <option value="yearly">Yearly</option>
                            </select>
                            <button className="adm-btn-secondary"><Download size={16} /> Export CSV</button>
                        </div>
                    </div>

                    <div className="adm-card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
                        <h3 style={{ marginBottom: '1rem' }}>Revenue vs COGS ({reportPeriod})</h3>
                        <div style={{ height: 400, width: '100%' }}>
                            <ResponsiveContainer>
                                <BarChart data={reportData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                    <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                                    <YAxis tickFormatter={(val) => `$${val}`} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                                    <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                    <Legend wrapperStyle={{ paddingTop: '20px' }} />
                                    <Bar dataKey="revenue" name="Revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="cogs" name="COGS" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="adm-card">
                        <div className="adm-card-header">
                            <h3 className="adm-card-title">Detailed Financial Data</h3>
                        </div>
                        <div className="adm-table-wrap">
                            <table className="adm-table">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th style={{textAlign: 'right'}}>Revenue</th>
                                        <th style={{textAlign: 'right'}}>COGS</th>
                                        <th style={{textAlign: 'right'}}>Profit</th>
                                        <th style={{textAlign: 'right'}}>Margin</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reportData.map((row, i) => (
                                        <tr key={i}>
                                            <td><strong>{row.date}</strong></td>
                                            <td style={{textAlign: 'right', color: '#16a34a'}}>${row.revenue.toFixed(2)}</td>
                                            <td style={{textAlign: 'right', color: '#64748b'}}>${row.cogs.toFixed(2)}</td>
                                            <td style={{textAlign: 'right', fontWeight: 600, color: row.profit >= 0 ? '#1e40af' : '#dc2626'}}>${row.profit.toFixed(2)}</td>
                                            <td style={{textAlign: 'right'}}>
                                                {row.revenue > 0 ? ((row.profit / row.revenue) * 100).toFixed(1) : '0.0'}%
                                            </td>
                                        </tr>
                                    ))}
                                    {reportData.length === 0 && <tr><td colSpan={5} style={{textAlign: 'center', padding: '2rem'}}>No data available for this period.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'part-requests' && (
                <div className="adm-card">
                    <div className="adm-card-header">
                        <h3 className="adm-card-title">Customer Part Requests</h3>
                    </div>
                    <div className="adm-table-wrap">
                        <table className="adm-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Customer</th>
                                    <th>Part Name</th>
                                    <th>Vehicle Info</th>
                                    <th>Urgency</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {partRequests.map(pr => (
                                    <tr key={pr.id}>
                                        <td>#{pr.id}</td>
                                        <td>
                                            <div style={{ fontWeight: 500 }}>{pr.customerName}</div>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{pr.customerEmail}</div>
                                        </td>
                                        <td>
                                            <div style={{ fontWeight: 500 }}>{pr.partName}</div>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b' }}>{pr.description}</div>
                                        </td>
                                        <td>{pr.vehicleInfo || '—'}</td>
                                        <td>
                                            <span style={{ 
                                                display: 'inline-flex', padding: '0.2rem 0.5rem', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 600,
                                                background: pr.urgency === 'Urgent' ? '#fee2e2' : '#f1f5f9',
                                                color: pr.urgency === 'Urgent' ? '#b91c1c' : '#475569'
                                            }}>
                                                {pr.urgency}
                                            </span>
                                        </td>
                                        <td>
                                            <span style={{ 
                                                display: 'inline-flex', padding: '0.2rem 0.5rem', borderRadius: '99px', fontSize: '0.75rem', fontWeight: 600,
                                                background: pr.status === 'Sourced' ? '#dcfce7' : pr.status === 'Unavailable' ? '#fee2e2' : '#fef3c7',
                                                color: pr.status === 'Sourced' ? '#15803d' : pr.status === 'Unavailable' ? '#b91c1c' : '#b45309'
                                            }}>
                                                {pr.status}
                                            </span>
                                        </td>
                                        <td>{new Date(pr.createdAt).toLocaleDateString()}</td>
                                        <td>
                                            <select 
                                                value={pr.status} 
                                                onChange={e => updatePartRequestStatus(pr.id, e.target.value)}
                                                style={{ padding: '0.25rem', borderRadius: '4px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                                            >
                                                <option value="Pending">Pending</option>
                                                <option value="Sourced">Sourced</option>
                                                <option value="Unavailable">Unavailable</option>
                                            </select>
                                        </td>
                                    </tr>
                                ))}
                                {partRequests.length === 0 && (
                                    <tr>
                                        <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#64748b' }}>No part requests found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;
