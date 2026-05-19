import React, { useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import './CustomerDashboard.css';

const api = 'http://localhost:5198';

const CustomerDashboard: React.FC = () => {
    const { user } = useContext(AuthContext);
    const [profile, setProfile] = useState<any>(null);
    const [vehicles, setVehicles] = useState<any[]>([]);
    const [invoices, setInvoices] = useState<any[]>([]);
    const [appointments, setAppointments] = useState<any[]>([]);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [partRequests, setPartRequests] = useState<any[]>([]);
    const [reviews, setReviews] = useState<any[]>([]);
    const [partReqForm, setPartReqForm] = useState({ partName: '', description: '', vehicleInfo: '', urgency: 'Normal' });
    const [reviewForm, setReviewForm] = useState({ rating: 5, serviceType: 'General Maintenance', comment: '' });
    const [customerMsg, setCustomerMsg] = useState('');
    const [isBookingDetailsOpen, setIsBookingDetailsOpen] = useState(false);
    const [bookingDate, setBookingDate] = useState('');
    const [bookingService, setBookingService] = useState('General Maintenance');
    const [selectedVehicleIdx, setSelectedVehicleIdx] = useState(0);
    const [loading, setLoading] = useState(true);
    const location = useLocation();
    const navigate = useNavigate();
    const section = new URLSearchParams(location.search).get('section') || 'profile';

    useEffect(() => {
        if (!user?.email) return;

        const load = async () => {
            try {
                // Step 1: Search for the customer profile by email
                const searchRes = await axios.get(`${api}/api/customers/search?q=${encodeURIComponent(user.email)}`);
                const found = searchRes.data?.[0];
                if (!found) { setLoading(false); return; }

                // Step 2: Load full history using profile ID
                const historyRes = await axios.get(`${api}/api/customers/${found.customerProfileId}/history`);
                setProfile(historyRes.data.profile);
                setVehicles(historyRes.data.vehicles || []);
                setInvoices(historyRes.data.purchaseHistory || []);
                
                if (historyRes.data.appointments) {
                    setAppointments(historyRes.data.appointments);
                } else {
                    const storedAppts = localStorage.getItem(`appointments_${user.email}`);
                    if (storedAppts) {
                        try {
                            setAppointments(JSON.parse(storedAppts));
                        } catch (e) {
                            console.error('Failed to parse stored appointments', e);
                        }
                    }
                }

                // Load notifications
                try {
                    const notifRes = await axios.get(`${api}/api/customers/${found.customerProfileId}/notifications`);
                    setNotifications(notifRes.data);
                } catch (e) { console.warn('Failed to load notifications', e); }

                // Load part requests
                try {
                    const prRes = await axios.get(`${api}/api/customers/${found.customerProfileId}/part-requests`);
                    setPartRequests(prRes.data);
                } catch (e) { console.warn('Failed to load part requests', e); }

                // Load reviews
                try {
                    const revRes = await axios.get(`${api}/api/customers/${found.customerProfileId}/reviews`);
                    setReviews(revRes.data);
                } catch (e) { console.warn('Failed to load reviews', e); }
            } catch {
                // silently fail — no profile yet
                const storedAppts = localStorage.getItem(`appointments_${user.email}`);
                if (storedAppts) {
                    try {
                        setAppointments(JSON.parse(storedAppts));
                    } catch (e) {}
                }
            } finally {
                setLoading(false);
            }
        };

        load();
    }, [user]);

    const vehicle = vehicles[selectedVehicleIdx];

    // AI health mock data (based on mileage)
    const mileage = vehicle?.mileage || 0;
    const oilLife = Math.max(5, Math.min(95, 100 - (mileage % 5000) / 50));
    const tireHealth = Math.max(10, Math.min(95, 100 - (mileage % 20000) / 200));
    const brakeLife = Math.max(5, Math.min(95, 100 - (mileage % 30000) / 300));

    const handleBooking = async () => {
        if (!bookingDate) {
            alert('Please select a date.');
            return;
        }
        const newAppt = {
            id: Date.now(),
            date: bookingDate,
            service: bookingService,
            vehicle: vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : 'No vehicle selected',
        };

        try {
            if (profile?.customerProfileId) {
                await axios.post(`${api}/api/customers/${profile.customerProfileId}/appointments`, newAppt);
            }
        } catch (err) {
            console.log('Backend sync failed, falling back to local storage', err);
        }

        const updatedAppts = [...appointments, newAppt];
        setAppointments(updatedAppts);
        if (user?.email) {
            localStorage.setItem(`appointments_${user.email}`, JSON.stringify(updatedAppts));
        }

        setIsBookingDetailsOpen(false);
        setBookingDate('');
        alert('Service scheduled successfully!');
    };

    if (loading) {
        return (
            <div className="cd-loading">
                <div className="cd-spinner" />
                <p>Loading your dashboard...</p>
            </div>
        );
    }

    return (
        <div className="cd-page">
            {/* Header */}
            <div className="cd-header">
                <div>
                    <h1 className="cd-title">Customer Vehicle Health</h1>
                    <p className="cd-subtitle">
                        {vehicle
                            ? `Real-time telemetry and predictive maintenance for VIN: ${vehicle.vin || 'N/A'}`
                            : `Welcome back, ${profile?.name || user?.email}. No vehicles registered yet.`}
                    </p>
                </div>
                <div className="cd-header-actions">
                    <div style={{ position: 'relative' }}>
                        <button className="cd-btn-ghost" onClick={() => {
                            setShowNotifications(!showNotifications);
                            if (profile?.customerProfileId && !showNotifications) {
                                axios.put(`${api}/api/customers/${profile.customerProfileId}/notifications/read`).catch(() => {});
                            }
                        }}>
                            🔔 {notifications.filter(n => !n.isRead).length > 0 && (
                                <span style={{ background: '#ef4444', color: '#fff', borderRadius: '50%', padding: '0.1rem 0.45rem', fontSize: '0.7rem', position: 'absolute', top: '-4px', right: '-4px' }}>{notifications.filter(n => !n.isRead).length}</span>
                            )}
                        </button>
                        {showNotifications && (
                            <div style={{ position: 'absolute', right: 0, top: '2.5rem', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', width: '320px', maxHeight: '350px', overflowY: 'auto', zIndex: 1000 }}>
                                <div style={{ padding: '0.8rem 1rem', borderBottom: '1px solid #e2e8f0', fontWeight: 700, fontSize: '0.9rem' }}>Notifications</div>
                                {notifications.length > 0 ? notifications.map(n => (
                                    <div key={n.id} style={{ padding: '0.7rem 1rem', borderBottom: '1px solid #f1f5f9', background: n.isRead ? '#fff' : '#f0f9ff', fontSize: '0.85rem' }}>
                                        <div>{n.message}</div>
                                        <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.3rem' }}>{new Date(n.createdAt).toLocaleString()}</div>
                                    </div>
                                )) : (
                                    <div style={{ padding: '1.5rem', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>No notifications yet.</div>
                                )}
                            </div>
                        )}
                    </div>
                    <button className="cd-btn-ghost">📄 Full Report</button>
                    <button className="cd-btn-primary" onClick={() => navigate('?section=appointments')}>📅 Schedule Service</button>
                </div>
            </div>

            {/* Vehicle switcher pills if multiple vehicles */}
            {vehicles.length > 1 && (
                <div className="cd-vehicle-pills">
                    {vehicles.map((v, i) => (
                        <button
                            key={v.vehicleId}
                            className={`cd-pill ${i === selectedVehicleIdx ? 'active' : ''}`}
                            onClick={() => setSelectedVehicleIdx(i)}
                        >
                            {v.year} {v.make} {v.model}
                        </button>
                    ))}
                </div>
            )}

            {/* Tab: Profile & Vehicle */}
            {section === 'profile' && (
            <div className="cd-main-grid">
                {/* Left: Vehicle Profile */}
                <div className="cd-card cd-vehicle-card">
                    <div className="cd-card-header">
                        <span className="cd-card-title">Vehicle Profile</span>
                        <span className="cd-badge active">● Active</span>
                    </div>

                    {vehicle ? (
                        <>
                            <div className="cd-vehicle-img-wrap">
                                {vehicle.imageUrl ? (
                                    <img src={vehicle.imageUrl} alt="Vehicle" className="cd-vehicle-img" />
                                ) : (
                                    <div className="cd-vehicle-img-placeholder">
                                        <span>🚗</span>
                                        <p>No photo available</p>
                                    </div>
                                )}
                                <div className="cd-mileage-badge">{mileage.toLocaleString()} MI</div>
                            </div>

                            <div className="cd-vehicle-specs">
                                <div className="cd-spec-row">
                                    <div>
                                        <div className="cd-spec-label">Make / Model</div>
                                        <div className="cd-spec-value">{vehicle.make} {vehicle.model}</div>
                                    </div>
                                    <div>
                                        <div className="cd-spec-label">Year</div>
                                        <div className="cd-spec-value">{vehicle.year}</div>
                                    </div>
                                </div>
                                <div className="cd-spec-row" style={{ marginTop: '1rem' }}>
                                    <div>
                                        <div className="cd-spec-label">VIN</div>
                                        <div className="cd-spec-value" style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{vehicle.vin || '—'}</div>
                                    </div>
                                    <div>
                                        <div className="cd-spec-label">License Plate</div>
                                        <div className="cd-spec-value">{vehicle.licensePlate || '—'}</div>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="cd-no-vehicle">
                            <span>🚗</span>
                            <p>No vehicle registered</p>
                            <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Contact staff to add your vehicle details.</p>
                        </div>
                    )}
                </div>

                {/* Right column */}
                <div className="cd-right-col">
                    {/* AI Predictive Health */}
                    <div className="cd-card">
                        <div className="cd-card-header">
                            <span className="cd-card-title">🤖 AI Predictive Health</span>
                            <span className="cd-link">View Diagnostics</span>
                        </div>

                        {vehicle ? (
                            <>
                                {brakeLife < 20 && (
                                    <div className="cd-alert danger">
                                        <div className="cd-alert-icon">⚠️</div>
                                        <div>
                                            <div className="cd-alert-title">Brake Pads Critical</div>
                                            <div className="cd-alert-desc">
                                                Front axle brake pads estimated at {brakeLife.toFixed(0)}% life remaining.
                                                Telemetry suggests replacement needed within next 500 miles.
                                            </div>
                                            <div className="cd-progress-bar-wrap">
                                                <div className="cd-progress-bar danger" style={{ width: `${brakeLife}%` }} />
                                            </div>
                                            <div className="cd-progress-label danger">{brakeLife.toFixed(0)}%</div>
                                        </div>
                                    </div>
                                )}

                                <div className="cd-health-item">
                                    <div className="cd-health-row">
                                        <span>Engine Oil Life</span>
                                        <span className="cd-health-pct">{oilLife.toFixed(0)}%</span>
                                    </div>
                                    <div className="cd-progress-bar-wrap">
                                        <div className="cd-progress-bar" style={{ width: `${oilLife}%`, background: oilLife < 30 ? '#ef4444' : oilLife < 60 ? '#f59e0b' : '#22c55e' }} />
                                    </div>
                                    <div className="cd-health-hint">
                                        {oilLife > 50 ? `Estimated change in ${Math.round(oilLife * 40)} miles` : 'Oil change recommended soon'}
                                    </div>
                                </div>

                                <div className="cd-health-item">
                                    <div className="cd-health-row">
                                        <span>Tire Tread (Average)</span>
                                        <span className="cd-health-pct">{tireHealth.toFixed(0)}%</span>
                                    </div>
                                    <div className="cd-progress-bar-wrap">
                                        <div className="cd-progress-bar" style={{ width: `${tireHealth}%`, background: tireHealth < 30 ? '#ef4444' : tireHealth < 60 ? '#f59e0b' : '#3b82f6' }} />
                                    </div>
                                    <div className="cd-health-hint">
                                        {tireHealth > 50 ? 'Rotation due next service interval' : 'Tire inspection recommended'}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <p className="cd-empty-msg">Register a vehicle to see AI health predictions.</p>
                        )}
                    </div>
                </div>
            </div>
            )}

            {/* Tab: Appointments */}
            {section === 'appointments' && (
            <div className="cd-main-grid" style={{ display: 'block' }}>
                <div className="cd-right-col">
                    {/* Upcoming Appointments */}
                    <div className="cd-card">
                        <div className="cd-card-header">
                            <span className="cd-card-title">Upcoming Appointments</span>
                            <button className="cd-btn-primary" style={{ fontSize: '0.75rem', padding: '0.3rem 0.8rem' }} onClick={() => setIsBookingDetailsOpen(true)}>+ Book</button>
                        </div>

                        {appointments.length > 0 ? (
                            <table className="cd-table" style={{ marginTop: '1rem' }}>
                                <thead>
                                    <tr>
                                        <th>DATE</th>
                                        <th>SERVICE</th>
                                        <th>VEHICLE</th>
                                        <th>STATUS</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {appointments.map(appt => (
                                        <tr key={appt.id}>
                                            <td>{new Date(appt.date).toLocaleString()}</td>
                                            <td>{appt.service}</td>
                                            <td>{appt.vehicle}</td>
                                            <td>
                                                <span className={`cd-status-pill ${(appt.status || 'pending').toLowerCase()}`}>
                                                    {appt.status || 'Pending'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div className="cd-appointment-empty">
                                <div style={{ fontSize: '2rem' }}>📅</div>
                                <p>No upcoming appointments</p>
                                <p style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Book a service to get started.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            )}

            {/* Tab: History */}
            {section === 'history' && (
            <div className="cd-card cd-history-card">
                <div className="cd-card-header">
                    <span className="cd-card-title">Purchase & Service History</span>
                    <span className="cd-link">View All Records</span>
                </div>

                {invoices.length > 0 ? (
                    <table className="cd-table">
                        <thead>
                            <tr>
                                <th>DATE</th>
                                <th>ITEMS</th>
                                <th>TOTAL</th>
                                <th>DISCOUNT</th>
                                <th>FINAL</th>
                                <th>STATUS</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoices.map((inv: any) => (
                                <tr key={inv.salesInvoiceId}>
                                    <td>{new Date(inv.invoiceDate).toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' })}</td>
                                    <td>{inv.itemsCount} item{inv.itemsCount !== 1 ? 's' : ''}</td>
                                    <td>${inv.totalAmount?.toFixed(2)}</td>
                                    <td>${inv.discountApplied?.toFixed(2)}</td>
                                    <td><strong>${inv.finalAmount?.toFixed(2)}</strong></td>
                                    <td>
                                        <span className={`cd-status-pill ${inv.paymentStatus === 'Paid' ? 'paid' : 'unpaid'}`}>
                                            {inv.paymentStatus?.toUpperCase()}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="cd-appointment-empty">
                        <div style={{ fontSize: '2rem' }}>🧾</div>
                        <p>No purchase history yet.</p>
                    </div>
                )}
            </div>
            )}

            {/* Tab: Part Requests */}
            {section === 'requests' && (
            <div className="cd-main-grid" style={{ display: 'block' }}>
                <div className="cd-card">
                    <div className="cd-card-header">
                        <span className="cd-card-title">Request Unavailable Part</span>
                    </div>
                    {customerMsg && <div style={{ padding: '0.6rem 1rem', borderRadius: '8px', marginBottom: '0.75rem', background: '#ecfdf5', color: '#059669', fontWeight: 600, fontSize: '0.85rem' }}>{customerMsg}</div>}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: '0.3rem' }}>PART NAME *</label>
                            <input value={partReqForm.partName} onChange={e => setPartReqForm({...partReqForm, partName: e.target.value})} placeholder="e.g. Brake Caliper Assembly" style={{ width: '100%', padding: '0.55rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.88rem' }} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: '0.3rem' }}>VEHICLE INFO</label>
                            <input value={partReqForm.vehicleInfo} onChange={e => setPartReqForm({...partReqForm, vehicleInfo: e.target.value})} placeholder="e.g. 2019 Toyota Camry" style={{ width: '100%', padding: '0.55rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.88rem' }} />
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: '0.3rem' }}>DESCRIPTION</label>
                            <textarea value={partReqForm.description} onChange={e => setPartReqForm({...partReqForm, description: e.target.value})} placeholder="Describe the part you need..." rows={3} style={{ width: '100%', padding: '0.55rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.88rem', resize: 'vertical' }} />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: '0.3rem' }}>URGENCY</label>
                            <select value={partReqForm.urgency} onChange={e => setPartReqForm({...partReqForm, urgency: e.target.value})} style={{ width: '100%', padding: '0.55rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.88rem' }}>
                                <option>Normal</option>
                                <option>Urgent</option>
                            </select>
                        </div>
                        <div style={{ alignSelf: 'end' }}>
                            <button className="cd-btn-primary" style={{ width: '100%' }} onClick={async () => {
                                if (!partReqForm.partName.trim()) return;
                                try {
                                    await axios.post(`${api}/api/customers/${profile?.customerProfileId}/part-requests`, partReqForm);
                                    setCustomerMsg('Part request submitted successfully!');
                                    setPartReqForm({ partName: '', description: '', vehicleInfo: '', urgency: 'Normal' });
                                    const res = await axios.get(`${api}/api/customers/${profile?.customerProfileId}/part-requests`);
                                    setPartRequests(res.data);
                                    setTimeout(() => setCustomerMsg(''), 3000);
                                } catch { setCustomerMsg('Failed to submit request.'); }
                            }}>Submit Request</button>
                        </div>
                    </div>
                </div>
                {partRequests.length > 0 && (
                <div className="cd-card" style={{ marginTop: '1rem' }}>
                    <div className="cd-card-header"><span className="cd-card-title">My Part Requests</span></div>
                    <table className="cd-table" style={{ marginTop: '0.75rem' }}>
                        <thead><tr><th>PART NAME</th><th>VEHICLE</th><th>URGENCY</th><th>STATUS</th><th>DATE</th></tr></thead>
                        <tbody>
                            {partRequests.map(pr => (
                                <tr key={pr.id}>
                                    <td><strong>{pr.partName}</strong></td>
                                    <td>{pr.vehicleInfo || '—'}</td>
                                    <td><span className={`cd-status-pill ${pr.urgency === 'Urgent' ? 'cancelled' : 'upcoming'}`} style={pr.urgency === 'Urgent' ? { background: '#fee2e2', color: '#b91c1c' } : {}}>{pr.urgency}</span></td>
                                    <td><span className={`cd-status-pill ${pr.status === 'Sourced' ? 'paid' : pr.status === 'Unavailable' ? 'cancelled' : 'pending'}`} style={pr.status === 'Pending' ? { background: '#fef3c7', color: '#92400e' } : pr.status === 'Unavailable' ? { background: '#fee2e2', color: '#b91c1c' } : {}}>{pr.status}</span></td>
                                    <td>{new Date(pr.createdAt).toLocaleDateString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                )}
            </div>
            )}

            {/* Tab: Reviews */}
            {section === 'reviews' && (
            <div className="cd-main-grid" style={{ display: 'block' }}>
                <div className="cd-card">
                    <div className="cd-card-header">
                        <span className="cd-card-title">Write a Review</span>
                    </div>
                    {customerMsg && <div style={{ padding: '0.6rem 1rem', borderRadius: '8px', marginBottom: '0.75rem', background: '#ecfdf5', color: '#059669', fontWeight: 600, fontSize: '0.85rem' }}>{customerMsg}</div>}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.75rem' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: '0.3rem' }}>SERVICE TYPE</label>
                            <select value={reviewForm.serviceType} onChange={e => setReviewForm({...reviewForm, serviceType: e.target.value})} style={{ width: '100%', padding: '0.55rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.88rem' }}>
                                <option>General Maintenance</option>
                                <option>Oil Change</option>
                                <option>Brake Service</option>
                                <option>Tire Rotation</option>
                                <option>Full Diagnostic</option>
                                <option>Parts Purchase</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: '0.3rem' }}>RATING</label>
                            <div style={{ display: 'flex', gap: '0.3rem', marginTop: '0.2rem' }}>
                                {[1,2,3,4,5].map(star => (
                                    <button key={star} onClick={() => setReviewForm({...reviewForm, rating: star})} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', opacity: star <= reviewForm.rating ? 1 : 0.3, transition: 'opacity 150ms' }}>⭐</button>
                                ))}
                            </div>
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#64748b', marginBottom: '0.3rem' }}>COMMENT</label>
                            <textarea value={reviewForm.comment} onChange={e => setReviewForm({...reviewForm, comment: e.target.value})} placeholder="Share your experience..." rows={4} style={{ width: '100%', padding: '0.55rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.88rem', resize: 'vertical' }} />
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <button className="cd-btn-primary" onClick={async () => {
                                if (!reviewForm.comment.trim()) return;
                                try {
                                    await axios.post(`${api}/api/customers/${profile?.customerProfileId}/reviews`, reviewForm);
                                    setCustomerMsg('Review submitted successfully!');
                                    setReviewForm({ rating: 5, serviceType: 'General Maintenance', comment: '' });
                                    const res = await axios.get(`${api}/api/customers/${profile?.customerProfileId}/reviews`);
                                    setReviews(res.data);
                                    setTimeout(() => setCustomerMsg(''), 3000);
                                } catch { setCustomerMsg('Failed to submit review.'); }
                            }}>Submit Review</button>
                        </div>
                    </div>
                </div>
                {reviews.length > 0 && (
                <div className="cd-card" style={{ marginTop: '1rem' }}>
                    <div className="cd-card-header"><span className="cd-card-title">My Reviews</span></div>
                    <div style={{ marginTop: '0.75rem' }}>
                        {reviews.map(rev => (
                            <div key={rev.id} style={{ padding: '0.85rem', borderBottom: '1px solid #f1f5f9' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>{rev.serviceType}</span>
                                        <span style={{ marginLeft: '0.6rem' }}>{'⭐'.repeat(rev.rating)}</span>
                                    </div>
                                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{new Date(rev.createdAt).toLocaleDateString()}</span>
                                </div>
                                <p style={{ margin: '0.4rem 0 0', fontSize: '0.85rem', color: '#475569' }}>{rev.comment}</p>
                            </div>
                        ))}
                    </div>
                </div>
                )}
            </div>
            )}

            {/* Loyalty + Credit footer cards */}
            <div className="cd-footer-cards">
                <div className="cd-stat-card green">
                    <div className="cd-stat-label">Loyalty Points</div>
                    <div className="cd-stat-value">⭐ {profile?.loyaltyPoints ?? 0}</div>
                    <div className="cd-stat-hint">10% discount on purchases over $5,000</div>
                </div>
                <div className="cd-stat-card red">
                    <div className="cd-stat-label">Outstanding Credit</div>
                    <div className="cd-stat-value">💳 ${(profile?.creditBalance ?? 0).toFixed(2)}</div>
                    <div className="cd-stat-hint">Overdue balances will trigger email reminders</div>
                </div>
                <div className="cd-stat-card blue">
                    <div className="cd-stat-label">Total Purchases</div>
                    <div className="cd-stat-value">🧾 {invoices.length}</div>
                    <div className="cd-stat-hint">Lifetime invoices recorded</div>
                </div>
            </div>

            {/* Booking Modal */}
            {isBookingDetailsOpen && (
                <div className="cd-modal-overlay" onClick={() => setIsBookingDetailsOpen(false)}>
                    <div className="cd-modal-content" onClick={e => e.stopPropagation()}>
                        <h2>Schedule Service</h2>
                        <div style={{ marginTop: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Select Date & Time</label>
                            <input 
                                type="datetime-local" 
                                value={bookingDate}
                                onChange={e => setBookingDate(e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', marginBottom: '1rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                            />
                            
                            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Service Type</label>
                            <select 
                                value={bookingService}
                                onChange={e => setBookingService(e.target.value)}
                                style={{ width: '100%', padding: '0.5rem', marginBottom: '1rem', borderRadius: '4px', border: '1px solid #cbd5e1' }}
                            >
                                <option>General Maintenance</option>
                                <option>Oil Change</option>
                                <option>Brake Inspection / Replacement</option>
                                <option>Tire Rotation</option>
                                <option>Full Diagnostic</option>
                            </select>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                            <button className="cd-btn-ghost" onClick={() => setIsBookingDetailsOpen(false)}>Cancel</button>
                            <button className="cd-btn-primary" onClick={handleBooking}>Confirm Booking</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CustomerDashboard;