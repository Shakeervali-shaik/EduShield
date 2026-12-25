import { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Badge, Spinner, ListGroup, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import api from '../../services/api';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const StudentDashboard = () => {
    const [data, setData] = useState(null);
    const [risk, setRisk] = useState(null);
    const [timetable, setTimetable] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                const [dashRes, riskRes, timetableRes] = await Promise.all([
                    api.get('/student/dashboard'),
                    api.get('/risk/me'),
                    api.get('/student/timetable').catch(() => ({ data: [] }))
                ]);
                setData(dashRes.data);
                setRisk(riskRes.data);
                setTimetable(timetableRes.data || []);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const chartData = [
        { name: 'Attendance', value: data?.attendancePercent || 0, color: '#0088FE' },
        { name: 'Performance', value: 80, color: '#00C49F' }, // Placeholder for overall performance
        { name: 'Risk', value: risk?.burnout?.score || 0, color: '#FF8042' }
    ];

    const renderFacultyDisplay = (t) => {
        const list = [];
        if (t.faculty && t.faculty.length > 0) {
            t.faculty.forEach((f) => {
                const name = f.user?.name || f.name;
                if (name) list.push(name);
            });
        }
        if (t.customFaculty) {
            list.push(t.customFaculty);
        }
        return list.join(", ") || "N/A";
    };
    if (loading) return <div className="text-center mt-5"><Spinner animation="border" /></div>;

    return (
        <Container className="py-4">
            <h2 className="fw-bold mb-4">Student Dashboard</h2>

            <Row className="mb-4 g-3">
                <Col md>
                    <Card className="text-center p-3 border-0 shadow-sm bg-primary text-white h-100">
                        <h6 className="small">My Section</h6>
                        <h5 className="fw-bold mb-0">{data?.section?.className} - {data?.section?.sectionName}</h5>
                    </Card>
                </Col>
                <Col md>
                    <Card className="text-center p-3 border-0 shadow-sm bg-success text-white h-100">
                        <h6 className="small">Attendance</h6>
                        <h5 className="fw-bold mb-0">{data?.attendancePercent}%</h5>
                    </Card>
                </Col>
                <Col md>
                    <Card className="text-center p-3 border-0 shadow-sm bg-info text-white h-100">
                        <h6 className="small">Burnout Risk</h6>
                        <h5 className="fw-bold mb-0">
                            <Badge bg={risk?.burnout?.level === 'High' ? 'danger' : risk?.burnout?.level === 'Medium' ? 'warning' : 'success'}>
                                {risk?.burnout?.level || 'Low'}
                            </Badge>
                        </h5>
                    </Card>
                </Col>
                <Col md>
                    <Card className="text-center p-3 border-0 shadow-sm bg-warning text-white h-100">
                        <h6 className="small">Assignments</h6>
                        <h5 className="fw-bold mb-0">{data?.pendingAssignments} Pending</h5>
                    </Card>
                </Col>
                <Col md>
                    <Card className="text-center p-3 border-0 shadow-sm bg-danger text-white h-100">
                        <h6 className="small">Dropout Risk</h6>
                        <h5 className="fw-bold mb-0">
                            <Badge bg={risk?.dropout?.risk === 'High' ? 'danger' : risk?.dropout?.risk === 'Medium' ? 'warning' : 'success'}>
                                {risk?.dropout?.risk || 'Low'}
                            </Badge>
                        </h5>
                    </Card>
                </Col>
            </Row>

            <Row>
                <Col lg={8}>
                    <Card className="shadow-sm border-0 mb-4">
                        <Card.Header className="bg-white fw-bold">Performance Analytics</Card.Header>
                        <Card.Body>
                            <Row>
                                <Col md={6}>
                                    <div style={{ height: '250px' }}>
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={chartData}
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={60}
                                                    outerRadius={80}
                                                    paddingAngle={5}
                                                    dataKey="value"
                                                >
                                                    {chartData.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                                    ))}
                                                </Pie>
                                                <Tooltip />
                                                <Legend />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <h6 className="fw-bold mb-3">AI Insights & Suggestions</h6>
                                    {risk?.burnout?.reasons.map((reason, i) => (
                                        <div key={i} className="d-flex align-items-start mb-2">
                                            <Badge bg={risk?.burnout?.level === 'High' ? 'danger' : 'warning'} className="me-2 mt-1">!</Badge>
                                            <small>{reason}</small>
                                        </div>
                                    ))}
                                    {risk?.dropout?.probability > 40 && (
                                        <div className="mt-3 p-2 bg-light rounded">
                                            <small className="text-danger fw-bold">⚠️ Dropout Warning: {risk.dropout.probability}% probability. {risk.dropout.action}</small>
                                        </div>
                                    )}

                                    <div className="mt-4">
                                        <h6 className="fw-bold small text-primary mb-2">Next Steps for Improvement:</h6>
                                        <ul className="ps-3 mb-0 small text-muted">
                                            {risk?.burnout?.score > 50 && <li>Focus on attending next 5 lectures to stabilize attendance.</li>}
                                            {data?.pendingAssignments > 0 && <li>Submit pending assignments before the weekend.</li>}
                                            {risk?.burnout?.level === 'High' && <li>Schedule a meeting with your mentor this week.</li>}
                                            {risk?.burnout?.score <= 30 && <li>Maintain your current performance to stay in the Safe zone.</li>}
                                        </ul>
                                    </div>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    {/* Class Timetable Card */}
                    <Card className="shadow-sm border-0 mb-4">
                        <Card.Header className="bg-white fw-bold">Class Timetable</Card.Header>
                        <Card.Body>
                            {timetable.length === 0 ? (
                                <p className="text-muted small">No timetable scheduled for your class section.</p>
                            ) : (
                                <div className="table-responsive">
                                    <Table hover className="mb-0 align-middle">
                                        <thead className="table-light text-secondary text-uppercase small">
                                            <tr>
                                                <th>Day</th>
                                                <th>Subject</th>
                                                <th>Faculty</th>
                                                <th>Time Window</th>
                                                <th>Hours</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {timetable.map((t) => (
                                                <tr key={t._id}>
                                                    <td className="fw-bold">{t.day}</td>
                                                    <td className="fw-semibold text-primary">{t.subject}</td>
                                                    <td>{renderFacultyDisplay(t)}</td>
                                                    <td className="small text-muted">{t.startTime} - {t.endTime}</td>
                                                    <td>
                                                        <Badge bg={t.hours === 3 ? "danger" : t.hours === 2 ? "warning text-dark" : "success"}>
                                                            {t.hours} {t.hours === 1 ? "Hour" : "Hours"}
                                                        </Badge>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </div>
                            )}
                        </Card.Body>
                    </Card>

                    <Card className="shadow-sm border-0 mb-4">
                        <Card.Header className="bg-white fw-bold">Latest Messages</Card.Header>
                        <Card.Body>
                            {data?.latestMessages?.length === 0 ? <p className="text-muted">No recent messages.</p> : (
                                <ListGroup variant="flush">
                                    {data?.latestMessages.map(msg => (
                                        <ListGroup.Item key={msg._id} className="px-0">
                                            <div className="d-flex justify-content-between">
                                                <h6 className="mb-1">{msg.subjectName || 'General'}</h6>
                                                <small className="text-muted">{new Date(msg.createdAt).toLocaleDateString()}</small>
                                            </div>
                                            <p className="mb-0 small text-muted">{msg.message.substring(0, 100)}...</p>
                                        </ListGroup.Item>
                                    ))}
                                </ListGroup>
                            )}
                            <Link to="/student/messages" className="btn btn-link btn-sm mt-2 px-0">View All Messages</Link>
                        </Card.Body>
                    </Card>
                </Col>
                <Col lg={4}>
                    <Card className="shadow-sm border-0 mb-4">
                        <Card.Header className="bg-white fw-bold">Leave Status</Card.Header>
                        <Card.Body>
                            {data?.latestLeave ? (
                                <div>
                                    <p className="mb-1">Last Request: {new Date(data.latestLeave.fromDate).toLocaleDateString()}</p>
                                    <Badge bg={data.latestLeave.status === 'approved' ? 'success' : data.latestLeave.status === 'rejected' ? 'danger' : 'warning'}>
                                        {data.latestLeave.status.toUpperCase()}
                                    </Badge>
                                </div>
                            ) : <p className="text-muted">No leave history.</p>}
                            <Link to="/student/leaves" className="btn btn-outline-primary btn-sm w-100 mt-3">Apply Leave</Link>
                        </Card.Body>
                    </Card>

                    <Card className="shadow-sm border-0 bg-dark text-white p-3">
                        <Card.Body className="text-center">
                            <h5 className="fw-bold mb-3">AI Subject Buddy</h5>
                            <p className="small mb-3">Have an academic doubt? Ask our AI assistant.</p>
                            <Link to="/student/ai-buddy" className="btn btn-light btn-sm w-100">Ask a Question</Link>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};


export default StudentDashboard;
