import React, { useState, useEffect } from 'react';
import { Container, Card, Form, Table, Badge, Button, Row, Col, Spinner, Alert, ListGroup, Modal } from 'react-bootstrap';
import { FaUserGraduate, FaCalendarCheck, FaChartBar, FaExclamationTriangle, FaAward, FaSearch, FaUserTie } from 'react-icons/fa';
import api from '../../services/api';

const StudentProgress = () => {
  const [sections, setSections] = useState([]);
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Student Details Modal State
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetails, setStudentDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    fetchSections();
  }, []);

  useEffect(() => {
    if (selectedSectionId) {
      fetchSectionAnalytics(selectedSectionId);
    }
  }, [selectedSectionId]);

  const fetchSections = async () => {
    try {
      const res = await api.get('/mentor/sections');
      setSections(res.data || []);
      if (res.data?.length > 0) {
        setSelectedSectionId(res.data[0]._id);
      }
    } catch (err) {
      setError('Failed to fetch sections list');
    }
  };

  const fetchSectionAnalytics = async (sectionId) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/performance/mentor/section-analytics?sectionId=${sectionId}`);
      setAnalytics(res.data);
    } catch (err) {
      setError('Failed to load section progress analytics.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenStudentDetail = async (student) => {
    setSelectedStudent(student);
    setShowDetailModal(true);
    setDetailsLoading(true);
    try {
      const res = await api.get(`/performance/mentor/student-progress/${student._id}`);
      setStudentDetails(res.data);
    } catch (err) {
      console.error('Failed to load student progress details:', err);
    } finally {
      setDetailsLoading(false);
    }
  };

  const getRiskColor = (score) => {
    if (score >= 80) return 'danger';
    if (score >= 50) return 'warning';
    return 'success';
  };

  return (
    <Container className="py-5 text-start">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">Student Progress Dashboard</h2>
        <p className="text-muted mb-0">Track academic averages, attendance drops, quiz completion rates, and risk indices across your sections.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible>{error}</Alert>}

      {/* Class Section Selector */}
      <Card className="border-0 shadow-sm rounded-4 p-4 bg-white mb-4">
        <Card.Body className="p-0">
          <Row className="align-items-center">
            <Col md={4}>
              <Form.Group className="mb-0">
                <Form.Label className="small fw-semibold">Class Section</Form.Label>
                <Form.Select 
                  value={selectedSectionId} 
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  className="bg-light border-light rounded-3"
                >
                  <option value="">-- Choose Section --</option>
                  {sections.map(sec => (
                    <option key={sec._id} value={sec._id}>{sec.className} - {sec.sectionName}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {loading ? (
        <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>
      ) : analytics ? (
        <>
          {/* KPI Dashboard Cards */}
          <Row className="g-4 mb-4">
            <Col md={6} lg={3}>
              <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                <Card.Body className="p-0">
                  <span className="text-muted small fw-bold text-uppercase">Section Average Attendance</span>
                  <h3 className="fw-bold text-success mb-1 mt-2">{analytics.averageAttendance}%</h3>
                  <p className="text-muted small mb-0">Average class attendance rate</p>
                </Card.Body>
              </Card>
            </Col>

            <Col md={6} lg={3}>
              <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                <Card.Body className="p-0">
                  <span className="text-muted small fw-bold text-uppercase">Section Average Marks</span>
                  <h3 className="fw-bold text-primary mb-1 mt-2">{analytics.averageMarks}%</h3>
                  <p className="text-muted small mb-0">Class average evaluation grade</p>
                </Card.Body>
              </Card>
            </Col>

            <Col md={6} lg={3}>
              <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                <Card.Body className="p-0">
                  <span className="text-muted small fw-bold text-uppercase">At Risk Students</span>
                  <h3 className="fw-bold text-danger mb-1 mt-2">{analytics.riskStudents?.length || 0}</h3>
                  <p className="text-muted small mb-0">Attendance &lt; 75% or GPA &lt; 60%</p>
                </Card.Body>
              </Card>
            </Col>

            <Col md={6} lg={3}>
              <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                <Card.Body className="p-0">
                  <span className="text-muted small fw-bold text-uppercase">Total Class Roster</span>
                  <h3 className="fw-bold text-info mb-1 mt-2">{analytics.studentsCount}</h3>
                  <p className="text-muted small mb-0">Assigned section size</p>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Section Analytics Details (Risk & Tops) */}
          <Row className="g-4 mb-4">
            {/* Risk Students List */}
            <Col lg={6}>
              <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                <h5 className="fw-bold text-danger mb-3 d-flex align-items-center gap-2">
                  <FaExclamationTriangle /> High Academic Risk Logs
                </h5>
                {analytics.riskStudents?.length === 0 ? (
                  <p className="text-success small fw-semibold py-4 text-center">✓ No students at academic risk.</p>
                ) : (
                  <Table responsive hover>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Roll No</th>
                        <th>Marks Avg</th>
                        <th>Attendance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.riskStudents.map(st => (
                        <tr key={st._id} style={{ cursor: 'pointer' }} onClick={() => handleOpenStudentDetail(st)}>
                          <td><span className="fw-bold text-dark">{st.name}</span></td>
                          <td>{st.rollNo}</td>
                          <td><Badge bg="danger">{st.marksAverage}%</Badge></td>
                          <td><Badge bg={st.attendance < 75 ? 'danger' : 'warning'}>{st.attendance}%</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card>
            </Col>

            {/* Top Students List */}
            <Col lg={6}>
              <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
                <h5 className="fw-bold text-success mb-3 d-flex align-items-center gap-2">
                  <FaAward /> Top Performing Students
                </h5>
                {analytics.topPerforming?.length === 0 ? (
                  <p className="text-muted py-4 text-center">No evaluations published yet.</p>
                ) : (
                  <Table responsive hover>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Roll No</th>
                        <th>Marks Avg</th>
                        <th>Attendance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.topPerforming.map(st => (
                        <tr key={st._id} style={{ cursor: 'pointer' }} onClick={() => handleOpenStudentDetail(st)}>
                          <td><span className="fw-bold text-success">{st.name}</span></td>
                          <td>{st.rollNo}</td>
                          <td><Badge bg="success">{st.marksAverage}%</Badge></td>
                          <td><Badge bg="primary">{st.attendance}%</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card>
            </Col>
          </Row>

          {/* Master Roster List */}
          <Card className="border-0 shadow-sm rounded-4 bg-white p-4">
            <h5 className="fw-bold mb-3">All Section Students</h5>
            <Table responsive hover className="mb-0">
              <thead className="table-light">
                <tr>
                  <th>Student Name</th>
                  <th>Roll Number</th>
                  <th>Attendance Rate</th>
                  <th>Academic Average</th>
                  <th>Risk Score</th>
                  <th className="text-end">Details</th>
                </tr>
              </thead>
              <tbody>
                {analytics.studentsList?.map(st => (
                  <tr key={st._id} className="align-middle">
                    <td><strong>{st.name}</strong></td>
                    <td>{st.rollNo}</td>
                    <td>
                      <Badge bg={st.attendance >= 75 ? 'success' : 'danger'}>{st.attendance}%</Badge>
                    </td>
                    <td>
                      <Badge bg={st.marksAverage >= 75 ? 'success' : st.marksAverage >= 60 ? 'primary' : 'danger'}>
                        {st.marksAverage}%
                      </Badge>
                    </td>
                    <td>
                      <Badge bg={getRiskColor(st.riskScore)}>{st.riskScore} / 100</Badge>
                    </td>
                    <td className="text-end">
                      <Button variant="outline-primary" size="sm" onClick={() => handleOpenStudentDetail(st)}>
                        View Progress
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </>
      ) : (
        <div className="text-center py-5 text-muted">Select a section to view progress reports.</div>
      )}

      {/* Detailed Student Progress Modal */}
      <Modal show={showDetailModal} onHide={() => setShowDetailModal(false)} size="xl" centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold">Student Evaluation Summary: {selectedStudent?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ minHeight: '380px' }}>
          {detailsLoading ? (
            <div className="text-center py-5"><Spinner animation="border" /></div>
          ) : studentDetails ? (
            <Row className="g-4 text-start">
              {/* Profile Card details */}
              <Col lg={4}>
                <Card className="border-0 bg-light p-4 rounded-3 h-100">
                  <div className="text-center mb-4">
                    <FaUserGraduate size={48} className="text-secondary mb-2" />
                    <h5 className="fw-bold mb-1">{studentDetails.student?.user?.name}</h5>
                    <Badge bg="secondary">Roll No: {studentDetails.student?.rollNo}</Badge>
                  </div>
                  <ListGroup variant="flush" className="bg-transparent">
                    <ListGroup.Item className="bg-transparent px-0 py-2 d-flex justify-content-between">
                      <span className="text-muted">Attendance Rate</span>
                      <strong className="text-dark">{studentDetails.student?.attendancePercentage || 0}%</strong>
                    </ListGroup.Item>
                    <ListGroup.Item className="bg-transparent px-0 py-2 d-flex justify-content-between">
                      <span className="text-muted">CGPA Standing</span>
                      <strong className="text-dark">{studentDetails.student?.lastSemesterCgpa || 0}</strong>
                    </ListGroup.Item>
                    <ListGroup.Item className="bg-transparent px-0 py-2 d-flex justify-content-between">
                      <span className="text-muted">Assigned Branch</span>
                      <strong className="text-dark">{studentDetails.student?.branch}</strong>
                    </ListGroup.Item>
                  </ListGroup>
                </Card>
              </Col>

              {/* Course-wise performance aggregates */}
              <Col lg={8}>
                <h6 className="fw-bold text-dark mb-3">Course Academic Scorecards</h6>
                {studentDetails.subjectAnalysis?.length === 0 ? (
                  <p className="text-muted">No academic data found for this student.</p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {studentDetails.subjectAnalysis.map((sub, sIdx) => (
                      <Card key={sIdx} className="border p-3 rounded">
                        <div className="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
                          <h6 className="fw-bold mb-0 text-dark">{sub.subject}</h6>
                          <div className="d-flex gap-2">
                            <Badge bg="primary">Marks Avg: {sub.marksAverage}%</Badge>
                            <Badge bg={sub.attendanceRate >= 75 ? 'success' : 'danger'}>Attendance: {sub.attendanceRate}%</Badge>
                          </div>
                        </div>
                        <Table responsive size="sm" className="mb-0">
                          <thead>
                            <tr>
                              <th>Exam</th>
                              <th>Marks Obtained</th>
                              <th>Percentage</th>
                              <th>Remarks</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sub.records.map((r, rIdx) => (
                              <tr key={rIdx} className="align-middle">
                                <td><Badge bg="secondary">{r.examType}</Badge></td>
                                <td>{r.marksObtained} / {r.totalMarks}</td>
                                <td>{r.percentage.toFixed(1)}%</td>
                                <td className="small text-muted">{r.remarks || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </Card>
                    ))}
                  </div>
                )}
              </Col>
            </Row>
          ) : (
            <p className="text-muted text-center py-5">Failed to fetch detailed progress report.</p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDetailModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
      `}} />
    </Container>
  );
};

export default StudentProgress;
