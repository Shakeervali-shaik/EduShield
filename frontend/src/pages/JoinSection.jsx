import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Card, Form, Button, Alert, Spinner, Row, Col } from 'react-bootstrap';
import api from '../services/api';

const JoinSection = () => {
  const { inviteCode } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: '',
    confirmPassword: '',
    // Student basic
    rollNo: '',
    gender: '',
    branch: '',
    year: '',
    dob: '',
    bloodGroup: '',
    collegeEmail: '',
    personalEmail: '',
    mobileNumber: '',
    address: '',
    // Student parent
    fatherName: '',
    fatherMobile: '',
    fatherEmail: '',
    motherName: '',
    motherMobile: '',
    motherEmail: '',
    // Student guardian
    guardianName: '',
    guardianRelationship: '',
    guardianMobile: '',
    guardianEmail: '',
    // Faculty fields
    facultyId: '',
    department: '',
    specialization: '',
    qualification: '',
    experience: '',
    contactNumber: '',
    addressFaculty: ''
  });

  useEffect(() => {
    const fetchInvite = async () => {
      try {
        const res = await api.get(`/join/${inviteCode}`);
        setDetails(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Invalid or expired invite');
      } finally {
        setLoading(false);
      }
    };
    fetchInvite();
  }, [inviteCode]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      return setError('Passwords do not match');
    }

    setError('');
    setJoining(true);

    try {
      await api.post(`/join/${inviteCode}`, {
        ...formData,
        role: details.roleAllowed
      });
      setSuccess(`Joined successfully as ${details.roleAllowed}! Redirecting to login...`);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to join section');
    } finally {
      setJoining(false);
    }
  };

  if (loading) return <Container className="text-center py-5"><Spinner animation="border" /></Container>;

  if (error && !details) return (
    <Container className="py-5">
      <Alert variant="danger">{error}</Alert>
      <Button variant="primary" onClick={() => navigate('/login')}>Back to Login</Button>
    </Container>
  );

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <Card className="shadow-sm border-0">
            <Card.Body className="p-4">
              <div className="text-center mb-4">
                <h3 className="fw-bold">Join Section</h3>
                <p className="text-muted">You have been invited to join {details.className} - {details.sectionName}</p>
                <div className="bg-light p-2 rounded">
                  <strong>Role: {details.roleAllowed.toUpperCase()}</strong>
                </div>
              </div>

              {error && <Alert variant="danger">{error}</Alert>}
              {success && <Alert variant="success">{success}</Alert>}

              {!success && (
                <Form onSubmit={handleSubmit}>
                  <h6 className="fw-bold mb-3">Account Details</h6>
                  <Form.Group className="mb-3">
                    <Form.Label>Full Name</Form.Label>
                    <Form.Control type="text" name="name" value={formData.name} onChange={handleChange} required />
                  </Form.Group>

                  <Row>
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>Username</Form.Label>
                        <Form.Control type="text" name="username" value={formData.username} onChange={handleChange} required />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group className="mb-3">
                        <Form.Label>Password</Form.Label>
                        <Form.Control type="password" name="password" value={formData.password} onChange={handleChange} required />
                      </Form.Group>
                    </Col>
                  </Row>

                  <Form.Group className="mb-4">
                    <Form.Label>Confirm Password</Form.Label>
                    <Form.Control type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} required />
                  </Form.Group>

                  <h6 className="fw-bold mb-3 border-bottom pb-2 text-primary">Profile Details</h6>
                  {details.roleAllowed === 'student' ? (
                    <>
                      {/* Basic details */}
                      <p className="fw-semibold text-secondary mb-2 small text-uppercase">Basic Information</p>
                      <Row>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Roll Number</Form.Label>
                            <Form.Control type="text" name="rollNo" value={formData.rollNo} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Gender</Form.Label>
                            <Form.Select name="gender" value={formData.gender} onChange={handleChange} required>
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
                            <Form.Label className="small fw-semibold">Date of Birth</Form.Label>
                            <Form.Control type="date" name="dob" value={formData.dob} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Blood Group</Form.Label>
                            <Form.Select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange} required>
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
                            <Form.Label className="small fw-semibold">Branch</Form.Label>
                            <Form.Control type="text" name="branch" value={formData.branch} onChange={handleChange} placeholder="e.g. Computer Science" required />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Year</Form.Label>
                            <Form.Control type="text" name="year" value={formData.year} onChange={handleChange} placeholder="e.g. 3rd Year" required />
                          </Form.Group>
                        </Col>
                      </Row>

                      {/* Contact details */}
                      <p className="fw-semibold text-secondary mb-2 mt-3 small text-uppercase">Contact Details</p>
                      <Row>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Mobile Number</Form.Label>
                            <Form.Control type="text" name="mobileNumber" value={formData.mobileNumber} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">College Email</Form.Label>
                            <Form.Control type="email" name="collegeEmail" value={formData.collegeEmail} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                      </Row>
                      <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold">Personal Email</Form.Label>
                        <Form.Control type="email" name="personalEmail" value={formData.personalEmail} onChange={handleChange} required />
                      </Form.Group>
                      <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold">Permanent Address</Form.Label>
                        <Form.Control as="textarea" rows={2} name="address" value={formData.address} onChange={handleChange} required />
                      </Form.Group>

                      {/* Parent details */}
                      <p className="fw-semibold text-secondary mb-2 mt-3 small text-uppercase">Parent Details</p>
                      <Row>
                        <Col md={4}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Father's Name</Form.Label>
                            <Form.Control type="text" name="fatherName" value={formData.fatherName} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                        <Col md={4}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Father's Mobile</Form.Label>
                            <Form.Control type="text" name="fatherMobile" value={formData.fatherMobile} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                        <Col md={4}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Father's Email</Form.Label>
                            <Form.Control type="email" name="fatherEmail" value={formData.fatherEmail} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                      </Row>
                      <Row>
                        <Col md={4}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Mother's Name</Form.Label>
                            <Form.Control type="text" name="motherName" value={formData.motherName} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                        <Col md={4}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Mother's Mobile</Form.Label>
                            <Form.Control type="text" name="motherMobile" value={formData.motherMobile} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                        <Col md={4}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Mother's Email</Form.Label>
                            <Form.Control type="email" name="motherEmail" value={formData.motherEmail} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                      </Row>

                      {/* Guardian details */}
                      <p className="fw-semibold text-secondary mb-2 mt-3 small text-uppercase">Guardian Details (Optional)</p>
                      <Row>
                        <Col md={4}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Guardian Name</Form.Label>
                            <Form.Control type="text" name="guardianName" value={formData.guardianName} onChange={handleChange} />
                          </Form.Group>
                        </Col>
                        <Col md={4}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Relationship</Form.Label>
                            <Form.Control type="text" name="guardianRelationship" value={formData.guardianRelationship} onChange={handleChange} placeholder="e.g. Uncle" />
                          </Form.Group>
                        </Col>
                        <Col md={4}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Guardian Mobile</Form.Label>
                            <Form.Control type="text" name="guardianMobile" value={formData.guardianMobile} onChange={handleChange} />
                          </Form.Group>
                        </Col>
                      </Row>
                      <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold">Guardian Email</Form.Label>
                        <Form.Control type="email" name="guardianEmail" value={formData.guardianEmail} onChange={handleChange} />
                      </Form.Group>
                    </>
                  ) : (
                    <>
                      <Row>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Faculty ID / Employee ID</Form.Label>
                            <Form.Control type="text" name="facultyId" value={formData.facultyId} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Department</Form.Label>
                            <Form.Control type="text" name="department" value={formData.department} onChange={handleChange} placeholder="e.g. CSE" required />
                          </Form.Group>
                        </Col>
                      </Row>
                      <Row>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Specialization</Form.Label>
                            <Form.Control type="text" name="specialization" value={formData.specialization} onChange={handleChange} placeholder="e.g. Java, DBMS" required />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Qualification</Form.Label>
                            <Form.Control type="text" name="qualification" value={formData.qualification} onChange={handleChange} placeholder="e.g. M.Tech, Ph.D" required />
                          </Form.Group>
                        </Col>
                      </Row>
                      <Row>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Experience (Years)</Form.Label>
                            <Form.Control type="number" name="experience" value={formData.experience} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Contact Number</Form.Label>
                            <Form.Control type="text" name="contactNumber" value={formData.contactNumber} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                      </Row>
                      <Row>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">College Email</Form.Label>
                            <Form.Control type="email" name="collegeEmail" value={formData.collegeEmail} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label className="small fw-semibold">Personal Email</Form.Label>
                            <Form.Control type="email" name="personalEmail" value={formData.personalEmail} onChange={handleChange} required />
                          </Form.Group>
                        </Col>
                      </Row>
                      <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold">Permanent Address</Form.Label>
                        <Form.Control as="textarea" rows={2} name="addressFaculty" value={formData.addressFaculty} onChange={handleChange} required />
                      </Form.Group>
                    </>
                  )}

                  <Button variant="primary" type="submit" className="w-100 py-2 mt-3" disabled={joining}>
                    {joining ? 'Joining Section...' : 'Register & Join Section'}
                  </Button>
                </Form>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default JoinSection;
