import { useEffect, useState, useMemo } from 'react';
import {
  Container,
  Card,
  Table,
  Alert,
  Spinner,
  Badge,
  Button,
  Modal,
  Form,
  Dropdown,
  ButtonGroup,
  Row,
  Col,
  Tabs,
  Tab,
  ProgressBar
} from 'react-bootstrap';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  AreaChart,
  Area
} from 'recharts';

import api from '../../services/api';
import RiskMatrix from '../mentor/RiskMatrix';

const FacultySections = () => {
  const [sections, setSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showCommunityModal, setShowCommunityModal] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [communityMessage, setCommunityMessage] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Performance and Results states
  const [performanceData, setPerformanceData] = useState([]);
  const [resultsList, setResultsList] = useState([]);
  const [selectedPerf, setSelectedPerf] = useState(null);
  const [loadingPerf, setLoadingPerf] = useState(false);
  const [loadingResults, setLoadingResults] = useState(false);

  const loadSectionData = async (sectionId) => {
    setLoadingPerf(true);
    setLoadingResults(true);
    try {
      const [perfRes, resRes] = await Promise.all([
        api.get(`/faculty/performance/${sectionId}`),
        api.get(`/faculty/results/${sectionId}`)
      ]);
      setPerformanceData(perfRes.data || []);
      setResultsList(resRes.data || []);
    } catch (err) {
      console.error("Failed to load section analytical details", err);
      setError("Failed to load performance metrics");
    } finally {
      setLoadingPerf(false);
      setLoadingResults(false);
    }
  };

  const handleSelectSection = (section) => {
    setSelectedSection(section);
    loadSectionData(section._id);
  };

  const getProgressBadge = (percent) => {
    if (percent >= 75) return <Badge bg="success">Good</Badge>;
    if (percent >= 60) return <Badge bg="warning">Average</Badge>;
    return <Badge bg="danger">Risk</Badge>;
  };

  useEffect(() => {
    const loadSections = async () => {
      try {
        const res = await api.get('/faculty/sections');
        setSections(res.data || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load assigned sections');
      } finally {
        setLoading(false);
      }
    };

    loadSections();
  }, []);

  const openProgress = (studentPerf) => {
    setSelectedPerf(studentPerf);
    setSelectedStudent({ user: { name: studentPerf.name } });
    setShowProgressModal(true);
  };

  const openMessage = (student) => {
    setSelectedStudent(student);
    setMessageText('');
    setShowMessageModal(true);
  };

  const sendMessage = async () => {
    try {
      await api.post(`/faculty/students/${selectedStudent._id}/message`, {
        sectionId: selectedSection._id,
        message: messageText
      });

      setSuccess(`Message sent to ${selectedStudent?.user?.name || 'student'} successfully.`);
      showMessageModal && setShowMessageModal(false);
      setMessageText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message');
    }
  };

  const sendCommunityMessage = async () => {
    try {
      await api.post(`/faculty/sections/${selectedSection._id}/community-message`, {
        message: communityMessage
      });

      setSuccess(`Community message sent to ${selectedSection?.sectionName} section.`);
      setShowCommunityModal(false);
      setCommunityMessage('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send community message');
    }
  };

  // 1. CALCULATE SECTION PERFORMANCE AND RANKINGS
  const sectionMetrics = useMemo(() => {
    if (performanceData.length === 0) return null;

    let totalAttendance = 0;
    let totalQuiz = 0;
    let totalAssign = 0;
    let totalResults = 0;
    let totalProgress = 0;

    // Map results list to students
    const studentDetailedList = performanceData.map(p => {
      const studentResults = resultsList.filter(r => r.student?._id === p.studentUserId || r.studentProfile?._id === p.studentProfileId);
      const avgResultPercent = studentResults.length > 0 
        ? Math.round(studentResults.reduce((sum, r) => sum + r.percentage, 0) / studentResults.length)
        : 0;

      // Weighted Academic Score: 35% Attendance, 20% Quiz, 20% Assignment, 25% Exams
      const finalScore = studentResults.length > 0
        ? Math.round(p.attendance * 0.35 + p.avgQuizMarks * 0.2 + p.avgAssignMarks * 0.2 + avgResultPercent * 0.25)
        : p.progress; // fallback to default weighted score

      totalAttendance += p.attendance;
      totalQuiz += p.avgQuizMarks;
      totalAssign += p.avgAssignMarks;
      totalResults += avgResultPercent;
      totalProgress += finalScore;

      return {
        ...p,
        avgResultPercent,
        finalScore
      };
    });

    const studentCount = performanceData.length;
    const avgSectionAttendance = Math.round(totalAttendance / studentCount);
    const avgSectionQuiz = Math.round(totalQuiz / studentCount);
    const avgSectionAssign = Math.round(totalAssign / studentCount);
    const avgSectionResult = Math.round(totalResults / studentCount);
    const avgSectionProgress = Math.round(totalProgress / studentCount);

    // Get Top 5 Students
    const topStudents = [...studentDetailedList]
      .sort((a, b) => b.finalScore - a.finalScore)
      .slice(0, 5);

    return {
      studentCount,
      avgSectionAttendance,
      avgSectionQuiz,
      avgSectionAssign,
      avgSectionResult,
      avgSectionProgress,
      topStudents,
      studentDetailedList
    };
  }, [performanceData, resultsList]);

  if (loading) {
    return <div className="text-center mt-5"><Spinner animation="border" /></div>;
  }

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold mb-1 text-dark">Section Analytics & Management</h2>
        <p className="text-muted mb-0">Evaluate progress KPIs, view rankings, message students, and review risk assessments.</p>
      </div>

      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

      {/* SECTION LIST SELECTOR */}
      {!selectedSection && (
        <Row className="g-4">
          {sections.length === 0 ? (
            <Col><Alert variant="info">No sections assigned to you.</Alert></Col>
          ) : (
            sections.map(section => (
              <Col md={6} key={section._id}>
                <Card className="shadow-sm border-0 h-100 rounded-4 overflow-hidden">
                  <Card.Body className="p-4 d-flex flex-column justify-content-between">
                    <div>
                      <h5 className="fw-bold text-primary mb-1">
                        {section.className} - {section.year}
                      </h5>
                      <p className="text-secondary small mb-3">Section Name: <strong>{section.sectionName}</strong></p>
                      
                      <div className="d-flex gap-2 mb-3">
                        <Badge bg="info" className="px-3 py-2 rounded-pill">
                          Students: {section.students?.length || 0}
                        </Badge>
                        <Badge bg="secondary" className="px-3 py-2 rounded-pill">Faculty Assigned</Badge>
                      </div>
                    </div>

                    <Button variant="primary" className="w-100 rounded-3 py-2 fw-semibold" onClick={() => handleSelectSection(section)}>
                      Manage Section
                    </Button>
                  </Card.Body>
                </Card>
              </Col>
            ))
          )}
        </Row>
      )}

      {/* SECTION DETAILS VIEW */}
      {selectedSection && (
        <>
          <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
            <Button variant="outline-secondary" className="rounded-pill px-4" onClick={() => setSelectedSection(null)}>
              ← Back to Sections list
            </Button>

            <div className="d-flex gap-2">
              <Button variant="outline-primary" className="rounded-pill px-3" onClick={() => setShowCommunityModal(true)}>
                Community Message
              </Button>
            </div>
          </div>

          <Card className="border-0 shadow-sm rounded-4 overflow-hidden mb-4">
            <Card.Header className="bg-dark text-white py-3 px-4 d-flex justify-content-between align-items-center flex-wrap gap-2">
              <h5 className="mb-0 fw-bold">
                {selectedSection.className} - {selectedSection.year} - Section {selectedSection.sectionName}
              </h5>
              <Badge bg="success" className="px-3 py-2 rounded-pill">Active Section</Badge>
            </Card.Header>
            <Card.Body className="p-4 bg-white">
              {loadingPerf || loadingResults ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="primary" />
                  <p className="text-muted mt-2">Compiling academic standing charts...</p>
                </div>
              ) : !sectionMetrics ? (
                <Alert variant="warning">No students enrolled to fetch analytics.</Alert>
              ) : (
                <Tabs defaultActiveKey="dashboard" id="faculty-section-tabs" className="mb-4">
                  {/* TAB 1: SECTION ANALYSIS DASHBOARD */}
                  <Tab eventKey="dashboard" title="📊 Section Analysis Dashboard">
                    {/* Overview Component Stats Cards */}
                    <Row className="g-3 mb-4">
                      {[
                        { title: "Total Students", val: sectionMetrics.studentCount, desc: "Active Enrollment", bg: "primary" },
                        { title: "Avg Attendance", val: `${sectionMetrics.avgSectionAttendance}%`, desc: "Section Average", bg: "success" },
                        { title: "Avg Quiz marks", val: `${sectionMetrics.avgSectionQuiz}%`, desc: "Clasroom quizzes", bg: "warning text-dark" },
                        { title: "Avg Assignments", val: `${sectionMetrics.avgSectionAssign}%`, desc: "Completion score", bg: "info" },
                        { title: "Avg Exam Results", val: `${sectionMetrics.avgSectionResult}%`, desc: "Test evaluations", bg: "danger" },
                        { title: "Overall Progress", val: `${sectionMetrics.avgSectionProgress}%`, desc: "Section standing", bg: "dark text-white" }
                      ].map((card, idx) => (
                        <Col xs={12} sm={6} md={4} lg={2} key={idx}>
                          <Card className={`border-0 bg-${card.bg} shadow-sm text-center p-3 h-100`}>
                            <h6 className="small opacity-75 text-uppercase mb-1">{card.title}</h6>
                            <h3 className="fw-bold mb-1">{card.val}</h3>
                            <small className="opacity-75" style={{ fontSize: '11px' }}>{card.desc}</small>
                          </Card>
                        </Col>
                      ))}
                    </Row>

                    {/* Graphs and Visualizations */}
                    <Row className="g-4 mb-4">
                      {/* Attendance Analysis Graph */}
                      <Col lg={6}>
                        <Card className="border-0 shadow-sm rounded-4 h-100 p-4">
                          <h6 className="fw-bold mb-3 text-secondary">Attendance Analysis Graph</h6>
                          <div style={{ height: '240px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={sectionMetrics.studentDetailedList}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                                <YAxis domain={[0, 100]} />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="attendance" name="Attendance Rate %" fill="#198754" radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>

                      {/* Quiz & Assignment Performance Graph */}
                      <Col lg={6}>
                        <Card className="border-0 shadow-sm rounded-4 h-100 p-4">
                          <h6 className="fw-bold mb-3 text-secondary">Quiz & Assignment Performance</h6>
                          <div style={{ height: '240px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={sectionMetrics.studentDetailedList}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                                <YAxis domain={[0, 100]} />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="avgQuizMarks" name="Quiz Avg %" fill="#ffc107" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="avgAssignMarks" name="Assignment Avg %" fill="#0dcaf0" radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>

                      {/* Result Analysis Graph */}
                      <Col lg={6}>
                        <Card className="border-0 shadow-sm rounded-4 h-100 p-4">
                          <h6 className="fw-bold mb-3 text-secondary">Result Analysis Graph</h6>
                          <div style={{ height: '240px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={sectionMetrics.studentDetailedList}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                                <YAxis domain={[0, 100]} />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="avgResultPercent" name="Exam Percentage %" fill="#dc3545" radius={[4, 4, 0, 0]} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>

                      {/* Overall Performance Trend */}
                      <Col lg={6}>
                        <Card className="border-0 shadow-sm rounded-4 h-100 p-4">
                          <h6 className="fw-bold mb-3 text-secondary">Overall Performance Trend</h6>
                          <div style={{ height: '240px' }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={sectionMetrics.studentDetailedList}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                                <YAxis domain={[0, 100]} />
                                <Tooltip />
                                <Legend />
                                <Area type="monotone" dataKey="finalScore" name="Comprehensive Score %" stroke="#212529" fill="#e9ecef" strokeWidth={3} />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                        </Card>
                      </Col>
                    </Row>

                    {/* Top 5 Students Ranking Section */}
                    <Card className="border-0 shadow-sm rounded-4 overflow-hidden mb-2">
                      <Card.Header className="bg-success text-white py-3">
                        <h6 className="mb-0 fw-bold">🏆 Top 5 Students Ranking</h6>
                      </Card.Header>
                      <Card.Body className="p-0">
                        <Table responsive hover className="mb-0 align-middle">
                          <thead className="table-light">
                            <tr>
                              <th className="px-4">Rank</th>
                              <th>Student Name</th>
                              <th>Roll Number</th>
                              <th>Comprehensive Academic Score</th>
                              <th className="text-end px-4">Performance Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sectionMetrics.topStudents.map((stud, idx) => (
                              <tr key={stud.studentUserId}>
                                <td className="px-4 fw-bold text-success">#{idx + 1}</td>
                                <td className="fw-bold">{stud.name}</td>
                                <td className="fw-semibold text-muted">{stud.rollNo}</td>
                                <td>
                                  <div className="d-flex align-items-center gap-3">
                                    <span className="fw-bold text-dark">{stud.finalScore}%</span>
                                    <ProgressBar now={stud.finalScore} variant={stud.finalScore >= 75 ? "success" : "warning"} style={{ width: '80px', height: '6px' }} />
                                  </div>
                                </td>
                                <td className="text-end px-4">
                                  <Badge bg="success" className="px-3 py-2 rounded-pill">Exemplary Standing</Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </Card.Body>
                    </Card>
                  </Tab>

                  {/* TAB 2: STUDENT ROSTER LIST */}
                  <Tab eventKey="roster" title="👥 Student Roster">
                    <Table responsive bordered hover className="align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Roll No</th>
                          <th>Name</th>
                          <th>Burnout Risk</th>
                          <th>Dropout Risk</th>
                          <th>Progress</th>
                          <th className="text-end px-4">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sectionMetrics.studentDetailedList.map(perf => {
                          const risk = perf.riskAnalysis || {};
                          const burnout = risk.burnout || { level: 'Low' };
                          const dropout = risk.dropout || { risk: 'Low' };

                          const getRiskBadgeColor = (lvl) => {
                            if (lvl === 'High') return 'danger';
                            if (lvl === 'Medium') return 'warning';
                            return 'success';
                          };

                          return (
                            <tr key={perf.studentUserId}>
                              <td>{perf.rollNo}</td>
                              <td className="fw-bold text-dark">{perf.name}</td>
                              <td><Badge bg={getRiskBadgeColor(burnout.level)}>{burnout.level}</Badge></td>
                              <td><Badge bg={getRiskBadgeColor(dropout.risk)}>{dropout.risk}</Badge></td>
                              <td className="fw-bold text-primary">{perf.finalScore}%</td>
                              <td className="text-end px-4">
                                <Dropdown as={ButtonGroup}>
                                  <Button variant="outline-primary" size="sm" onClick={() => openProgress(perf)}>Details</Button>
                                  <Dropdown.Toggle split variant="outline-primary" size="sm" />
                                  <Dropdown.Menu>
                                    <Dropdown.Item onClick={() => openMessage({ _id: perf.studentProfileId, user: { name: perf.name } })}>
                                      Message Student
                                    </Dropdown.Item>
                                  </Dropdown.Menu>
                                </Dropdown>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </Table>
                  </Tab>

                  {/* TAB 3: SECTION RISK MATRIX */}
                  <Tab eventKey="risk" title="⚠️ Section Risk Matrix">
                    <RiskMatrix sectionId={selectedSection._id} role="faculty" />
                  </Tab>
                </Tabs>
              )}
            </Card.Body>
          </Card>
        </>
      )}

      {/* PROGRESS MODAL */}
      <Modal show={showProgressModal} onHide={() => setShowProgressModal(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold">Student Performance Details: {selectedStudent?.user?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row className="mb-4 text-center">
            <Col><Card className="p-3 bg-light border-0"><h6>Attendance</h6><h4 className="fw-bold text-success">{selectedPerf?.attendance}%</h4></Card></Col>
            <Col><Card className="p-3 bg-light border-0"><h6>Avg Quizzes</h6><h4 className="fw-bold text-warning">{selectedPerf?.avgQuizMarks}%</h4></Card></Col>
            <Col><Card className="p-3 bg-light border-0"><h6>Avg Assignments</h6><h4 className="fw-bold text-info">{selectedPerf?.avgAssignMarks}%</h4></Card></Col>
          </Row>
          
          <h6 className="fw-bold text-dark">Weighted Cumulative Rating</h6>
          <div className="p-3 bg-light rounded-3 d-flex justify-content-between align-items-center mb-3">
            <span>Overall Calculated Score: <strong>{selectedPerf?.finalScore || selectedPerf?.progress}%</strong></span>
            {getProgressBadge(selectedPerf?.finalScore || selectedPerf?.progress || 0)}
          </div>
          <Alert variant="info" className="border-0 shadow-sm rounded-3 small mb-0">
            Ratings combine attendance weight (35%), average quiz percentage (20%), assignments (20%), and exam results (25%).
          </Alert>
        </Modal.Body>
      </Modal>

      {/* MESSAGE STUDENT MODAL */}
      <Modal show={showMessageModal} onHide={() => setShowMessageModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold">Send Direct Message</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="text-secondary mb-3">To: <strong>{selectedStudent?.user?.name}</strong></p>
          <Form.Group>
            <Form.Label className="small fw-semibold text-muted">Message Content</Form.Label>
            <Form.Control
              as="textarea"
              rows={4}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Type message text here..."
              required
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowMessageModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={sendMessage} disabled={!messageText.trim()}>
            Send Message
          </Button>
        </Modal.Footer>
      </Modal>

      {/* COMMUNITY BROADCAST MODAL */}
      <Modal show={showCommunityModal} onHide={() => setShowCommunityModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold">Broadcast Community Message</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="text-secondary mb-3">Broadcast will be sent to all students in <strong>{selectedSection?.className} - {selectedSection?.sectionName}</strong>.</p>
          <Form.Group>
            <Form.Label className="small fw-semibold text-muted">Message Body</Form.Label>
            <Form.Control
              as="textarea"
              rows={4}
              value={communityMessage}
              onChange={(e) => setCommunityMessage(e.target.value)}
              placeholder="Type message text here..."
              required
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCommunityModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={sendCommunityMessage} disabled={!communityMessage.trim()}>
            Broadcast to Section
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default FacultySections;