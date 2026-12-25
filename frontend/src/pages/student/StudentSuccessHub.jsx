import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Spinner, Alert, ProgressBar, Badge, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { 
  FaUserGraduate, 
  FaChalkboardTeacher, 
  FaBookOpen, 
  FaFileSignature, 
  FaAward, 
  FaCalendarCheck, 
  FaChartLine,
  FaHeartbeat,
  FaSkullCrossbones,
  FaLightbulb
} from 'react-icons/fa';
import api from '../../services/api';

const StudentSuccessHub = () => {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchInsights();
  }, []);

  const fetchInsights = async () => {
    setLoading(true);
    try {
      const res = await api.get('/performance/success-hub/insights');
      setInsights(res.data);
    } catch (err) {
      setError('Failed to query success hub performance insights.');
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (risk) => {
    if (risk === 'High') return 'danger';
    if (risk === 'Medium') return 'warning';
    return 'success';
  };

  if (loading) return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <Container className="py-5 text-start">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">Student Success Hub</h2>
        <p className="text-muted mb-0">AI and data-driven cockpit monitoring your academic progress, attendance impact, burnout risk, and counseling paths.</p>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {/* KPI Stats Row */}
      <Row className="g-4 mb-4">
        <Col md={6} lg={3}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <Card.Body className="p-0">
              <span className="text-muted small fw-bold text-uppercase">Academic Standing</span>
              <h2 className="fw-bold text-primary mb-1 mt-2">{insights?.overallAverage || 0}%</h2>
              <p className="text-muted small mb-0">Average evaluation score</p>
            </Card.Body>
          </Card>
        </Col>

        <Col md={6} lg={3}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <Card.Body className="p-0">
              <span className="text-muted small fw-bold text-uppercase">Attendance Rate</span>
              <h2 className="fw-bold text-success mb-1 mt-2">{insights?.attendancePercentage || 0}%</h2>
              <ProgressBar 
                variant={insights?.attendancePercentage >= 75 ? "success" : "danger"} 
                now={insights?.attendancePercentage || 0} 
                className="my-2 rounded-pill"
                style={{ height: '6px' }}
              />
              <p className="text-muted small mb-0">Min requirement: 75%</p>
            </Card.Body>
          </Card>
        </Col>

        <Col md={6} lg={3}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <Card.Body className="p-0">
              <span className="text-muted small fw-bold text-uppercase">Consistency Score</span>
              <h2 className="fw-bold text-info mb-1 mt-2">{insights?.consistencyScore || 100}</h2>
              <p className="text-muted small mb-0">Evaluation volatility index</p>
            </Card.Body>
          </Card>
        </Col>

        <Col md={6} lg={3}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <Card.Body className="p-0">
              <span className="text-muted small fw-bold text-uppercase">Strong Subjects</span>
              <div className="d-flex flex-wrap gap-1 mt-2">
                {insights?.strongSubjects?.length === 0 ? (
                  <span className="text-muted small">None yet</span>
                ) : (
                  insights?.strongSubjects?.map((s, i) => (
                    <Badge key={i} bg="success" className="rounded-pill">{s}</Badge>
                  ))
                )}
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Burnout & Risk Cards */}
      <Row className="g-4 mb-4">
        {/* Academic Risk */}
        <Col md={4}>
          <Card className={`border-0 shadow-sm rounded-4 p-4 h-100 bg-white border-start border-4 border-${getRiskColor(insights?.academicRisk)}`}>
            <Card.Body className="p-0">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold text-dark mb-0">Academic Risk Status</h6>
                <FaSkullCrossbones className={`text-${getRiskColor(insights?.academicRisk)}`} />
              </div>
              <h4 className={`fw-bold text-${getRiskColor(insights?.academicRisk)}`}>{insights?.academicRisk}</h4>
              <p className="text-muted small mb-0">Based on CGPA calculations, mid-terms, and internals thresholds.</p>
            </Card.Body>
          </Card>
        </Col>

        {/* Burnout Risk */}
        <Col md={4}>
          <Card className={`border-0 shadow-sm rounded-4 p-4 h-100 bg-white border-start border-4 border-${getRiskColor(insights?.burnoutRisk)}`}>
            <Card.Body className="p-0">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold text-dark mb-0">Burnout Risk Status</h6>
                <FaHeartbeat className={`text-${getRiskColor(insights?.burnoutRisk)}`} />
              </div>
              <h4 className={`fw-bold text-${getRiskColor(insights?.burnoutRisk)}`}>{insights?.burnoutRisk}</h4>
              <p className="text-muted small mb-0">Correlates high evaluation scores with dipping attendance or submission overloads.</p>
            </Card.Body>
          </Card>
        </Col>

        {/* Learning Difficulty */}
        <Col md={4}>
          <Card className={`border-0 shadow-sm rounded-4 p-4 h-100 bg-white border-start border-4 border-${getRiskColor(insights?.learningDifficulty)}`}>
            <Card.Body className="p-0">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold text-dark mb-0">Learning Difficulty</h6>
                <FaLightbulb className={`text-${getRiskColor(insights?.learningDifficulty)}`} />
              </div>
              <h4 className={`fw-bold text-${getRiskColor(insights?.learningDifficulty)}`}>{insights?.learningDifficulty}</h4>
              <p className="text-muted small mb-0">Indicates student maintains high attendance rates but struggles to score above 60%.</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Recommendations & Action Dashboard */}
      <Row className="g-4 mb-5">
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2">
              <FaLightbulb className="text-warning" /> Personalized Recommendations
            </h5>
            {insights?.recommendations?.length === 0 ? (
              <p className="text-success small fw-semibold text-center py-5">✓ All systems nominal! Keep up the excellent work.</p>
            ) : (
              <ListGroup variant="flush">
                {insights?.recommendations?.map((rec, idx) => (
                  <ListGroup.Item key={idx} className="px-0 py-3 border-0 border-bottom">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="fw-bold text-dark small">{rec.title}</span>
                      <Badge bg="warning" text="dark" className="small">{rec.type}</Badge>
                    </div>
                    <p className="text-muted small mb-0">{rec.description}</p>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            )}
          </Card>
        </Col>

        {/* Quick Navigator */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-light border h-100">
            <h5 className="fw-bold mb-4">Academic & Career Services</h5>
            <Row className="g-3">
              <Col md={6}>
                <Card className="border-0 shadow-sm rounded-3 p-3 bg-white h-100">
                  <h6 className="fw-bold text-dark mb-2">Career Guidance</h6>
                  <p className="text-muted small mb-3">AI counselor roadmaps and placement preparation plans.</p>
                  <Button as={Link} to="/student/career-guidance" variant="outline-primary" size="sm" className="w-100 rounded-pill">Open Advisor</Button>
                </Card>
              </Col>
              <Col md={6}>
                <Card className="border-0 shadow-sm rounded-3 p-3 bg-white h-100">
                  <h6 className="fw-bold text-dark mb-2">Tutoring Reports</h6>
                  <p className="text-muted small mb-3">Check tutoring study guides and weak subjects analysis.</p>
                  <Button as={Link} to="/student/tutoring" variant="outline-success" size="sm" className="w-100 rounded-pill">Open Tutoring</Button>
                </Card>
              </Col>
              <Col md={6}>
                <Card className="border-0 shadow-sm rounded-3 p-3 bg-white h-100">
                  <h6 className="fw-bold text-dark mb-2">Learning Support</h6>
                  <p className="text-muted small mb-3">Download worksheets, exam folders, and strategy tips.</p>
                  <Button as={Link} to="/student/learning-support" variant="outline-info" size="sm" className="w-100 rounded-pill">Open Support</Button>
                </Card>
              </Col>
              <Col md={6}>
                <Card className="border-0 shadow-sm rounded-3 p-3 bg-white h-100">
                  <h6 className="fw-bold text-dark mb-2">Practical Learning</h6>
                  <p className="text-muted small mb-3">Review code coding exercises, project tasks, and lab logs.</p>
                  <Button as={Link} to="/student/practical-learning" variant="outline-warning" size="sm" className="w-100 rounded-pill">Open Labs</Button>
                </Card>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
      `}} />
    </Container>
  );
};

export default StudentSuccessHub;
