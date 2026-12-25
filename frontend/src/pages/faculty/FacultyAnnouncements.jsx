import React, { useState, useEffect } from 'react';
import { Container, Card, Form, Button, Row, Col, Table, Badge, Spinner, Alert } from 'react-bootstrap';
import { FaBullhorn, FaPlus, FaTrash, FaEnvelopeOpenText } from 'react-icons/fa';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const FacultyAnnouncements = () => {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    message: '',
    priority: 'Normal',
    targetType: 'subject',
    sectionId: '',
    subject: ''
  });

  const fetchData = async () => {
    try {
      const [annRes, secRes] = await Promise.all([
        api.get('/faculty/announcements'),
        api.get('/faculty/sections')
      ]);
      setAnnouncements(annRes.data);
      setSections(secRes.data);
    } catch (err) {
      setError('Failed to fetch announcements');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); 
    setSuccess(''); 
    setSubmitLoading(true);

    try {
      await api.post('/faculty/announcements', formData);
      setSuccess('Announcement published successfully');
      setFormData({ title: '', message: '', priority: 'Normal', targetType: 'subject', sectionId: '', subject: '' });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish announcement');
    } finally {
      setSubmitLoading(false);
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'Urgent': return <Badge bg="danger">Urgent</Badge>;
      case 'Important': return <Badge bg="warning" text="dark">Important</Badge>;
      default: return <Badge bg="info">Normal</Badge>;
    }
  };

  const getTargetBadge = (type) => {
    switch (type) {
      case 'subject': return <Badge bg="primary">Subject</Badge>;
      case 'assignment': return <Badge bg="warning" text="dark">Assignment</Badge>;
      case 'section': return <Badge bg="secondary">Section</Badge>;
      default: return <Badge bg="dark">{type}</Badge>;
    }
  };

  if (loading) return <div className="text-center mt-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">
          <FaBullhorn className="text-primary me-2" /> Announcements
        </h2>
        <p className="text-muted">Publish subject and assignment notices, and view updates from Mentors.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="rounded-3 shadow-sm border-0">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="rounded-3 shadow-sm border-0">{success}</Alert>}

      <Row>
        <Col lg={4} className="mb-4">
          <Card className="shadow-sm border-0 rounded-4">
            <Card.Header className="bg-primary text-white fw-bold border-0 py-3 rounded-top-4">
              <FaPlus className="me-1" /> Create Announcement
            </Card.Header>
            <Card.Body className="p-4">
              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small text-muted">Title</Form.Label>
                  <Form.Control type="text" name="title" value={formData.title} onChange={handleChange} required className="rounded-3" />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small text-muted">Message</Form.Label>
                  <Form.Control as="textarea" rows={4} name="message" value={formData.message} onChange={handleChange} required className="rounded-3" />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small text-muted">Priority</Form.Label>
                  <Form.Select name="priority" value={formData.priority} onChange={handleChange} className="rounded-3">
                    <option value="Normal">Normal</option>
                    <option value="Important">Important</option>
                    <option value="Urgent">Urgent</option>
                  </Form.Select>
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small text-muted">Announcement Category</Form.Label>
                  <Form.Select name="targetType" value={formData.targetType} onChange={handleChange} className="rounded-3">
                    <option value="subject">Subject Notice</option>
                    <option value="assignment">Assignment Update</option>
                    <option value="section">General Section Notice</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small text-muted">Select Section</Form.Label>
                  <Form.Select name="sectionId" value={formData.sectionId} onChange={handleChange} required className="rounded-3">
                    <option value="">-- Choose Section --</option>
                    {sections.map(s => (
                      <option key={s._id} value={s._id}>{s.className} - {s.sectionName} ({s.year})</option>
                    ))}
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label className="fw-semibold small text-muted">Subject (Optional)</Form.Label>
                  <Form.Control 
                    type="text" 
                    name="subject" 
                    placeholder="e.g. Mathematics" 
                    value={formData.subject} 
                    onChange={handleChange} 
                    className="rounded-3" 
                  />
                </Form.Group>
                
                <Button variant="primary" type="submit" className="w-100 py-2 rounded-3 fw-bold mt-2" disabled={submitLoading}>
                  {submitLoading ? 'Publishing...' : 'Publish Announcement'}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={8}>
          <Card className="shadow-sm border-0 rounded-4 overflow-hidden">
            <Card.Header className="bg-dark text-white fw-bold border-0 py-3 rounded-top-4">
              <FaEnvelopeOpenText className="me-2 text-warning" /> Announcement Inbox & History
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table responsive hover className="mb-0 align-middle">
                  <thead className="table-light">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="py-3">Priority</th>
                      <th className="py-3">Category</th>
                      <th className="py-3">Content Details</th>
                      <th className="py-3 px-4">From</th>
                    </tr>
                  </thead>
                  <tbody>
                    {announcements.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-5 text-muted">No announcements found.</td>
                      </tr>
                    ) : (
                      announcements.map(a => (
                        <tr key={a._id}>
                          <td className="px-4 small text-muted">{new Date(a.createdAt).toLocaleDateString()}</td>
                          <td>{getPriorityBadge(a.priority)}</td>
                          <td>
                            {getTargetBadge(a.targetType)}
                            {a.section && (
                              <div className="small text-muted mt-1">
                                {a.section.className}-{a.section.sectionName}
                              </div>
                            )}
                          </td>
                          <td>
                            <div className="fw-bold text-dark">{a.title}</div>
                            <p className="mb-0 text-muted small mt-1">{a.message}</p>
                            {a.subject && <div className="text-primary small mt-1">Subject: {a.subject}</div>}
                          </td>
                          <td className="px-4 small">
                            {a.creator?._id === user.id ? (
                              <Badge bg="secondary">Me</Badge>
                            ) : (
                              <>
                                <div className="fw-bold">{a.creator?.name || 'Mentor'}</div>
                                <span className="text-muted text-capitalize">{a.creatorRole || 'mentor'}</span>
                              </>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default FacultyAnnouncements;
