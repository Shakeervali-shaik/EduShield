import React, { useState, useEffect } from 'react';
import { Table, Badge, Card, Row, Col, Spinner, Alert } from 'react-bootstrap';
import api from '../../services/api';

const RiskMatrix = ({ sectionId, role }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (sectionId) {
            fetchRiskMatrix();
        }
    }, [sectionId]);

    const fetchRiskMatrix = async () => {
        try {
            setLoading(true);
            const endpoint = role === 'mentor' 
                ? `/mentor/sections/${sectionId}/risk-matrix`
                : `/faculty/sections/${sectionId}/risk-matrix`;
            const res = await api.get(endpoint);
            setData(res.data);
            setLoading(false);
        } catch (err) {
            setError('Failed to fetch risk matrix');
            setLoading(false);
        }
    };

    if (loading) return <div className="text-center p-5"><Spinner animation="border" variant="primary" /></div>;
    if (error) return <Alert variant="danger" className="m-3">{error}</Alert>;
    if (!data) return <Alert variant="info" className="m-3">No risk data available for this section.</Alert>;

    const getCategoryBadge = (category) => {
        switch (category) {
            case 'Critical': return <Badge bg="danger" className="px-2 py-1">Critical</Badge>;
            case 'At Risk': return <Badge bg="danger" className="px-2 py-1" style={{backgroundColor: '#ff4d4d'}}>At Risk</Badge>;
            case 'Moderate': return <Badge bg="warning" text="dark" className="px-2 py-1">Moderate</Badge>;
            case 'Safe': return <Badge bg="success" className="px-2 py-1">Safe</Badge>;
            default: return <Badge bg="secondary" className="px-2 py-1">{category}</Badge>;
        }
    };

    const getRiskLevelBadge = (level) => {
        switch (level) {
            case 'High': return <Badge bg="danger" className="px-2 py-1">High</Badge>;
            case 'Medium': return <Badge bg="warning" text="dark" className="px-2 py-1">Medium</Badge>;
            case 'Low': return <Badge bg="success" className="px-2 py-1">Low</Badge>;
            default: return <Badge bg="secondary" className="px-2 py-1">{level}</Badge>;
        }
    };

    return (
        <div className="p-3">
            <h4 className="mb-4 fw-bold text-dark">Section Risk Matrix & Recommendations</h4>

            {/* Summary Cards */}
            <Row className="mb-5 g-3">
                <Col md={3}>
                    <Card className="border-0 shadow-sm bg-danger text-white rounded-4 overflow-hidden">
                        <Card.Body className="text-center py-4">
                            <h6 className="small text-uppercase opacity-75 fw-bold mb-2">Critical</h6>
                            <h2 className="mb-0 fw-bold">{data.summary.critical}</h2>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="border-0 shadow-sm rounded-4 overflow-hidden text-white" style={{backgroundColor: '#ff4d4d'}}>
                        <Card.Body className="text-center py-4">
                            <h6 className="small text-uppercase opacity-75 fw-bold mb-2">At Risk</h6>
                            <h2 className="mb-0 fw-bold">{data.summary.atRisk}</h2>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="border-0 shadow-sm bg-warning text-dark rounded-4 overflow-hidden">
                        <Card.Body className="text-center py-4">
                            <h6 className="small text-uppercase opacity-75 fw-bold mb-2">Moderate</h6>
                            <h2 className="mb-0 fw-bold">{data.summary.moderate}</h2>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="border-0 shadow-sm bg-success text-white rounded-4 overflow-hidden">
                        <Card.Body className="text-center py-4">
                            <h6 className="small text-uppercase opacity-75 fw-bold mb-2">Safe</h6>
                            <h2 className="mb-0 fw-bold">{data.summary.safe}</h2>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Matrix Table */}
            <Card className="border-0 shadow-sm rounded-4 overflow-hidden mb-4">
                <Card.Body className="p-0">
                    <div className="table-responsive">
                        <Table hover className="mb-0 align-middle">
                            <thead className="bg-light">
                                <tr>
                                    <th className="px-4 py-3 border-0">Student</th>
                                    <th className="py-3 border-0">Roll No</th>
                                    <th className="py-3 border-0 text-center">Att %</th>
                                    <th className="py-3 border-0 text-center">Asgn %</th>
                                    <th className="py-3 border-0 text-center">Quiz %</th>
                                    <th className="py-3 border-0 text-center">Res %</th>
                                    <th className="py-3 border-0 text-center">Prog %</th>
                                    <th className="py-3 border-0 text-center">Burnout</th>
                                    <th className="py-3 border-0 text-center">Dropout</th>
                                    <th className="py-3 border-0 text-center">Category</th>
                                    <th className="px-4 py-3 border-0">Recommendations</th>
                                </tr>
                            </thead>
                            <tbody className="border-0">
                                {data.students.length === 0 ? (
                                    <tr><td colSpan="11" className="text-center py-5 text-muted">No students found in this section.</td></tr>
                                ) : (
                                    data.students.map(s => (
                                        <tr key={s.studentId}>
                                            <td className="px-4 fw-bold text-dark">{s.name}</td>
                                            <td><small className="text-muted">{s.rollNo}</small></td>
                                            <td className="text-center"><Badge bg={s.attendance < 75 ? 'danger' : 'light'} text={s.attendance < 75 ? 'white' : 'dark'}>{s.attendance}%</Badge></td>
                                            <td className="text-center">{s.assignments}%</td>
                                            <td className="text-center">{s.quizzes}%</td>
                                            <td className="text-center">{s.results}%</td>
                                            <td className="text-center fw-bold text-primary">{s.finalProgress}%</td>
                                            <td className="text-center">{getRiskLevelBadge(s.burnoutRisk)}</td>
                                            <td className="text-center">{getRiskLevelBadge(s.dropoutRisk)}</td>
                                            <td className="text-center">{getCategoryBadge(s.riskCategory)}</td>
                                            <td className="px-4 py-3">
                                                {s.recommendations.length > 0 ? (
                                                    <div className="small text-muted" style={{maxWidth: '250px'}}>
                                                        {s.recommendations.map((rec, i) => (
                                                            <div key={i} className="mb-1 d-flex">
                                                                <span className="me-2 text-primary">•</span>
                                                                <span>{rec}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <span className="small text-success fw-semibold d-flex align-items-center">
                                                        <span className="me-2">✓</span> All clear
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </Table>
                    </div>
                </Card.Body>
            </Card>
        </div>
    );
};

export default RiskMatrix;
