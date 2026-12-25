import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Badge, Spinner, Alert } from 'react-bootstrap';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import api from '../../services/api';
import { FaChalkboardTeacher, FaUsers, FaTasks, FaCheckCircle, FaExclamationCircle } from 'react-icons/fa';

const FacultyAnalytics = () => {
  const [data, setData] = useState(null);
  const [attendanceAnalytics, setAttendanceAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const [res, attRes] = await Promise.all([
        api.get('/faculty/analytics'),
        api.get('/attendance/analytics')
      ]);
      setData(res.data);
      setAttendanceAnalytics(attRes.data || []);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch faculty analytics');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" size="lg" />
        <p className="mt-3 text-muted fw-semibold">Loading your class performance and activities charts...</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-5">
        <Alert variant="danger" className="rounded-4 border-0 shadow-sm">{error}</Alert>
      </Container>
    );
  }

  const {
    assignedSectionPerformance,
    subjectAttendance,
    assignmentSubmissions,
    quizSubmissions,
    studentRiskList
  } = data;

  return (
    <Container className="py-5">
      <div className="mb-5">
        <h2 className="fw-bold text-dark mb-1">
          <FaChalkboardTeacher className="text-primary me-2" /> Faculty Subject Analytics
        </h2>
        <p className="text-muted mb-0">Track section-wise performance, attendance rates, and submissions status for your subject.</p>
      </div>

      {/* Row 1: Section Performance & Subject-wise Attendance */}
      <Row className="mb-4 g-4">
        {/* Section Performance */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-white border-0 pt-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaUsers className="text-success me-2" /> Section-wise Progress Rate
              </h5>
            </Card.Header>
            <Card.Body className="p-4" style={{ height: '300px' }}>
              {assignedSectionPerformance.length === 0 ? (
                <div className="text-center py-5 text-muted">No section performance data available.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={assignedSectionPerformance}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="sectionName" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="averageProgress" fill="#198754" name="Avg Progress %" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Subject Attendance */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-white border-0 pt-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaChalkboardTeacher className="text-info me-2" /> Subject Attendance Rate
              </h5>
            </Card.Header>
            <Card.Body className="p-4" style={{ height: '300px' }}>
              {subjectAttendance.length === 0 ? (
                <div className="text-center py-5 text-muted">No attendance data recorded.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={subjectAttendance}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="sectionName" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="attendanceRate" stroke="#0dcefd" strokeWidth={3} name="Attendance Rate %" activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Subject-Wise Attendance Breakdown Table */}
      <Card className="border-0 shadow-sm rounded-4 mb-4">
        <Card.Header className="bg-white border-0 pt-4 px-4">
          <h5 className="mb-0 fw-bold d-flex align-items-center text-success">
            <FaCheckCircle className="me-2" /> Subject Attendance Breakdown (By Student)
          </h5>
        </Card.Header>
        <Card.Body className="px-4 pb-4">
          {attendanceAnalytics.length === 0 ? (
            <div className="text-muted text-center py-3">No student attendance breakdown records found.</div>
          ) : (
            <Table responsive hover bordered className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Student Name</th>
                  <th>Roll Number</th>
                  <th>Section</th>
                  <th>Subject</th>
                  <th>Classes Conducted</th>
                  <th>Classes Attended</th>
                  <th>Classes Missed</th>
                  <th>Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {attendanceAnalytics.map((item, idx) => (
                  <tr key={idx}>
                    <td className="fw-bold">{item.studentName}</td>
                    <td>{item.rollNo}</td>
                    <td>{item.sectionName}</td>
                    <td className="fw-semibold text-primary">{item.subject}</td>
                    <td>{item.total}</td>
                    <td className="text-success fw-semibold">{item.attended}</td>
                    <td className="text-danger fw-semibold">{item.missed}</td>
                    <td>
                      <Badge bg={item.percentage >= 75 ? "success" : "danger"} className="px-2 py-1">
                        {item.percentage}%
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {/* Row 2: Assignment and Quiz Submission Status */}
      <Row className="mb-4 g-4">
        {/* Assignment Submissions */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-white border-0 pt-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaTasks className="text-primary me-2" /> Assignment Submission Stats
              </h5>
            </Card.Header>
            <Card.Body className="p-4" style={{ height: '300px' }}>
              {assignmentSubmissions.length === 0 ? (
                <div className="text-center py-5 text-muted">No assignments created yet.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={assignmentSubmissions} stackOffset="expand">
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="title" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="submitted" stackId="a" fill="#0d6efd" name="Submitted" />
                    <Bar dataKey="pending" stackId="a" fill="#6c757d" name="Pending" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Quiz Completions */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-white border-0 pt-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaCheckCircle className="text-warning me-2" /> Quiz Completion Stats
              </h5>
            </Card.Header>
            <Card.Body className="p-4" style={{ height: '300px' }}>
              {quizSubmissions.length === 0 ? (
                <div className="text-center py-5 text-muted">No quizzes created yet.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={quizSubmissions} stackOffset="expand">
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="title" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="completed" stackId="a" fill="#ffc107" name="Completed" />
                    <Bar dataKey="pending" stackId="a" fill="#6c757d" name="Pending" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Row 3: Risk Cases Table */}
      <Row>
        <Col md={12}>
          <Card className="border-0 shadow-sm rounded-4 overflow-hidden">
            <Card.Header className="bg-white border-0 py-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center text-danger">
                <FaExclamationCircle className="me-2" /> Students At Risk (In Your Context)
              </h5>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="mb-0 align-middle">
                  <thead className="bg-light">
                    <tr>
                      <th className="px-4 border-0">Student Name</th>
                      <th className="border-0">Section</th>
                      <th className="border-0">Risk Criteria</th>
                      <th className="border-0">Attendance Rate</th>
                      <th className="text-end px-4 border-0">Progress Rate</th>
                    </tr>
                  </thead>
                  <tbody className="border-0">
                    {studentRiskList.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-5 text-muted">All students in your sections are safe!</td>
                      </tr>
                    ) : (
                      studentRiskList.map((student, idx) => (
                        <tr key={idx}>
                          <td className="px-4">
                            <div className="fw-semibold text-dark">{student.name}</div>
                            <small className="text-muted">Roll: {student.rollNo}</small>
                          </td>
                          <td>
                            <Badge bg="light" text="dark" className="border">{student.sectionName}</Badge>
                          </td>
                          <td>
                            <Badge bg="danger-subtle" text="danger" className="fw-normal">{student.riskReason}</Badge>
                          </td>
                          <td>
                            <span className={student.attendance < 75 ? 'text-danger fw-bold' : ''}>{student.attendance}%</span>
                          </td>
                          <td className="text-end px-4 fw-bold text-danger">{student.progress}%</td>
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

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
        .bg-danger-subtle { background-color: #f8d7da; }
      `}} />
    </Container>
  );
};

export default FacultyAnalytics;
