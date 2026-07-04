import axios from 'axios';
import { useEffect, useState } from 'react';
import { MdCheckCircleOutline, MdLockOutline, MdOutlineEmail, MdOutlineVisibility, MdOutlineVisibilityOff, MdWaterDrop, MdMailOutline } from 'react-icons/md';
import { Link } from 'react-router-dom';
import { GATEWAY_URL } from '../constants';

function ForgotPasswordPage() {
  const [step, setStep] = useState('request'); // 'request', 'sent', 'reset-password', 'done'
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [resetForm, setResetForm] = useState({ token: '', newPassword: '', confirmPassword: '' });
  const [resetErrors, setResetErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const tokenFromUrl = query.get('resetToken') || query.get('token');
    const emailFromUrl = query.get('userEmail') || query.get('email');
    if (tokenFromUrl && emailFromUrl) {
      setEmail(emailFromUrl);
      setResetForm(prev => ({ ...prev, token: tokenFromUrl }));
      setStep('reset-password');
    }
  }, []);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setEmailError('Enter a valid email address');
      return;
    }
    setEmailError('');
    setApiError('');
    setIsLoading(true);
    try {
      await axios.put(`${GATEWAY_URL}/user/send-forgot-password/${email.trim().toLowerCase()}`);
      setStep('sent');
    } catch (err) {
      setApiError('Could not send reset email. Please check the address and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!resetForm.newPassword) errs.newPassword = 'Password is required';
    else if (resetForm.newPassword.length < 8) errs.newPassword = 'Minimum 8 characters';
    if (resetForm.newPassword !== resetForm.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    if (Object.keys(errs).length > 0) { setResetErrors(errs); return; }
    setResetErrors({});
    setApiError('');
    setIsLoading(true);
    try {
      // First verify the token
      await axios.get(`${GATEWAY_URL}/user/verify-password-reset-token`, {
        params: {
          token: resetForm.token.trim(),
          userEmail: email.trim().toLowerCase()
        }
      });
      // Then update password
      await axios.put(`${GATEWAY_URL}/user/update-password/${email.trim().toLowerCase()}`, null, {
        params: {
          newPassword: resetForm.newPassword,
          token: resetForm.token.trim()
        }
      });
      setStep('done');
    } catch (err) {
      setApiError('Reset failed. The token may be invalid, expired, or incorrect.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-bg" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="fade-in" style={{ width: '100%', maxWidth: '420px' }}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '60px', height: '60px', borderRadius: '16px', background: 'linear-gradient(135deg, var(--color-primary-dark), var(--color-primary))', marginBottom: '18px', boxShadow: '0 8px 24px rgba(34,211,238,0.35)' }}>
            <MdWaterDrop size={30} color="#0a0f1e" />
          </div>
          <h1 className="page-title" style={{ fontSize: '26px', marginBottom: '4px' }}>Reset Password</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>
            {step === 'request' && 'Enter your email to receive a reset link'}
            {step === 'sent' && 'Link sent successfully'}
            {step === 'reset-password' && 'Enter your new password below'}
            {step === 'done' && 'Password reset successful'}
          </p>
        </div>

        <div className="glass-card" style={{ padding: '36px 32px' }}>
          {apiError && <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: '20px', fontSize: '13px', color: '#f87171' }}>{apiError}</div>}

          {step === 'request' && (
            <form onSubmit={handleRequestReset} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label className="input-label">Email Address</label>
                <div style={{ position: 'relative' }}>
                  <MdOutlineEmail size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input id="forgot-email" type="email" className={`input-field ${emailError ? 'error' : ''}`} style={{ paddingLeft: '42px' }} placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                {emailError && <p className="error-text">{emailError}</p>}
              </div>
              <button id="forgot-submit" type="submit" className="btn-primary" style={{ width: '100%' }} disabled={isLoading}>
                {isLoading ? <span className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }} /> : 'Send Reset Email'}
              </button>
            </form>
          )}

          {step === 'sent' && (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(34, 211, 238, 0.12)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                <MdMailOutline size={28} color="var(--color-primary)" />
              </div>
              <p style={{ color: 'var(--color-text-primary)', fontWeight: '600', fontSize: '16px', marginBottom: '8px' }}>Check Your Inbox</p>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '24px', lineHeight: '1.6' }}>
                We have sent a password reset link to <strong style={{ color: 'var(--color-text-primary)' }}>{email}</strong>. Please check your email and click the link to reset your password.
              </p>
              <Link to="/" className="btn-ghost" style={{ width: '100%', textDecoration: 'none', display: 'inline-block' }}>Back to Sign In</Link>
            </div>
          )}

          {step === 'reset-password' && (
            <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[
                { id: 'reset-password', key: 'newPassword', label: 'New Password', show: showPassword, toggle: () => setShowPassword(v => !v) },
                { id: 'reset-confirm', key: 'confirmPassword', label: 'Confirm New Password', show: showPassword, toggle: () => setShowPassword(v => !v) },
              ].map(f => (
                <div key={f.key}>
                  <label className="input-label">{f.label}</label>
                  <div style={{ position: 'relative' }}>
                    <MdLockOutline size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input id={f.id} type={f.show ? 'text' : 'password'} className={`input-field ${resetErrors[f.key] ? 'error' : ''}`} style={{ paddingLeft: '42px', paddingRight: '44px' }} placeholder="••••••••" value={resetForm[f.key]} onChange={e => setResetForm(v => ({ ...v, [f.key]: e.target.value }))} />
                    <button type="button" onClick={f.toggle} style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center' }}>
                      {f.show ? <MdOutlineVisibilityOff size={18} /> : <MdOutlineVisibility size={18} />}
                    </button>
                  </div>
                  {resetErrors[f.key] && <p className="error-text">{resetErrors[f.key]}</p>}
                </div>
              ))}
              <button id="reset-submit" type="submit" className="btn-primary" style={{ width: '100%', marginTop: '8px' }} disabled={isLoading}>
                {isLoading ? <span className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }} /> : 'Reset Password'}
              </button>
            </form>
          )}

          {step === 'done' && (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <MdCheckCircleOutline size={56} color="var(--color-humid)" style={{ marginBottom: '16px' }} />
              <p style={{ color: 'var(--color-text-primary)', fontWeight: '600', marginBottom: '8px' }}>Password Reset Successfully!</p>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '24px' }}>You can now sign in with your new password.</p>
              <Link to="/" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-block', width: '100%' }}>Go to Sign In</Link>
            </div>
          )}
        </div>

        {step !== 'done' && step !== 'sent' && (
          <p style={{ textAlign: 'center', marginTop: '24px', fontSize: '14px', color: 'var(--color-text-secondary)' }}>
            <Link to="/" style={{ color: 'var(--color-primary)', fontWeight: '600', textDecoration: 'none' }}>← Back to Sign In</Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
