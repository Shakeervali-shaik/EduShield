import React, { useState, useEffect } from 'react';
import { Container, Card, Button, Table, Badge, Modal, Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { FaCalendarAlt, FaPlus, FaTrash, FaFilter, FaInfoCircle } from 'react-icons/fa';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const AcademicCalendar = () => {
  const { user } = useAuth();
  const isMentor = user?.role === 'mentor';

  const [events, setEvents] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    eventType: 'Semester Start/End',
    sectionId: ''
  });

  useEffect(() => {
    fetchEvents();
    if (isMentor) {
      fetchSections();
    }
  }, []);

  const fetchEvents = async () => {
    try {
      const url = `/${user.role}/academic-calendar`; // Wait, is the endpoint structured this way? Let's check our server.js mappings:
      // We mapped app.use('/api/academic-calendar', require('./src/routes/calendar.routes'));
      // And in calendar.routes: router.get('/', protect, getEvents);
      // Ah! So the fetch url is actually `/academic-calendar` for everyone!
      const res = await api.get('/academic-calendar');
      setEvents(res.data);
    } catch (err) {
      setError('Failed to load academic calendar events');
    } finally {
      setLoading(false);
    }
  };

  const fetchSections = async () => {
    try {
      const res = await api.get('/mentor/sections');
      setSections(res.data);
    } catch (err) {
      console.error('Failed to load sections for form');
    }
  };

  const handleFormChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitLoading(true);

    try {
      // POST is on /academic-calendar (Mentor only)
      await api.post('/academic-calendar', formData);
      setSuccess('Calendar event created successfully');
      setFormData({
        title: '',
        description: '',
        startDate: '',
        endDate: '',
        eventType: 'Semester Start/End',
        sectionId: ''
      });
      setShowAddModal(false);
      fetchEvents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create event');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!window.confirm('Are you sure you want to delete this event from the academic calendar?')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/academic-calendar/${id}`);
      setSuccess('Event deleted successfully');
      fetchEvents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete event');
    }
  };

  const getEventBadgeColor = (type) => {
    switch (type) {
      case 'Semester Start/End': return 'primary';
      case 'Holiday': return 'danger';
      case 'Internal Exam': return 'warning';
      case 'External Exam': return 'dark';
      case 'Placement Activity': return 'success';
      default: return 'info';
    }
  };

  const filteredEvents = filterType 
    ? events.filter(e => e.eventType === filterType) 
    : events;

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading academic calendar...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h2 className="fw-bold text-dark mb-1">
            <FaCalendarAlt className="text-primary me-2" /> Academic Calendar
          </h2>
          <p className="text-muted mb-0">Stay updated on exam schedules, holidays, academic cycles, and events.</p>
        </div>
        {isMentor && (
          <Button variant="primary" onClick={() => setShowAddModal(true)} className="rounded-pill px-4 fw-bold shadow-sm">
            <FaPlus className="me-2" /> Add Event
          </Button>
        )}
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="rounded-3 shadow-sm border-0">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="rounded-3 shadow-sm border-0">{success}</Alert>}

      {/* Filter and Overview */}
      <Card className="border-0 shadow-sm rounded-4 mb-4">
        <Card.Body className="p-3 d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div className="d-flex align-items-center gap-2">
            <FaFilter className="text-muted small" />
            <span className="small fw-semibold text-muted">Filter Type:</span>
            <Form.Select 
              value={filterType} 
              onChange={(e) => setFilterType(e.target.value)} 
              className="rounded-pill px-3 py-1 border-light shadow-sm small w-auto"
            >
              <option value="">All Event Types</option>
              <option value="Semester Start/End">Semester Start/End</option>
              <option value="Holiday">Holidays</option>
              <option value="Internal Exam">Internal Exams</option>
              <option value="External Exam">External Exams</option>
              <option value="Event">Events</option>
              <option value="Placement Activity">Placement Activities</option>
            </Form.Select>
          </div>
          <Badge bg="light" text="dark" className="border px-3 py-2 rounded-pill fw-semibold">
            Showing {filteredEvents.length} Events
          </Badge>
        </Card.Body>
      </Card>

      {/* Events List */}
      <Card className="border-0 shadow-sm rounded-4 overflow-hidden">
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover className="mb-0 align-middle">
              <thead className="bg-light">
                <tr>
                  <th className="px-4 py-3">Event Type</th>
                  <th className="py-3">Title & Description</th>
                  <th className="py-3">Schedule Duration</th>
                  <th className="py-3">Visibility</th>
                  {isMentor && <th className="text-end px-4 py-3">Action</th>}
                </tr>
              </thead>
              <tbody>
                {filteredEvents.length === 0 ? (
                  <tr>
                    <td colSpan={isMentor ? 5 : 4} className="text-center py-5 text-muted">
                      <FaInfoCircle className="fs-4 mb-2 text-primary" />
                      <p className="mb-0 font-semibold">No academic events scheduled currently.</p>
                    </td>
                  </tr>
                ) : (
                  filteredEvents.map(event => (
                    <tr key={event._id}>
                      <td className="px-4">
                        <Badge bg={getEventBadgeColor(event.eventType)} className="px-3 py-2 rounded">
                          {event.eventType}
                        </Badge>
                      </td>
                      <td>
                        <div className="fw-bold text-dark fs-6">{event.title}</div>
                        {event.description && <p className="mb-0 text-muted small mt-1">{event.description}</p>}
                      </td>
                      <td>
                        <div className="fw-semibold small text-dark">
                          Start: {new Date(event.startDate).toLocaleDateString()}
                        </div>
                        <div className="text-muted small">
                          End: {new Date(event.endDate).toLocaleDateString()}
                        </div>
                      </td>
                      <td>
                        {event.section ? (
                          <Badge bg="light" text="dark" className="border">
                            Section: {event.section.className || 'Specific Section'}
                          </Badge>
                        ) : (
                          <Badge bg="light" text="dark" className="border">
                            Institution-Wide
                          </Badge>
                        )}
                      </td>
                      {isMentor && (
                        <td className="text-end px-4">
                          {event.creator === user.id && (
                            <Button 
                              variant="outline-danger" 
                              size="sm" 
                              className="rounded-circle p-2"
                              onClick={() => handleDeleteEvent(event._id)}
                              title="Delete Event"
                            >
                              <FaTrash />
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      {/* Add Event Modal */}
      <Modal show={showAddModal} onHide={() => setShowAddModal(false)} centered className="border-0">
        <Form onSubmit={handleAddEvent}>
          <Modal.Header closeButton className="border-0 bg-light py-3">
            <Modal.Title className="fw-bold fs-5">Add Academic Calendar Event</Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4">
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold text-muted small">Event Title</Form.Label>
              <Form.Control type="text" name="title" value={formData.title} onChange={handleFormChange} required className="rounded-3" />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold text-muted small">Description</Form.Label>
              <Form.Control as="textarea" rows={3} name="description" value={formData.description} onChange={handleFormChange} className="rounded-3" />
            </Form.Group>

            <Row className="mb-3">
              <Col>
                <Form.Group>
                  <Form.Label className="fw-semibold text-muted small">Start Date</Form.Label>
                  <Form.Control type="date" name="startDate" value={formData.startDate} onChange={handleFormChange} required className="rounded-3" />
                </Form.Group>
              </Col>
              <Col>
                <Form.Group>
                  <Form.Label className="fw-semibold text-muted small">End Date</Form.Label>
                  <Form.Control type="date" name="endDate" value={formData.endDate} onChange={handleFormChange} required className="rounded-3" />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold text-muted small">Event Type</Form.Label>
              <Form.Select name="eventType" value={formData.eventType} onChange={handleFormChange} required className="rounded-3">
                <option value="Semester Start/End">Semester Start/End</option>
                <option value="Holiday">Holiday</option>
                <option value="Internal Exam">Internal Exam</option>
                <option value="External Exam">External Exam</option>
                <option value="Event">Event</option>
                <option value="Placement Activity">Placement Activity</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold text-muted small">Section Visibility (Optional)</Form.Label>
              <Form.Select name="sectionId" value={formData.sectionId} onChange={handleFormChange} className="rounded-3">
                <option value="">Institution-Wide (All Sections)</option>
                {sections.map(s => (
                  <option key={s._id} value={s._id}>{s.className} - {s.sectionName} ({s.year})</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer className="border-0 pb-4 pt-0">
            <Button variant="secondary" onClick={() => setShowAddModal(false)} className="rounded-3 px-4">
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={submitLoading} className="rounded-3 px-4">
              {submitLoading ? 'Creating...' : 'Create Event'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default AcademicCalendar;
