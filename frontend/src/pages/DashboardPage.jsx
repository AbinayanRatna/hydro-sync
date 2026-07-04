import axios from 'axios';
import dayjs from 'dayjs';
import { useCallback, useEffect, useRef, useState } from 'react';
import ReactApexChart from 'react-apexcharts';
import {
  MdAddCircleOutline,
  MdArrowDropDown,
  MdOutlineLogout,
  MdOutlineThermostat,
  MdScience,
  MdWater,
  MdWaterDrop,
  MdDeleteOutline,
  MdPowerSettingsNew,
  MdFlashOn
} from 'react-icons/md';
import { WiHumidity } from 'react-icons/wi';
import { useNavigate } from 'react-router-dom';
import { GATEWAY_URL, WEBSOCKET_URL } from '../constants';

const SENSOR_CONFIG = {
  temperature: { label: 'Temperature', unit: '°C', color: 'var(--color-temp)', bg: 'var(--color-temp-bg)', Icon: MdOutlineThermostat, chartColor: '#f87171' },
  humidity: { label: 'Humidity', unit: '%', color: 'var(--color-humid)', bg: 'var(--color-humid-bg)', Icon: WiHumidity, chartColor: '#34d399' },
  waterLevel: { label: 'Water Level', unit: 'cm', color: 'var(--color-water)', bg: 'var(--color-water-bg)', Icon: MdWater, chartColor: '#60a5fa' },
  phLevel: { label: 'pH Level', unit: 'pH', color: 'var(--color-ph)', bg: 'var(--color-ph-bg)', Icon: MdScience, chartColor: '#a78bfa' },
};

function buildChartOptions(color, unit) {
  return {
    chart: { type: 'area', background: 'transparent', toolbar: { show: false }, zoom: { enabled: false }, animations: { enabled: true, speed: 600 } },
    theme: { mode: 'dark' },
    colors: [color],
    stroke: { curve: 'smooth', width: 2 },
    markers: { size: 0 },
    dataLabels: { enabled: false },
    xaxis: {
      type: 'datetime',
      labels: {
        show: false
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: '#475569', fontSize: '10px' },
        formatter: v => v != null ? `${Number(v).toFixed(1)}` : '',
      },
      tickAmount: 4,
    },
    grid: { borderColor: 'rgba(255,255,255,0.04)', strokeDashArray: 3, padding: { left: 4, right: 8 } },
    tooltip: { 
      theme: 'dark', 
      x: { 
        show: true,
        format: 'HH:mm'
      }, 
      y: { formatter: v => v != null ? `${Number(v).toFixed(2)}${unit}` : '' }, 
      marker: { show: true } 
    },
    fill: {
      type: 'gradient',
      gradient: { shade: 'dark', type: 'vertical', shadeIntensity: 0.4, gradientToColors: ['transparent'], opacityFrom: 0.5, opacityTo: 0, stops: [0, 100] },
    },
  };
}

