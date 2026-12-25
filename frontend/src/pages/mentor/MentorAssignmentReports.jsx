import React, { useState, useEffect } from 'react';
import { Container, Card, ProgressBar, Table, Badge, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { FaBookOpen, FaExclamationCircle, FaCheckCircle, FaPercent } from 'react-icons/fa';
import api from '../../services/api';

const MentorAssignmentReports = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const res = await api.get('/mentor/assignments/analytics');
      setData(res.data);
    } catch (err) {
      setError('Failed to fetch assignment reports');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Calculating assignment metrics...</p>
      </Container>
    );
  }

  const { sectionCompletion, pendingSubmissions } = data;

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">
          <FaBookOpen className="text-primary me-2" /> Assignment reports
        </h2>
        <p className="text-muted">Track assignment completion rates and follow up on pending submissions by section.</p>
      </div>

      {error && <Alert variant="danger" className="rounded-3 shadow-sm border-0">{error}</Alert>}

      {/* Completion Analytics Grid */}
      <h4 className="fw-bold text-dark mb-3">Section Completion Analytics</h4>
      <Row className="g-4 mb-5">
        {sectionCompletion.length === 0 ? (
          <Col md={12}>
            <Alert variant="info" className="border-0 shadow-sm rounded-3">No assignments found for your sections.</Alert>
          </Col>
        ) : (
          sectionCompletion.map((item, idx) => (
            <Col md={6} lg={4} key={idx}>
              <Card className="border-0 shadow-sm rounded-4 h-100 overflow-hidden">
                <div className="bg-primary py-1"></div>
                <Card.Body className="p-4">
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <Badge bg="light" text="dark" className="border">{item.sectionName}</Badge>
                    <Badge bg="secondary" className="text-capitalize">{item.subject}</Badge>
                  </div>
                  <Card.Title className="fw-bold text-dark fs-5 mb-3">{item.title}</Card.Title>

                  <div className="mb-4">
                    <div className="d-flex justify-content-between mb-1 small fw-semibold text-muted">
                      <span>Completion Rate</span>
                      <span className="fw-bold text-primary">{item.completionRate}%</span>
                    </div>
                    <ProgressBar variant="primary" now={item.completionRate} style={{ height: '8px' }} />
                  </div>

                  <Row className="text-center g-2 pt-2 border-top border-light">
                    <Col xs={4}>
                      <div className="small text-muted mb-0">Total</div>
                      <div className="fw-bold fs-5 text-dark">{item.totalStudents}</div>
                    </Col>
                    <Col xs={4} className="border-start border-end border-light">
                      <div className="small text-muted mb-0">Submitted</div>
                      <div className="fw-bold fs-5 text-success">{item.submittedCount}</div>
                    </Col>
                    <Col xs={4}>
                      <div className="small text-muted mb-0">Pending</div>
                      <div className="fw-bold fs-5 text-danger">{item.pendingCount}</div>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            </Col>
          ))
        )}
      </Row>

      {/* Pending Submissions Table */}
      <Card className="border-0 shadow-sm rounded-4 overflow-hidden mb-4">
        <Card.Header className="bg-dark text-white border-0 py-3 rounded-top-4 d-flex justify-content-between align-items-center">
          <h5 className="mb-0 fw-bold d-flex align-items-center">
            <FaExclamationCircle className="me-2 text-warning" /> Pending Submissions Report
          </h5>
          <Badge bg="warning" text="dark" className="px-3 py-2 rounded-pill fw-bold">
            {pendingSubmissions.length} Missing Submissions
          </Badge>
        </Card.Header>
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover className="mb-0 align-middle">
              <thead className="bg-light">
                <tr>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="py-3">Section</th>
                  <th className="py-3">Subject</th>
                  <th className="py-3">Assignment Title</th>
                  <th className="py-3">Deadline</th>
                  <th className="py-3 text-end px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {pendingSubmissions.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5 text-success">
                      <FaCheckCircle className="fs-3 mb-2" />
                      <p className="mb-0 fw-bold">All students have submitted their assignments!</p>
                    </td>
                  </tr>
                ) : (
                  pendingSubmissions.map((student, idx) => {
                    const isOverdue = new Date() > new Date(student.deadline);
                    return (
                      <tr key={idx}>
                        <td className="px-4">
                          <div className="fw-bold text-dark">{student.studentName}</div>
                          <small className="text-muted">Roll: {student.rollNo}</small>
                        </td>
                        <td>{student.sectionName}</td>
                        <td>
                          <Badge bg="light" text="dark" className="border text-capitalize">
                            {student.subject}
                          </Badge>
                        </td>
                        <td className="fw-semibold">{student.title}</td>
                        <td className={isOverdue ? 'text-danger fw-semibold' : 'text-muted'}>
                          {new Date(student.deadline).toLocaleString()}
                        </td>
                        <td className="text-end px-4">
                          {isOverdue ? (
                            <Badge bg="danger" className="px-2 py-1">Overdue</Badge>
                          ) : (
                            <Badge bg="warning" text="dark" className="px-2 py-1">Pending</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default MentorAssignmentReports;
