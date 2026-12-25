import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Badge, Spinner, Alert } from 'react-bootstrap';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '../../services/api';
import { FaGraduationCap, FaTrophy, FaFrownOpen, FaFire, FaUserClock, FaChartPie, FaPercentage } from 'react-icons/fa';

const COLORS = ['#dc3545', '#ffc107', '#198754']; // High, Medium, Low colors

const MentorAnalytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const res = await api.get('/mentor/analytics');
      setData(res.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch mentor analytics');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" size="lg" />
        <p className="mt-3 text-muted fw-semibold">Loading your section analytics charts...</p>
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
    sectionAttendanceAvg,
    sectionProgressAvg,
    burnoutDistribution,
    dropoutDistribution,
    lowPerformers,
    topPerformers
  } = data;

  // Merge attendance and progress for section summary
  const sectionSummaryData = sectionAttendanceAvg.map(item => {
    const progItem = sectionProgressAvg.find(p => p.sectionName === item.sectionName);
    return {
      name: item.sectionName,
      Attendance: item.attendance,
      Progress: progItem ? progItem.progress : 0
    };
  });

  return (
    <Container className="py-5">
      <div className="mb-5">
        <h2 className="fw-bold text-dark mb-1">
          <FaGraduationCap className="text-primary me-2" /> Mentor Section Analytics
        </h2>
        <p className="text-muted mb-0">Review visual metrics, performance trends, and risk distributions for your sections.</p>
      </div>

      {/* Row 1: Section Performance (Bar Chart) */}
      <Row className="mb-4">
        <Col md={12}>
          <Card className="border-0 shadow-sm rounded-4 overflow-hidden mb-4">
            <Card.Header className="bg-white border-0 pt-4 px-4 d-flex justify-content-between align-items-center">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaPercentage className="text-primary me-2" /> Section Performance Overview
              </h5>
            </Card.Header>
            <Card.Body className="p-4" style={{ height: '350px' }}>
              {sectionSummaryData.length === 0 ? (
                <div className="text-center py-5 text-muted">No section performance data available.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sectionSummaryData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Attendance" fill="#0d6efd" name="Avg Attendance %" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Progress" fill="#198754" name="Avg Progress %" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Row 2: Risk Distributions (Pie Charts) */}
      <Row className="mb-5 g-4">
        <Col md={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-white border-0 pt-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaFire className="text-danger me-2" /> Burnout Risk Distribution
              </h5>
            </Card.Header>
            <Card.Body className="d-flex flex-column justify-content-center align-items-center" style={{ height: '300px' }}>
              {burnoutDistribution.reduce((acc, curr) => acc + curr.value, 0) === 0 ? (
                <div className="text-muted">No students registered in your sections.</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height="80%">
                    <PieChart>
                      <Pie
                        data={burnoutDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {burnoutDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="d-flex justify-content-center gap-4 mt-2">
                    {burnoutDistribution.map((entry, index) => (
                      <span key={entry.name} className="small fw-semibold">
                        <span className="badge me-1" style={{ backgroundColor: COLORS[index % COLORS.length] }}>&nbsp;</span>
                        {entry.name}: {entry.value}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-white border-0 pt-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaUserClock className="text-warning me-2" /> Dropout Risk Distribution
              </h5>
            </Card.Header>
            <Card.Body className="d-flex flex-column justify-content-center align-items-center" style={{ height: '300px' }}>
              {dropoutDistribution.reduce((acc, curr) => acc + curr.value, 0) === 0 ? (
                <div className="text-muted">No students registered in your sections.</div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height="80%">
                    <PieChart>
                      <Pie
                        data={dropoutDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {dropoutDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="d-flex justify-content-center gap-4 mt-2">
                    {dropoutDistribution.map((entry, index) => (
                      <span key={entry.name} className="small fw-semibold">
                        <span className="badge me-1" style={{ backgroundColor: COLORS[index % COLORS.length] }}>&nbsp;</span>
                        {entry.name}: {entry.value}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Row 3: Top and Low Performers List */}
      <Row className="g-4">
        {/* Top Performers */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100 overflow-hidden">
            <Card.Header className="bg-white border-0 py-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center text-success">
                <FaTrophy className="me-2" /> Top Performers (Progress ≥ 85%)
              </h5>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="mb-0 align-middle">
                  <thead className="bg-light">
                    <tr>
                      <th className="px-4 border-0">Student</th>
                      <th className="border-0">Section</th>
                      <th className="text-end px-4 border-0">Progress</th>
                    </tr>
                  </thead>
                  <tbody className="border-0">
                    {topPerformers.length === 0 ? (
                      <tr>
                        <td colSpan="3" className="text-center py-5 text-muted">No top performers found yet.</td>
                      </tr>
                    ) : (
                      topPerformers.map((student, idx) => (
                        <tr key={idx}>
                          <td className="px-4">
                            <div className="fw-semibold text-dark">{student.name}</div>
                            <small className="text-muted">Roll: {student.rollNo}</small>
                          </td>
                          <td>
                            <Badge bg="light" text="dark" className="border">{student.sectionName}</Badge>
                          </td>
                          <td className="text-end px-4 fw-bold text-success">{student.progress}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Low Performers */}
        <Col lg={6}>
          <Card className="border-0 shadow-sm rounded-4 h-100 overflow-hidden">
            <Card.Header className="bg-white border-0 py-4 px-4">
              <h5 className="mb-0 fw-bold d-flex align-items-center text-danger">
                <FaFrownOpen className="me-2" /> Critical & At Risk Cases
              </h5>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="mb-0 align-middle">
                  <thead className="bg-light">
                    <tr>
                      <th className="px-4 border-0">Student</th>
                      <th className="border-0">Section</th>
                      <th className="border-0">Status</th>
                      <th className="text-end px-4 border-0">Progress</th>
                    </tr>
                  </thead>
                  <tbody className="border-0">
                    {lowPerformers.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="text-center py-5 text-muted">No low performers or risky cases found!</td>
                      </tr>
                    ) : (
                      lowPerformers.map((student, idx) => (
                        <tr key={idx}>
                          <td className="px-4">
                            <div className="fw-semibold text-dark">{student.name}</div>
                            <small className="text-muted">Roll: {student.rollNo}</small>
                          </td>
                          <td>
                            <Badge bg="light" text="dark" className="border">{student.sectionName}</Badge>
                          </td>
                          <td>
                            <Badge bg={student.riskCategory === 'Critical' ? 'danger' : 'warning'} text={student.riskCategory === 'Critical' ? 'white' : 'dark'}>
                              {student.riskCategory}
                            </Badge>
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
      `}} />
    </Container>
  );
};

export default MentorAnalytics;