function SensorCard({ sensorKey, value }) {
  const { Icon, label, color, bg, unit } = SENSOR_CONFIG[sensorKey];
  const displayVal = value !== undefined && value !== null ? Number(value).toFixed(1) : '—';

  return (
    <div className="glass-card" style={{ padding: '22px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
      <div>
        <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '8px', fontWeight: '500' }}>{label}</p>
        <p style={{ fontSize: '36px', fontWeight: '800', color: 'var(--color-text-primary)', lineHeight: 1, letterSpacing: '-1px' }}>
          {displayVal}
          <span style={{ fontSize: '16px', fontWeight: '500', color: 'var(--color-text-secondary)', marginLeft: '4px' }}>{unit}</span>
        </p>
        <p style={{ fontSize: '12px', color: value !== null && value !== undefined ? 'var(--color-humid)' : 'var(--color-text-muted)', marginTop: '6px' }}>
          {value !== null && value !== undefined ? 'Live reading' : 'No data'}
        </p>
      </div>
      <div style={{ width: '52px', height: '52px', borderRadius: '14px', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={28} color={color} />
      </div>
    </div>
  );
}

function ChartCard({ sensorKey, data }) {
  const { label, chartColor, unit, Icon, color } = SENSOR_CONFIG[sensorKey];
  
  const seriesData = data
    .filter(r => r.timestamp)
    .map(r => {
      const rawVal = sensorKey === 'humidity'
        ? (r.moisture != null ? r.moisture : r.humidity)
        : sensorKey === 'phLevel'
          ? (r.ph != null ? r.ph : r.phLevel)
          : r[sensorKey];
      return {
        x: new Date(r.timestamp).getTime(),
        y: rawVal !== null && rawVal !== undefined ? Number(rawVal) : null
      };
    })
    .sort((a, b) => a.x - b.x);

  const series = [{ name: label, data: seriesData }];
  const options = buildChartOptions(chartColor, unit);

  return (
    <div className="glass-card" style={{ padding: '20px 22px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
        <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: SENSOR_CONFIG[sensorKey].bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={18} color={color} />
        </div>
        <p className="section-title" style={{ fontSize: '15px' }}>{label}</p>
      </div>
      {data.length === 0 ? (
        <div style={{ height: '160px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', fontSize: '13px' }}>No history for selected date</div>
      ) : (
        <ReactApexChart options={options} series={series} type="area" height={170} />
      )}
    </div>
  );
}

function DashboardPage() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('hsUser') || '{}');
  const [devicesList, setDevicesList] = useState(user.deviceConnected || []);

  const [selectedDevice, setSelectedDevice] = useState(
    localStorage.getItem('hsDevice') || (user.deviceConnected || [])[0] || ''
  );
  const [deviceDropdown, setDeviceDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDeviceDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const [latest, setLatest] = useState({ temperature: null, humidity: null, waterLevel: null, phLevel: null, timestamp: null, motorStatus: false, motorMessage: '' });
  const [history, setHistory] = useState([]);
  
  const latestRef = useRef(latest);
  useEffect(() => {
    latestRef.current = latest;
  }, [latest]);

  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [isLoadingLatest, setIsLoadingLatest] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [statusBadge, setStatusBadge] = useState({ label: 'Normal', className: 'badge-success' });

  const formatDisplayTime = ts => {
    if (!ts) return '';
    return dayjs(ts).format('HH:mm');
  };

  const classifyStatus = (data) => {
    if (!data || data.temperature === null) return { label: 'No Data', className: 'badge-warning' };
    if (data.temperature > 35 || (data.phLevel != null && (data.phLevel < 5.5 || data.phLevel > 7.5)) || (data.waterLevel != null && data.waterLevel < 10)) {
      return { label: 'Alert', className: 'badge-danger' };
    }
    return { label: 'Normal', className: 'badge-success' };
  };

  const fetchLatest = useCallback(async (deviceId) => {
    if (!deviceId) return;
    setIsLoadingLatest(true);
    try {
      const res = await axios.get(`${GATEWAY_URL}/telemetry/latest/${deviceId}`, {
        headers: { Authorization: user.token }
      });
      const dataMapped = {
        temperature: res.data.temperature,
        humidity: res.data.moisture != null ? res.data.moisture : res.data.humidity,
        waterLevel: res.data.waterLevel,
        phLevel: res.data.ph != null ? res.data.ph : res.data.phLevel,
        timestamp: res.data.timestamp,
        motorStatus: res.data.motorStatus || false,
        motorMessage: res.data.motorMessage || ''
      };
      setLatest(dataMapped);
      setStatusBadge(classifyStatus(dataMapped));
    } catch {
      setLatest({ temperature: null, humidity: null, waterLevel: null, phLevel: null, timestamp: null, motorStatus: false, motorMessage: '' });
      setStatusBadge({ label: 'Offline', className: 'badge-warning' });
    } finally {
      setIsLoadingLatest(false);
    }
  }, [user.token]);

  const fetchHistory = useCallback(async (deviceId, date) => {
    if (!deviceId || !date) return;
    setIsLoadingHistory(true);
    try {
      const res = await axios.get(`${GATEWAY_URL}/telemetry/history/${deviceId}/${date}`, {
        headers: { Authorization: user.token }
      });
      setHistory(res.data || []);
    } catch {
      setHistory([]);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [user.token]);

  useEffect(() => {
    if (!user.token) { navigate('/'); return; }
    fetchLatest(selectedDevice);
    fetchHistory(selectedDevice, selectedDate);

    if (!selectedDevice) return;

    let socket;
    let reconnectTimeout;
    const connectWebSocket = () => {
      // Connect to telemetry service websocket
      socket = new WebSocket(`${WEBSOCKET_URL}/ws/telemetry/${selectedDevice}`);

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          const prev = latestRef.current;
          
          const getVal = (val, prevVal) => (val !== undefined && val !== null) ? val : prevVal;
          
          const tempVal = getVal(payload.temperature, prev.temperature);
          const humVal = getVal(payload.moisture != null ? payload.moisture : payload.humidity, prev.humidity);
          const wlVal = getVal(payload.waterLevel, prev.waterLevel);
          const phVal = getVal(payload.ph != null ? payload.ph : payload.phLevel, prev.phLevel);
          const tsVal = getVal(payload.timestamp, prev.timestamp);
          
          const nextStatus = getVal(payload.motorStatus, prev.motorStatus);
          const nextMessage = getVal(payload.motorMessage, prev.motorMessage);
          
          const dataMapped = {
            temperature: tempVal,
            humidity: humVal,
            waterLevel: wlVal,
            phLevel: phVal,
            timestamp: tsVal,
            motorStatus: nextStatus,
            motorMessage: nextMessage
          };
          
          if (prev.motorStatus !== undefined && prev.motorStatus !== null && nextStatus !== prev.motorStatus && nextMessage) {
            setMotorResultAlert({ show: true, message: nextMessage, success: true });
          }
          
          setLatest(dataMapped);
          setStatusBadge(classifyStatus(dataMapped));

          if (payload.temperature !== undefined && payload.temperature !== null) {
            setHistory(prevHist => {
              const limit = 20;
              // Map payload properties to match the schema expected by ChartCard series mapping
              const historyItem = {
                temperature: payload.temperature,
                moisture: payload.moisture,
                humidity: payload.humidity,
                waterLevel: payload.waterLevel,
                ph: payload.ph,
                phLevel: payload.phLevel,
                timestamp: payload.timestamp || new Date().toISOString()
              };
              return [...prevHist, historyItem].slice(-limit);
            });
          }
        } catch (err) {
          console.error("Failed to parse websocket message:", err);
        }
      };

      socket.onclose = () => {
        // Attempt reconnection after 5 seconds
        reconnectTimeout = setTimeout(connectWebSocket, 5000);
      };

      socket.onerror = (err) => {
        console.error("Websocket error:", err);
        socket.close();
      };
    };

    connectWebSocket();

    return () => {
      if (socket) socket.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, [selectedDevice, selectedDate, navigate, user.token, fetchLatest, fetchHistory]);

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [motorConfirm, setMotorConfirm] = useState({ show: false, action: 'ON' });
  const [motorResultAlert, setMotorResultAlert] = useState({ show: false, message: '', success: true });
  const [deviceToRemove, setDeviceToRemove] = useState(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const handleDeviceSelect = (device) => {
    setSelectedDevice(device);
    localStorage.setItem('hsDevice', device);
    setDeviceDropdown(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('hsUser');
    localStorage.removeItem('hsDevice');
    navigate('/');
  };

  const handleMotorToggle = () => {
    if (!selectedDevice) return;
    const nextStatus = !latest.motorStatus;
    setMotorConfirm({ show: true, action: nextStatus ? 'ON' : 'OFF' });
  };

  const executeMotorToggle = async (action) => {
    const nextStatus = action === 'ON';
    setMotorConfirm({ show: false, action: 'ON' });
    try {
      await axios.post(`${GATEWAY_URL}/telemetry/motor/control/${selectedDevice}?status=${nextStatus}`, null, {
        headers: { Authorization: user.token }
      });
      setMotorResultAlert({ show: true, message: `Motor is turned ${action}`, success: true });
      setLatest(prev => ({
        ...prev,
        motorStatus: nextStatus,
        motorMessage: nextStatus ? "Motor turned ON manually." : "Motor turned OFF manually."
      }));
    } catch (err) {
      setMotorResultAlert({ show: true, message: "Failed to control motor: " + (err.response?.data?.message || err.message), success: false });
    }
  };

  const handleRemoveDevice = async () => {
    if (!deviceToRemove) return;
    setIsRemoving(true);
    try {
      await axios.put(
        `${GATEWAY_URL}/device/disconnect-device-user/${user.id}/${deviceToRemove}`,
        null,
        { headers: { Authorization: user.token } }
      );
      
      const newDevices = devicesList.filter(d => d !== deviceToRemove);
      const updatedUser = { ...user, deviceConnected: newDevices };
      localStorage.setItem('hsUser', JSON.stringify(updatedUser));
      setDevicesList(newDevices);
      
      if (selectedDevice === deviceToRemove) {
        const nextDevice = newDevices[0] || '';
        setSelectedDevice(nextDevice);
        if (nextDevice) {
          localStorage.setItem('hsDevice', nextDevice);
        } else {
          localStorage.removeItem('hsDevice');
        }
      }
      setDeviceToRemove(null);
    } catch (err) {
      alert("Failed to remove device: " + (err.response?.data?.message || err.message));
    } finally {
      setIsRemoving(false);
    }
  };

  const sensorKeys = ['temperature', 'humidity', 'waterLevel', 'phLevel'];

  return (
    <div className="app-bg" style={{ minHeight: '100vh' }}>
      <header style={{ backdropFilter: 'blur(20px)', background: 'rgba(10,15,30,0.8)', borderBottom: '1px solid var(--color-border)', position: 'sticky', top: 0, zIndex: 100, padding: '0 24px', height: '68px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, var(--color-primary-dark), var(--color-primary))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MdWaterDrop size={20} color="#0a0f1e" />
          </div>
          <div>
            <p style={{ fontWeight: '800', fontSize: '16px', lineHeight: 1 }}>HydroSync</p>
            <p style={{ fontSize: '11px', color: 'var(--color-text-muted)', lineHeight: 1, marginTop: '2px' }}>NFT Rack Monitor</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {selectedDevice && (
            <div className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 14px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: latest.motorStatus ? '#34d399' : '#f87171', boxShadow: latest.motorStatus ? '0 0 8px #34d399' : 'none', transition: 'all 0.3s' }} />
                <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--color-text-primary)' }}>
                  Motor: {latest.motorStatus ? 'ON' : 'OFF'}
                </span>
              </div>
              <button 
                id="motor-toggle-btn"
                onClick={handleMotorToggle}
                className="btn-primary" 
                style={{ 
                  padding: '5px 10px', 
                  fontSize: '11px', 
                  background: latest.motorStatus ? 'linear-gradient(135deg, #ef4444, #f87171)' : 'linear-gradient(135deg, var(--color-primary-dark), var(--color-primary))',
                  color: latest.motorStatus ? '#ffffff' : '#0a0f1e',
                  transition: 'all 0.3s'
                }}
              >
                <MdPowerSettingsNew size={12} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                {latest.motorStatus ? 'OFF' : 'ON'}
              </button>
            </div>
          )}

          <div ref={dropdownRef} style={{ position: 'relative' }}>
            <button
              id="device-selector"
              onClick={() => setDeviceDropdown(v => !v)}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: 'rgba(34,211,238,0.08)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', color: 'var(--color-text-primary)', fontSize: '13px', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s' }}
            >
              {selectedDevice || 'Select Device'}
              <MdArrowDropDown size={20} color="var(--color-primary)" style={{ transform: deviceDropdown ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
            </button>
            {deviceDropdown && (
              <div style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, background: 'rgba(15,23,42,0.98)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', backdropFilter: 'blur(20px)', minWidth: '180px', zIndex: 200, overflow: 'hidden', boxShadow: '0 16px 40px rgba(0,0,0,0.5)' }}>
                {devicesList.map(d => (
                  <div key={d} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', borderBottom: '1px solid rgba(255,255,255,0.03)', background: d === selectedDevice ? 'rgba(34,211,238,0.1)' : 'transparent' }}>
                    <button key={d} id={`device-opt-${d}`} onClick={() => handleDeviceSelect(d)} style={{ flex: 1, padding: '11px 16px', background: 'transparent', border: 'none', color: d === selectedDevice ? 'var(--color-primary)' : 'var(--color-text-secondary)', fontSize: '13px', fontWeight: d === selectedDevice ? '600' : '400', cursor: 'pointer', textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {d}
                    </button>
                    <button key={`rm-${d}`} id={`device-remove-${d}`} onClick={(e) => { e.stopPropagation(); setDeviceToRemove(d); setDeviceDropdown(false); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f87171', padding: '11px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }} title="Remove device">
                      <MdDeleteOutline size={16} />
                    </button>
                  </div>
                ))}
                <div style={{ borderTop: '1px solid var(--color-border)' }}>
                  <button id="add-device-btn" onClick={() => navigate('/add-device')} style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', padding: '11px 16px', background: 'transparent', border: 'none', color: 'var(--color-primary)', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                    <MdAddCircleOutline size={16} /> Add Device
                  </button>
                </div>
              </div>
            )}
          </div>

          <button id="logout-btn" onClick={() => setShowLogoutConfirm(true)} className="btn-ghost" style={{ padding: '8px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <MdOutlineLogout size={16} /> Logout
          </button>
        </div>
      </header>

      <main style={{ padding: '28px 24px', width: '100%', margin: 0 }}>
        <div className="fade-in">
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                <h1 style={{ fontSize: '26px', fontWeight: '800', color: 'var(--color-text-primary)' }}>
                  Hello, {user.fullName || 'Farmer'} 👋
                </h1>
              </div>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>
                Monitoring {selectedDevice || 'none'} {latest.timestamp ? `· Last update: ${dayjs(latest.timestamp).format('DD/MM/YYYY HH:mm')}` : ''}
              </p>
            </div>
            <button id="refresh-btn" onClick={() => { fetchLatest(selectedDevice); fetchHistory(selectedDevice, selectedDate); }} style={{ padding: '8px 14px', background: 'rgba(34,211,238,0.08)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', color: 'var(--color-primary)', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
              ↺ Refresh
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '28px' }}>
            {isLoadingLatest ? (
              sensorKeys.map(k => (
                <div key={k} className="glass-card" style={{ padding: '22px 24px', height: '110px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className="spinner" />
                </div>
              ))
            ) : (
              sensorKeys.map(k => (
                <SensorCard key={k} sensorKey={k} value={latest[k]} />
              ))
            )}
          </div>

          <div className="glass-card" style={{ padding: '20px 24px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <h2 className="section-title">Sensor History</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Date:</label>
                <input
                  id="date-picker"
                  type="date"
                  className="input-field"
                  style={{ width: 'auto', padding: '7px 12px', fontSize: '13px' }}
                  value={selectedDate}
                  max={dayjs().format('YYYY-MM-DD')}
                  onChange={e => setSelectedDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {isLoadingHistory ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '200px' }}>
              <span className="spinner" />
            </div>
          ) : (
            <div className="charts-grid">
              {sensorKeys.map(k => (
                <ChartCard key={k} sensorKey={k} data={history} />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Logout Confirmation Dialog */}
      {showLogoutConfirm && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(10, 15, 30, 0.75)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '24px' }}>
          <div className="glass-card fade-in" style={{ width: '100%', maxWidth: '380px', padding: '32px', textAlign: 'center', border: '1px solid rgba(248, 113, 113, 0.2)' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(248, 113, 113, 0.15)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
              <MdOutlineLogout size={28} color="#f87171" />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--color-text-primary)', marginBottom: '8px' }}>Log Out</h3>
            <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: '28px', lineHeight: '1.5' }}>Are you sure you want to log out of your HydroSync account?</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setShowLogoutConfirm(false)} className="btn-ghost" style={{ flex: 1, padding: '11px' }}>Cancel</button>
              <button onClick={handleLogout} className="btn-primary" style={{ flex: 1, padding: '11px', background: 'linear-gradient(135deg, #ef4444, #f87171)', color: '#ffffff' }}>Log Out</button>
            </div>
          </div>
        </div>
      )}

      {/* Device Removal Confirmation Dialog */}
      {deviceToRemove && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(10, 15, 30, 0.75)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '24px' }}>
          <div className="glass-card fade-in" style={{ width: '100%', maxWidth: '380px', padding: '32px', textAlign: 'center', border: '1px solid rgba(248, 113, 113, 0.2)' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(248, 113, 113, 0.15)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
              <MdDeleteOutline size={28} color="#f87171" />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--color-text-primary)', marginBottom: '8px' }}>Remove Device</h3>
            <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: '28px', lineHeight: '1.5' }}>
              Are you sure you want to remove <strong style={{ color: 'var(--color-text-primary)' }}>{deviceToRemove}</strong>? This will unlink the device from your account.
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setDeviceToRemove(null)} className="btn-ghost" style={{ flex: 1, padding: '11px' }} disabled={isRemoving}>Cancel</button>
              <button onClick={handleRemoveDevice} className="btn-primary" style={{ flex: 1, padding: '11px', background: 'linear-gradient(135deg, #ef4444, #f87171)', color: '#ffffff' }} disabled={isRemoving}>
                {isRemoving ? <span className="spinner" style={{ width: '16px', height: '16px', borderWidth: '2px' }} /> : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Motor Action Confirmation Dialog */}
      {motorConfirm.show && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(10, 15, 30, 0.75)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '24px' }}>
          <div className="glass-card fade-in" style={{ width: '100%', maxWidth: '380px', padding: '32px', textAlign: 'center', border: '1px solid rgba(34, 211, 238, 0.2)' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'rgba(34, 211, 238, 0.15)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
              <MdPowerSettingsNew size={28} color="var(--color-primary)" />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--color-text-primary)', marginBottom: '8px' }}>Turn Motor {motorConfirm.action}</h3>
            <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: '28px', lineHeight: '1.5' }}>
              Are you sure you want to turn <strong style={{ color: 'var(--color-primary)' }}>{motorConfirm.action}</strong> the water pump motor for this device?
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setMotorConfirm({ show: false, action: 'ON' })} className="btn-ghost" style={{ flex: 1, padding: '11px' }}>Cancel</button>
              <button onClick={() => executeMotorToggle(motorConfirm.action)} className="btn-primary" style={{ flex: 1, padding: '11px', background: 'linear-gradient(135deg, var(--color-primary-dark), var(--color-primary))', color: '#0a0f1e' }}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      {/* Motor Action Success/Error Alert Dialog */}
      {motorResultAlert.show && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(10, 15, 30, 0.75)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1001, padding: '24px' }}>
          <div className="glass-card fade-in" style={{ width: '100%', maxWidth: '380px', padding: '32px', textAlign: 'center', border: motorResultAlert.success ? '1px solid rgba(52, 211, 153, 0.2)' : '1px solid rgba(248, 113, 113, 0.2)' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: motorResultAlert.success ? 'rgba(52, 211, 153, 0.15)' : 'rgba(248, 113, 113, 0.15)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
              <MdPowerSettingsNew size={28} color={motorResultAlert.success ? '#34d399' : '#f87171'} />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--color-text-primary)', marginBottom: '8px' }}>
              {motorResultAlert.success ? 'Success' : 'Failed'}
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)', marginBottom: '28px', lineHeight: '1.5' }}>
              {motorResultAlert.message}
            </p>
            <button onClick={() => setMotorResultAlert({ show: false, message: '', success: true })} className="btn-primary" style={{ width: '100%', padding: '11px' }}>
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
