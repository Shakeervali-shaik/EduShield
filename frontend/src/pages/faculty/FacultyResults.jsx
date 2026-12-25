import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Form, Button, Alert, Row, Col, Badge, Tabs, Tab, Accordion, Spinner } from 'react-bootstrap';
import { FaEdit, FaPoll, FaClipboardList, FaAward, FaUser } from 'react-icons/fa';
import api from '../../services/api';

const FacultyResults = () => {
  const [sections, setSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState('');
  const [students, setStudents] = useState([]);
  const [results, setResults] = useState([]);
  const [detailedPerformance, setDetailedPerformance] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [performanceLoading, setPerformanceLoading] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [activeTab, setActiveTab] = useState('entry'); // entry | matrix

  const [form, setForm] = useState({
    studentId: '',
    subject: '',
    examType: 'Mid 1',
    marksObtained: '',
    totalMarks: 100,
    remarks: ''
  });

  const examOptions = [
    'Mid 1',
    'Mid 2',
    'Semester Exam',
    'Lab Internal',
    'Practical Exam',
    'Assignment Evaluation'
  ];

  useEffect(() => {
    const init = async () => {
      await loadSections();
      const cached = localStorage.getItem('edushield_active_section');
      if (cached) {
        setSelectedSection(cached);
        handleSectionChange(cached);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (selectedSection && activeTab === 'matrix') {
      fetchPerformanceMatrix(selectedSection);
    }
  }, [activeTab, selectedSection]);

  const loadSections = async () => {
    try {
      const res = await api.get('/faculty/sections');
      setSections(res.data || []);
    } catch (err) {
      setError('Failed to load assigned sections directory.');
    }
  };

  const handleSectionChange = async (sectionId) => {
    setSelectedSection(sectionId);
    if (!sectionId) {
      setStudents([]);
      setResults([]);
      setDetailedPerformance([]);
      return;
    }
    setLoading(true);
    setError('');
    setMsg('');
    try {
      const [stdRes, resRes] = await Promise.all([
        api.get(`/faculty/sections`),
        api.get(`/faculty/results/${sectionId}`)
      ]);
      
      const section = stdRes.data.find(s => s._id === sectionId);
      setStudents(section?.students || []);
      setResults(resRes.data || []);

      if (activeTab === 'matrix') {
        await fetchPerformanceMatrix(sectionId);
      }
    } catch (err) {
      setError('Failed to load students list or recent results.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPerformanceMatrix = async (sectionId) => {
    setPerformanceLoading(true);
    try {
      const res = await api.get(`/faculty/student-results?sectionId=${sectionId}`);
      setDetailedPerformance(res.data || []);
    } catch (err) {
      setError('Failed to load student performance matrix.');
    } finally {
      setPerformanceLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await api.post('/faculty/results', { ...form, sectionId: selectedSection });
      setMsg('Academic evaluation recorded successfully!');
      handleSectionChange(selectedSection); // Refresh list
      setForm({ ...form, marksObtained: '', remarks: '' }); // Clear marks
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record result');
    }
  };

  return (
    <Container fluid className="py-4 px-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
          <FaPoll className="text-primary" /> Manage Academic Results
        </h2>
        <p className="text-muted small">Configure exam evaluations, post external marks, and review automated performance scorecards.</p>
      </div>

      {error && <Alert variant="danger" dismissible onClose={() => setError('')} className="border-0 shadow-sm mb-4">{error}</Alert>}
      {msg && <Alert variant="success" dismissible onClose={() => setMsg('')} className="border-0 shadow-sm mb-4">{msg}</Alert>}

      {/* Section Selector Card */}
      <Card className="shadow-sm border-0 mb-4 bg-white">
        <Card.Body className="p-3">
          <Form.Group className="mb-0">
            <Form.Label className="small fw-semibold text-muted mb-2">Configure Target Section</Form.Label>
            <Form.Select 
              value={selectedSection} 
              onChange={(e) => handleSectionChange(e.target.value)}
              className="rounded-3 shadow-none border"
            >
              <option value="">-- Choose Section --</option>
              {sections.map(s => (
                <option key={s._id} value={s._id}>
                  {s.className} - {s.year} - {s.sectionName}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </Card.Body>
      </Card>

      {selectedSection ? (
        <Tabs 
          activeKey={activeTab} 
          onSelect={(k) => setActiveTab(k)} 
          className="mb-4 custom-tabs rounded bg-white p-2 shadow-sm border-0"
        >
          {/* TAB 1: RESULT ENTRY */}
          <Tab eventKey="entry" title={<span><FaEdit className="me-1" /> Enter Marks</span>}>
            <Row className="g-4">
              <Col lg={4}>
                <Card className="border-0 shadow-sm rounded-4 bg-white">
                  <Card.Header className="bg-light fw-bold py-3">Publish Marksheet</Card.Header>
                  <Card.Body className="p-4">
                    <Form onSubmit={handleSubmit}>
                      <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold text-muted mb-1">Select Student</Form.Label>
                        <Form.Select 
                          required 
                          value={form.studentId}
                          onChange={e => setForm({...form, studentId: e.target.value})}
                          className="rounded-3"
                        >
                          <option value="">Select Student</option>
                          {students.map(s => (
                            <option key={s._id} value={s.user?._id}>
                              {s.rollNo} - {s.user?.name}
                            </option>
                          ))}
                        </Form.Select>
                      </Form.Group>

                      <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold text-muted mb-1">Subject Name</Form.Label>
                        <Form.Control 
                          required 
                          placeholder="e.g. Data Structures"
                          value={form.subject}
                          onChange={e => setForm({...form, subject: e.target.value})}
                          className="rounded-3"
                        />
                      </Form.Group>

                      <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold text-muted mb-1">Evaluation Category</Form.Label>
                        <Form.Select 
                          value={form.examType}
                          onChange={e => setForm({...form, examType: e.target.value})}
                          className="rounded-3"
                        >
                          {examOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                        </Form.Select>
                      </Form.Group>

                      <Row className="g-3 mb-3">
                        <Col>
                          <Form.Group>
                            <Form.Label className="small fw-semibold text-muted mb-1">Marks Scored</Form.Label>
                            <Form.Control 
                              required 
                              type="number"
                              value={form.marksObtained}
                              onChange={e => setForm({...form, marksObtained: e.target.value})}
                              className="rounded-3"
                            />
                          </Form.Group>
                        </Col>
                        <Col>
                          <Form.Group>
                            <Form.Label className="small fw-semibold text-muted mb-1">Max Marks</Form.Label>
                            <Form.Control 
                              required 
                              type="number"
                              value={form.totalMarks}
                              onChange={e => setForm({...form, totalMarks: e.target.value})}
                              className="rounded-3"
                            />
                          </Form.Group>
                        </Col>
                      </Row>

                      <Form.Group className="mb-4">
                        <Form.Label className="small fw-semibold text-muted mb-1">Remarks (Optional)</Form.Label>
                        <Form.Control 
                          as="textarea" 
                          rows={2}
                          value={form.remarks}
                          onChange={e => setForm({...form, remarks: e.target.value})}
                          className="rounded-3"
                        />
                      </Form.Group>

                      <Button type="submit" variant="primary" className="w-100 py-2 rounded-3 fw-bold">
                        Save Academic Evaluation
                      </Button>
                    </Form>
                  </Card.Body>
                </Card>
              </Col>

              <Col lg={8}>
                <Card className="border-0 shadow-sm rounded-4 bg-white overflow-hidden">
                  <Card.Header className="bg-light fw-bold py-3">Recent Results Log</Card.Header>
                  <Card.Body className="p-0">
                    <div className="table-responsive">
                      <Table hover className="mb-0 align-middle">
                        <thead className="table-light">
                          <tr>
                            <th className="px-4">Roll No</th>
                            <th>Student</th>
                            <th>Subject</th>
                            <th>Evaluation</th>
                            <th>Marks</th>
                            <th className="px-4">Percentage</th>
                          </tr>
                        </thead>
                        <tbody>
                          {results.length === 0 ? (
                            <tr><td colSpan="6" className="text-center py-5 text-muted">No manual evaluations found for this section.</td></tr>
                          ) : (
                            results.map((r, i) => (
                              <tr key={i}>
                                <td className="px-4">{r.studentProfile?.rollNo || '-'}</td>
                                <td className="fw-semibold text-dark">{r.student?.name}</td>
                                <td>{r.subject}</td>
                                <td>{r.examType}</td>
                                <td>{r.marksObtained} / {r.totalMarks}</td>
                                <td className="px-4">
                                  <Badge bg={r.percentage >= 75 ? 'success' : r.percentage >= 50 ? 'warning' : 'danger'}>
                                    {r.percentage?.toFixed(1)}%
                                  </Badge>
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
          </Tab>

          {/* TAB 2: DETAILED PERFORMANCE MATRIX */}
          <Tab eventKey="matrix" title={<span><FaClipboardList className="me-1" /> Student Performance Matrix</span>}>
            <Card className="border-0 shadow-sm rounded-4 bg-white p-4">
              <div className="mb-4">
                <h5 className="fw-bold text-dark mb-1">Ecosystem Student Evaluation scorecards</h5>
                <p className="text-muted small">Grouped by Subject, displaying automated Quiz, Assignment, and Manual Exam evaluation records.</p>
              </div>

              {performanceLoading ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="primary" />
                  <p className="mt-3 text-muted">Analyzing student evaluation profiles...</p>
                </div>
              ) : detailedPerformance.length === 0 ? (
                <p className="text-center text-muted py-5">No student records found inside section workspace.</p>
              ) : (
                <Accordion defaultActiveKey="0">
                  {detailedPerformance.map((student, sIdx) => (
                    <Accordion.Item eventKey={String(sIdx)} key={student.studentId} className="border-0 mb-3 rounded-4 shadow-sm bg-light overflow-hidden">
                      <Accordion.Header className="px-2">
                        <div className="d-flex align-items-center justify-content-between w-100 pe-3">
                          <div>
                            <span className="fw-bold text-dark fs-6">{student.name}</span>
                            <span className="text-muted small ms-2">Roll No: {student.rollNo}</span>
                          </div>
                          <Badge bg="primary">View Scorecard</Badge>
                        </div>
                      </Accordion.Header>
                      <Accordion.Body className="bg-white p-4">
                        {student.subjects.length === 0 ? (
                          <p className="text-muted text-center py-3 small mb-0">No subject marks available.</p>
                        ) : (
                          student.subjects.map((sub, subIdx) => (
                            <div key={subIdx} className="mb-4 pb-4 border-bottom last-border-0">
                              <h6 className="fw-bold text-primary mb-3 d-flex align-items-center gap-2">
                                <span className="fs-5">📘</span> {sub.subject}
                              </h6>
                              <Row className="g-3">
                                {/* Quizzes */}
                                <Col md={4}>
                                  <Card className="border shadow-none rounded-3 h-100">
                                    <Card.Header className="bg-light fw-bold py-2 small d-flex justify-content-between align-items-center">
                                      <span>Quizzes</span>
                                      <Badge bg="info">Auto-collected</Badge>
                                    </Card.Header>
                                    <Card.Body className="p-3" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                                      {sub.quizzes.length === 0 ? (
                                        <p className="text-muted small text-center my-3">No quiz scores recorded.</p>
                                      ) : (
                                        <ListGroup variant="flush">
                                          {sub.quizzes.map((q, qIdx) => (
                                            <ListGroup.Item key={qIdx} className="p-2 border-0 bg-transparent d-flex justify-content-between align-items-center small">
                                              <span className="text-truncate" style={{ maxWidth: '65%' }}>{q.title}</span>
                                              <span className="fw-bold text-success">{q.marks}/{q.maxMarks}</span>
                                            </ListGroup.Item>
                                          ))}
                                        </ListGroup>
                                      )}
                                    </Card.Body>
                                  </Card>
                                </Col>

                                {/* Assignments */}
                                <Col md={4}>
                                  <Card className="border shadow-none rounded-3 h-100">
                                    <Card.Header className="bg-light fw-bold py-2 small d-flex justify-content-between align-items-center">
                                      <span>Assignments</span>
                                      <Badge bg="info">Auto-collected</Badge>
                                    </Card.Header>
                                    <Card.Body className="p-3" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                                      {sub.assignments.length === 0 ? (
                                        <p className="text-muted small text-center my-3">No assignment scores recorded.</p>
                                      ) : (
                                        <ListGroup variant="flush">
                                          {sub.assignments.map((a, aIdx) => (
                                            <ListGroup.Item key={aIdx} className="p-2 border-0 bg-transparent d-flex justify-content-between align-items-center small">
                                              <span className="text-truncate" style={{ maxWidth: '65%' }}>{a.title}</span>
                                              <span className="fw-bold text-primary">{a.marks}/{a.maxMarks}</span>
                                            </ListGroup.Item>
                                          ))}
                                        </ListGroup>
                                      )}
                                    </Card.Body>
                                  </Card>
                                </Col>

                                {/* Exam Evaluations */}
                                <Col md={4}>
                                  <Card className="border shadow-none rounded-3 h-100">
                                    <Card.Header className="bg-light fw-bold py-2 small d-flex justify-content-between align-items-center">
                                      <span>Exams & Externals</span>
                                      <Badge bg="warning" text="dark">Manual entry</Badge>
                                    </Card.Header>
                                    <Card.Body className="p-3" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                                      {sub.exams.length === 0 ? (
                                        <p className="text-muted small text-center my-3">No exams recorded.</p>
                                      ) : (
                                        <ListGroup variant="flush">
                                          {sub.exams.map((ex, exIdx) => (
                                            <ListGroup.Item key={exIdx} className="p-2 border-0 bg-transparent d-flex justify-content-between align-items-center small">
                                              <span>{ex.examType}</span>
                                              <span className="fw-bold text-dark">{ex.marksObtained}/{ex.totalMarks} ({ex.percentage?.toFixed(0)}%)</span>
                                            </ListGroup.Item>
                                          ))}
                                        </ListGroup>
                                      )}
                                    </Card.Body>
                                  </Card>
                                </Col>
                              </Row>
                            </div>
                          ))
                        )}
                      </Accordion.Body>
                    </Accordion.Item>
                  ))}
                </Accordion>
              )}
            </Card>
          </Tab>
        </Tabs>
      ) : (
        <Card className="border-0 shadow-sm rounded-4 bg-white text-center py-5">
          <Card.Body>
            <FaPoll className="text-muted opacity-25 mb-3" size={60} />
            <h5 className="fw-bold">No Section Selected</h5>
            <p className="text-muted">Choose an assigned section from the menu above to unlock result lists.</p>
          </Card.Body>
        </Card>
      )}
      <style dangerouslySetInnerHTML={{ __html: `
        .last-border-0:last-child { border-bottom: 0 !important; }
      `}} />
    </Container>
  );
};

export default FacultyResults;
