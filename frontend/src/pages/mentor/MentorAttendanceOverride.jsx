import React, { useState, useEffect } from 'react';
import { Container, Card, Form, Button, Row, Col, Table, Badge, Alert, Spinner } from 'react-bootstrap';
import { FaUserCheck, FaCalendarAlt, FaCheck, FaExclamationTriangle, FaSearch } from 'react-icons/fa';
import api from '../../services/api';

const MentorAttendanceOverride = () => {
  const [sections, setSections] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [selectedSection, setSelectedSection] = useState('');
  const [formData, setFormData] = useState({
    studentId: '',
    date: new Date().toISOString().split('T')[0],
    hour: '1',
    status: 'Permission Granted',
    subject: '',
    reason: '',
    remarks: ''
  });

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    try {
      const res = await api.get('/mentor/sections');
      setSections(res.data);
    } catch (err) {
      setError('Failed to fetch sections');
    } finally {
      setLoading(false);
    }
  };

  const handleSectionChange = async (e) => {
    const sectionId = e.target.value;
    setSelectedSection(sectionId);
    setStudents([]);
    setFormData(prev => ({ ...prev, studentId: '' }));

    if (!sectionId) return;

    setStudentsLoading(true);
    try {
      // Get section details which includes populated student profiles
      const res = await api.get(`/mentor/sections/${sectionId}`);
      setStudents(res.data.students || []);
    } catch (err) {
      setError('Failed to load students for this section');
    } finally {
      setStudentsLoading(false);
    }
  };

  const handleFormChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.studentId || !selectedSection) {
      setError('Please select a student and section');
      return;
    }

    setSubmitLoading(true);
    try {
      await api.post('/mentor/attendance/override', {
        ...formData,
        sectionId: selectedSection
      });
      setSuccess('Attendance overridden successfully');
      setFormData(prev => ({
        ...prev,
        studentId: '',
        reason: '',
        remarks: ''
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit override');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading sections...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">
          <FaUserCheck className="text-primary me-2" /> Attendance Override
        </h2>
        <p className="text-muted">Override student attendance with official leaves, medical permissions, or duties.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="rounded-3 shadow-sm border-0">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="rounded-3 shadow-sm border-0">{success}</Alert>}

      <Row>
        <Col lg={5} className="mb-4">
          <Card className="border-0 shadow-sm rounded-4">
            <Card.Header className="bg-primary text-white border-0 py-3 rounded-top-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaCalendarAlt className="me-2" /> Enter Override Details
              </h5>
            </Card.Header>
            <Card.Body className="p-4">
              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small text-muted">Select Section</Form.Label>
                  <Form.Select value={selectedSection} onChange={handleSectionChange} required className="rounded-3">
                    <option value="">-- Choose Section --</option>
                    {sections.map(s => (
                      <option key={s._id} value={s._id}>{s.className} - {s.sectionName} ({s.year})</option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small text-muted">Select Student</Form.Label>
                  <Form.Select 
                    name="studentId" 
                    value={formData.studentId} 
                    onChange={handleFormChange} 
                    disabled={!selectedSection || studentsLoading} 
                    required 
                    className="rounded-3"
                  >
                    <option value="">{studentsLoading ? 'Loading students...' : '-- Choose Student --'}</option>
                    {students.map(s => (
                      <option key={s._id} value={s.user?._id || s._id}>
                        {s.user?.name || s.name} ({s.rollNo || s.rollNumber || '-'})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Row className="mb-3">
                  <Col>
                    <Form.Group>
                      <Form.Label className="fw-semibold small text-muted">Date</Form.Label>
                      <Form.Control type="date" name="date" value={formData.date} onChange={handleFormChange} required className="rounded-3" />
                    </Form.Group>
                  </Col>
                  <Col>
                    <Form.Group>
                      <Form.Label className="fw-semibold small text-muted">Hour</Form.Label>
                      <Form.Select name="hour" value={formData.hour} onChange={handleFormChange} className="rounded-3">
                        <option value="1">Hour 1</option>
                        <option value="2">Hour 2</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small text-muted">Subject (Optional)</Form.Label>
                  <Form.Control 
                    type="text" 
                    name="subject" 
                    placeholder="e.g. Mathematics, Operating Systems" 
                    value={formData.subject} 
                    onChange={handleFormChange} 
                    className="rounded-3" 
                  />
                  <Form.Text className="text-muted small">Leave blank to apply institutuion-wide override.</Form.Text>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small text-muted">Status</Form.Label>
                  <Form.Select name="status" value={formData.status} onChange={handleFormChange} required className="rounded-3">
                    <option value="Permission Granted">Permission Granted</option>
                    <option value="Official Duty">Official Duty</option>
                    <option value="Medical Leave">Medical Leave</option>
                    <option value="Present">Force Present</option>
                    <option value="Absent">Force Absent</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small text-muted">Reason</Form.Label>
                  <Form.Control 
                    type="text" 
                    name="reason" 
                    placeholder="e.g. Sports competition, Hackathon, Sick leave" 
                    value={formData.reason} 
                    onChange={handleFormChange} 
                    required 
                    className="rounded-3" 
                  />
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label className="fw-semibold small text-muted">Remarks</Form.Label>
                  <Form.Control 
                    as="textarea" 
                    rows={3} 
                    name="remarks" 
                    placeholder="Internal reference notes..." 
                    value={formData.remarks} 
                    onChange={handleFormChange} 
                    className="rounded-3" 
                  />
                </Form.Group>

                <Button variant="primary" type="submit" className="w-100 py-2 rounded-3 fw-bold" disabled={submitLoading}>
                  {submitLoading ? 'Applying...' : 'Apply Attendance Override'}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={7}>
          <Card className="border-0 shadow-sm rounded-4">
            <Card.Header className="bg-dark text-white border-0 py-3 rounded-top-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaSearch className="me-2" /> Students in Selected Section
              </h5>
            </Card.Header>
            <Card.Body className="p-0">
              {studentsLoading ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="secondary" />
                  <p className="mt-2 text-muted">Fetching student list...</p>
                </div>
              ) : students.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <FaExclamationTriangle className="fs-3 mb-2 text-warning" />
                  <p className="mb-0">Select a section to view student list.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <Table hover className="mb-0 align-middle">
                    <thead className="bg-light">
                      <tr>
                        <th className="px-4 py-3">Roll No</th>
                        <th className="py-3">Name</th>
                        <th className="py-3">Current Attendance</th>
                        <th className="py-3 text-end px-4">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map(student => (
                        <tr key={student._id}>
                          <td className="px-4 fw-semibold">{student.rollNo || student.rollNumber || '-'}</td>
                          <td>
                            <div className="fw-bold text-dark">{student.user?.name || student.name}</div>
                            <small className="text-muted">{student.user?.username}</small>
                          </td>
                          <td>
                            <Badge 
                              bg={student.attendancePercentage < 75 ? 'danger' : 'success'} 
                              className="px-3 py-2 rounded-pill"
                            >
                              {student.attendancePercentage}%
                            </Badge>
                          </td>
                          <td className="text-end px-4">
                            <Button 
                              variant="outline-primary" 
                              size="sm" 
                              className="rounded-pill px-3"
                              onClick={() => setFormData(prev => ({ ...prev, studentId: student.user?._id || student._id }))}
                            >
                              Select
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default MentorAttendanceOverride;
