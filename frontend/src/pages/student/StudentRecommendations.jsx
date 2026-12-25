import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Badge, Spinner, Alert, ProgressBar } from 'react-bootstrap';
import api from '../../services/api';
import { FaGraduationCap, FaExclamationTriangle, FaCheckCircle, FaLightbulb } from 'react-icons/fa';

const StudentRecommendations = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchRecommendations();
    }, []);

    const fetchRecommendations = async () => {
        try {
            const res = await api.get('/student/risk-recommendations');
            setData(res.data);
            setLoading(false);
        } catch (err) {
            setError('Failed to fetch recommendations');
            setLoading(false);
        }
    };

    if (loading) return <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>;
    if (error) return <Alert variant="danger" className="m-3">{error}</Alert>;

    const { metrics, risks, recommendations } = data;

    const getRiskColor = (level) => {
        if (level === 'High' || level === 'Critical') return 'danger';
        if (level === 'Medium' || level === 'At Risk') return 'warning';
        if (level === 'Moderate') return 'info';
        return 'success';
    };

    return (
        <Container className="py-4">
            <h2 className="mb-4 fw-bold text-primary d-flex align-items-center">
                <FaGraduationCap className="me-2" /> AI Academic Intervention Plan
            </h2>

            <Row className="g-4">
                {/* Academic Standing */}
                <Col lg={4}>
                    <Card className="border-0 shadow-sm rounded-4 h-100">
                        <Card.Body className="p-4 text-center">
                            <div className={`mb-4 rounded-circle d-inline-flex align-items-center justify-content-center bg-${getRiskColor(risks.category)} text-white`} style={{width: '80px', height: '80px'}}>
                                {risks.category === 'Safe' ? <FaCheckCircle size={40} /> : <FaExclamationTriangle size={40} />}
                            </div>
                            <h4 className="fw-bold mb-1">Academic Status</h4>
                            <Badge bg={getRiskColor(risks.category)} className="px-3 py-2 rounded-pill mb-4">
                                {risks.category.toUpperCase()}
                            </Badge>

                            <div className="text-start mt-4">
                                <div className="mb-3">
                                    <div className="d-flex justify-content-between mb-1 small fw-bold">
                                        <span>Attendance</span>
                                        <span>{metrics.attendance}%</span>
                                    </div>
                                    <ProgressBar variant={metrics.attendance < 75 ? 'danger' : 'success'} now={metrics.attendance} style={{height: '8px'}} />
                                </div>
                                <div className="mb-3">
                                    <div className="d-flex justify-content-between mb-1 small fw-bold">
                                        <span>Exam Performance</span>
                                        <span>{metrics.results}%</span>
                                    </div>
                                    <ProgressBar variant={metrics.results < 50 ? 'danger' : 'primary'} now={metrics.results} style={{height: '8px'}} />
                                </div>
                                <div className="mb-0">
                                    <div className="d-flex justify-content-between mb-1 small fw-bold">
                                        <span>Overall Progress</span>
                                        <span>{metrics.finalProgress}%</span>
                                    </div>
                                    <ProgressBar variant={getRiskColor(risks.category)} now={metrics.finalProgress} style={{height: '8px'}} />
                                </div>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>

                {/* Risk Breakdown & Recommendations */}
                <Col lg={8}>
                    <Row className="g-4 mb-4">
                        <Col md={6}>
                            <Card className="border-0 shadow-sm rounded-4">
                                <Card.Body className="p-3 d-flex align-items-center">
                                    <div className={`p-3 rounded-4 bg-light text-${getRiskColor(risks.burnout)} me-3`}>
                                        <FaExclamationTriangle size={24} />
                                    </div>
                                    <div>
                                        <h6 className="text-muted small mb-0">Burnout Risk</h6>
                                        <h5 className="fw-bold mb-0">{risks.burnout}</h5>
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col md={6}>
                            <Card className="border-0 shadow-sm rounded-4">
                                <Card.Body className="p-3 d-flex align-items-center">
                                    <div className={`p-3 rounded-4 bg-light text-${getRiskColor(risks.dropout)} me-3`}>
                                        <FaExclamationTriangle size={24} />
                                    </div>
                                    <div>
                                        <h6 className="text-muted small mb-0">Dropout Risk</h6>
                                        <h5 className="fw-bold mb-0">{risks.dropout}</h5>
                                    </div>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>

                    <Card className="border-0 shadow-sm rounded-4 h-100 overflow-hidden">
                        <Card.Header className="bg-white border-0 p-4 pb-0">
                            <h5 className="fw-bold d-flex align-items-center">
                                <FaLightbulb className="text-warning me-2" /> Personalized Recommendations
                            </h5>
                        </Card.Header>
                        <Card.Body className="p-4">
                            {recommendations.length === 0 ? (
                                <div className="text-center py-4">
                                    <div className="text-success mb-2"><FaCheckCircle size={48} /></div>
                                    <h5 className="fw-bold">You're doing great!</h5>
                                    <p className="text-muted">Maintain your current performance and attendance levels to stay on track.</p>
                                </div>
                            ) : (
                                <div className="list-group list-group-flush">
                                    {recommendations.map((rec, index) => (
                                        <div key={index} className="list-group-item px-0 py-3 border-0 d-flex align-items-start">
                                            <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-3 mt-1" style={{minWidth: '24px', height: '24px', fontSize: '12px'}}>
                                                {index + 1}
                                            </div>
                                            <div className="fw-medium text-dark">{rec}</div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="mt-4 p-3 bg-light rounded-4 small text-muted border-start border-4 border-primary">
                                <strong>Note:</strong> These recommendations are generated based on your attendance, assignment submissions, quiz results, and exam performance.
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default StudentRecommendations;
