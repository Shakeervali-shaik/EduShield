import { useEffect, useState } from 'react';
import { Container, Card, Alert, Button, Form, Badge, Row, Col, Spinner } from 'react-bootstrap';
import api from '../../services/api';

const StudentAssignments = () => {
    const [assignments, setAssignments] = useState([]);
    const [files, setFiles] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [msg, setMsg] = useState('');

    const load = async () => {
        try {
            const res = await api.get('/student/assignments');
            setAssignments(res.data || []);
        } catch (err) {
            setError('Failed to load assignments');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const submit = async (id) => {
        if (!files[id]) return;
        if (files[id].type !== 'application/pdf') {
            setError('Only PDF files are allowed for submission.');
            return;
        }

        try {
            const fd = new FormData();
            fd.append('answerFile', files[id]);
            await api.post(`/student/assignments/${id}/submit`, fd);
            setMsg('Assignment submitted successfully!');
            load();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to submit');
        }
    };

    if (loading) return <div className="text-center mt-5"><Spinner animation="border" /></div>;

    return (
        <Container className="py-4">
            <h2 className="fw-bold mb-4">My Assignments</h2>
            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
            {msg && <Alert variant="success" dismissible onClose={() => setMsg('')}>{msg}</Alert>}

            {assignments.length === 0 ? (
                <Alert variant="info">No assignments found for your section.</Alert>
            ) : (
                assignments.map(a => (
                    <Card className="shadow-sm border-0 mb-4" key={a._id}>
                        <Card.Body>
                            <Row className="align-items-start">
                                <Col md={8}>
                                    <h4 className="fw-bold mb-2">{a.title}</h4>
                                    <Badge bg="info" className="mb-2 me-2">{a.subject}</Badge>
                                    <Badge bg="dark" className="mb-2">Max Marks: {a.maxMarks}</Badge>
                                    <p className="text-muted mt-2">{a.description}</p>
                                    <div className="d-flex align-items-center gap-3 mt-3">
                                        <p className="mb-0"><strong>Deadline:</strong> {new Date(a.deadline).toLocaleDateString()}</p>
                                        {a.questionFile && (
                                            <Button variant="outline-primary" size="sm" href={`http://localhost:5000${a.questionFile}`} target="_blank">
                                                View Question File
                                            </Button>
                                        )}
                                    </div>
                                </Col>
                                <Col md={4} className="border-start">
                                    <h6 className="fw-bold">Status</h6>
                                    {a.submission ? (
                                        <div className="p-3 bg-light rounded">
                                            <Badge bg="success" className="mb-2">Submitted</Badge>
                                            <p className="mb-1 small"><b>Marks:</b> {(a.submission.marks !== undefined && a.submission.marks !== null && a.submission.marks !== '') ? a.submission.marks : 'Pending'}</p>

                                            {a.submission.feedback && <p className="mb-0 small text-info"><b>Feedback:</b> {a.submission.feedback}</p>}
                                        </div>
                                    ) : (
                                        <div className="p-2 border rounded">
                                            <Form.Group className="mb-2">
                                                <Form.Label className="small">Upload Answer (PDF Only)</Form.Label>
                                                <Form.Control 
                                                    size="sm" 
                                                    type="file" 
                                                    accept="application/pdf" 
                                                    onChange={e => setFiles({ ...files, [a._id]: e.target.files[0] })} 
                                                />
                                            </Form.Group>
                                            <Button 
                                                variant="primary" 
                                                size="sm" 
                                                className="w-100" 
                                                onClick={() => submit(a._id)} 
                                                disabled={!files[a._id]}
                                            >
                                                Submit Assignment
                                            </Button>
                                        </div>
                                    )}
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>
                ))
            )}
        </Container>
    );
};

export default StudentAssignments;