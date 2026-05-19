import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { Eye, EyeOff, Mail } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import './Auth.css';

const Login: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        try {
            const res = await axios.post('http://localhost:5198/api/auth/login', { email, password });
            login(res.data.token);
            
            const decodedToken: any = JSON.parse(atob(res.data.token.split('.')[1]));
            const role = decodedToken.role || decodedToken['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];
            
            if (role === 'Admin') navigate('/dashboard/admin');
            else if (role === 'Staff') navigate('/dashboard/staff');
            else navigate('/dashboard/customer');
        } catch (err: any) {
            setError(err.response?.data || 'Login failed');
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2 className="auth-title">Welcome Back</h2>
                <p className="auth-subtitle">Login to your account to continue.</p>
                {error && <div className="auth-error">{error}</div>}
                
                <form onSubmit={handleSubmit} className="auth-form">
                    <div className="input-wrapper">
                        <input 
                            type="email" 
                            value={email} 
                            onChange={(e) => setEmail(e.target.value)} 
                            required 
                            placeholder="Email address"
                        />
                        <div className="input-icon"><Mail size={18} /></div>
                    </div>
                    <div className="input-wrapper">
                        <input 
                            type={showPassword ? "text" : "password"} 
                            value={password} 
                            onChange={(e) => setPassword(e.target.value)} 
                            required 
                            placeholder="Password"
                        />
                        <div 
                            className="input-icon" 
                            onClick={() => setShowPassword(!showPassword)}
                            style={{ cursor: 'pointer' }}
                        >
                            {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                        </div>
                    </div>
                    <button type="submit" className="auth-button">Login</button>
                </form>
                
                <div className="auth-divider">OR</div>
                
                <Link to="/register" className="auth-redirect-box">
                    Don't have an account? <span>sign up</span>
                </Link>

                <div className="auth-terms">
                    By continuing, you agree to GearGenie's <Link to="#">Terms of Service</Link> and <Link to="#">Privacy Policy</Link>.
                </div>
            </div>
        </div>
    );
};

export default Login;
