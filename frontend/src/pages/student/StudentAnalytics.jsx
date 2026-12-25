import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Alert, Spinner, Badge, ProgressBar, Table } from 'react-bootstrap';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import api from '../../services/api';
import { FaGraduationCap, FaAward, FaCalendarCheck, FaChartLine, FaExclamationTriangle, FaLightbulb } from 'react-icons/fa';

const StudentAnalytics = () => {
  const [data, setData] = useState(null);
  const [attendanceAnalytics, setAttendanceAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const [analyticsRes, attRes] = await Promise.all([
        api.get('/student/analytics'),
        api.get('/attendance/analytics')
      ]);
      setData(analyticsRes.data);
      setAttendanceAnalytics(attRes.data || []);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch student analytics');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" size="lg" />
        <p className="mt-3 text-muted fw-semibold">Loading your personalized performance charts...</p>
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
    myAttendanceChart,
    myQuizPerformance,
    myAssignmentMarks,
    myResultsTrend,
    riskInfo
  } = data;

  const getRiskColor = (level) => {
    if (level === 'High' || level === 'Critical') return 'danger';
    if (level === 'Medium' || level === 'At Risk') return 'warning';
    if (level === 'Moderate') return 'info';
    return 'success';
  };

  return (
    <Container className="py-5">
      <div className="mb-5">
        <h2 className="fw-bold text-dark mb-1">
          <FaGraduationCap className="text-primary me-2" /> My Academic Performance
        </h2>
        <p className="text-muted mb-0">Track your attendance, progress, assessments scores, and exam trends with custom analytics.</p>
      </div>

      <Row className="g-4 mb-4">
        {/* Left Side: Summary Card */}
        <Col lg={4}>
          <Card className="border-0 shadow-sm rounded-4 h-100 overflow-hidden">
            <div className={`bg-${getRiskColor(riskInfo.riskCategory)} py-2`}></div>
            <Card.Body className="p-4 text-center">
              <div className="text-muted small fw-bold text-uppercase mb-2">Academic Standing</div>
              <h3 className="fw-bold text-dark mb-3">{riskInfo.riskCategory}</h3>
              
              <Badge bg={getRiskColor(riskInfo.riskCategory)} className="px-3 py-2 rounded-pill mb-4 fs-6">
                Progress: {riskInfo.progress}%
              </Badge>

              <div className="text-start mt-4">
                <div className="mb-3">
                  <div className="d-flex justify-content-between mb-1 small fw-bold">
                    <span>Attendance Rate</span>
                    <span>{riskInfo.attendance}%</span>
                  </div>
                  <ProgressBar variant={riskInfo.attendance < 75 ? 'danger' : 'success'} now={riskInfo.attendance} style={{ height: '8px' }} />
                </div>
                
                <div className="mb-3">
                  <div className="d-flex justify-content-between mb-1 small fw-bold">
                    <span>Burnout Risk</span>
                    <span>{riskInfo.burnoutRisk}</span>
                  </div>
                  <ProgressBar variant={getRiskColor(riskInfo.burnoutRisk)} now={riskInfo.burnoutRisk === 'High' ? 90 : (riskInfo.burnoutRisk === 'Medium' ? 50 : 20)} style={{ height: '8px' }} />
                </div>

                <div className="mb-3">
                  <div className="d-flex justify-content-between mb-1 small fw-bold">
                    <span>Dropout Probability</span>
                    <span>{riskInfo.dropoutRisk}</span>
                  </div>
                  <ProgressBar variant={getRiskColor(riskInfo.dropoutRisk)} now={riskInfo.dropoutRisk === 'High' ? 90 : (riskInfo.dropoutRisk === 'Medium' ? 50 : 20)} style={{ height: '8px' }} />
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Right Side: Subject Attendance Radar Chart */}
        <Col lg={8}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-white border-0 pt-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaCalendarCheck className="text-success me-2" /> Subject-wise Attendance Rate
              </h5>
            </Card.Header>
            <Card.Body className="p-4 d-flex justify-content-center align-items-center" style={{ minHeight: '300px' }}>
              {myAttendanceChart.length === 0 ? (
                <div className="text-muted">No attendance details found.</div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={myAttendanceChart}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="subject" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="rate" name="Attendance Rate %" fill="#198754" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Row 2: Quiz Marks & Assignment Performance */}
      {/* Subject-Wise Attendance Analytics Table */}
      <Card className="border-0 shadow-sm rounded-4 mb-4">
        <Card.Header className="bg-white border-0 pt-4 px-4">
          <h5 className="mb-0 fw-bold d-flex align-items-center text-success">
            <FaCalendarCheck className="me-2" /> Subject-wise Attendance Breakdown
          </h5>
        </Card.Header>
        <Card.Body className="px-4 pb-4">
          {attendanceAnalytics.length === 0 ? (
            <div className="text-muted text-center py-3">No breakdown records found.</div>
          ) : (
            <Table responsive hover bordered className="align-middle mb-0">
              <thead className="table-light">
                <tr>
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
                    <td className="fw-semibold">{item.subject}</td>
                    <td>{item.total}</td>
                    <td className="text-success">{item.attended}</td>
                    <td className="text-danger">{item.missed}</td>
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

      <Row className="mb-4 g-4">
        {/* Quiz Performance */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-white border-0 pt-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaAward className="text-warning me-2" /> Quiz Performance
              </h5>
            </Card.Header>
            <Card.Body className="p-4" style={{ height: '300px' }}>
              {myQuizPerformance.length === 0 ? (
                <div className="text-center py-5 text-muted">No quizzes completed yet.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={myQuizPerformance}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="title" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="score" name="Your Score" fill="#ffc107" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="maxMarks" name="Max Marks" fill="#e9ecef" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Assignment Performance */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-white border-0 pt-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaAward className="text-primary me-2" /> Assignment Scores
              </h5>
            </Card.Header>
            <Card.Body className="p-4" style={{ height: '300px' }}>
              {myAssignmentMarks.length === 0 ? (
                <div className="text-center py-5 text-muted">No assignments completed yet.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={myAssignmentMarks}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="title" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="score" name="Your Score" fill="#0d6efd" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="maxMarks" name="Max Marks" fill="#e9ecef" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Row 3: Results Trend & AI Intervention suggestions */}
      <Row className="g-4">
        {/* Results Trend Line Chart */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-white border-0 pt-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaChartLine className="text-info me-2" /> Exams Performance Trend
              </h5>
            </Card.Header>
            <Card.Body className="p-4" style={{ height: '300px' }}>
              {myResultsTrend.length === 0 ? (
                <div className="text-center py-5 text-muted">No exam results recorded.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={myResultsTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="subjectExam" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="percentage" name="Result %" stroke="#0dccefd" strokeWidth={3} activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* AI Recommendations */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100 overflow-hidden">
            <Card.Header className="bg-white border-0 py-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center text-primary">
                <FaLightbulb className="text-warning me-2" /> Academic Action Plan
              </h5>
            </Card.Header>
            <Card.Body className="p-4">
              {riskInfo.recommendations.map((rec, idx) => (
                <div key={idx} className="d-flex mb-3 align-items-start">
                  <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-3 mt-1" style={{ minWidth: '24px', height: '24px', fontSize: '12px' }}>
                    {idx + 1}
                  </div>
                  <div className="fw-medium text-dark">{rec}</div>
                </div>
              ))}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
      `}} />
    </Container>
  );
};

export default StudentAnalytics;
