import { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner, Image, ProgressBar } from 'react-bootstrap';
import api from '../../services/api';
import { useTheme } from '../../context/ThemeContext';

const StudentAccount = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { theme, toggleTheme } = useTheme();
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    bloodGroup: '',
    mobileNumber: '',
    email: '',
    address: '',
    dob: '',
    gender: '',
    branch: '',
    year: '',
    collegeEmail: '',
    personalEmail: '',
    fatherName: '',
    fatherMobile: '',
    fatherEmail: '',
    motherName: '',
    motherMobile: '',
    motherEmail: '',
    parentEmail: '',
    guardianName: '',
    guardianRelationship: '',
    guardianMobile: '',
    guardianEmail: '',
    emergencyContact: '',
    profilePhoto: null
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/student/profile');
      if (res.data) {
        setProfile(res.data);
        setFormData({
          name: res.data.user?.name || '',
          bloodGroup: res.data.profile?.bloodGroup || '',
          mobileNumber: res.data.profile?.mobileNumber || '',
          email: res.data.profile?.email || '',
          address: res.data.profile?.address || '',
          dob: res.data.profile?.dob ? res.data.profile.dob.split('T')[0] : '',
          gender: res.data.profile?.gender || '',
          branch: res.data.profile?.branch || '',
          year: res.data.profile?.year || '',
          collegeEmail: res.data.profile?.collegeEmail || '',
          personalEmail: res.data.profile?.personalEmail || '',
          fatherName: res.data.profile?.fatherName || '',
          fatherMobile: res.data.profile?.fatherMobile || '',
          fatherEmail: res.data.profile?.fatherEmail || '',
          motherName: res.data.profile?.motherName || '',
          motherMobile: res.data.profile?.motherMobile || '',
          motherEmail: res.data.profile?.motherEmail || '',
          parentEmail: res.data.profile?.parentEmail || '',
          guardianName: res.data.profile?.guardianName || '',
          guardianRelationship: res.data.profile?.guardianRelationship || '',
          guardianMobile: res.data.profile?.guardianMobile || '',
          guardianEmail: res.data.profile?.guardianEmail || '',
          emergencyContact: res.data.profile?.emergencyContact || '',
          profilePhoto: null
        });
        if (res.data.user?.profilePhoto) {
          setPreviewUrl(`http://localhost:5000${res.data.user.profilePhoto}`);
        }
      }
    } catch (err) {
      setError('Failed to load profile details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, profilePhoto: file });
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError('');
    setSuccess('');

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      if (formData[key] !== null) {
        data.append(key, formData[key]);
      }
    });

    try {
      await api.put('/student/profile', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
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
    setPreviewUrl(profile?.user?.profilePhoto ? `http://localhost:5000${profile.user.profilePhoto}` : null);
  };

  if (loading) return <div className="text-center mt-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold mb-0">Student Profile Settings</h2>
      </div>
      
      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

      <Form onSubmit={handleSubmit}>
        <Row>
          <Col lg={8}>
            {/* Basic Info Section */}
            <Card className="shadow-sm border-0 mb-4">
              <Card.Header className="bg-primary text-white py-3">
                <h5 className="mb-0">Basic Information</h5>
              </Card.Header>
              <Card.Body className="p-4">
                <Row className="mb-4 text-center">
                  <Col>
                    <div className="position-relative d-inline-block">
                      {previewUrl ? (
                        <Image 
                          src={previewUrl} 
                          roundedCircle 
                          style={{ width: '150px', height: '150px', objectFit: 'cover' }} 
                          className="shadow"
                        />
                      ) : (
                        <div 
                          className="rounded-circle bg-light text-primary d-flex align-items-center justify-content-center shadow mx-auto"
                          style={{ width: '150px', height: '150px', fontSize: '4rem', fontWeight: 'bold' }}
                        >
                          {formData.name ? formData.name.charAt(0).toUpperCase() : 'S'}
                        </div>
                      )}
                      <Button 
                        variant="dark" 
                        size="sm" 
                        className="position-absolute bottom-0 end-0 rounded-circle p-2"
                        onClick={() => fileInputRef.current.click()}
                      >
                        📷
                      </Button>
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        hidden 
                        accept="image/*" 
                        onChange={handleFileChange} 
                      />
                    </div>
                    <p className="mt-2 text-muted small">Click the camera icon to upload photo</p>
                  </Col>
                </Row>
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
                      <Form.Label className="fw-bold small">Roll Number (Read-only)</Form.Label>
                      <Form.Control 
                        type="text" 
                        value={profile?.profile?.rollNo || ''} 
                        disabled 
                        className="bg-light"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Gender</Form.Label>
                      <Form.Select 
                        name="gender" 
                        value={formData.gender} 
                        onChange={handleChange}
                      >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Date of Birth</Form.Label>
                      <Form.Control 
                        type="date" 
                        name="dob" 
                        value={formData.dob} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Blood Group</Form.Label>
                      <Form.Select 
                        name="bloodGroup" 
                        value={formData.bloodGroup} 
                        onChange={handleChange}
                      >
                        <option value="">Select Blood Group</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Branch</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="branch" 
                        value={formData.branch} 
                        onChange={handleChange} 
                        placeholder="e.g. Computer Science"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Year</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="year" 
                        value={formData.year} 
                        onChange={handleChange} 
                        placeholder="e.g. 3rd Year"
                      />
                    </Form.Group>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* Contact Info Section */}
            <Card className="shadow-sm border-0 mb-4">
              <Card.Header className="bg-info text-white py-3">
                <h5 className="mb-0">Contact Information</h5>
              </Card.Header>
              <Card.Body className="p-4">
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Student Mobile Number</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="mobileNumber" 
                        value={formData.mobileNumber} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Email Address</Form.Label>
                      <Form.Control 
                        type="email" 
                        name="email" 
                        value={formData.email} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">College Email Address</Form.Label>
                      <Form.Control 
                        type="email" 
                        name="collegeEmail" 
                        value={formData.collegeEmail} 
                        onChange={handleChange} 
                        placeholder="e.g. name@college.edu"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Personal Email Address</Form.Label>
                      <Form.Control 
                        type="email" 
                        name="personalEmail" 
                        value={formData.personalEmail} 
                        onChange={handleChange} 
                        placeholder="e.g. name@gmail.com"
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Emergency Contact Number</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="emergencyContact" 
                        value={formData.emergencyContact} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Form.Group className="mb-0">
                  <Form.Label className="fw-bold small">Permanent Address</Form.Label>
                  <Form.Control 
                    as="textarea" 
                    rows={3} 
                    name="address" 
                    value={formData.address} 
                    onChange={handleChange} 
                  />
                </Form.Group>
              </Card.Body>
            </Card>

            {/* Parent / Guardian Info Section */}
            <Card className="shadow-sm border-0 mb-4">
              <Card.Header className="bg-success text-white py-3">
                <h5 className="mb-0">Parent / Guardian Details</h5>
              </Card.Header>
              <Card.Body className="p-4">
                <Row>
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Father's Name</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="fatherName" 
                        value={formData.fatherName} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Father's Mobile Number</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="fatherMobile" 
                        value={formData.fatherMobile} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Father's Email Address</Form.Label>
                      <Form.Control 
                        type="email" 
                        name="fatherEmail" 
                        value={formData.fatherEmail} 
                        onChange={handleChange} 
                        placeholder="Father's Email"
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Mother's Name</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="motherName" 
                        value={formData.motherName} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Mother's Mobile Number</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="motherMobile" 
                        value={formData.motherMobile} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Mother's Email Address</Form.Label>
                      <Form.Control 
                        type="email" 
                        name="motherEmail" 
                        value={formData.motherEmail} 
                        onChange={handleChange} 
                        placeholder="Mother's Email"
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Primary Parent Email Address</Form.Label>
                      <Form.Control 
                        type="email" 
                        name="parentEmail" 
                        value={formData.parentEmail} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Guardian's Name (Optional)</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="guardianName" 
                        value={formData.guardianName} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Guardian's Relationship</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="guardianRelationship" 
                        value={formData.guardianRelationship} 
                        onChange={handleChange} 
                        placeholder="e.g. Uncle, Aunt"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Guardian's Mobile Number</Form.Label>
                      <Form.Control 
                        type="text" 
                        name="guardianMobile" 
                        value={formData.guardianMobile} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-bold small">Guardian's Email Address</Form.Label>
                      <Form.Control 
                        type="email" 
                        name="guardianEmail" 
                        value={formData.guardianEmail} 
                        onChange={handleChange} 
                      />
                    </Form.Group>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            <div className="d-flex gap-3 mb-5">
              <Button variant="primary" type="submit" className="px-5 py-2 fw-bold" disabled={submitLoading}>
                {submitLoading ? <><Spinner size="sm" animation="border" className="me-2" /> Saving Changes...</> : 'Save Changes'}
              </Button>
              <Button variant="outline-secondary" type="button" className="px-4 py-2" onClick={handleReset} disabled={submitLoading}>
                Reset Form
              </Button>
            </div>
          </Col>

          <Col lg={4}>
            {/* Profile Completion Status Card */}
            <Card className="shadow-sm border-0 mb-4 bg-primary text-white text-center p-4 rounded-4">
              <h5 className="fw-bold mb-2">Profile Completion</h5>
              <div className="h2 fw-bold mb-3">{profile?.profile?.profileCompletion || 0}%</div>
              <ProgressBar 
                now={profile?.profile?.profileCompletion || 0} 
                variant={profile?.profile?.profileCompletion >= 90 ? "success" : "warning"} 
                className="mb-2 bg-white-50"
                style={{ height: '8px' }}
              />
              <small className="opacity-90">
                {profile?.profile?.profileCompletion >= 90 
                  ? "✓ Your profile is fully complete. Academic resources unlocked." 
                  : "⚠️ Complete at least 90% of your profile to unlock academic resources."
                }
              </small>
            </Card>

            {/* Academic Info */}
            <Card className="shadow-sm border-0 mb-4">
              <Card.Header className="bg-dark text-white py-3">
                <h5 className="mb-0">Academic Information</h5>
              </Card.Header>
              <Card.Body className="p-4">
                <div className="mb-3 pb-3 border-bottom">
                  <div className="text-muted small fw-bold text-uppercase">Section</div>
                  <div className="h6 mb-0 fw-bold">{profile?.profile?.section?.className || 'N/A'} - {profile?.profile?.section?.sectionName || 'N/A'}</div>
                </div>
                <div className="mb-0">
                  <div className="text-muted small fw-bold text-uppercase">Academic Year</div>
                  <div className="h6 mb-0 fw-bold">{profile?.profile?.section?.year || 'N/A'}</div>
                </div>
              </Card.Body>
            </Card>

            {/* Theme Settings */}
            <Card className="shadow-sm border-0 mb-4">
              <Card.Header className="bg-secondary text-white py-3">
                <h5 className="mb-0">Appearance Settings</h5>
              </Card.Header>
              <Card.Body className="p-4">
                <div className="d-grid gap-2">
                  <Button 
                    variant={theme === 'light' ? 'primary' : 'outline-secondary'} 
                    onClick={() => toggleTheme('light')}
                    className="text-start px-3"
                  >
                    ☀️ Light Mode
                  </Button>
                  <Button 
                    variant={theme === 'dark' ? 'primary' : 'outline-secondary'} 
                    onClick={() => toggleTheme('dark')}
                    className="text-start px-3"
                  >
                    🌙 Dark Mode
                  </Button>
                </div>
              </Card.Body>
            </Card>

            <Card className="shadow-sm border-0 bg-primary text-white text-center p-4">
              <h6 className="fw-bold mb-3">Profile Completion</h6>
              <div className="display-4 fw-bold mb-1">
                {Object.values(formData).filter(v => v && v !== '').length * 7}%
              </div>
              <p className="small opacity-75">Keep your profile updated for better communication.</p>
            </Card>
          </Col>
        </Row>
      </Form>
    </Container>
  );
};

export default StudentAccount;
