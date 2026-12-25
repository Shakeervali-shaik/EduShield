import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, ListGroup, Badge, Tabs, Tab, Table, Button, Form, Alert, Spinner } from 'react-bootstrap';
import { FaBookOpen, FaFolderOpen, FaComments, FaClipboardList, FaAward, FaPoll, FaUserTie } from 'react-icons/fa';
import api from '../../services/api';

const StudentSubjects = () => {
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Tab Data States
  const [materials, setMaterials] = useState([]);
  const [messages, setMessages] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);

  // Form State
  const [examType, setExamType] = useState('Mid 1');
  const [customExamType, setCustomExamType] = useState('');
  const [marksObtained, setMarksObtained] = useState('');
  const [totalMarks, setTotalMarks] = useState('');
  const [examDate, setExamDate] = useState(new Date().toISOString().split('T')[0]);
  const [remarks, setRemarks] = useState('');
  const [submittingResult, setSubmittingResult] = useState(false);

  const examOptions = [
    'Mid 1',
    'Mid 2',
    'Semester Exam',
    'Lab Internal',
    'Practical Exam',
    'Assignment Evaluation',
    'Other'
  ];

  useEffect(() => {
    fetchSubjects();
  }, []);

  useEffect(() => {
    if (selectedSubject) {
      loadSubjectDetails(selectedSubject.subject);
    }
  }, [selectedSubject]);

  const fetchSubjects = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/student/subjects');
      setSubjects(res.data || []);
      if (res.data && res.data.length > 0) {
        setSelectedSubject(res.data[0]);
      }
    } catch (err) {
      setError('Failed to fetch assigned subjects list.');
    } finally {
      setLoading(false);
    }
  };

  const loadSubjectDetails = async (subjName) => {
    setError('');
    setSuccess('');
    try {
      const [matRes, msgRes, assignRes, quizRes, resRes] = await Promise.all([
        api.get('/student/materials'),
        api.get('/student/messages'),
        api.get('/student/assignments'),
        api.get('/student/quizzes'),
        api.get('/student/results')
      ]);

      // Filter by subject name (case-insensitive match)
      const matchesSubject = (s) => (s || '').trim().toLowerCase() === subjName.trim().toLowerCase();

      setMaterials((matRes.data || []).filter(m => matchesSubject(m.subject)));
      setMessages((msgRes.data || []).filter(m => matchesSubject(m.subjectName) || matchesSubject(m.subject)));
      setAssignments((assignRes.data || []).filter(a => matchesSubject(a.subject)));
      setQuizzes((quizRes.data || []).filter(q => matchesSubject(q.subject)));
      setResults((resRes.data?.results || []).filter(r => matchesSubject(r.subject)));

    } catch (err) {
      console.error(err);
      setError('Failed to refresh subject data feeds.');
    }
  };

  const handleResultSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSubject) return;

    const finalExamType = examType === 'Other' ? customExamType : examType;
    if (!finalExamType || !marksObtained || !totalMarks) {
      setError('Please fill in all result fields.');
      return;
    }

    setSubmittingResult(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/student/results', {
        subject: selectedSubject.subject,
        examType: finalExamType,
        marksObtained: Number(marksObtained),
        totalMarks: Number(totalMarks),
        remarks,
        date: examDate
      });
      setSuccess('Academic result recorded successfully!');
      setMarksObtained('');
      setTotalMarks('');
      setRemarks('');
      setCustomExamType('');
      await loadSubjectDetails(selectedSubject.subject);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit result');
    } finally {
      setSubmittingResult(false);
    }
  };

  const getFileIcon = (type) => {
    switch (type) {
      case 'PDF': return '📕';
      case 'PPT': return '📙';
      case 'Class Notes': return '📝';
      case 'Lab Manual': return '🔬';
      default: return '📄';
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading assigned subjects...</p>
      </Container>
    );
  }

  const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

  return (
    <Container fluid className="py-4 px-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
          <FaBookOpen className="text-primary" /> My Course Subjects
        </h2>
        <p className="text-muted small">Access assignments, quizzes, shared materials, results tracking, and messages for each subject.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="border-0 shadow-sm mb-4">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="border-0 shadow-sm mb-4">{success}</Alert>}

      <Row className="g-4 align-items-stretch">
        {/* Left Subjects Selection Sidebar */}
        <Col lg={3}>
          <Card className="border-0 shadow-sm rounded-4 bg-white h-100">
            <Card.Body className="p-3">
              <h6 className="fw-bold text-muted small uppercase mb-3 ps-2">Active Subjects</h6>
              {subjects.length === 0 ? (
                <p className="text-muted small text-center py-4">No dynamic subjects assigned to your section workspace yet.</p>
              ) : (
                <ListGroup variant="flush">
                  {subjects.map((sub, idx) => {
                    const isSelected = selectedSubject && selectedSubject.subject === sub.subject;
                    return (
                      <ListGroup.Item
                        key={idx}
                        action
                        onClick={() => setSelectedSubject(sub)}
                        className={`rounded-3 border-0 mb-2 py-3 px-3 transition-all ${
                          isSelected ? 'bg-primary text-white shadow-sm' : 'bg-light hover-bg'
                        }`}
                      >
                        <div className="fw-bold text-truncate" style={{ fontSize: '14px' }}>{sub.subject}</div>
                        <small className={isSelected ? 'text-white-50' : 'text-muted'}>{sub.facultyName}</small>
                      </ListGroup.Item>
                    );
                  })}
                </ListGroup>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Right Details Tabs workspace */}
        <Col lg={9}>
          {selectedSubject ? (
            <Card className="border-0 shadow-sm rounded-4 bg-white h-100 overflow-hidden">
              <Card.Header className="bg-light border-0 py-4 px-4">
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <h3 className="fw-bold text-primary mb-1">{selectedSubject.subject}</h3>
                    <div className="text-muted small">Instructor: <strong>{selectedSubject.facultyName}</strong> ({selectedSubject.department} Department)</div>
                  </div>
                  <Badge bg="primary" className="px-3 py-2 rounded-pill">Subject Active</Badge>
                </div>
              </Card.Header>

              <Card.Body className="p-4">
                <Tabs defaultActiveKey="materials" className="custom-tabs mb-4 rounded bg-light p-1 border-0">
                  
                  {/* Tab 1: Materials */}
                  <Tab eventKey="materials" title={<span><FaFolderOpen className="me-1" /> Materials</span>}>
                    {materials.length === 0 ? (
                      <div className="text-center py-5 text-muted">
                        <span className="fs-1">📚</span>
                        <p className="mt-2 small">No study materials uploaded for this subject yet.</p>
                      </div>
                    ) : (
                      <Row className="g-3">
                        {materials.map(m => (
                          <Col md={6} key={m._id}>
                            <Card className="border shadow-none rounded-3 h-100 p-3">
                              <div className="d-flex align-items-center mb-2">
                                <span className="fs-3 me-2">{getFileIcon(m.materialType)}</span>
                                <div>
                                  <h6 className="fw-bold mb-0 text-dark">{m.title}</h6>
                                  <small className="text-muted text-uppercase" style={{ fontSize: '10px' }}>{m.materialType}</small>
                                </div>
                              </div>
                              <p className="text-muted small flex-grow-1">{m.description || 'No description provided.'}</p>
                              <div className="pt-2 border-top d-flex justify-content-between align-items-center">
                                <small className="text-muted" style={{ fontSize: '11px' }}>
                                  Uploaded: {new Date(m.createdAt).toLocaleDateString()}
                                </small>
                                <a 
                                  href={`${baseUrl}${m.fileUrl}`} 
                                  target="_blank" 
                                  rel="noreferrer" 
                                  className="btn btn-outline-primary btn-sm px-3 rounded-pill py-1"
                                >
                                  Download File
                                </a>
                              </div>
                            </Card>
                          </Col>
                        ))}
                      </Row>
                    )}
                  </Tab>

                  {/* Tab 2: Messages */}
                  <Tab eventKey="messages" title={<span><FaComments className="me-1" /> Messages</span>}>
                    {messages.length === 0 ? (
                      <div className="text-center py-5 text-muted">
                        <FaComments size={40} className="opacity-20 mb-2" />
                        <p className="small">No messages related to this subject found.</p>
                      </div>
                    ) : (
                      <ListGroup variant="flush">
                        {messages.map(msg => {
                          const isFaculty = msg.senderRole === 'faculty';
                          return (
                            <ListGroup.Item key={msg._id} className="py-3 px-0 border-bottom">
                              <div className="d-flex justify-content-between mb-1">
                                <span className="fw-bold text-dark">{msg.sender?.name || 'Faculty Instructor'}</span>
                                <small className="text-muted">{new Date(msg.createdAt).toLocaleString()}</small>
                              </div>
                              <p className="text-muted small mb-0">{msg.message}</p>
                            </ListGroup.Item>
                          );
                        })}
                      </ListGroup>
                    )}
                  </Tab>

                  {/* Tab 3: Assignments */}
                  <Tab eventKey="assignments" title={<span><FaClipboardList className="me-1" /> Assignments</span>}>
                    {assignments.length === 0 ? (
                      <div className="text-center py-5 text-muted">
                        <FaClipboardList size={40} className="opacity-20 mb-2" />
                        <p className="small">No assignments assigned for this subject yet.</p>
                      </div>
                    ) : (
                      <Table hover responsive className="align-middle">
                        <thead>
                          <tr>
                            <th>Assignment Title</th>
                            <th>Description</th>
                            <th>Deadline</th>
                            <th>Status</th>
                            <th>Score</th>
                          </tr>
                        </thead>
                        <tbody>
                          {assignments.map(a => (
                            <tr key={a._id}>
                              <td className="fw-semibold">{a.title}</td>
                              <td style={{ maxWidth: '200px' }} className="text-truncate small">{a.description}</td>
                              <td><small>{new Date(a.deadline).toLocaleDateString()}</small></td>
                              <td>
                                <Badge bg={a.submission ? 'success' : 'danger'}>
                                  {a.submission ? 'Submitted' : 'Pending'}
                                </Badge>
                              </td>
                              <td className="fw-bold">
                                {a.submission?.marks !== undefined ? `${a.submission.marks} / ${a.maxMarks}` : `- / ${a.maxMarks}`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </Tab>

                  {/* Tab 4: Quizzes */}
                  <Tab eventKey="quizzes" title={<span><FaAward className="me-1" /> Quizzes</span>}>
                    {quizzes.length === 0 ? (
                      <div className="text-center py-5 text-muted">
                        <FaAward size={40} className="opacity-20 mb-2" />
                        <p className="small">No quizzes registered for this subject yet.</p>
                      </div>
                    ) : (
                      <Table hover responsive className="align-middle">
                        <thead>
                          <tr>
                            <th>Quiz Title</th>
                            <th>Description</th>
                            <th>Deadline</th>
                            <th>Status</th>
                            <th>Score Obtained</th>
                          </tr>
                        </thead>
                        <tbody>
                          {quizzes.map(q => (
                            <tr key={q._id}>
                              <td className="fw-semibold">{q.title}</td>
                              <td style={{ maxWidth: '200px' }} className="text-truncate small">{q.description}</td>
                              <td><small>{q.deadline ? new Date(q.deadline).toLocaleDateString() : 'N/A'}</small></td>
                              <td>
                                <Badge bg={q.submission ? 'success' : 'danger'}>
                                  {q.submission ? 'Completed' : 'Pending'}
                                </Badge>
                              </td>
                              <td className="fw-bold text-success">
                                {q.submission?.marks !== undefined ? `${q.submission.marks} / ${q.maxMarks}` : `- / ${q.maxMarks}`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </Tab>

                  {/* Tab 5: Results */}
                  <Tab eventKey="results" title={<span><FaPoll className="me-1" /> Results Tracker</span>}>
                    <Row className="g-4">
                      {/* Left: Input Form */}
                      <Col lg={5}>
                        <Card className="border shadow-none rounded-3">
                          <Card.Header className="bg-light fw-bold py-2">Add Academic Result</Card.Header>
                          <Card.Body className="p-3">
                            <Form onSubmit={handleResultSubmit}>
                              <Form.Group className="mb-2">
                                <Form.Label className="small fw-semibold text-muted mb-1">Exam Type</Form.Label>
                                <Form.Select 
                                  value={examType} 
                                  onChange={(e) => setExamType(e.target.value)}
                                  className="rounded-3 shadow-none border"
                                >
                                  {examOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </Form.Select>
                              </Form.Group>

                              {examType === 'Other' && (
                                <Form.Group className="mb-2">
                                  <Form.Label className="small fw-semibold text-muted mb-1">Specify Exam Title</Form.Label>
                                  <Form.Control 
                                    type="text" 
                                    placeholder="e.g. Practical Exam" 
                                    value={customExamType}
                                    onChange={(e) => setCustomExamType(e.target.value)}
                                    required
                                    className="rounded-3"
                                  />
                                </Form.Group>
                              )}

                              <Row className="g-2 mb-2">
                                <Col>
                                  <Form.Group>
                                    <Form.Label className="small fw-semibold text-muted mb-1">Marks Obtained</Form.Label>
                                    <Form.Control 
                                      type="number" 
                                      placeholder="Marks" 
                                      value={marksObtained}
                                      onChange={(e) => setMarksObtained(e.target.value)}
                                      required
                                      className="rounded-3"
                                    />
                                  </Form.Group>
                                </Col>
                                <Col>
                                  <Form.Group>
                                    <Form.Label className="small fw-semibold text-muted mb-1">Total Marks</Form.Label>
                                    <Form.Control 
                                      type="number" 
                                      placeholder="Total" 
                                      value={totalMarks}
                                      onChange={(e) => setTotalMarks(e.target.value)}
                                      required
                                      className="rounded-3"
                                    />
                                  </Form.Group>
                                </Col>
                              </Row>

                              <Form.Group className="mb-2">
                                <Form.Label className="small fw-semibold text-muted mb-1">Exam Date</Form.Label>
                                <Form.Control 
                                  type="date" 
                                  value={examDate}
                                  onChange={(e) => setExamDate(e.target.value)}
                                  className="rounded-3"
                                />
                              </Form.Group>

                              <Form.Group className="mb-3">
                                <Form.Label className="small fw-semibold text-muted mb-1">Remarks (Optional)</Form.Label>
                                <Form.Control 
                                  type="text" 
                                  placeholder="Passed with distinction..." 
                                  value={remarks}
                                  onChange={(e) => setRemarks(e.target.value)}
                                  className="rounded-3"
                                />
                              </Form.Group>

                              <Button type="submit" variant="primary" disabled={submittingResult} className="w-100 py-2 rounded-3 fw-bold">
                                Record Academic Result
                              </Button>
                            </Form>
                          </Card.Body>
                        </Card>
                      </Col>

                      {/* Right: Results Table */}
                      <Col lg={7}>
                        <Card className="border shadow-none rounded-3 h-100">
                          <Card.Header className="bg-light fw-bold py-2">Exam Evaluations List</Card.Header>
                          <Card.Body className="p-3" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                            {results.length === 0 ? (
                              <p className="text-muted text-center py-4 small">No recorded exam marks for this subject yet.</p>
                            ) : (
                              <Table hover responsive size="sm" className="align-middle">
                                <thead>
                                  <tr className="small text-muted">
                                    <th>Exam Title</th>
                                    <th>Marks</th>
                                    <th>Percentage</th>
                                    <th>Date</th>
                                  </tr>
                                </thead>
                                <tbody style={{ fontSize: '13px' }}>
                                  {results.map(r => (
                                    <tr key={r._id}>
                                      <td className="fw-semibold">{r.examType}</td>
                                      <td>{r.marksObtained} / {r.totalMarks}</td>
                                      <td className="fw-bold text-primary">{r.percentage?.toFixed(1)}%</td>
                                      <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </Table>
                            )}
                          </Card.Body>
                        </Card>
                      </Col>
                    </Row>
                  </Tab>

                  {/* Tab 6: Faculty Bio */}
                  <Tab eventKey="faculty-info" title={<span><FaUserTie className="me-1" /> Instructor Bio</span>}>
                    <Card className="border shadow-none rounded-3 p-4">
                      <div className="d-flex align-items-center gap-3 mb-3">
                        <div className="rounded-circle bg-light d-flex align-items-center justify-content-center border" style={{ width: '64px', height: '64px', fontSize: '24px' }}>
                          👤
                        </div>
                        <div>
                          <h5 className="fw-bold text-dark mb-0">{selectedSubject.facultyName}</h5>
                          <small className="text-primary fw-semibold">{selectedSubject.department} Department</small>
                        </div>
                      </div>
                      <p className="text-muted small">
                        This faculty member is assigned as the course instructor for <strong>{selectedSubject.subject}</strong> in your section.
                      </p>
                    </Card>
                  </Tab>
                </Tabs>
              </Card.Body>
            </Card>
          ) : (
            <div className="my-auto text-center p-5 bg-white rounded shadow-sm">
              <FaBookOpen className="text-muted opacity-20 mb-3" size={60} />
              <h4>Dynamic Course Dashboard</h4>
              <p className="text-muted">Select an active course subject on the left directory list to show materials, quizzes, and results tracking.</p>
            </div>
          )}
        </Col>
      </Row>
    </Container>
  );
};

export default StudentSubjects;
