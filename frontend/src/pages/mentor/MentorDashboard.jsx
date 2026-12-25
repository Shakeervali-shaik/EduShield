import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Table, Badge, Alert, Spinner, ProgressBar } from 'react-bootstrap';
import { 
  FaGraduationCap, FaPercent, FaUsers, FaTasks, FaClipboardList, 
  FaChartLine, FaExclamationTriangle, FaHeartbeat, FaCrown, 
  FaRegLightbulb, FaLock, FaCalendarWeek 
} from 'react-icons/fa';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import api from '../../services/api';

const MentorDashboard = () => {
  // Master lists
  const [allSections, setAllSections] = useState([]);
  const [uniqueYears, setUniqueYears] = useState([]);
  
  // Selection states
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  
  // Dashboard metrics
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [healthLoading, setHealthLoading] = useState(false);
  const [error, setError] = useState('');

  // COLORS for Risk Pie Chart
  const RISK_COLORS = {
    Safe: '#10b981',      // Emerald Green
    Moderate: '#3b82f6',  // Bright Blue
    'At Risk': '#f59e0b', // Amber/Orange
    Critical: '#ef4444'   // Bright Red
  };

  useEffect(() => {
    fetchInitialSections();
  }, []);

  const fetchInitialSections = async () => {
    try {
      const res = await api.get('/mentor/sections');
      const sections = res.data;
      setAllSections(sections);

      if (sections.length > 0) {
        // Compile unique academic years
        const years = [...new Set(sections.map(s => s.year))].sort();
        setUniqueYears(years);

        // Auto-select first year & section
        const defaultYear = years[0];
        setSelectedYear(defaultYear);

        const yearSections = sections.filter(s => s.year === defaultYear);
        if (yearSections.length > 0) {
          const defaultSectionId = yearSections[0]._id;
          setSelectedSectionId(defaultSectionId);
          fetchSectionHealth(defaultSectionId);
        } else {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError('Failed to fetch sections. Ensure your server is running.');
      setLoading(false);
    }
  };

  const fetchSectionHealth = async (sectionId) => {
    if (!sectionId) return;
    setHealthLoading(true);
    try {
      const res = await api.get(`/mentor/sections/${sectionId}/academic-health`);
      setHealthData(res.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch section academic health score.');
    } finally {
      setHealthLoading(false);
      setLoading(false);
    }
  };

  const handleYearChange = (e) => {
    const year = e.target.value;
    setSelectedYear(year);
    
    // Filter sections for this year and auto-select the first one
    const yearSections = allSections.filter(s => s.year === year);
    if (yearSections.length > 0) {
      const firstSecId = yearSections[0]._id;
      setSelectedSectionId(firstSecId);
      fetchSectionHealth(firstSecId);
    } else {
      setSelectedSectionId('');
      setHealthData(null);
    }
  };

  const handleSectionChange = (e) => {
    const sectionId = e.target.value;
    setSelectedSectionId(sectionId);
    fetchSectionHealth(sectionId);
  };

  const getHealthBadgeColor = (status) => {
    switch (status) {
      case 'Excellent': return 'success';
      case 'Good': return 'primary';
      case 'Average': return 'info';
      case 'At Risk': return 'warning text-dark';
      case 'Critical': return 'danger';
      default: return 'secondary';
    }
  };

  // Filter sections matching currently selected year
  const filteredSections = allSections.filter(s => s.year === selectedYear);

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading Academic Intelligence Dashboard...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      {/* Sticky Top Bar containing selector inputs */}
      <div className="sticky-top bg-light pt-2 pb-3 mb-4 border-bottom shadow-sm rounded-3 px-3 z-index-dropdown" style={{ top: '56px', backdropFilter: 'blur(8px)', backgroundColor: 'rgba(248, 249, 250, 0.9)' }}>
        <Row className="align-items-center g-3">
          <Col md={6}>
            <div className="d-flex align-items-center">
              <FaGraduationCap className="text-primary fs-3 me-2" />
              <div>
                <h3 className="mb-0 fw-bold text-dark">Academic Intelligence Dashboard</h3>
                <small className="text-muted">Real-time health overview of your mentored sections</small>
              </div>
            </div>
          </Col>
          <Col md={3}>
            <Form.Group className="d-flex align-items-center">
              <Form.Label className="me-2 mb-0 fw-semibold text-muted small text-nowrap">Academic Session:</Form.Label>
              <Form.Select value={selectedYear} onChange={handleYearChange} className="rounded-3 shadow-none border-light-subtle">
                {uniqueYears.map(yr => (
                  <option key={yr} value={yr}>{yr}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={3}>
            <Form.Group className="d-flex align-items-center">
              <Form.Label className="me-2 mb-0 fw-semibold text-muted small text-nowrap">Selected Section:</Form.Label>
              <Form.Select value={selectedSectionId} onChange={handleSectionChange} className="rounded-3 shadow-none border-light-subtle">
                {filteredSections.map(sec => (
                  <option key={sec._id} value={sec._id}>{sec.className} - {sec.sectionName}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
        </Row>
      </div>

      {error && <Alert variant="danger" className="border-0 shadow-sm rounded-3 mb-4">{error}</Alert>}

      {healthLoading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 text-muted">Calculating academic health scores...</p>
        </div>
      ) : !healthData ? (
        <Alert variant="info" className="border-0 shadow-sm rounded-3">Please configure at least one section in the "Sections" menu to view details.</Alert>
      ) : (
        <>
          {/* Health Score Overview Block */}
          <Row className="g-4 mb-4">
            <Col lg={4}>
              <Card className="border-0 shadow-sm h-100 rounded-4 overflow-hidden position-relative" style={{ minHeight: '220px' }}>
                <div className="bg-primary py-1"></div>
                <Card.Body className="d-flex flex-column justify-content-center align-items-center text-center p-4">
                  <h6 className="text-muted fw-bold mb-2">Section Academic Health Score</h6>
                  <div className="d-flex align-items-baseline mb-2">
                    <span className="display-3 fw-extrabold text-primary">{healthData.healthScore}</span>
                    <span className="text-muted fw-semibold fs-5">/100</span>
                  </div>
                  <Badge bg={getHealthBadgeColor(healthData.healthStatus)} className="px-3 py-2 rounded-pill fs-6 fw-bold shadow-sm">
                    {healthData.healthStatus}
                  </Badge>
                  <div className="mt-3 small text-muted d-flex align-items-center justify-content-center">
                    <FaHeartbeat className="me-1 text-danger animate-pulse" /> Updated in real-time
                  </div>
                </Card.Body>
              </Card>
            </Col>

            {/* Overview Stats Cards Grid */}
            <Col lg={8}>
              <Row className="g-3 h-100">
                {[
                  { name: 'Total Enrolled', val: healthData.totalStudents, label: 'Students', icon: <FaUsers className="text-primary" />, color: 'bg-primary-subtle' },
                  { name: 'Avg Attendance', val: `${healthData.avgAttendance}%`, label: 'Target: 80%+', icon: <FaPercent className="text-success" />, color: 'bg-success-subtle' },
                  { name: 'Quiz Completion', val: `${healthData.quizCompletion}%`, label: 'Required: 75%+', icon: <FaClipboardList className="text-info" />, color: 'bg-info-subtle' },
                  { name: 'Avg Results Grade', val: `${healthData.avgResult}%`, label: 'Grade Average', icon: <FaChartLine className="text-purple" />, color: 'bg-purple-subtle' },
                  { name: 'Burnout Warnings', val: healthData.burnoutRiskCount, label: 'High Risk Students', icon: <FaExclamationTriangle className="text-danger" />, color: 'bg-danger-subtle' },
                  { name: 'Dropout Warnings', val: healthData.dropoutRiskCount, label: 'High Risk Students', icon: <FaExclamationTriangle className="text-danger" />, color: 'bg-danger-subtle' },
                  { name: 'Leave Requests', val: healthData.pendingLeavesCount, label: 'Pending Leaves', icon: <FaCalendarWeek className="text-secondary" />, color: 'bg-secondary-subtle' }
                ].map((card, idx) => (
                  <Col xs={6} md={3} key={idx} className="mb-2">
                    <Card className="border-0 shadow-sm h-100 rounded-3 overflow-hidden">
                      <Card.Body className="p-3 d-flex align-items-center">
                        <div className={`p-3 rounded-3 me-3 d-flex align-items-center justify-content-center ${card.color}`} style={{ width: '48px', height: '48px' }}>
                          {card.icon}
                        </div>
                        <div>
                          <h6 className="text-muted small mb-1 text-truncate" style={{ maxWidth: '100px' }}>{card.name}</h6>
                          <h4 className="fw-bold mb-0 text-dark">{card.val}</h4>
                          <small className="text-muted font-normal small">{card.label}</small>
                        </div>
                      </Card.Body>
                    </Card>
                  </Col>
                ))}
              </Row>
            </Col>
          </Row>

          {/* AI Insights Panel */}
          <Card className="border-0 shadow-sm rounded-4 mb-4 overflow-hidden border-start border-4 border-warning">
            <Card.Body className="p-4 bg-warning bg-opacity-10">
              <h5 className="fw-bold text-dark mb-3 d-flex align-items-center">
                <FaRegLightbulb className="text-warning me-2 fs-4" /> Academic AI Insights & Recommendations
              </h5>
              <Row className="g-3">
                {healthData.aiRecommendations.map((rec, idx) => (
                  <Col md={6} key={idx}>
                    <div className="d-flex align-items-start gap-2 bg-white p-3 rounded-3 shadow-sm h-100">
                      <div className="bg-warning-subtle text-warning rounded-circle p-1 d-flex align-items-center justify-content-center" style={{ width: '24px', height: '24px' }}>
                        💡
                      </div>
                      <span className="small text-secondary">{rec}</span>
                    </div>
                  </Col>
                ))}
              </Row>
            </Card.Body>
          </Card>

          {/* Graphical Analytics Section */}
          <Row className="g-4 mb-4">
            {/* Trends Line Chart */}
            <Col lg={7}>
              <Card className="border-0 shadow-sm rounded-4 h-100">
                <Card.Header className="bg-white border-0 pt-4 px-4">
                  <h5 className="fw-bold text-dark mb-0">Performance & Activity Trends</h5>
                  <small className="text-muted">Monthly progression indexes</small>
                </Card.Header>
                <Card.Body className="p-4" style={{ height: '320px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={healthData.trends}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                      <Tooltip />
                      <Legend iconType="circle" />
                      <Line type="monotone" dataKey="attendance" name="Attendance %" stroke="#10b981" strokeWidth={3} activeDot={{ r: 6 }} />
                      <Line type="monotone" dataKey="result" name="Results Avg %" stroke="#6366f1" strokeWidth={3} />
                      <Line type="monotone" dataKey="quiz" name="Quizzes %" stroke="#06b6d4" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </Card.Body>
              </Card>
            </Col>

            {/* Subject-Wise Performance Bar Chart */}
            <Col lg={5}>
              <Card className="border-0 shadow-sm rounded-4 h-100">
                <Card.Header className="bg-white border-0 pt-4 px-4">
                  <h5 className="fw-bold text-dark mb-0">Subject-wise Standings</h5>
                  <small className="text-muted">Marks and Attendance distribution by subject</small>
                </Card.Header>
                <Card.Body className="p-4" style={{ height: '320px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={healthData.subjectPerformance}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="subject" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
                      <Tooltip />
                      <Legend iconType="circle" />
                      <Bar dataKey="marks" name="Average Marks %" fill="#6366f1" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="attendance" name="Attendance %" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <Row className="g-4 mb-4">
            {/* Risk Distribution Pie Chart & Summary */}
            <Col lg={4}>
              <Card className="border-0 shadow-sm rounded-4 h-100">
                <Card.Header className="bg-white border-0 pt-4 px-4">
                  <h5 className="fw-bold text-dark mb-0">Risk Distribution Profile</h5>
                  <small className="text-muted">Proportion of safe vs critical students</small>
                </Card.Header>
                <Card.Body className="p-4 d-flex flex-column justify-content-between">
                  <div style={{ height: '180px', position: 'relative' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={healthData.riskDistribution}
                          innerRadius={50}
                          outerRadius={75}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {healthData.riskDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.name] || '#94a3b8'} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="position-absolute d-flex flex-column align-items-center justify-content-center" style={{ top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none' }}>
                      <span className="fs-6 text-muted mb-0">Total</span>
                      <span className="fs-3 fw-bold text-dark">{healthData.totalStudents}</span>
                    </div>
                  </div>

                  <div className="d-flex flex-wrap gap-2 justify-content-center mt-3">
                    {Object.entries(healthData.studentRiskSummary).map(([key, val]) => {
                      const label = key === 'critical' ? 'Critical' : key === 'atRisk' ? 'At Risk' : key === 'moderate' ? 'Moderate' : 'Safe';
                      return (
                        <div key={key} className="text-center px-2 py-1 border rounded bg-light" style={{ minWidth: '70px' }}>
                          <div className="small text-muted text-capitalize">{label}</div>
                          <div className="fw-bold" style={{ color: RISK_COLORS[label] }}>{val.count} ({val.percentage}%)</div>
                        </div>
                      );
                    })}
                  </div>
                </Card.Body>
              </Card>
            </Col>

            {/* Top Performers (Leaderboard) */}
            <Col lg={4}>
              <Card className="border-0 shadow-sm rounded-4 h-100">
                <Card.Header className="bg-white border-0 pt-4 px-4">
                  <h5 className="fw-bold text-dark mb-0 d-flex align-items-center">
                    <FaCrown className="text-warning me-2 animate-bounce" /> Academic Leaderboard
                  </h5>
                  <small className="text-muted">Top 5 performers based on overall index</small>
                </Card.Header>
                <Card.Body className="p-0">
                  <div className="table-responsive">
                    <Table hover className="mb-0 align-middle table-borderless">
                      <tbody>
                        {healthData.topPerformers.length === 0 ? (
                          <tr>
                            <td className="text-center py-5 text-muted small">No top performers tracked yet.</td>
                          </tr>
                        ) : (
                          healthData.topPerformers.map((item, idx) => (
                            <tr key={idx} className="border-bottom border-light">
                              <td className="ps-4 py-3" style={{ width: '48px' }}>
                                <Badge bg={idx === 0 ? 'warning' : idx === 1 ? 'secondary' : idx === 2 ? 'bronze' : 'light'} text={idx > 2 ? 'dark' : ''} className="rounded-circle p-2 fs-6" style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  {idx + 1}
                                </Badge>
                              </td>
                              <td>
                                <div className="fw-bold text-dark">{item.name}</div>
                                <small className="text-muted">Roll: {item.rollNo}</small>
                              </td>
                              <td className="text-end pe-4">
                                <div className="fw-bold text-primary">{item.progressScore}%</div>
                                <small className="text-muted small">Att: {item.attendance}%</small>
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

            {/* Attention Required Warnings */}
            <Col lg={4}>
              <Card className="border-0 shadow-sm rounded-4 h-100">
                <Card.Header className="bg-white border-0 pt-4 px-4">
                  <h5 className="fw-bold text-dark mb-0">Action Items / Focus Students</h5>
                  <small className="text-muted">Students requiring immediate support</small>
                </Card.Header>
                <Card.Body className="p-0" style={{ maxHeight: '310px', overflowY: 'auto' }}>
                  {healthData.requiringAttention.length === 0 ? (
                    <div className="text-center py-5 text-success small">
                      🎉 All student profiles satisfy benchmarks!
                    </div>
                  ) : (
                    <div className="list-group list-group-flush">
                      {healthData.requiringAttention.map((student, idx) => (
                        <div key={idx} className="list-group-item p-3 border-0 border-bottom border-light">
                          <div className="d-flex justify-content-between align-items-start mb-1">
                            <span className="fw-bold text-dark">{student.name}</span>
                            <Badge bg="danger" className="rounded-pill small">Critical Risk</Badge>
                          </div>
                          <div className="text-muted small mb-2">Roll: {student.rollNo} | Attendance: {student.attendance}%</div>
                          <div className="d-flex flex-wrap gap-1">
                            {student.reasons.map((r, rIdx) => (
                              <Badge key={rIdx} bg="warning" text="dark" className="small fw-normal">
                                {r}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Section Student Summary List Table */}
          <Card className="border-0 shadow-sm rounded-4 overflow-hidden mb-4">
            <Card.Header className="bg-white border-0 py-3 px-4 d-flex justify-content-between align-items-center border-bottom border-light">
              <h5 className="mb-0 fw-bold text-dark">Section Roster & Risk Summary</h5>
              <Badge bg="light" text="dark" className="border px-3 py-2 rounded-pill">
                {healthData.studentsList.length} Active Records
              </Badge>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="mb-0 align-middle">
                  <thead className="bg-light-subtle">
                    <tr className="border-bottom border-light">
                      <th className="px-4 py-3">Student Name</th>
                      <th className="py-3">Roll Number</th>
                      <th className="py-3">Attendance %</th>
                      <th className="py-3">Overall Progress</th>
                      <th className="py-3">Burnout Index</th>
                      <th className="py-3">Dropout Index</th>
                      <th className="py-3 text-end px-4">Academic Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {healthData.studentsList.map(s => (
                      <tr key={s._id}>
                        <td className="px-4 py-3 fw-bold text-dark">{s.name}</td>
                        <td>{s.rollNo}</td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <span className="fw-semibold">{s.attendance}%</span>
                            <ProgressBar now={s.attendance} variant={s.attendance < 75 ? 'danger' : 'success'} style={{ width: '60px', height: '4px' }} />
                          </div>
                        </td>
                        <td>
                          <div className="d-flex align-items-center gap-2">
                            <span className="fw-semibold">{s.progress}%</span>
                            <ProgressBar now={s.progress} variant={s.progress < 50 ? 'danger' : s.progress < 75 ? 'warning' : 'success'} style={{ width: '60px', height: '4px' }} />
                          </div>
                        </td>
                        <td>
                          <Badge bg={s.burnoutRisk === 'High' ? 'danger' : s.burnoutRisk === 'Medium' ? 'warning' : 'success'} text={s.burnoutRisk === 'Medium' ? 'dark' : ''}>
                            {s.burnoutRisk}
                          </Badge>
                        </td>
                        <td>
                          <Badge bg={s.dropoutRisk === 'High' ? 'danger' : s.dropoutRisk === 'Medium' ? 'warning' : 'success'} text={s.dropoutRisk === 'Medium' ? 'dark' : ''}>
                            {s.dropoutRisk}
                          </Badge>
                        </td>
                        <td className="text-end px-4">
                          <Badge bg={getHealthBadgeColor(s.status)}>
                            {s.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </>
      )}

      {/* Styled inline styling */}
      <style dangerouslySetInnerHTML={{ __html: `
        .text-purple { color: #8b5cf6; }
        .bg-purple-subtle { background-color: #f3e8ff; }
        .bg-bronze { background-color: #cd7f32; color: #fff; }
        .z-index-dropdown { z-index: 1020 !important; }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}} />
    </Container>
  );
};

export default MentorDashboard;
