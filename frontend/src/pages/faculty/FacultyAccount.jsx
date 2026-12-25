import { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';

const FacultyAccount = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { theme, toggleTheme } = useTheme();

  const [formData, setFormData] = useState({
    name: '',
    department: '',
    facultyId: '',
    subject: '',
    experience: '',
    contactNumber: '',
    qualification: '',
    address: ''
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/faculty/profile');
      if (res.data) {
        setProfile(res.data);
        setFormData({
          name: res.data.user?.name || '',
          department: res.data.profile?.department || '',
          facultyId: res.data.profile?.facultyId || '',
          subject: res.data.profile?.subject || '',
          experience: res.data.profile?.experience || '',
          contactNumber: res.data.profile?.contactNumber || '',
          qualification: res.data.profile?.qualification || '',
          address: res.data.profile?.address || ''
        });
      }
    } catch (err) {
      setError('Failed to load faculty profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError('');
    setSuccess('');

    try {
      await api.put('/faculty/profile', formData);
      setSuccess('Profile updated successfully!');
      fetchProfile();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleReset = () => {
    fetchProfile();
    setSuccess('');
    setError('');
  };

  if (loading) return <div className="text-center mt-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <Container className="py-4">
      <h2 className="fw-bold mb-4">Faculty Account Settings</h2>
      
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

      <Row>
        <Col lg={8}>
          <Card className="shadow-sm border-0 mb-4">
            <Card.Header className="bg-primary text-white py-3">
              <h5 className="mb-0">Professional Profile</h5>
            </Card.Header>
            <Card.Body className="p-4">
              <Form onSubmit={handleSubmit}>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Full Name</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="name" 
                        value={formData.name} 
                        onChange={handleChange} 
                        required 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Username (Read-only)</Form.Label>
                      <Form.Control 
                        type="text" 
                        value={profile?.user?.username || ''} 
                        disabled 
                        className="bg-light"
                      />
                    </Form.Group>
                  </Col>
                </Row>

                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Faculty ID</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="facultyId" 
                        value={formData.facultyId} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Department</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="department" 
                        value={formData.department} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                </Row>

                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Specialization Subject</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="subject" 
                        value={formData.subject} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Experience (Years)</Form.Label>
                      <Form.Control 
                        type="number" 
                        name="experience" 
                        value={formData.experience} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                </Row>

                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Contact Number</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="contactNumber" 
                        value={formData.contactNumber} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Highest Qualification</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="qualification" 
                        value={formData.qualification} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                </Row>

                <Form.Group className="mb-4">
                  <Form.Label className="fw-bold small">Office Address</Form.Label>
                  <Form.Control 
                    as="textarea" 
                    rows={3} 
                    name="address" 
                    value={formData.address} 
                    onChange={handleChange} 
                  />
                </Form.Group>

                <div className="d-flex gap-2">
                  <Button variant="primary" type="submit" className="px-4" disabled={submitLoading}>
                    {submitLoading ? 'Saving...' : 'Save Changes'}
                  </Button>
                  <Button variant="outline-secondary" type="button" onClick={handleReset}>
                    Reset
                  </Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={4}>
          <Card className="shadow-sm border-0 mb-4">
            <Card.Header className="bg-dark text-white py-3">
              <h5 className="mb-0">Theme Settings</h5>
            </Card.Header>
            <Card.Body className="p-4">
              <div className="d-grid gap-2">
                <Button 
                  variant={theme === 'light' ? 'primary' : 'outline-secondary'} 
                  onClick={() => toggleTheme('light')}
                >
                  ☀️ Light Mode
                </Button>
                <Button 
                  variant={theme === 'dark' ? 'primary' : 'outline-secondary'} 
                  onClick={() => toggleTheme('dark')}
                >
                  🌙 Dark Mode
                </Button>
              </div>
            </Card.Body>
          </Card>

          <Card className="shadow-sm border-0 bg-success text-white text-center p-4">
            <div className="mb-3 mx-auto" style={{ width: '80px', height: '80px' }}>
              <div 
                className="rounded-circle bg-white text-success d-flex align-items-center justify-content-center h-100 w-100"
                style={{ fontSize: '2rem', fontWeight: 'bold' }}
              >
                {formData.name ? formData.name.charAt(0).toUpperCase() : 'F'}
              </div>
            </div>
            <h5 className="fw-bold mb-1">{formData.name}</h5>
            <p className="opacity-75 small mb-0">{profile?.user?.username}</p>
            <p className="small mb-0 mt-2">{formData.subject}</p>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default FacultyAccount;
