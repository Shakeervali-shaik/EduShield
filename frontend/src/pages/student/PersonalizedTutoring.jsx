import React, { useState, useEffect } from 'react';
import { Container, Card, Alert, Spinner, Badge, Button, Row, Col } from 'react-bootstrap';
import { FaGraduationCap, FaEnvelope, FaExclamationTriangle, FaCheckCircle, FaFileAlt } from 'react-icons/fa';
import api from '../../services/api';

const PersonalizedTutoring = () => {
  const [tutoringData, setTutoringData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTutoringData();
  }, []);

  const fetchTutoringData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/success-hub/tutoring');
      setTutoringData(res.data);
    } catch (err) {
      setError('Failed to fetch personalized tutoring reports.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;

  const weakSubjects = tutoringData?.weakSubjects || [];

  return (
    <Container className="py-5">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">Personalized Tutoring</h2>
        <p className="text-muted mb-0">Dynamic performance assessment based on your current quiz scores, assignments, and attendance records.</p>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {weakSubjects.length === 0 ? (
        <Card className="border-0 shadow-sm rounded-4 p-5 bg-white text-center">
          <Card.Body className="p-0">
            <FaCheckCircle className="text-success fs-1 mb-3" />
            <h4 className="fw-bold text-dark mb-2">Excellent Standing!</h4>
            <p className="text-muted mb-4" style={{ maxWidth: '600px', margin: '0 auto' }}>
              Your academic records indicate that you are performing well across all registered subjects, meeting or exceeding the 60% mark thresholds and maintaining attendance above 75%.
            </p>
            <div className="d-flex justify-content-center gap-3">
              <Badge bg="success" className="py-2 px-3 fs-6 rounded-pill">CGPA: {tutoringData?.lastSemesterCgpa?.toFixed(2)}</Badge>
              <Badge bg="primary" className="py-2 px-3 fs-6 rounded-pill">Attendance: {Math.round(tutoringData?.attendancePercentage)}%</Badge>
            </div>
          </Card.Body>
        </Card>
      ) : (
        <Row className="g-4 text-start">
          <Col lg={4}>
            <Card className="border-0 shadow-sm rounded-4 p-4 bg-danger-subtle text-danger-emphasis h-100">
              <Card.Body className="p-0">
                <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
                  <FaExclamationTriangle /> Tutoring Summary
                </h5>
                <p className="small mb-3">
                  Our system identified <strong>{weakSubjects.length} subjects</strong> that require immediate attention to prevent poor exam results or attendance disqualification.
                </p>
                <div className="small mb-1"><strong>Academic Thresholds:</strong></div>
                <ul className="small ps-3 mb-0">
                  <li>Minimum average score per subject: 60%</li>
                  <li>Minimum subject attendance: 75%</li>
                </ul>
              </Card.Body>
            </Card>
          </Col>

          <Col lg={8}>
            <div className="d-flex flex-column gap-4">
              {weakSubjects.map((sub, index) => (
                <Card key={index} className="border-0 shadow-sm rounded-4 overflow-hidden bg-white">
                  <Card.Header className="bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div>
                      <h5 className="fw-bold text-dark mb-0">{sub.subject}</h5>
                      <small className="text-muted">Instructor: {sub.facultyName}</small>
                    </div>
                    <Badge bg="danger" className="py-2 px-3 rounded-pill">Attention Required</Badge>
                  </Card.Header>
                  <Card.Body className="p-4">
                    {/* Weak Areas */}
                    <div className="mb-3">
                      <h6 className="fw-bold text-danger mb-1">Identified Weak Areas:</h6>
                      <p className="text-muted small mb-0">{sub.weakAreas}</p>
                    </div>

                    {/* Learning Plan */}
                    <div className="mb-4">
                      <h6 className="fw-bold text-dark mb-2">Recommended Study Plan:</h6>
                      <div className="bg-light p-3 rounded-3 text-muted small" style={{ whiteSpace: 'pre-line' }}>
                        {sub.learningPlan}
                      </div>
                    </div>

                    {/* Recommended Resources */}
                    <div>
                      <h6 className="fw-bold text-dark mb-2">Recommended Section Resources:</h6>
                      {sub.recommendedResources?.length === 0 ? (
                        <p className="text-muted small mb-0">No specific study materials uploaded for this subject yet.</p>
                      ) : (
                        <div className="d-flex flex-wrap gap-2">
                          {sub.recommendedResources.map((res, rIdx) => (
                            <Button 
                              key={rIdx} 
                              variant="outline-primary" 
                              size="sm" 
                              href={res.link} 
                              target="_blank" 
                              rel="noreferrer"
                              className="rounded-pill px-3 py-1 text-truncate"
                              style={{ maxWidth: '240px' }}
                            >
                              <FaFileAlt className="me-2" /> {res.title}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  </Card.Body>
                </Card>
              ))}
            </div>
          </Col>
        </Row>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
      `}} />
    </Container>
  );
};

export default PersonalizedTutoring;
