import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import './StaffDashboard.css';

type Customer = {
    customerProfileId: number;
    userId: number;
    name: string;
    email: string;
    loyaltyPoints: number;
    creditBalance: number;
};

type SalePart = {
    partId: number;
    name: string;
    quantityInStock: number;
    sellingPrice: number;
};

type SalesInvoiceItem = {
    partId: number;
    partName: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
};

type SalesInvoice = {
    salesInvoiceId: number;
    customerName: string;
    staffName: string;
    invoiceDate: string;
    totalAmount: number;
    discountApplied: number;
    finalAmount: number;
    paymentStatus: string;
    items: SalesInvoiceItem[];
};

const StaffDashboard: React.FC = () => {
    const { user } = useContext(AuthContext);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [parts, setParts] = useState<SalePart[]>([]);
    const [invoices, setInvoices] = useState<SalesInvoice[]>([]);
    const [msg, setMsg] = useState('');
    const [emailingId, setEmailingId] = useState<number | null>(null);
    const [isSendingReminders, setIsSendingReminders] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [selectedCustomerHistory, setSelectedCustomerHistory] = useState<any | null>(null);
    const [showRegisterForm, setShowRegisterForm] = useState(false);
    const [registerForm, setRegisterForm] = useState({
        name: '', email: '', password: '', phoneNumber: '', address: '',
        vehicleMake: '', vehicleModel: '', vehicleYear: '', vehicleVin: '',
        vehicleLicensePlate: '', vehicleMileage: ''
    });
    const [vehiclePhoto, setVehiclePhoto] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string>('');
    const [registerMsg, setRegisterMsg] = useState('');

    const location = useLocation();
    const [activeTab, setActiveTab] = useState<'sales'|'customers'|'reports'|'appointments'|'part-requests'>('sales');

    const [topSpenders, setTopSpenders] = useState<any[]>([]);
    const [frequentCustomers, setFrequentCustomers] = useState<any[]>([]);
    const [overdueAccounts, setOverdueAccounts] = useState<any[]>([]);
    const [appointments, setAppointments] = useState<any[]>([]);
    const [partRequests, setPartRequests] = useState<any[]>([]);

    const [saleForm, setSaleForm] = useState({
        customerProfileId: 0,
        paymentStatus: 'Paid',
        items: [{ partId: 0, quantity: 1, unitPrice: 0 }]
    });

    const api = 'http://localhost:5198';

    const getAuthHeaders = () => {
        const token = localStorage.getItem('token');
        return token ? { Authorization: `Bearer ${token}` } : {};
    };

    useEffect(() => {
        loadSalesData();
    }, []);

    useEffect(() => {
        if (msg) {
            const timer = setTimeout(() => setMsg(''), 10000);
            return () => clearTimeout(timer);
        }
    }, [msg]);

    useEffect(() => {
        const section = new URLSearchParams(location.search).get('section');
        setActiveTab((section as any) || 'sales');
        if (section === 'customers') {
            setSearchResults(customers); // default show all
        }
    }, [location.search, customers]);

    const handleSearch = async () => {
        try {
            const res = await axios.get(`${api}/api/customers/search?q=${searchQuery}`, { headers: getAuthHeaders() });
            setSearchResults(res.data);
        } catch (error) {
            setMsg('Search failed.');
        }
    };

    const loadHistory = async (id: number) => {
        try {
            const res = await axios.get(`${api}/api/customers/${id}/history`, { headers: getAuthHeaders() });
            setSelectedCustomerHistory(res.data);
        } catch (error) {
            setMsg('Failed to load customer history.');
        }
    };

    const handleRegisterCustomer = async (e: React.FormEvent) => {
        e.preventDefault();
        setRegisterMsg('');
        try {
            const formData = new FormData();
            formData.append('Name', registerForm.name);
            formData.append('Email', registerForm.email);
            formData.append('Password', registerForm.password);
            formData.append('PhoneNumber', registerForm.phoneNumber);
            formData.append('Address', registerForm.address);

            if (registerForm.vehicleMake) formData.append('VehicleMake', registerForm.vehicleMake);
            if (registerForm.vehicleModel) formData.append('VehicleModel', registerForm.vehicleModel);
            if (registerForm.vehicleYear) formData.append('VehicleYear', registerForm.vehicleYear);
            if (registerForm.vehicleVin) formData.append('VehicleVin', registerForm.vehicleVin);
            if (registerForm.vehicleLicensePlate) formData.append('VehicleLicensePlate', registerForm.vehicleLicensePlate);
            if (registerForm.vehicleMileage) formData.append('VehicleMileage', registerForm.vehicleMileage);

            if (vehiclePhoto) {
                formData.append('VehiclePhoto', vehiclePhoto);
            }

            // Note: Currently uses the auth register endpoint to create the user, as that's where we added support
            await axios.post(`${api}/api/auth/register`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setRegisterMsg('✅ Customer registered successfully!');
            setRegisterForm({ name: '', email: '', password: '', phoneNumber: '', address: '',
                vehicleMake: '', vehicleModel: '', vehicleYear: '', vehicleVin: '',
                vehicleLicensePlate: '', vehicleMileage: '' });
            setVehiclePhoto(null);
            setPhotoPreview('');
            loadSalesData(); // refresh customer list
            setTimeout(() => setShowRegisterForm(false), 1500);
        } catch (err: any) {
            setRegisterMsg('❌ ' + (err.response?.data || 'Registration failed.'));
        }
    };

    useEffect(() => {
        if (activeTab === 'reports') {
            loadReports();
        }
    }, [activeTab]);

    const loadReports = async () => {
        try {
            const headers = getAuthHeaders();
            const [spendersRes, frequentRes, overdueRes] = await Promise.all([
                axios.get(`${api}/api/reports/staff/top-spenders`, { headers }),
                axios.get(`${api}/api/reports/staff/frequent-customers`, { headers }),
                axios.get(`${api}/api/reports/staff/overdue-accounts`, { headers })
            ]);
            setTopSpenders(spendersRes.data);
            setFrequentCustomers(frequentRes.data);
            setOverdueAccounts(overdueRes.data);
        } catch (error) {
            setMsg('Failed to load reports.');
        }
    };

    useEffect(() => {
        if (customers.length > 0 && saleForm.customerProfileId === 0) {
            setSaleForm(prev => ({ ...prev, customerProfileId: customers[0].customerProfileId }));
        }
    }, [customers, saleForm.customerProfileId]);

    const loadSalesData = async () => {
        const headers = getAuthHeaders();

        // Fetch each independently so one failure doesn't block the rest
        try {
            const res = await axios.get(`${api}/api/customers`, { headers });
            setCustomers(res.data);
        } catch (e) { console.warn('Failed to load customers', e); }

        try {
            const res = await axios.get(`${api}/api/parts`, { headers });
            setParts(res.data);
        } catch (e) { console.warn('Failed to load parts', e); }

        try {
            const res = await axios.get(`${api}/api/salesinvoices`, { headers });
            setInvoices(res.data);
        } catch (e) { console.warn('Failed to load invoices', e); }

        try {
            const res = await axios.get(`${api}/api/customers/appointments`, { headers });
            setAppointments(res.data);
        } catch (e) { console.warn('Failed to load appointments', e); }

        try {
            const res = await axios.get(`${api}/api/customers/part-requests/all`, { headers });
            setPartRequests(res.data);
        } catch (e) { console.warn('Failed to load part requests', e); }
    };

    const updateAppointmentStatus = async (appointmentId: number, status: string) => {
        try {
            await axios.put(`${api}/api/customers/appointments/${appointmentId}/status`, { status }, { headers: getAuthHeaders() });
            setMsg(`Appointment ${status === 'Confirmed' ? 'accepted' : 'rejected'} successfully.`);
            // Refresh appointments
            try {
                const res = await axios.get(`${api}/api/customers/appointments`, { headers: getAuthHeaders() });
                setAppointments(res.data);
            } catch (e) { console.warn('Failed to reload appointments', e); }
        } catch (error) {
            setMsg('Failed to update appointment status.');
        }
    };

    const addItem = () => {
        setSaleForm(prev => ({
            ...prev,
            items: [...prev.items, { partId: parts[0]?.partId || 0, quantity: 1, unitPrice: parts[0]?.sellingPrice || 0 }]
        }));
    };

    const removeItem = (index: number) => {
        setSaleForm(prev => {
            if (prev.items.length <= 1) {
                return prev;
            }

            return {
                ...prev,
                items: prev.items.filter((_, i) => i !== index)
            };
        });
    };

    const updateItem = (index: number, field: 'partId' | 'quantity' | 'unitPrice', value: number) => {
        setSaleForm(prev => {
            const items = [...prev.items];
            items[index] = { ...items[index], [field]: value };

            if (field === 'partId') {
                const part = parts.find(p => p.partId === value);
                if (part) {
                    items[index].unitPrice = part.sellingPrice;
                }
            }

            return { ...prev, items };
        });
    };

    const subTotal = useMemo(() => saleForm.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0), [saleForm.items]);
    const discount = subTotal > 5000 ? subTotal * 0.1 : 0;
    const total = subTotal - discount;

    const createSalesInvoice = async (e: React.FormEvent) => {
        e.preventDefault();
        setMsg('');

        if (!saleForm.customerProfileId) {
            setMsg('Please select a customer.');
            return;
        }

        const hasInvalidItem = saleForm.items.some(item => !item.partId || item.quantity <= 0);
        if (hasInvalidItem) {
            setMsg('Each sales item must have a valid part and quantity.');
            return;
        }

        try {
            await axios.post(`${api}/api/salesinvoices`, {
                customerProfileId: saleForm.customerProfileId,
                customerId: saleForm.customerProfileId,
                staffId: user?.id || 1,
                paymentStatus: saleForm.paymentStatus,
                isPaid: saleForm.paymentStatus === 'Paid',
                items: saleForm.items.map(i => ({ partId: i.partId, quantity: i.quantity, unitPrice: i.unitPrice }))
            }, { headers: getAuthHeaders() });

            setSaleForm({
                customerProfileId: customers[0]?.customerProfileId || 0,
                paymentStatus: 'Paid',
                items: [{ partId: parts[0]?.partId || 0, quantity: 1, unitPrice: parts[0]?.sellingPrice || 0 }]
            });
            setMsg('Sales invoice created and stock updated.');
            loadSalesData();
        } catch (error: any) {
            setMsg(error.response?.data || 'Failed to create sales invoice.');
        }
    };

    return (
        <div className="staff-sales-page">
            <header className="staff-header">
                <div>
                    <p className="staff-eyebrow">Staff Workspace</p>
                    <h1>Sales & Invoices</h1>
                    <p className="staff-muted">Create customer sales invoices and track recent transactions.</p>
                </div>
                <div className="staff-kpis">
                    <article><span>Invoices</span><strong>{invoices.length}</strong></article>
                    <article><span>Customers</span><strong>{customers.length}</strong></article>
                    <article><span>Appointments</span><strong>{appointments.length}</strong></article>
                </div>
            </header>

            <nav className="staff-nav">
                <button className={activeTab === 'sales' ? 'active' : ''} onClick={() => setActiveTab('sales')}>Sales</button>
                <button className={activeTab === 'customers' ? 'active' : ''} onClick={() => setActiveTab('customers')}>Customers</button>
                <button className={activeTab === 'appointments' ? 'active' : ''} onClick={() => setActiveTab('appointments')}>Appointments</button>
                <button className={activeTab === 'part-requests' ? 'active' : ''} onClick={() => setActiveTab('part-requests')}>Part Requests</button>
                <button className={activeTab === 'reports' ? 'active' : ''} onClick={() => setActiveTab('reports')}>Reports</button>
            </nav>

            {msg && (() => { const m = typeof msg === 'string' ? msg : JSON.stringify(msg); const isOk = m.toLowerCase().includes('created') || m.toLowerCase().includes('updated') || m.toLowerCase().includes('accepted') || m.toLowerCase().includes('rejected') || m.toLowerCase().includes('successfully') || m.toLowerCase().includes('sent') || m.toLowerCase().includes('stock') || m.toLowerCase().includes('emailed') || m.toLowerCase().includes('prepared'); return <div className={`staff-status ${isOk ? 'ok' : 'error'}`}>{m}</div>; })()}

            {activeTab === 'sales' && (
            <section className="staff-grid">
                <form className="sale-form-card" onSubmit={createSalesInvoice}>
                    <h3>Create Sales Invoice</h3>

                    <div className="field-group">
                        <label>Customer</label>
                        <select value={saleForm.customerProfileId} onChange={e => setSaleForm({ ...saleForm, customerProfileId: Number(e.target.value) })} required>
                            <option value={0}>Select Customer</option>
                            {customers.map(customer => (
                                <option key={customer.customerProfileId} value={customer.customerProfileId}>{customer.name} ({customer.email})</option>
                            ))}
                        </select>
                    </div>

                    <div className="field-group">
                        <label>Payment Status</label>
                        <select value={saleForm.paymentStatus} onChange={e => setSaleForm({ ...saleForm, paymentStatus: e.target.value })}>
                            <option value="Paid">Paid (Cash/Card)</option>
                            <option value="Credit">Credit (Add to Ledger)</option>
                        </select>
                    </div>

                    <div className="sale-items-heading">
                        <h4>Invoice Items</h4>
                        <p>Select parts, quantities and selling prices.</p>
                    </div>

                    <div className="sale-items-grid">
                        {saleForm.items.map((item, index) => (
                            <div className="sale-item-row" key={`sale-item-${index}`}>
                                <div className="sale-item-field part-field">
                                    <label>Part</label>
                                    <select value={item.partId} onChange={e => updateItem(index, 'partId', Number(e.target.value))} required>
                                        <option value={0}>Select Part</option>
                                        {parts.map(part => (
                                            <option key={part.partId} value={part.partId}>{part.name} (Stock: {part.quantityInStock})</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="sale-item-field">
                                    <label>Qty</label>
                                    <input type="number" min="1" value={item.quantity} onChange={e => updateItem(index, 'quantity', Number(e.target.value))} required />
                                </div>

                                <div className="sale-item-field">
                                    <label>Unit Price</label>
                                    <input type="number" min="0.01" step="0.01" value={item.unitPrice} onChange={e => updateItem(index, 'unitPrice', Number(e.target.value))} required />
                                </div>

                                <div className="sale-item-field action-field">
                                    {saleForm.items.length > 1 && (
                                        <button type="button" className="ghost-btn danger" onClick={() => removeItem(index)}>✕ Remove</button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    <button type="button" className="ghost-btn" onClick={addItem} style={{ marginTop: '0.5rem' }}>＋ Add Item</button>

                    <div className="totals-box">
                        <div><span>Subtotal</span><strong>${subTotal.toFixed(2)}</strong></div>
                        <div><span>Discount (10%)</span><strong>−${discount.toFixed(2)}</strong></div>
                        <div className="total-row"><span>Total</span><strong>${total.toFixed(2)}</strong></div>
                    </div>

                    <button className="primary-btn" type="submit">💾 Save Sales Invoice</button>
                </form>

                <div className="invoice-list-card">
                    <h3>Recent Sales Invoices</h3>
                    {invoices.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--muted)' }}>
                            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem', opacity: 0.4 }}>📋</div>
                            <p style={{ margin: 0, fontWeight: 600 }}>No invoices yet</p>
                            <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem' }}>Create your first sales invoice using the form.</p>
                        </div>
                    ) : (
                    <table className="staff-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Customer</th>
                                <th>Date</th>
                                <th>Subtotal</th>
                                <th>Discount</th>
                                <th>Final</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoices.map(invoice => (
                                <tr key={invoice.salesInvoiceId}>
                                    <td><strong>#{invoice.salesInvoiceId}</strong></td>
                                    <td>{invoice.customerName}</td>
                                    <td>{new Date(invoice.invoiceDate).toLocaleDateString()}</td>
                                    <td>${(invoice.totalAmount ?? 0).toFixed(2)}</td>
                                    <td>${(invoice.discountApplied ?? 0).toFixed(2)}</td>
                                    <td><strong>${(invoice.finalAmount ?? 0).toFixed(2)}</strong></td>
                                    <td>
                                        <span className={invoice.paymentStatus === 'Paid' ? 'pill paid' : 'pill unpaid'}>
                                            {invoice.paymentStatus}
                                        </span>
                                    </td>
                                    <td>
                                        <button 
                                            className="ghost-btn" 
                                            style={{ fontSize: '0.72rem', padding: '0.25rem 0.55rem' }} 
                                            disabled={emailingId === invoice.salesInvoiceId}
                                            onClick={async () => {
                                                setEmailingId(invoice.salesInvoiceId);
                                                try {
                                                    const res = await axios.post(`${api}/api/salesinvoices/${invoice.salesInvoiceId}/email`, {}, { headers: getAuthHeaders() });
                                                    setMsg(res.data.message);
                                                } catch { 
                                                    setMsg('Failed to email invoice.'); 
                                                } finally {
                                                    setEmailingId(null);
                                                }
                                            }}>
                                            {emailingId === invoice.salesInvoiceId ? (
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                    <svg className="spinner" viewBox="0 0 50 50" style={{ width: '12px', height: '12px', animation: 'spin 1s linear infinite' }}><circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="5" strokeDasharray="31.4 31.4" strokeLinecap="round"></circle></svg>
                                                    Sending...
                                                </span>
                                            ) : '📧 Email'}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    )}
                    <div className="invoice-actions-row">
                        <button 
                            className="ghost-btn" 
                            disabled={isSendingReminders}
                            onClick={async () => {
                                setIsSendingReminders(true);
                                try {
                                    const res = await axios.post(`${api}/api/salesinvoices/send-overdue-reminders`, {}, { headers: getAuthHeaders() });
                                    setMsg(res.data.message);
                                } catch { 
                                    setMsg('Failed to send overdue reminders.'); 
                                } finally {
                                    setIsSendingReminders(false);
                                }
                            }}>
                            {isSendingReminders ? (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                    <svg className="spinner" viewBox="0 0 50 50" style={{ width: '14px', height: '14px', animation: 'spin 1s linear infinite' }}><circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="5" strokeDasharray="31.4 31.4" strokeLinecap="round"></circle></svg>
                                    Sending Reminders...
                                </span>
                            ) : '⏰ Send Overdue Reminders'}
                        </button>
                    </div>
                </div>
            </section>
            )}

            {activeTab === 'customers' && (
            <section className="staff-grid" style={{ gridTemplateColumns: selectedCustomerHistory ? '1fr 1fr' : '1fr', gap: '2rem' }}>
                <div className="invoice-list-card">
                    {/* Toolbar */}
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', alignItems: 'center' }}>
                        <input
                            type="text"
                            placeholder="Search by Name, Phone, ID, or Vehicle Plate..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ flex: 1, padding: '0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        />
                        <button className="primary-btn" onClick={handleSearch}>Search</button>
                        <button
                            className={showRegisterForm ? 'ghost-btn' : 'primary-btn'}
                            onClick={() => { setShowRegisterForm(!showRegisterForm); setRegisterMsg(''); }}
                            style={{ whiteSpace: 'nowrap' }}
                        >
                            {showRegisterForm ? '✕ Cancel' : '+ Register Customer'}
                        </button>
                    </div>

                    {/* Register Customer Form */}
                    {showRegisterForm && (
                    <form onSubmit={handleRegisterCustomer} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.5rem', marginBottom: '1.5rem' }}>
                        <h4 style={{ margin: '0 0 1.25rem', color: '#0f172a', fontSize: '1rem' }}>📋 Register New Customer</h4>

                        <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.75rem' }}>Account Details</p>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                            <input required placeholder="Full Name" value={registerForm.name} onChange={e => setRegisterForm({...registerForm, name: e.target.value})} style={{ padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }} />
                            <input required type="email" placeholder="Email Address" value={registerForm.email} onChange={e => setRegisterForm({...registerForm, email: e.target.value})} style={{ padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }} />
                            <input required type="password" placeholder="Password" value={registerForm.password} onChange={e => setRegisterForm({...registerForm, password: e.target.value})} style={{ padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }} />
                            <input placeholder="Phone Number" value={registerForm.phoneNumber} onChange={e => setRegisterForm({...registerForm, phoneNumber: e.target.value})} style={{ padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }} />
                        </div>
                        <input placeholder="Address" value={registerForm.address} onChange={e => setRegisterForm({...registerForm, address: e.target.value})} style={{ width: '100%', boxSizing: 'border-box', padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem', marginBottom: '1.25rem' }} />

                        <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 0.75rem' }}>Vehicle Details (Optional)</p>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                            <input placeholder="Make (e.g. Toyota)" value={registerForm.vehicleMake} onChange={e => setRegisterForm({...registerForm, vehicleMake: e.target.value})} style={{ padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }} />
                            <input placeholder="Model (e.g. Camry)" value={registerForm.vehicleModel} onChange={e => setRegisterForm({...registerForm, vehicleModel: e.target.value})} style={{ padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }} />
                            <input type="number" placeholder="Year (e.g. 2021)" value={registerForm.vehicleYear} onChange={e => setRegisterForm({...registerForm, vehicleYear: e.target.value})} style={{ padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }} />
                            <input placeholder="VIN Number" value={registerForm.vehicleVin} onChange={e => setRegisterForm({...registerForm, vehicleVin: e.target.value})} style={{ padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }} />
                            <input placeholder="License Plate" value={registerForm.vehicleLicensePlate} onChange={e => setRegisterForm({...registerForm, vehicleLicensePlate: e.target.value})} style={{ padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }} />
                            <input type="number" placeholder="Mileage (km)" value={registerForm.vehicleMileage} onChange={e => setRegisterForm({...registerForm, vehicleMileage: e.target.value})} style={{ padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem' }} />
                        </div>
                        <input 
                            type="file" 
                            accept="image/*"
                            onChange={e => {
                                if (e.target.files && e.target.files.length > 0) {
                                    const file = e.target.files[0];
                                    setVehiclePhoto(file);
                                    setPhotoPreview(URL.createObjectURL(file));
                                }
                            }}
                            style={{ width: '100%', boxSizing: 'border-box', padding: '0.65rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.875rem', marginBottom: '0.75rem' }} 
                        />
                        {photoPreview && (
                            <div style={{ borderRadius: '8px', overflow: 'hidden', height: '120px', marginBottom: '1rem' }}>
                                <img src={photoPreview} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => (e.currentTarget.style.display = 'none')} />
                            </div>
                        )}

                        {registerMsg && <div style={{ padding: '0.6rem 1rem', borderRadius: '8px', background: registerMsg.startsWith('✅') ? '#dcfce7' : '#fee2e2', color: registerMsg.startsWith('✅') ? '#15803d' : '#b91c1c', fontSize: '0.85rem', marginBottom: '0.75rem' }}>{registerMsg}</div>}
                        <button type="submit" className="primary-btn" style={{ width: '100%' }}>✓ Register Customer</button>
                    </form>
                    )}

                    <table className="staff-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Phone</th>
                                <th>Vehicles</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {searchResults.map((cust, i) => (
                                <tr key={i}>
                                    <td>{cust.customerProfileId}</td>
                                    <td><strong>{cust.name}</strong><br/><span style={{fontSize: '0.8rem', color: '#64748b'}}>{cust.email}</span></td>
                                    <td>{cust.phoneNumber}</td>
                                    <td>{cust.vehiclesCount ?? 0}</td>
                                    <td>
                                        <button className="ghost-btn" onClick={() => loadHistory(cust.customerProfileId)}>View History</button>
                                    </td>
                                </tr>
                            ))}
                            {searchResults.length === 0 && <tr><td colSpan={5} style={{textAlign: 'center', padding: '1.5rem'}}>No customers found. Use search or register a new one.</td></tr>}
                        </tbody>
                    </table>
                </div>

                {selectedCustomerHistory && (
                <div className="invoice-list-card" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                        <div>
                            <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a' }}>{selectedCustomerHistory.profile.name}</h3>
                            <p style={{ margin: 0, color: '#64748b' }}>{selectedCustomerHistory.profile.email} • {selectedCustomerHistory.profile.phoneNumber}</p>
                        </div>
                        <button className="ghost-btn danger" style={{ border: 'none', padding: '0.2rem' }} onClick={() => setSelectedCustomerHistory(null)}>✕</button>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                        <div style={{ background: '#fff', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', flex: 1 }}>
                            <div style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Loyalty Points</div>
                            <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#16a34a' }}>{selectedCustomerHistory.profile.loyaltyPoints}</div>
                        </div>
                        <div style={{ background: '#fff', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', flex: 1 }}>
                            <div style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Credit Balance</div>
                            <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#dc2626' }}>${selectedCustomerHistory.profile.creditBalance.toFixed(2)}</div>
                        </div>
                    </div>

                    <h4 style={{ margin: '0 0 1rem', color: '#334155' }}>Registered Vehicles</h4>
                    {selectedCustomerHistory.vehicles.length > 0 ? (
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
                            {selectedCustomerHistory.vehicles.map((v: any) => (
                                <div key={v.vehicleId} style={{ background: '#fff', padding: '0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}>
                                    <strong>{v.year} {v.make} {v.model}</strong><br/>
                                    Plate: <span style={{ fontFamily: 'monospace' }}>{v.licensePlate}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '2rem' }}>No vehicles registered.</p>
                    )}

                    <h4 style={{ margin: '0 0 1rem', color: '#334155' }}>Purchase History</h4>
                    <table className="staff-table" style={{ fontSize: '0.85rem', marginBottom: '2rem' }}>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Items</th>
                                <th>Total</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {selectedCustomerHistory.purchaseHistory.map((inv: any) => (
                                <tr key={inv.salesInvoiceId}>
                                    <td>{new Date(inv.invoiceDate).toLocaleDateString()}</td>
                                    <td>{inv.itemsCount}</td>
                                    <td><strong>${inv.finalAmount.toFixed(2)}</strong></td>
                                    <td><span className={inv.paymentStatus === 'Paid' ? 'pill paid' : 'pill unpaid'} style={{ fontSize: '0.7rem' }}>{inv.paymentStatus}</span></td>
                                </tr>
                            ))}
                            {selectedCustomerHistory.purchaseHistory.length === 0 && <tr><td colSpan={4} style={{textAlign: 'center', padding: '1rem'}}>No purchases found.</td></tr>}
                        </tbody>
                    </table>

                    <h4 style={{ margin: '0 0 1rem', color: '#334155' }}>Appointment History</h4>
                    <table className="staff-table" style={{ fontSize: '0.85rem' }}>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Service</th>
                                <th>Vehicle</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {selectedCustomerHistory.appointments?.map((appt: any) => (
                                <tr key={appt.id}>
                                    <td>{new Date(appt.date).toLocaleString()}</td>
                                    <td>{appt.service}</td>
                                    <td>{appt.vehicle}</td>
                                    <td><span className="pill paid" style={{ fontSize: '0.7rem' }}>{appt.status}</span></td>
                                </tr>
                            ))}
                            {(!selectedCustomerHistory.appointments || selectedCustomerHistory.appointments.length === 0) && <tr><td colSpan={4} style={{textAlign: 'center', padding: '1rem'}}>No appointments found.</td></tr>}
                        </tbody>
                    </table>
                </div>

                )}
            </section>
            )}

            {activeTab === 'appointments' && (
            <section className="staff-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="invoice-list-card">
                    <h3>All Appointments</h3>
                    <table className="staff-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Customer Name</th>
                                <th>Email</th>
                                <th>Service</th>
                                <th>Vehicle</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {appointments.map(appt => (
                                <tr key={appt.id}>
                                    <td><strong>{new Date(appt.date).toLocaleString()}</strong></td>
                                    <td>{appt.customerName}</td>
                                    <td>{appt.customerEmail}</td>
                                    <td>{appt.service}</td>
                                    <td>{appt.vehicle}</td>
                                    <td>
                                        <span className={`pill ${appt.status === 'Confirmed' ? 'paid' : appt.status === 'Rejected' ? 'unpaid' : ''}`}
                                              style={appt.status === 'Pending' ? { background: '#fef3c7', color: '#92400e' } : {}}>
                                            {appt.status}
                                        </span>
                                    </td>
                                    <td>
                                        {appt.status === 'Pending' && (
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                <button className="ghost-btn" style={{ color: '#16a34a', borderColor: '#16a34a', fontSize: '0.8rem', padding: '0.3rem 0.7rem' }} onClick={() => updateAppointmentStatus(appt.id, 'Confirmed')}>✓ Accept</button>
                                                <button className="ghost-btn danger" style={{ fontSize: '0.8rem', padding: '0.3rem 0.7rem' }} onClick={() => updateAppointmentStatus(appt.id, 'Rejected')}>✕ Reject</button>
                                            </div>
                                        )}
                                        {appt.status !== 'Pending' && <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>—</span>}
                                    </td>
                                </tr>
                            ))}
                            {appointments.length === 0 && <tr><td colSpan={7} style={{textAlign: 'center', padding: '1.5rem'}}>No appointments scheduled yet.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>
            )}

            {activeTab === 'reports' && (
            <section className="staff-grid" style={{ gridTemplateColumns: '1fr', gap: '2rem' }}>
                <div className="invoice-list-card">
                    <h3>Overdue Credit Accounts</h3>
                    <table className="staff-table">
                        <thead>
                            <tr>
                                <th>Ledger ID</th>
                                <th>Customer Name</th>
                                <th>Email</th>
                                <th>Due Date</th>
                                <th>Amount Owed</th>
                            </tr>
                        </thead>
                        <tbody>
                            {overdueAccounts.map((acc, i) => (
                                <tr key={i}>
                                    <td>{acc.creditLedgerId}</td>
                                    <td><strong>{acc.customerName}</strong></td>
                                    <td>{acc.customerEmail}</td>
                                    <td><span style={{ color: '#dc2626', fontWeight: 600 }}>{new Date(acc.dueDate).toLocaleDateString()}</span></td>
                                    <td>${acc.amountOwed.toFixed(2)}</td>
                                </tr>
                            ))}
                            {overdueAccounts.length === 0 && <tr><td colSpan={5} style={{textAlign: 'center', padding: '1.5rem'}}>No overdue accounts found.</td></tr>}
                        </tbody>
                    </table>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                    <div className="invoice-list-card">
                        <h3>Top Spenders</h3>
                        <table className="staff-table">
                            <thead>
                                <tr>
                                    <th>Customer Name</th>
                                    <th>Total Spent</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topSpenders.map((cust, i) => (
                                    <tr key={i}>
                                        <td>{cust.name}</td>
                                        <td><strong>${cust.totalSpent.toFixed(2)}</strong></td>
                                    </tr>
                                ))}
                                {topSpenders.length === 0 && <tr><td colSpan={2} style={{textAlign: 'center', padding: '1.5rem'}}>No data available.</td></tr>}
                            </tbody>
                        </table>
                    </div>

                    <div className="invoice-list-card">
                        <h3>Frequent Customers</h3>
                        <table className="staff-table">
                            <thead>
                                <tr>
                                    <th>Customer Name</th>
                                    <th>Invoices Count</th>
                                </tr>
                            </thead>
                            <tbody>
                                {frequentCustomers.map((cust, i) => (
                                    <tr key={i}>
                                        <td>{cust.name}</td>
                                        <td><strong>{cust.invoiceCount}</strong></td>
                                    </tr>
                                ))}
                                {frequentCustomers.length === 0 && <tr><td colSpan={2} style={{textAlign: 'center', padding: '1.5rem'}}>No data available.</td></tr>}
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>
            )}

            {activeTab === 'part-requests' && (
            <section className="staff-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="invoice-list-card">
                    <h3>Customer Part Requests</h3>
                    <table className="staff-table">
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
                                    <td>{pr.id}</td>
                                    <td>{pr.customerName} <br/><span style={{ fontSize: '0.8em', color: '#64748b' }}>{pr.customerEmail}</span></td>
                                    <td><strong>{pr.partName}</strong><br/><span style={{ fontSize: '0.8em', color: '#64748b' }}>{pr.description}</span></td>
                                    <td>{pr.vehicleInfo || '—'}</td>
                                    <td>
                                        <span className={pr.urgency === 'Urgent' ? 'pill unpaid' : 'pill pending'}>
                                            {pr.urgency}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={pr.status === 'Sourced' ? 'pill paid' : pr.status === 'Unavailable' ? 'pill unpaid' : 'pill pending'}>
                                            {pr.status}
                                        </span>
                                    </td>
                                    <td>{new Date(pr.createdAt).toLocaleDateString()}</td>
                                    <td>
                                        <select 
                                            value={pr.status} 
                                            onChange={e => updatePartRequestStatus(pr.id, e.target.value)}
                                            style={{ padding: '0.25rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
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
                                    <td colSpan={8} style={{ textAlign: 'center', padding: '2rem' }}>No part requests found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
            )}

            <footer className="staff-footer-note">Logged in as {user?.email || 'staff'}.</footer>
        </div>
    );
};

export default StaffDashboard;