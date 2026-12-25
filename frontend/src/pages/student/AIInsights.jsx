import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Badge, Spinner, Alert, ListGroup } from 'react-bootstrap';
import api from '../../services/api';
import { FaRobot, FaBrain, FaLightbulb, FaExclamationTriangle, FaCheckCircle, FaChartBar } from 'react-icons/fa';

const AIInsights = () => {
    const [insights, setInsights] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchInsights();
    }, []);

    const fetchInsights = async () => {
        try {
            const res = await api.get('/student/ai-insights');
            setInsights(res.data);
            setLoading(false);
        } catch (err) {
            setError('Failed to load AI Insights');
            setLoading(false);
        }
    };

    const getRiskColor = (risk) => {
        switch (risk) {
            case 'High': return 'danger';
            case 'Medium': return 'warning';
            case 'Low': return 'success';
            default: return 'secondary';
        }
    };

    if (loading) return (
        <Container className="p-5 text-center">
            <Spinner animation="grow" variant="primary" />
            <p className="mt-3 text-muted fw-semibold">AI is analyzing your academic footprint...</p>
        </Container>
    );

    if (error) return (
        <Container className="p-5">
            <Alert variant="danger" className="rounded-4 shadow-sm border-0">
                {error}
            </Alert>
        </Container>
    );

    return (
        <Container className="py-5">
            <div className="d-flex align-items-center mb-5">
                <div className="bg-primary-subtle text-primary p-3 rounded-4 me-3 shadow-sm">
                    <FaBrain size={32} />
                </div>
                <div>
                    <h2 className="fw-bold text-dark mb-1">Personalized AI Insights</h2>
                    <p className="text-muted mb-0">Real-time analysis of your academic performance and well-being.</p>
                </div>
            </div>

            <Row className="g-4 mb-5">
                <Col lg={6}>
                    <Card className="shadow-sm border-0 rounded-4 h-100 overflow-hidden">
                        <Card.Header className="bg-white border-0 py-4 px-4">
                            <h5 className="mb-0 fw-bold d-flex align-items-center">
                                <FaChartBar className="me-2 text-primary" /> Risk Matrix
                            </h5>
                        </Card.Header>
                        <Card.Body className="px-4 pb-4">
                            <ListGroup variant="flush">
                                <ListGroup.Item className="d-flex justify-content-between align-items-center px-0 py-3 border-light bg-transparent">
                                    <div className="d-flex align-items-center">
                                        <div className="bg-light p-2 rounded-3 me-3"><FaExclamationTriangle className="text-muted" /></div>
                                        <div>
                                            <div className="fw-semibold">Attendance Risk</div>
                                            <small className="text-muted">Consistency in classes</small>
                                        </div>
                                    </div>
                                    <Badge bg={getRiskColor(insights.attendanceRisk)} className="px-3 py-2 rounded-pill fw-normal">
                                        {insights.attendanceRisk}
                                    </Badge>
                                </ListGroup.Item>
                                <ListGroup.Item className="d-flex justify-content-between align-items-center px-0 py-3 border-light bg-transparent">
                                    <div className="d-flex align-items-center">
                                        <div className="bg-light p-2 rounded-3 me-3"><FaExclamationTriangle className="text-muted" /></div>
                                        <div>
                                            <div className="fw-semibold">Performance Risk</div>
                                            <small className="text-muted">Based on latest grades</small>
                                        </div>
                                    </div>
                                    <Badge bg={getRiskColor(insights.performanceRisk)} className="px-3 py-2 rounded-pill fw-normal">
                                        {insights.performanceRisk}
                                    </Badge>
                                </ListGroup.Item>
                                <ListGroup.Item className="d-flex justify-content-between align-items-center px-0 py-3 border-light bg-transparent">
                                    <div className="d-flex align-items-center">
                                        <div className="bg-light p-2 rounded-3 me-3"><FaExclamationTriangle className="text-muted" /></div>
                                        <div>
                                            <div className="fw-semibold">Burnout Risk</div>
                                            <small className="text-muted">Academic stress level</small>
                                        </div>
                                    </div>
                                    <Badge bg={getRiskColor(insights.burnoutRisk)} className="px-3 py-2 rounded-pill fw-normal">
                                        {insights.burnoutRisk}
                                    </Badge>
                                </ListGroup.Item>
                                <ListGroup.Item className="d-flex justify-content-between align-items-center px-0 py-3 border-0 bg-transparent">
                                    <div className="d-flex align-items-center">
                                        <div className="bg-light p-2 rounded-3 me-3"><FaExclamationTriangle className="text-muted" /></div>
                                        <div>
                                            <div className="fw-semibold">Dropout Risk</div>
                                            <small className="text-muted">Long-term academic viability</small>
                                        </div>
                                    </div>
                                    <Badge bg={getRiskColor(insights.dropoutRisk)} className="px-3 py-2 rounded-pill fw-normal">
                                        {insights.dropoutRisk}
                                    </Badge>
                                </ListGroup.Item>
                            </ListGroup>
                        </Card.Body>
                    </Card>
                </Col>

                <Col lg={6}>
                    <Card className="shadow-sm border-0 rounded-4 h-100 overflow-hidden bg-primary text-white border-top border-5 border-info">
                        <Card.Header className="bg-transparent border-0 py-4 px-4">
                            <h5 className="mb-0 fw-bold d-flex align-items-center text-white">
                                <FaLightbulb className="me-2 text-info" /> AI Smart Recommendations
                            </h5>
                        </Card.Header>
                        <Card.Body className="px-4 pb-4 d-flex flex-column justify-content-center h-100">
                            {insights.suggestions.map((suggestion, idx) => (
                                <div key={idx} className="d-flex align-items-start mb-4 bg-white bg-opacity-10 p-3 rounded-4 shadow-sm border border-white border-opacity-10">
                                    <FaCheckCircle className="mt-1 me-3 text-info flex-shrink-0" size={20} />
                                    <p className="mb-0 fs-5 lh-sm">{suggestion}</p>
                                </div>
                            ))}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            <Card className="shadow-sm border-0 rounded-4 bg-white p-4 border-start border-primary border-5">
                <div className="d-flex align-items-center flex-wrap flex-md-nowrap gap-4">
                    <div className="bg-primary-subtle text-primary p-3 rounded-circle shadow-sm">
                        <FaRobot size={32} />
                    </div>
                    <div>
                        <h5 className="fw-bold mb-1">How AI Analysis Works</h5>
                        <p className="text-muted mb-0">
                            Our proprietary AI engine continuously scans your attendance logs, quiz performance, and assignment frequency. By correlating these data points, it generates a predictive academic profile to help you and your mentor identify challenges before they impact your semester results.
                        </p>
                    </div>
                </div>
            </Card>

            <style dangerouslySetInnerHTML={{ __html: `
                .bg-primary-subtle { background-color: #e7f1ff; }
                .rounded-4 { border-radius: 1.25rem !important; }
                .list-group-item:hover { background-color: rgba(0,0,0,0.01) !important; }
            `}} />
        </Container>
    );
};

export default AIInsights;
