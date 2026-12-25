import { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Alert, Spinner } from 'react-bootstrap';
import api from '../../services/api';

const FacultyDashboard = () => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const res = await api.get('/faculty/dashboard');
        setStats(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load dashboard');
      }
    };

    loadDashboard();
  }, []);

  if (!stats && !error) {
    return <div className="text-center mt-5"><Spinner animation="border" /></div>;
  }

  return (
    <Container className="dashboard-container">
      <h2 className="mb-4 fw-bold">Faculty Dashboard</h2>

      {error && <Alert variant="danger">{error}</Alert>}

      {stats && (
        <Row>
          <Col md={3}>
            <Card className="dashboard-card mb-4 bg-primary text-white border-0 shadow-sm">
              <Card.Body>
                <Card.Title>Assigned Sections</Card.Title>
                <h3 className="display-5 fw-bold">{stats.assignedSectionsCount}</h3>
              </Card.Body>
            </Card>
          </Col>

          <Col md={3}>
            <Card className="dashboard-card mb-4 bg-success text-white border-0 shadow-sm">
              <Card.Body>
                <Card.Title>Total Students</Card.Title>
                <h3 className="display-5 fw-bold">{stats.totalStudents}</h3>
              </Card.Body>
            </Card>
          </Col>

          <Col md={3}>
            <Card className="dashboard-card mb-4 bg-info text-white border-0 shadow-sm">
              <Card.Body>
                <Card.Title>Materials</Card.Title>
                <h3 className="display-5 fw-bold">{stats.materialsCount}</h3>
              </Card.Body>
            </Card>
          </Col>

          <Col md={3}>
            <Card className="dashboard-card mb-4 bg-secondary text-white border-0 shadow-sm">
              <Card.Body>
                <Card.Title>Quizzes</Card.Title>
                <h3 className="display-5 fw-bold">{stats.quizCount}</h3>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {stats?.studentsAtRisk > 0 && (
        <Alert variant="danger" className="shadow-sm border-0 d-flex align-items-center">
          <div className="fs-1 me-3">⚠️</div>
          <div>
            <h5 className="fw-bold mb-1">Burnout & Dropout Risk Detected</h5>
            <p className="mb-0">
              There are <strong>{stats.studentsAtRisk}</strong> students with attendance below 75%. 
              Immediate intervention recommended to prevent potential dropouts.
            </p>
          </div>
        </Alert>
      )}

    </Container>
  );
};

export default FacultyDashboard;