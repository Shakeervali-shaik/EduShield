import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Badge, Alert, Spinner, Form } from 'react-bootstrap';
import api from '../../services/api';
import { FaRobot, FaUserSlash, FaExclamationTriangle, FaChartLine, FaUsers, FaSearch } from 'react-icons/fa';

const MentorAIDashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const res = await api.get('/mentor/ai-dashboard');
            setData(res.data);
            setLoading(false);
        } catch (err) {
            setError('Failed to load AI Insights');
            setLoading(false);
        }
    };

    const getRiskBadge = (level) => {
        switch (level) {
            case 'High': return <Badge bg="danger" className="fw-normal px-2 py-1">High</Badge>;
            case 'Medium': return <Badge bg="warning" text="dark" className="fw-normal px-2 py-1">Medium</Badge>;
            case 'Low': return <Badge bg="success" className="fw-normal px-2 py-1">Low</Badge>;
            default: return <Badge bg="secondary" className="fw-normal px-2 py-1">Unknown</Badge>;
        }
    };

    if (loading) return (
        <Container className="p-5 text-center">
            <Spinner animation="border" variant="primary" size="lg" />
            <p className="mt-3 text-muted fw-semibold">AI is analyzing student performance and behavioral data...</p>
        </Container>
    );

    if (error) return <Container className="p-5"><Alert variant="danger" className="rounded-4 shadow-sm border-0">{error}</Alert></Container>;

    const filteredRiskyStudents = data?.riskyStudents.filter(s => 
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        s.rollNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.section.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <Container className="py-5">
            <div className="d-flex justify-content-between align-items-center mb-5">
                <div>
                    <h2 className="fw-bold text-dark mb-1">
                        <FaRobot className="me-2 text-primary" /> AI Insights Dashboard
                    </h2>
                    <p className="text-muted mb-0">Predictive risk analytics and automated intervention suggestions.</p>
                </div>
                <Badge bg="primary-subtle" text="primary" className="px-3 py-2 rounded-pill fw-semibold">Rule-Based Analysis</Badge>
            </div>

            {/* Overview Stats */}
            <Row className="mb-5 g-4">
                <Col md={3}>
                    <Card className="shadow-sm border-0 rounded-4 h-100 overflow-hidden">
                        <div className="bg-primary py-1"></div>
                        <Card.Body className="d-flex align-items-center p-4">
                            <div className="bg-primary-subtle text-primary rounded-4 p-3 me-3">
                                <FaUsers size={24} />
                            </div>
                            <div>
                                <div className="text-muted small fw-semibold">Total Students</div>
                                <h3 className="fw-bold mb-0">{data.overview.totalStudents}</h3>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="shadow-sm border-0 rounded-4 h-100 overflow-hidden">
                        <div className="bg-danger py-1"></div>
                        <Card.Body className="d-flex align-items-center p-4">
                            <div className="bg-danger-subtle text-danger rounded-4 p-3 me-3">
                                <FaExclamationTriangle size={24} />
                            </div>
                            <div>
                                <div className="text-muted small fw-semibold">High Dropout Risk</div>
                                <h3 className="fw-bold mb-0 text-danger">{data.overview.highDropout}</h3>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="shadow-sm border-0 rounded-4 h-100 overflow-hidden">
                        <div className="bg-warning py-1"></div>
                        <Card.Body className="d-flex align-items-center p-4">
                            <div className="bg-warning-subtle text-warning rounded-4 p-3 me-3">
                                <FaUserSlash size={24} />
                            </div>
                            <div>
                                <div className="text-muted small fw-semibold">Low Attendance</div>
                                <h3 className="fw-bold mb-0">{data.overview.lowAttendance}</h3>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="shadow-sm border-0 rounded-4 h-100 overflow-hidden">
                        <div className="bg-info py-1"></div>
                        <Card.Body className="d-flex align-items-center p-4">
                            <div className="bg-info-subtle text-info rounded-4 p-3 me-3">
                                <FaChartLine size={24} />
                            </div>
                            <div>
                                <div className="text-muted small fw-semibold">High Burnout Risk</div>
                                <h3 className="fw-bold mb-0">{data.overview.highBurnout}</h3>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <Row className="mb-5">
                <Col md={12}>
                    <Card className="shadow-sm border-0 rounded-4 overflow-hidden">
                        <Card.Header className="bg-white border-0 py-4 px-4">
                            <h5 className="mb-0 fw-bold d-flex align-items-center">
                                <span className="bg-dark text-white p-1 rounded me-2 small">01</span>
                                Section-wise Academic Health
                            </h5>
                        </Card.Header>
                        <Card.Body className="p-0">
                            <div className="table-responsive">
                                <Table hover className="mb-0 align-middle">
                                    <thead className="bg-light">
                                        <tr>
                                            <th className="px-4 py-3 border-0">Section Name</th>
                                            <th className="py-3 border-0">Total Students</th>
                                            <th className="py-3 border-0">High Risk Count</th>
                                            <th className="py-3 border-0">Avg Attendance</th>
                                            <th className="text-end px-4 py-3 border-0">Avg Progress</th>
                                        </tr>
                                    </thead>
                                    <tbody className="border-0">
                                        {data.sectionSummary.map(s => (
                                            <tr key={s.sectionId}>
                                                <td className="px-4 fw-semibold">{s.sectionName}</td>
                                                <td><Badge bg="secondary-subtle" text="dark" className="fw-normal">{s.totalStudents} Students</Badge></td>
                                                <td><Badge bg={s.highRiskStudents > 0 ? "danger" : "success-subtle"} text={s.highRiskStudents > 0 ? "white" : "success"}>{s.highRiskStudents}</Badge></td>
                                                <td>{s.averageAttendance}%</td>
                                                <td className="text-end px-4 fw-bold text-primary">{s.averageProgress}%</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </Table>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <Row>
                <Col md={12}>
                    <Card className="shadow-sm border-0 rounded-4 overflow-hidden">
                        <Card.Header className="bg-white border-0 py-4 px-4 d-flex justify-content-between align-items-center flex-wrap gap-3">
                            <h5 className="mb-0 fw-bold d-flex align-items-center">
                                <span className="bg-dark text-white p-1 rounded me-2 small">02</span>
                                Student Risk Matrix & Recommendations
                            </h5>
                            <div className="position-relative shadow-sm rounded-pill" style={{ minWidth: '280px' }}>
                                <FaSearch className="position-absolute top-50 translate-middle-y ms-3 text-muted" />
                                <Form.Control 
                                    type="text" 
                                    placeholder="Search by name, roll, or section..." 
                                    className="ps-5 rounded-pill shadow-none border-1"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </Card.Header>
                        <Card.Body className="p-0">
                            <div className="table-responsive">
                                <Table hover className="mb-0 align-middle">
                                    <thead className="bg-light">
                                        <tr>
                                            <th className="px-4 py-3 border-0">Student Profile</th>
                                            <th className="py-3 border-0">Section</th>
                                            <th className="py-3 border-0">Risk Levels</th>
                                            <th className="py-3 border-0">Real-time Metrics</th>
                                            <th className="px-4 py-3 border-0">AI Action Plan</th>
                                        </tr>
                                    </thead>
                                    <tbody className="border-0">
                                        {filteredRiskyStudents.length === 0 ? (
                                            <tr><td colSpan="5" className="text-center py-5 text-muted">No high-risk students found matching your criteria.</td></tr>
                                        ) : (
                                            filteredRiskyStudents.map(s => (
                                                <tr key={s.studentId}>
                                                    <td className="px-4">
                                                        <div className="fw-bold text-dark">{s.name}</div>
                                                        <div className="small text-muted">Roll: {s.rollNo}</div>
                                                        <div className="mt-1 d-flex flex-wrap gap-1">
                                                            {s.reasons.map((r, i) => (
                                                                <Badge key={i} bg="danger-subtle" text="danger" className="fw-normal small" style={{ fontSize: '10px' }}>{r}</Badge>
                                                            ))}
                                                        </div>
                                                    </td>
                                                    <td><Badge bg="light" text="dark" className="fw-normal border">{s.section}</Badge></td>
                                                    <td>
                                                        <div className="d-flex flex-column gap-1">
                                                            <div className="small d-flex justify-content-between">Burnout: {getRiskBadge(s.burnoutRisk)}</div>
                                                            <div className="small d-flex justify-content-between">Dropout: {getRiskBadge(s.dropoutRisk)}</div>
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex flex-column gap-1">
                                                            <div className="small text-muted d-flex justify-content-between">Attendance: <span className={s.attendance < 75 ? "text-danger fw-bold" : ""}>{s.attendance}%</span></div>
                                                            <div className="small text-muted d-flex justify-content-between">Progress: <span className={s.progress < 60 ? "text-danger fw-bold" : ""}>{s.progress}%</span></div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="bg-light-subtle p-2 rounded-3 border-start border-primary border-4 shadow-sm">
                                                            {s.suggestions.map((suggestion, idx) => (
                                                                <div key={idx} className="small text-dark mb-1 d-flex">
                                                                    <span className="text-primary me-2">•</span> {suggestion}
                                                                </div>
                                                            ))}
                                                        </div>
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

            <style dangerouslySetInnerHTML={{ __html: `
                .bg-primary-subtle { background-color: #e7f1ff; }
                .bg-danger-subtle { background-color: #f8d7da; }
                .bg-warning-subtle { background-color: #fff3cd; }
                .bg-info-subtle { background-color: #cff4fc; }
                .bg-success-subtle { background-color: #d1e7dd; }
                .rounded-4 { border-radius: 1rem !important; }
            `}} />
        </Container>
    );
};

export default MentorAIDashboard;
