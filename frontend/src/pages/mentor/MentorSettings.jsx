import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { FaUserCog, FaLock, FaSlidersH, FaSave, FaCheckCircle, FaUser } from 'react-icons/fa';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';

const MentorSettings = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  const { theme, toggleTheme } = useTheme();

  // Profile fields state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    department: '',
    mobileNumber: ''
  });

  // Password change state
  const [pwdData, setPwdData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // System settings state
  const [sysSettings, setSysSettings] = useState({
    emailNotifications: true,
    weeklyDigest: false,
    alertThreshold: 75
  });

  useEffect(() => {
    fetchProfile();
    // Load local settings if any
    const savedSys = localStorage.getItem('edushield_sys_settings');
    if (savedSys) {
      setSysSettings(JSON.parse(savedSys));
    }
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/mentor/profile');
      if (res.data) {
        setProfile(res.data);
        setFormData({
          name: res.data.user?.name || '',
          email: res.data.user?.email || '',
          department: res.data.department || '',
          mobileNumber: res.data.mobileNumber || ''
        });
      }
    } catch (err) {
      setError('Failed to fetch profile settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitLoading(true);
    try {
      const res = await api.put('/mentor/profile', formData);
      setSuccess('Profile updated successfully!');
      setProfile(res.data.profile);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (pwdData.newPassword !== pwdData.confirmPassword) {
      setPwdError('New passwords do not match.');
      return;
    }

    setPwdLoading(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: pwdData.currentPassword,
        newPassword: pwdData.newPassword
      });
      setPwdSuccess('Password updated successfully!');
      setPwdData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwdError(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setPwdLoading(false);
    }
  };

  const handleSysSave = (e) => {
    e.preventDefault();
    localStorage.setItem('edushield_sys_settings', JSON.stringify(sysSettings));
    alert('System settings saved successfully!');
  };

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading settings registry...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">
          <FaUserCog className="text-primary me-2" /> Settings
        </h2>
        <p className="text-muted">Manage your personal profile, credentials, and notification settings.</p>
      </div>

      <Row className="g-4">
        {/* Profile Settings */}
        <Col lg={7}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-light fw-bold py-3 border-0">
              <FaUser className="me-2 text-primary" /> Profile Settings
            </Card.Header>
            <Card.Body className="p-4">
              {error && <Alert variant="danger" className="rounded-3 border-0">{error}</Alert>}
              {success && <Alert variant="success" className="rounded-3 border-0">{success}</Alert>}

              <Form onSubmit={handleProfileSubmit}>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Username</Form.Label>
                      <Form.Control type="text" value={profile?.user?.username || ''} disabled className="bg-light" />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Role</Form.Label>
                      <Form.Control type="text" value="Mentor" disabled className="bg-light text-capitalize" />
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Full Name</Form.Label>
                      <Form.Control 
                        type="text" 
                        value={formData.name} 
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })} 
                        required 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Email Address</Form.Label>
                      <Form.Control 
                        type="email" 
                        value={formData.email} 
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })} 
                        required 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Department</Form.Label>
                      <Form.Control 
                        type="text" 
                        value={formData.department} 
                        onChange={(e) => setFormData({ ...formData, department: e.target.value })} 
                        placeholder="e.g. Science & Humanities"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Contact Number</Form.Label>
                      <Form.Control 
                        type="text" 
                        value={formData.mobileNumber} 
                        onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })} 
                        placeholder="e.g. +1234567890"
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <div className="mt-4 text-end">
                  <Button variant="primary" type="submit" disabled={submitLoading} className="rounded-3 px-4">
                    {submitLoading ? 'Saving...' : <><FaSave className="me-2" /> Save Profile</>}
                  </Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        {/* Password & Theme & Sys Settings */}
        <Col lg={5}>
          <div className="d-flex flex-column gap-4 h-100">
            {/* Password Change */}
            <Card className="border-0 shadow-sm rounded-4">
              <Card.Header className="bg-light fw-bold py-3 border-0">
                <FaLock className="me-2 text-primary" /> Update Password
              </Card.Header>
              <Card.Body className="p-4">
                {pwdError && <Alert variant="danger" className="rounded-3 border-0">{pwdError}</Alert>}
                {pwdSuccess && <Alert variant="success" className="rounded-3 border-0">{pwdSuccess}</Alert>}

                <Form onSubmit={handlePasswordSubmit}>
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold text-muted">Current Password</Form.Label>
                    <Form.Control 
                      type="password" 
                      value={pwdData.currentPassword} 
                      onChange={(e) => setPwdData({ ...pwdData, currentPassword: e.target.value })} 
                      required 
                    />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold text-muted">New Password</Form.Label>
                    <Form.Control 
                      type="password" 
                      value={pwdData.newPassword} 
                      onChange={(e) => setPwdData({ ...pwdData, newPassword: e.target.value })} 
                      required 
                    />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold text-muted">Confirm New Password</Form.Label>
                    <Form.Control 
                      type="password" 
                      value={pwdData.confirmPassword} 
                      onChange={(e) => setPwdData({ ...pwdData, confirmPassword: e.target.value })} 
                      required 
                    />
                  </Form.Group>
                  <div className="text-end">
                    <Button variant="outline-primary" type="submit" disabled={pwdLoading} className="rounded-3 px-4">
                      {pwdLoading ? 'Updating...' : 'Update Password'}
                    </Button>
                  </div>
                </Form>
              </Card.Body>
            </Card>

            {/* System Preferences */}
            <Card className="border-0 shadow-sm rounded-4 flex-grow-1">
              <Card.Header className="bg-light fw-bold py-3 border-0">
                <FaSlidersH className="me-2 text-primary" /> System Preferences
              </Card.Header>
              <Card.Body className="p-4 d-flex flex-column justify-content-between">
                <Form onSubmit={handleSysSave}>
                  <Form.Group className="mb-3 d-flex justify-content-between align-items-center">
                    <div>
                      <Form.Label className="fw-semibold mb-0">System Theme</Form.Label>
                      <div className="text-muted small">Toggle between Light and Dark interface modes.</div>
                    </div>
                    <Button variant={theme === 'dark' ? 'dark' : 'outline-dark'} onClick={toggleTheme} className="rounded-pill px-3">
                      {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                    </Button>
                  </Form.Group>

                  <Form.Group className="mb-3 d-flex justify-content-between align-items-center">
                    <div>
                      <Form.Label className="fw-semibold mb-0">Email Notifications</Form.Label>
                      <div className="text-muted small">Send digests for new weak-student alerts.</div>
                    </div>
                    <Form.Check 
                      type="switch" 
                      id="email-notification-switch" 
                      checked={sysSettings.emailNotifications}
                      onChange={(e) => setSysSettings({ ...sysSettings, emailNotifications: e.target.checked })}
                    />
                  </Form.Group>

                  <Form.Group className="mb-4 d-flex justify-content-between align-items-center">
                    <div>
                      <Form.Label className="fw-semibold mb-0">Risk Threshold Percentage</Form.Label>
                      <div className="text-muted small">Minimum attendance threshold before alerting.</div>
                    </div>
                    <Form.Control 
                      type="number" 
                      style={{ maxWidth: '80px' }}
                      value={sysSettings.alertThreshold}
                      onChange={(e) => setSysSettings({ ...sysSettings, alertThreshold: Number(e.target.value) })}
                    />
                  </Form.Group>

                  <div className="text-end">
                    <Button variant="primary" type="submit" className="rounded-3 px-4">
                      Save Preferences
                    </Button>
                  </div>
                </Form>
              </Card.Body>
            </Card>
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default MentorSettings;
