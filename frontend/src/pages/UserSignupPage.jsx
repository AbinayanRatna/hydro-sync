import axios from 'axios';
import { useState } from 'react';
import { MdLockOutline, MdOutlineEmail, MdOutlineVisibility, MdOutlineVisibilityOff, MdPersonOutline, MdWaterDrop } from 'react-icons/md';
import { Link, useNavigate } from 'react-router-dom';
import { GATEWAY_URL } from '../constants';

function UserSignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email address';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 8) e.password = 'Minimum 8 characters';
    else if (!/(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])/.test(form.password)) e.password = 'Must contain uppercase, lowercase and number';
    if (!form.confirmPassword) e.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }
    setErrors({});
    setApiError('');
    setIsLoading(true);
    try {
      await axios.post(`${GATEWAY_URL}/user/create`, {
        fullName: form.fullName.trim(),
        email: form.email.toLowerCase(),
        password: form.password,
      });
      navigate('/');
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || '';
      if (typeof msg === 'string' && msg.toLowerCase().includes('already')) {
        setApiError('An account with this email already exists.');
      } else {
        setApiError('Registration failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fields = [
    { id: 'signup-fullname', key: 'fullName', label: 'Full Name', placeholder: 'John Doe', icon: <MdPersonOutline size={18} color="var(--color-text-muted)" /> },
    { id: 'signup-email', key: 'email', label: 'Email Address', type: 'email', placeholder: 'you@example.com', icon: <MdOutlineEmail size={18} color="var(--color-text-muted)" /> },
  ];

  return (
    <div className="app-bg" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="fade-in" style={{ width: '100%', maxWidth: '460px' }}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '60px', height: '60px', borderRadius: '16px', background: 'linear-gradient(135deg, var(--color-primary-dark), var(--color-primary))', marginBottom: '18px', boxShadow: '0 8px 24px rgba(34,211,238,0.35)' }}>
            <MdWaterDrop size={30} color="#0a0f1e" />
          </div>
          <h1 className="page-title" style={{ fontSize: '26px', marginBottom: '4px' }}>Create Account</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>Join HydroSync today</p>
        </div>

        <div className="glass-card" style={{ padding: '36px 32px' }}>
          {apiError && (
            <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: '20px', fontSize: '13px', color: '#f87171' }}>
              {apiError}
            </div>
          )}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {fields.map(f => (
              <div key={f.key}>
                <label className="input-label">{f.label}</label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', display: 'flex' }}>{f.icon}</span>
                  <input id={f.id} type={f.type || 'text'} className={`input-field ${errors[f.key] ? 'error' : ''}`} style={{ paddingLeft: '42px' }} placeholder={f.placeholder} value={form[f.key]} onChange={e => setForm(v => ({ ...v, [f.key]: e.target.value }))} />
                </div>
                {errors[f.key] && <p className="error-text">{errors[f.key]}</p>}
              </div>
            ))}

            {[
              { id: 'signup-password', key: 'password', label: 'Password', show: showPassword, toggle: () => setShowPassword(v => !v) },
              { id: 'signup-confirm', key: 'confirmPassword', label: 'Confirm Password', show: showConfirm, toggle: () => setShowConfirm(v => !v) },
            ].map(f => (
              <div key={f.key}>
                <label className="input-label">{f.label}</label>
                <div style={{ position: 'relative' }}>
                  <MdLockOutline size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input id={f.id} type={f.show ? 'text' : 'password'} className={`input-field ${errors[f.key] ? 'error' : ''}`} style={{ paddingLeft: '42px', paddingRight: '44px' }} placeholder="••••••••" value={form[f.key]} onChange={e => setForm(v => ({ ...v, [f.key]: e.target.value }))} />
                  <button type="button" onClick={f.toggle} style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center' }}>
                    {f.show ? <MdOutlineVisibilityOff size={18} /> : <MdOutlineVisibility size={18} />}
                  </button>
                </div>
                {errors[f.key] && <p className="error-text">{errors[f.key]}</p>}
              </div>
            ))}

            <button id="signup-submit" type="submit" className="btn-primary" style={{ width: '100%', marginTop: '8px' }} disabled={isLoading}>
              {isLoading ? <span className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }} /> : 'Create Account'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '14px', color: 'var(--color-text-secondary)' }}>
          Already have an account?{' '}
          <Link to="/" style={{ color: 'var(--color-primary)', fontWeight: '600', textDecoration: 'none' }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
}

export default UserSignupPage;
