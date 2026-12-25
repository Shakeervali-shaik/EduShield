import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Row, Col, Badge, Spinner, Alert, ListGroup } from 'react-bootstrap';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { FaGraduationCap, FaAward, FaChartLine, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';
import api from '../../services/api';

const StudentResults = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Aggregates
  const [overallAverage, setOverallAverage] = useState(0);
  const [strongSubjects, setStrongSubjects] = useState([]);
  const [weakSubjects, setWeakSubjects] = useState([]);
  const [subjectAverages, setSubjectAverages] = useState([]);

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const res = await api.get('/performance/student/results');
      const data = res.data || [];
      setResults(data);

      // Group by subject and calculate averages
      const subjMap = {};
      data.forEach(r => {
        if (!subjMap[r.subject]) subjMap[r.subject] = [];
        subjMap[r.subject].push(r.percentage);
      });

      const strong = [];
      const weak = [];
      const averagesList = [];
      let totalPct = 0;

      Object.keys(subjMap).forEach(subj => {
        const percentages = subjMap[subj];
        const avg = percentages.reduce((s, v) => s + v, 0) / percentages.length;
        averagesList.push({ subject: subj, average: Math.round(avg) });
        totalPct += avg;

        if (avg >= 75) strong.push(subj);
        else if (avg < 60) weak.push(subj);
      });

      setSubjectAverages(averagesList);
      setStrongSubjects(strong);
      setWeakSubjects(weak);
      setOverallAverage(averagesList.length > 0 ? Math.round(totalPct / averagesList.length) : 0);
    } catch (err) {
      setError('Failed to fetch academic results');
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#0d6efd', '#198754', '#ffc107', '#dc3545', '#6f42c1', '#fd7e14'];

  if (loading) return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <Container className="py-5">
      <div className="mb-4 text-start">
        <h2 className="fw-bold text-dark mb-1">Academic Results</h2>
        <p className="text-muted mb-0">Track your exam performances, quizzes, mid-terms, and laboratory marks automatically entered by your course instructors.</p>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {/* Overview Cards */}
      <Row className="g-4 mb-4 text-start">
        <Col md={4}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
            <Card.Body className="p-0">
              <h6 className="text-muted small fw-bold text-uppercase mb-2">Overall Average</h6>
              <h1 className="fw-bold text-primary mb-2">{overallAverage}%</h1>
              <Badge bg={overallAverage >= 75 ? 'success' : overallAverage >= 60 ? 'warning' : 'danger'} className="py-2 px-3 rounded-pill">
                {overallAverage >= 75 ? 'Outstanding Standing' : overallAverage >= 60 ? 'Satisfactory Standing' : 'Needs Tutoring'}
              </Badge>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
            <Card.Body className="p-0">
              <h6 className="text-muted small fw-bold text-uppercase mb-2">Strong Subjects</h6>
              <div className="d-flex flex-wrap gap-2 mt-2">
                {strongSubjects.length === 0 ? (
                  <span className="text-muted small">No subjects above 75% average.</span>
                ) : (
                  strongSubjects.map((s, idx) => (
                    <Badge key={idx} bg="success-subtle" className="text-success py-2 px-3 rounded-pill border border-success-subtle">
                      <FaCheckCircle className="me-1" /> {s}
                    </Badge>
                  ))
                )}
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={4}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
            <Card.Body className="p-0">
              <h6 className="text-muted small fw-bold text-uppercase mb-2">Weak Subjects</h6>
              <div className="d-flex flex-wrap gap-2 mt-2">
                {weakSubjects.length === 0 ? (
                  <span className="text-success small fw-semibold">None! Performing well in all classes.</span>
                ) : (
                  weakSubjects.map((s, idx) => (
                    <Badge key={idx} bg="danger-subtle" className="text-danger py-2 px-3 rounded-pill border border-danger-subtle">
                      <FaExclamationTriangle className="me-1" /> {s}
                    </Badge>
                  ))
                )}
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Bar Chart & Averages Table */}
      <Row className="g-4 mb-4 text-start">
        <Col lg={8}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2">
              <FaChartLine className="text-primary" /> Performance Graph
            </h5>
            {subjectAverages.length === 0 ? (
              <p className="text-muted text-center py-5">No charts data available.</p>
            ) : (
              <div style={{ height: '320px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectAverages}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="subject" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={(value) => [`${value}%`, 'Subject Average']} />
                    <Bar dataKey="average" radius={[4, 4, 0, 0]}>
                      {subjectAverages.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </Col>

        {/* Detailed Scores */}
        <Col lg={4}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <FaAward className="text-success" /> Course Averages
            </h5>
            <ListGroup variant="flush">
              {subjectAverages.map((s, idx) => (
                <ListGroup.Item key={idx} className="px-0 py-3 d-flex justify-content-between align-items-center">
                  <span className="fw-semibold text-dark">{s.subject}</span>
                  <Badge bg={s.average >= 75 ? 'success' : s.average >= 60 ? 'primary' : 'danger'} className="py-2 px-3 rounded-pill">
                    {s.average}%
                  </Badge>
                </ListGroup.Item>
              ))}
              {subjectAverages.length === 0 && (
                <p className="text-muted py-5 text-center small">No course records logged.</p>
              )}
            </ListGroup>
          </Card>
        </Col>
      </Row>

      {/* Roster logs */}
      <Card className="border-0 shadow-sm rounded-4 bg-white p-4 text-start">
        <h5 className="fw-bold mb-3">All Evaluation Records</h5>
        <Table responsive hover className="mb-0">
          <thead className="table-light">
            <tr>
              <th>Subject</th>
              <th>Evaluation Type</th>
              <th>Score / Max</th>
              <th>Percentage</th>
              <th>Remarks</th>
              <th>Date Published</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={i} className="align-middle">
                <td><span className="fw-bold text-dark">{r.subject}</span></td>
                <td><Badge bg="info" className="py-1 px-2">{r.examType}</Badge></td>
                <td>{r.marksObtained} / {r.totalMarks}</td>
                <td>
                  <Badge bg={r.percentage >= 75 ? 'success' : r.percentage >= 60 ? 'primary' : 'danger'}>
                    {r.percentage?.toFixed(1)}%
                  </Badge>
                </td>
                <td className="text-muted small">{r.remarks || 'No remarks provided.'}</td>
                <td>{new Date(r.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
            {results.length === 0 && (
              <tr><td colSpan="6" className="text-center py-4 text-muted">No academic evaluation logs published yet.</td></tr>
            )}
          </tbody>
        </Table>
      </Card>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
      `}} />
    </Container>
  );
};

export default StudentResults;
