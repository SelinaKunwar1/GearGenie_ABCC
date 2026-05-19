import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { User, Mail, Eye, EyeOff, Phone, MapPin, Car, Hash, Image } from 'lucide-react';
import './Auth.css';

const Register: React.FC = () => {
    const [step, setStep] = useState<1 | 2>(1);

    // Step 1: Account
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    // Step 2: Vehicle
    const [vehicleMake, setVehicleMake] = useState('');
    const [vehicleModel, setVehicleModel] = useState('');
    const [vehicleYear, setVehicleYear] = useState('');
    const [vehicleVin, setVehicleVin] = useState('');
    const [vehicleLicensePlate, setVehicleLicensePlate] = useState('');
    const [vehicleMileage, setVehicleMileage] = useState('');
    const [vehiclePhoto, setVehiclePhoto] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string>('');

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleNext = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }
        setStep(2);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('Name', name);
            formData.append('Email', email);
            formData.append('Password', password);
            formData.append('PhoneNumber', phone);
            formData.append('Address', address);
            
            if (vehicleMake) formData.append('VehicleMake', vehicleMake);
            if (vehicleModel) formData.append('VehicleModel', vehicleModel);
            if (vehicleYear) formData.append('VehicleYear', vehicleYear);
            if (vehicleVin) formData.append('VehicleVin', vehicleVin);
            if (vehicleLicensePlate) formData.append('VehicleLicensePlate', vehicleLicensePlate);
            if (vehicleMileage) formData.append('VehicleMileage', vehicleMileage);
            
            if (vehiclePhoto) {
                formData.append('VehiclePhoto', vehiclePhoto);
            }

            await axios.post('http://localhost:5198/api/auth/register', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            navigate('/login');
        } catch (err: any) {
            setError(err.response?.data || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card" style={{ maxWidth: '560px' }}>
                {/* Step indicator */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', justifyContent: 'center' }}>
                    <div style={{
                        width: '28px', height: '28px', borderRadius: '50%',
                        background: '#1e293b', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.8rem', fontWeight: 700
                    }}>1</div>
                    <div style={{ height: '2px', width: '60px', background: step === 2 ? '#1e293b' : '#e2e8f0', borderRadius: '2px', transition: 'background 0.3s' }} />
                    <div style={{
                        width: '28px', height: '28px', borderRadius: '50%',
                        background: step === 2 ? '#1e293b' : '#e2e8f0',
                        color: step === 2 ? '#fff' : '#94a3b8',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.8rem', fontWeight: 700, transition: 'all 0.3s'
                    }}>2</div>
                </div>

                <h2 className="auth-title">
                    {step === 1 ? 'Create an Account' : 'Register Your Vehicle'}
                </h2>
                <p className="auth-subtitle">
                    {step === 1 ? 'Enter your account and contact details.' : 'Add your vehicle details (optional — skip if you have none).'}
                </p>

                {error && <div className="auth-error">{error}</div>}

                {step === 1 && (
                    <form onSubmit={handleNext} className="auth-form">
                        <div className="input-wrapper">
                            <input type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="Full Name" />
                            <div className="input-icon"><User size={18} /></div>
                        </div>
                        <div className="input-wrapper">
                            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Email address" />
                            <div className="input-icon"><Mail size={18} /></div>
                        </div>
                        <div className="input-wrapper">
                            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone Number" />
                            <div className="input-icon"><Phone size={18} /></div>
                        </div>
                        <div className="input-wrapper">
                            <input type="text" value={address} onChange={e => setAddress(e.target.value)} placeholder="Address" />
                            <div className="input-icon"><MapPin size={18} /></div>
                        </div>
                        <div className="input-wrapper">
                            <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required placeholder="Password" />
                            <div className="input-icon" onClick={() => setShowPassword(!showPassword)} style={{ cursor: 'pointer' }}>
                                {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                            </div>
                        </div>
                        <div className="input-wrapper">
                            <input type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required placeholder="Confirm Password" />
                            <div className="input-icon" onClick={() => setShowConfirmPassword(!showConfirmPassword)} style={{ cursor: 'pointer' }}>
                                {showConfirmPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                            </div>
                        </div>
                        <button type="submit" className="auth-button full-width">Continue →</button>
                    </form>
                )}

                {step === 2 && (
                    <form onSubmit={handleSubmit} className="auth-form">
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            <div className="input-wrapper">
                                <input type="text" value={vehicleMake} onChange={e => setVehicleMake(e.target.value)} placeholder="Make (e.g. Toyota)" />
                                <div className="input-icon"><Car size={16} /></div>
                            </div>
                            <div className="input-wrapper">
                                <input type="text" value={vehicleModel} onChange={e => setVehicleModel(e.target.value)} placeholder="Model (e.g. Camry)" />
                                <div className="input-icon"><Car size={16} /></div>
                            </div>
                            <div className="input-wrapper">
                                <input type="number" value={vehicleYear} onChange={e => setVehicleYear(e.target.value)} placeholder="Year (e.g. 2021)" min="1900" max="2099" />
                                <div className="input-icon"><span style={{ fontSize: '0.7rem', fontWeight: 700 }}>YR</span></div>
                            </div>
                            <div className="input-wrapper">
                                <input type="number" value={vehicleMileage} onChange={e => setVehicleMileage(e.target.value)} placeholder="Mileage (km)" min="0" />
                                <div className="input-icon"><span style={{ fontSize: '0.7rem', fontWeight: 700 }}>MI</span></div>
                            </div>
                            <div className="input-wrapper">
                                <input type="text" value={vehicleVin} onChange={e => setVehicleVin(e.target.value)} placeholder="VIN Number" />
                                <div className="input-icon"><Hash size={16} /></div>
                            </div>
                            <div className="input-wrapper">
                                <input type="text" value={vehicleLicensePlate} onChange={e => setVehicleLicensePlate(e.target.value)} placeholder="License Plate" />
                                <div className="input-icon"><Hash size={16} /></div>
                            </div>
                        </div>

                        <div className="input-wrapper" style={{ marginTop: '0.25rem' }}>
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
                            />
                            <div className="input-icon"><Image size={16} /></div>
                        </div>

                        {photoPreview && (
                            <div style={{ borderRadius: '10px', overflow: 'hidden', maxHeight: '160px', marginTop: '0.25rem' }}>
                                <img src={photoPreview} alt="Vehicle Preview" style={{ width: '100%', height: '160px', objectFit: 'cover' }} onError={e => (e.currentTarget.style.display = 'none')} />
                            </div>
                        )}

                        <div className="auth-btn-row">
                            <button type="button" className="auth-button back" onClick={() => setStep(1)}>← Back</button>
                            <button type="submit" className="auth-button" disabled={loading}>
                                {loading ? 'Creating Account...' : 'Create Account'}
                            </button>
                        </div>

                        <button type="button" onClick={() => handleSubmit({ preventDefault: () => {} } as any)}
                            style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline', marginTop: '-0.5rem' }}>
                            Skip vehicle for now
                        </button>
                    </form>
                )}

                <div className="auth-divider">OR</div>
                <Link to="/login" className="auth-redirect-box">
                    Already have an account? <span>sign in</span>
                </Link>
                <div className="auth-terms">
                    Staff accounts are managed by Admin only.<br />
                    By continuing, you agree to GearGenie's <Link to="#">Terms of Service</Link> and <Link to="#">Privacy Policy</Link>.
                </div>
            </div>
        </div>
    );
};

export default Register;
