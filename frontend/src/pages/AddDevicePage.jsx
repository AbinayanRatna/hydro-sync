import axios from 'axios';
import { useState } from 'react';
import { MdCheckCircleOutline, MdDevices, MdOutlineRoofing, MdWaterDrop, MdLockOutline } from 'react-icons/md';
import { useNavigate } from 'react-router-dom';
import { GATEWAY_URL } from '../constants';

function AddDevicePage() {
  const navigate = useNavigate();
  const [deviceName, setDeviceName] = useState('');
  const [password, setPassword] = useState('');
  const [deviceError, setDeviceError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [success, setSuccess] = useState(false);

  const user = JSON.parse(localStorage.getItem('hsUser') || '{}');

  const handleAddDevice = async (e) => {
    e.preventDefault();
    let hasError = false;
    
    if (!deviceName.trim()) {
      setDeviceError('Device name is required');
      hasError = true;
    } else {
      setDeviceError('');
    }
    
    if (!password.trim()) {
      setPasswordError('Device password is required');
      hasError = true;
    } else {
      setPasswordError('');
    }

    if (hasError) return;

    setApiError('');
    setIsLoading(true);
    try {
      await axios.put(
        `${GATEWAY_URL}/device/connect-device-user`,
        {
          deviceName: deviceName.trim(),
          password: password.trim(),
          userId: String(user.id)
        },
        { headers: { Authorization: user.token } }
      );
      const updatedUser = { ...user, deviceConnected: [...(user.deviceConnected || []), deviceName.trim()] };
      localStorage.setItem('hsUser', JSON.stringify(updatedUser));
      setSuccess(true);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || '';
      if (typeof msg === 'string' && msg.toLowerCase().includes('not found')) {
        setApiError('Device not found. Please verify the Device ID.');
      } else if (typeof msg === 'string' && msg.toLowerCase().includes('password')) {
        setApiError('Incorrect device password.');
      } else {
        setApiError('Failed to connect device. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-bg" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
      <div className="fade-in" style={{ width: '100%', maxWidth: '480px' }}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '64px', height: '64px', borderRadius: '18px', background: 'linear-gradient(135deg, var(--color-primary-dark), var(--color-primary))', marginBottom: '20px', boxShadow: '0 8px 24px rgba(34,211,238,0.35)' }}>
            <MdWaterDrop size={34} color="#0a0f1e" />
          </div>
          <h1 className="page-title" style={{ fontSize: '26px', marginBottom: '6px' }}>Connect NFT Rack</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>Register a pre-created rack to start monitoring</p>
        </div>

        <div className="glass-card" style={{ padding: '36px 32px' }}>
          {!success ? (
            <>
              <div style={{ background: 'rgba(34,211,238,0.06)', border: '1px solid rgba(34,211,238,0.15)', borderRadius: 'var(--radius-md)', padding: '14px 18px', marginBottom: '24px', display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <MdOutlineRoofing size={22} color="var(--color-primary)" style={{ flexShrink: 0, marginTop: '1px' }} />
                <div>
                  <p style={{ fontSize: '13px', color: 'var(--color-primary)', fontWeight: '600', marginBottom: '2px' }}>Device Connection</p>
                  <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', lineHeight: '1.5' }}>
                    Connect to your pre-created hydroponic rack by entering its unique Device ID and security password.
                  </p>
                </div>
              </div>

              {apiError && (
                <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: '20px', fontSize: '13px', color: '#f87171' }}>
                  {apiError}
                </div>
              )}

              <form onSubmit={handleAddDevice} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <label className="input-label">Device Name / ID</label>
                  <div style={{ position: 'relative' }}>
                    <MdDevices size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      id="device-name-input"
                      type="text"
                      className={`input-field ${deviceError ? 'error' : ''}`}
                      style={{ paddingLeft: '42px' }}
                      placeholder="e.g. rack0001"
                      value={deviceName}
                      onChange={e => setDeviceName(e.target.value)}
                    />
                  </div>
                  {deviceError && <p className="error-text">{deviceError}</p>}
                </div>

                <div>
                  <label className="input-label">Device Password</label>
                  <div style={{ position: 'relative' }}>
                    <MdLockOutline size={18} color="var(--color-text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      id="device-password-input"
                      type="password"
                      className={`input-field ${passwordError ? 'error' : ''}`}
                      style={{ paddingLeft: '42px' }}
                      placeholder="••••••••"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                  </div>
                  {passwordError && <p className="error-text">{passwordError}</p>}
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                  <button id="add-device-submit" type="submit" className="btn-primary" style={{ flex: 1 }} disabled={isLoading}>
                    {isLoading ? <span className="spinner" style={{ width: '18px', height: '18px', borderWidth: '2px' }} /> : 'Connect Device'}
                  </button>
                  {user.deviceConnected && user.deviceConnected.length > 0 && (
                    <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={() => navigate('/dashboard')}>
                      Skip
                    </button>
                  )}
                </div>
              </form>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <MdCheckCircleOutline size={56} color="var(--color-humid)" style={{ marginBottom: '16px' }} />
              <p style={{ color: 'var(--color-text-primary)', fontWeight: '700', fontSize: '18px', marginBottom: '8px' }}>
                {deviceName} Connected!
              </p>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px', marginBottom: '28px', lineHeight: '1.6' }}>
                Your NFT rack has been successfully linked. Head to the dashboard to start monitoring sensor data.
              </p>
              <button id="go-to-dashboard" className="btn-primary" style={{ width: '100%' }} onClick={() => navigate('/dashboard')}>
                Go to Dashboard
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AddDevicePage;
