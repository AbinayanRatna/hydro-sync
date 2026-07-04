import axios from 'axios';
import { useEffect, useState } from 'react';
import { MdLockOutline, MdOutlineEmail, MdOutlineVisibility, MdOutlineVisibilityOff, MdWaterDrop } from 'react-icons/md';
import { Link, useNavigate } from 'react-router-dom';
import { GATEWAY_URL } from '../constants';

function LoginPage() {
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem('hsUser')) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const validate = () => {
    const newErrors = {};
    if (!form.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) newErrors.email = 'Invalid email address';
    if (!form.password) newErrors.password = 'Password is required';
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    setApiError('');
    setIsLoading(true);
    try {
      const res = await axios.post(`${GATEWAY_URL}/user/login`, {
        email: form.email.toLowerCase(),
        password: form.password,
      });
      const authData = res.data; // contains message and token

      // Fetch full profile info using email
      const userRes = await axios.get(`${GATEWAY_URL}/user/email/${form.email.toLowerCase()}`);
      const profile = userRes.data; // contains id, fullName, email, deviceConnected

      const userData = {
        id: profile.id,
        firstName: profile.fullName ? profile.fullName.split(' ')[0] : 'Farmer',
        fullName: profile.fullName,
        email: profile.email,
        token: authData.token.startsWith('Bearer ') ? authData.token : 'Bearer ' + authData.token,
        deviceConnected: profile.deviceConnected || []
      };

      localStorage.setItem('hsUser', JSON.stringify(userData));
      if (!userData.deviceConnected || userData.deviceConnected.length === 0) {
        navigate('/add-device');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || '';
      if (typeof msg === 'string' && (msg.toLowerCase().includes('credentials') || msg.toLowerCase().includes('invalid'))) {
        setApiError('Invalid email or password.');
      } else if (typeof msg === 'string' && msg.toLowerCase().includes('registered')) {
        setApiError('Account not registered. Please sign up first.');
      } else {
        setApiError('Something went wrong. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-bg" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="fade-in" style={{ width: '100%', maxWidth: '420px' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', borderRadius: '18px', background: 'linear-gradient(135deg, var(--color-primary-dark), var(--color-primary))', marginBottom: '20px', boxShadow: '0 8px 24px rgba(34,211,238,0.35)' }}>
            <MdWaterDrop size={34} color="#0a0f1e" />
          </div>
          <h1 className="page-title" style={{ fontSize: '28px', marginBottom: '6px' }}>HydroSync</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>NFT Rack Monitoring System</p>
        </div>

        <div className="glass-card" style={{ padding: '36px 32px' }}>
          <h2 style={{ fontSize: '22px', fontWeight: '700', color: 'var(--color-text-primary)', marginBottom: '24px' }}>Sign In</h2>

          {apiError && (
            <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: '20px', fontSize: '13px', color: '#f87171' }}>
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <label className="input-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <MdOutlineEmail size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  id="login-email"
                  type="email"
                  className={`input-field ${errors.email ? 'error' : ''}`}
                  style={{ paddingLeft: '42px' }}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                />
              </div>
              {errors.email && <p className="error-text">{errors.email}</p>}
            </div>

            <div>
              <label className="input-label">Password</label>
              <div style={{ position: 'relative' }}>
                <MdLockOutline size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className={`input-field ${errors.password ? 'error' : ''}`}
                  style={{ paddingLeft: '42px', paddingRight: '44px' }}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                />
                <button type="button" onClick={() => setShowPassword(v => !v)} style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center' }}>
                  {showPassword ? <MdOutlineVisibilityOff size={18} /> : <MdOutlineVisibility size={18} />}
                </button>
              </div>
              {errors.password && <p className="error-text">{errors.password}</p>}
            </div>

            <div style={{ textAlign: 'right', marginTop: '-8px' }}>
              <Link to="/forgot-password" style={{ fontSize: '13px', color: 'var(--color-primary)', textDecoration: 'none', fontWeight: '500' }}>
                Forgot password?
              </Link>
            </div>

            <button id="login-submit" type="submit" className="btn-primary" style={{ width: '100%', marginTop: '4px' }} disabled={isLoading}>
              {isLoading ? <span className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }} /> : 'Sign In'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '14px', color: 'var(--color-text-secondary)' }}>
          Don't have an account?{' '}
          <Link to="/signup" style={{ color: 'var(--color-primary)', fontWeight: '600', textDecoration: 'none' }}>
            Sign Up
          </Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
