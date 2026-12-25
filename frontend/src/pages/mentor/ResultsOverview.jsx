import { useState, useEffect } from 'react';
import { Container, Card, Table, Form, Button, Alert, Row, Col, Badge } from 'react-bootstrap';
import api from '../../services/api';

const ResultsOverview = () => {
    const [sections, setSections] = useState([]);
    const [selectedSection, setSelectedSection] = useState(localStorage.getItem('edushield_active_section') || '');
    const [exams, setExams] = useState([]);
    const [results, setResults] = useState([]);
    const [stats, setStats] = useState({ avg: 0, top: [], low: [] });
    const [error, setError] = useState('');
    const [showExamForm, setShowExamForm] = useState(false);
    const [examForm, setExamForm] = useState({ subject: '', examType: 'Mid', date: '', startTime: '', endTime: '', roomNumber: '', instructions: '' });

    const loadSections = async () => {
        try {
            const res = await api.get('/mentor/sections');
            setSections(res.data);
        } catch (err) {
            setError('Failed to load sections');
        }
    };

    useEffect(() => {
        const init = async () => {
            await loadSections();
            const cached = localStorage.getItem('edushield_active_section');
            if (cached) {
                handleSectionChange(cached);
            }
        };
        init();
    }, []);

    const handleSectionChange = async (sectionId) => {
        setSelectedSection(sectionId);
        if (!sectionId) return;
        try {
            const [exRes, resRes] = await Promise.all([
                api.get(`/mentor/exams/${sectionId}`),
                api.get(`/mentor/results/${sectionId}`)
            ]);
            setExams(exRes.data);
            setResults(resRes.data);
            
            // Calculate Stats
            if (resRes.data.length > 0) {
                const avg = (resRes.data.reduce((acc, r) => acc + r.percentage, 0) / resRes.data.length).toFixed(1);
                const sorted = [...resRes.data].sort((a, b) => b.percentage - a.percentage);
                setStats({
                    avg,
                    top: sorted.slice(0, 5),
                    low: sorted.reverse().slice(0, 5).filter(r => r.percentage < 40)
                });
            }
        } catch (err) {
            setError('Failed to load data for section');
        }
    };

    const createExam = async (e) => {
        e.preventDefault();
        try {
            await api.post('/mentor/exams', { ...examForm, sectionId: selectedSection });
            setShowExamForm(false);
            handleSectionChange(selectedSection);
            setExamForm({ subject: '', examType: 'Mid', date: '', startTime: '', endTime: '', roomNumber: '', instructions: '' });
        } catch (err) {
            setError('Failed to create exam');
        }
    };

    const downloadCSV = () => {
        window.open(`http://localhost:5000/api/mentor/results/${selectedSection}/download`, '_blank');
    };

    return (
        <Container className="py-4">
            <h3 className="fw-bold mb-4">Academic Overview</h3>
            
            <Card className="shadow-sm border-0 mb-4">
                <Card.Body>
                    <Form.Group>
                        <Form.Label className="fw-bold">Select Section to View Performance</Form.Label>
                        <Form.Select value={selectedSection} onChange={e => handleSectionChange(e.target.value)}>
                            <option value="">-- Choose Section --</option>
                            {sections.map(s => <option key={s._id} value={s._id}>{s.className} - {s.year} - {s.sectionName}</option>)}
                        </Form.Select>
                    </Form.Group>
                </Card.Body>
            </Card>

            {selectedSection && (
                <>
                    <Row className="mb-4">
                        <Col md={4}><Card className="text-center p-3 border-0 shadow-sm bg-primary text-white"><h6>Section Average</h6><h2 className="fw-bold">{stats.avg}%</h2></Card></Col>
                        <Col md={4}><Card className="text-center p-3 border-0 shadow-sm bg-success text-white"><h6>Top Performer</h6><h2 className="fw-bold">{stats.top[0]?.percentage?.toFixed(1) || 0}%</h2></Card></Col>
                        <Col md={4}><Card className="text-center p-3 border-0 shadow-sm bg-danger text-white"><h6>Low Performers</h6><h2 className="fw-bold">{stats.low.length}</h2></Card></Col>
                    </Row>

                    <Row>
                        <Col lg={7}>
                            <Card className="shadow-sm border-0 mb-4">
                                <Card.Body>
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <h5 className="fw-bold m-0">Student Results</h5>
                                        <Button size="sm" variant="outline-dark" onClick={downloadCSV}>Download CSV</Button>
                                    </div>
                                    <Table responsive hover>
                                        <thead><tr><th>Roll No</th><th>Student</th><th>Subject</th><th>Marks</th><th>%</th></tr></thead>
                                        <tbody>
                                            {results.map((r, i) => (
                                                <tr key={i}>
                                                    <td>{r.studentProfile?.rollNo}</td>
                                                    <td>{r.student?.name}</td>
                                                    <td>{r.subject}</td>
                                                    <td>{r.marksObtained}/{r.totalMarks}</td>
                                                    <td><Badge bg={r.percentage >= 75 ? 'success' : r.percentage >= 50 ? 'warning' : 'danger'}>{r.percentage?.toFixed(1)}%</Badge></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </Card.Body>
                            </Card>
                        </Col>
                        <Col lg={5}>
                            <Card className="shadow-sm border-0 mb-4">
                                <Card.Body>
                                    <div className="d-flex justify-content-between align-items-center mb-3">
                                        <h5 className="fw-bold m-0 text-primary">Exam Schedule</h5>
                                        <Button size="sm" variant="primary" onClick={() => setShowExamForm(true)}>+ New Exam</Button>
                                    </div>
                                    <Table responsive size="sm">
                                        <tbody>
                                            {exams.map((ex, i) => (
                                                <tr key={i}>
                                                    <td>
                                                        <strong>{ex.subject}</strong> ({ex.examType})<br/>
                                                        <small className="text-muted">{new Date(ex.date).toLocaleDateString()} | {ex.startTime}</small>
                                                    </td>
                                                    <td className="text-end align-middle"><Badge bg="light" text="dark">Room {ex.roomNumber}</Badge></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </Table>
                                </Card.Body>
                            </Card>
                        </Col>
                    </Row>
                    <Modal show={showExamForm} onHide={() => setShowExamForm(false)} centered>
                <Modal.Header closeButton><Modal.Title>Schedule New Exam</Modal.Title></Modal.Header>
                <Modal.Body>
                    <Form onSubmit={createExam}>
                        <Form.Group className="mb-2"><Form.Label>Subject</Form.Label><Form.Control required value={examForm.subject} onChange={e => setExamForm({...examForm, subject: e.target.value})} /></Form.Group>
                        <Form.Group className="mb-2"><Form.Label>Type</Form.Label><Form.Select value={examForm.examType} onChange={e => setExamForm({...examForm, examType: e.target.value})}><option value="Mid">Mid</option><option value="Internal">Internal</option><option value="External">External</option><option value="Lab">Lab</option></Form.Select></Form.Group>
                        <Row><Col><Form.Group className="mb-2"><Form.Label>Date</Form.Label><Form.Control type="date" required value={examForm.date} onChange={e => setExamForm({...examForm, date: e.target.value})} /></Form.Group></Col><Col><Form.Group className="mb-2"><Form.Label>Room</Form.Label><Form.Control required value={examForm.roomNumber} onChange={e => setExamForm({...examForm, roomNumber: e.target.value})} /></Form.Group></Col></Row>
                        <Row><Col><Form.Group className="mb-2"><Form.Label>Start</Form.Label><Form.Control type="time" required value={examForm.startTime} onChange={e => setExamForm({...examForm, startTime: e.target.value})} /></Form.Group></Col><Col><Form.Group className="mb-2"><Form.Label>End</Form.Label><Form.Control type="time" required value={examForm.endTime} onChange={e => setExamForm({...examForm, endTime: e.target.value})} /></Form.Group></Col></Row>
                        <Button type="submit" className="w-100 mt-3">Create Schedule</Button>
                    </Form>
                </Modal.Body>
            </Modal>
                </>
            )}
        </Container>
    );
};

export default ResultsOverview;
