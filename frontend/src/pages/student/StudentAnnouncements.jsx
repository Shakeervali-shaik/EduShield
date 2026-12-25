import React, { useState, useEffect } from 'react';
import { Container, Card, Badge, Spinner, Alert, Row, Col } from 'react-bootstrap';
import api from '../../services/api';

const StudentAnnouncements = () => {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const res = await api.get('/student/announcements');
        setAnnouncements(res.data);
      } catch (err) {
        setError('Failed to load announcements');
      } finally {
        setLoading(false);
      }
    };
    fetchAnnouncements();
  }, []);

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'Urgent': return <Badge bg="danger" className="me-2">Urgent</Badge>;
      case 'Important': return <Badge bg="warning" text="dark" className="me-2">Important</Badge>;
      default: return <Badge bg="info" className="me-2">Normal</Badge>;
    }
  };

  const getCategoryBadge = (type) => {
    switch (type) {
      case 'subject': return <Badge bg="primary" className="me-2">Subject Notice</Badge>;
      case 'assignment': return <Badge bg="warning" text="dark" className="me-2">Assignment Notice</Badge>;
      default: return <Badge bg="secondary" className="me-2">General</Badge>;
    }
  };

  if (loading) return <div className="text-center mt-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">Announcements Feed</h2>
        <p className="text-muted">Stay informed with direct notices from your Mentor and Subject Faculty.</p>
      </div>

      {error && <Alert variant="danger" className="border-0 shadow-sm rounded-3">{error}</Alert>}

      {announcements.length === 0 ? (
        <Alert variant="light" className="text-center py-5 shadow-sm border-0 rounded-4">
          <h5 className="text-muted mb-0">No new announcements today.</h5>
        </Alert>
      ) : (
        <Row className="g-4">
          {announcements.map(a => (
            <Col md={6} lg={4} key={a._id}>
              <Card className={`h-100 shadow-sm border-0 border-top border-4 rounded-4 ${
                a.priority === 'Urgent' ? 'border-danger' : a.priority === 'Important' ? 'border-warning' : 'border-info'
              }`}>
                <Card.Body className="p-4">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <div className="d-flex gap-1">
                      {getPriorityBadge(a.priority)}
                      {getCategoryBadge(a.targetType)}
                    </div>
                    <small className="text-muted">{new Date(a.createdAt).toLocaleDateString()}</small>
                  </div>
                  <Card.Title className="fw-bold text-dark fs-5 mb-2">{a.title}</Card.Title>
                  <Card.Text className="text-secondary small">{a.message}</Card.Text>
                  
                  {a.subject && (
                    <div className="text-primary small fw-semibold mt-3">
                      Subject: {a.subject}
                    </div>
                  )}
                </Card.Body>
                <Card.Footer className="bg-white border-0 text-muted small pb-4 px-4 pt-0">
                  <div className="d-flex justify-content-between border-top pt-3 mt-1 border-light">
                    <span>By: <strong>{a.creator?.name || 'Mentor'}</strong></span>
                    <span className="text-capitalize text-muted small">({a.creatorRole || 'mentor'})</span>
                  </div>
                </Card.Footer>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </Container>
  );
};

export default StudentAnnouncements;
