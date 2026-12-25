import { useEffect, useState } from 'react';
import { Container, Card, Form, Button, Table, Modal, Alert, Row, Col, Badge } from 'react-bootstrap';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import api from '../../services/api';

const downloadCSV = (filename, rows) => {
    const csv = rows.map(r => r.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
};

const FacultyQuizzes = () => {
    const [sections, setSections] = useState([]);
    const [quizzes, setQuizzes] = useState([]);
    const [results, setResults] = useState(null);
    const [selectedQuiz, setSelectedQuiz] = useState(null);
    const [msg, setMsg] = useState('');
    const [error, setError] = useState('');
    const [googleMarks, setGoogleMarks] = useState({});
    const [form, setForm] = useState({ 
        sectionId: localStorage.getItem('edushield_active_section') || '', 
        subject: '', 
        title: '', 
        description: '', 
        quizType: 'manual', 
        googleFormLink: '', 
        deadline: '', 
        maxMarks: 100 
    });
    const [questions, setQuestions] = useState([{ question: '', options: ['', '', '', ''], correctAnswer: '' }]);

    const activeSecId = localStorage.getItem('edushield_active_section') || '';

    const load = async () => {
        try {
            const sectionsRes = await api.get('/faculty/sections');
            setSections(sectionsRes.data || []);
            
            const quizzesRes = await api.get('/faculty/quizzes');
            setQuizzes(quizzesRes.data || []);
        } catch (err) {
            console.error('Load Quizzes Data Error:', err.response?.data || err.message);
            setError(err.response?.data?.message || 'Failed to load data. Please check your connection.');
        }
    };
    useEffect(() => { load(); }, []);

    const createQuiz = async (e) => {
        e.preventDefault();
        setMsg('');
        setError('');
        try {
            await api.post('/faculty/quizzes', { ...form, questions });
            setMsg('Quiz created successfully');
            setForm({ 
                sectionId: localStorage.getItem('edushield_active_section') || '', 
                subject: '', 
                title: '', 
                description: '', 
                quizType: 'manual', 
                googleFormLink: '', 
                deadline: '', 
                maxMarks: 100 
            });
            setQuestions([{ question: '', options: ['', '', '', ''], correctAnswer: '' }]);
            load();
        } catch (err) {
            console.error('Create Quiz Error:', err.response?.data || err.message);
            setError(err.response?.data?.message || 'Failed to create quiz');
        }
    };

    const openResults = async (quiz) => {
        try {
            setSelectedQuiz(quiz);
            const res = await api.get(`/faculty/quizzes/${quiz._id}/results`);
            setResults(res.data);
        } catch (err) {
            setError('Failed to load results');
        }
    };

    const saveGoogleMark = async (studentUserId) => {
        try {
            await api.put(`/faculty/quizzes/${selectedQuiz._id}/google-marks`, {
                studentUserId,
                marks: googleMarks[studentUserId]
            });
            setMsg('Mark saved');
            openResults(selectedQuiz);
        } catch (err) {
            setError('Failed to save mark');
        }
    };

    const chartData = results ? [
        { name: 'Completed', value: results.submittedCount },
        { name: 'Pending', value: results.notSubmittedCount }
    ] : [];

    const COLORS = ['#00C49F', '#FF8042'];

    return (
        <Container className="py-4">
            <h3 className="fw-bold mb-3">Quizzes</h3>
            {msg && <Alert variant="success" dismissible onClose={() => setMsg('')}>{msg}</Alert>}
            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

            <Card className="shadow-sm border-0 mb-4"><Card.Body>
                <h5 className="fw-bold">Create Quiz</h5>
                <Form onSubmit={createQuiz}>
                    <Form.Select className="mb-2" value={form.sectionId} onChange={e => setForm({ ...form, sectionId: e.target.value })} required>
                        <option value="">Select Section</option>
                        {sections.length === 0 ? (
                            <option disabled>No assigned sections found</option>
                        ) : (
                            sections.map(s => <option key={s._id} value={s._id}>{s.className} - {s.year} - {s.sectionName}</option>)
                        )}
                    </Form.Select>
                    <Form.Select className="mb-2" value={form.quizType} onChange={e => setForm({ ...form, quizType: e.target.value })}>
                        <option value="manual">Manual Quiz</option>
                        <option value="google_form">Google Form</option>
                    </Form.Select>
                    <Form.Control className="mb-2" placeholder="Subject" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} required />
                    <Form.Control className="mb-2" placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
                    <Form.Control className="mb-2" type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} />
                    {form.quizType === 'google_form' && <Form.Control className="mb-2" placeholder="Google Form Link" value={form.googleFormLink} onChange={e => setForm({ ...form, googleFormLink: e.target.value })} required />}
                    {form.quizType === 'manual' && questions.map((q, qi) => (
                        <Card className="mb-3 bg-light border-0" key={qi}><Card.Body>
                            <Form.Control className="mb-2 fw-bold" placeholder={`Question ${qi + 1}`} value={q.question} onChange={e => { const copy = [...questions]; copy[qi].question = e.target.value; setQuestions(copy); }} required />
                            <Row>
                                {q.options.map((op, oi) => (
                                    <Col md={6} key={oi}><Form.Control className="mb-1" placeholder={`Option ${oi + 1}`} value={op} onChange={e => { const copy = [...questions]; copy[qi].options[oi] = e.target.value; setQuestions(copy); }} required /></Col>
                                ))}
                            </Row>
                            <Form.Control className="mt-2" placeholder="Exact Correct Answer text" value={q.correctAnswer} onChange={e => { const copy = [...questions]; copy[qi].correctAnswer = e.target.value; setQuestions(copy); }} required />
                        </Card.Body></Card>
                    ))}
                    {form.quizType === 'manual' && (
                        <Button variant="outline-primary" className="me-2" type="button" onClick={() => setQuestions([...questions, { question: '', options: ['', '', '', ''], correctAnswer: '' }])}>
                            Add Question
                        </Button>
                    )}
                    <Button type="submit">Create Quiz</Button>
                </Form>
            </Card.Body></Card>

            <Card className="shadow-sm border-0"><Card.Body>
                <h5 className="fw-bold">My Quizzes</h5>
                <Table responsive bordered hover>
                    <thead className="table-light"><tr><th>Title</th><th>Subject</th><th>Type</th><th>Section</th><th>Actions</th></tr></thead>
                    <tbody>{quizzes.filter(q => !activeSecId || q.section?._id === activeSecId).map(q => (
                        <tr key={q._id}>
                            <td>{q.title}</td>
                            <td>{q.subject}</td>
                            <td><Badge bg={q.quizType === 'manual' ? 'primary' : 'info'}>{q.quizType}</Badge></td>
                            <td>{q.section?.className} - {q.section?.sectionName}</td>
                            <td><Button size="sm" variant="success" onClick={() => openResults(q)}>Results</Button></td>
                        </tr>
                    ))}</tbody>
                </Table>
            </Card.Body></Card>

            <Modal show={!!results} onHide={() => setResults(null)} size="xl" centered>
                <Modal.Header closeButton><Modal.Title className="fw-bold">Quiz Results: {selectedQuiz?.title}</Modal.Title></Modal.Header>
                <Modal.Body>
                    {results && (
                        <Row className="mb-4 align-items-center">
                            <Col md={4}>
                                <div style={{ height: '250px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={chartData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                                {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                                            </Pie>
                                            <Tooltip />
                                            <Legend />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </Col>
                            <Col md={8}>
                                <Row>
                                    <Col><Card className="text-center p-3 bg-light border-0"><h6 className="mb-1">Total Students</h6><h4 className="fw-bold text-primary">{results.totalStudents}</h4></Card></Col>
                                    <Col><Card className="text-center p-3 bg-light border-0"><h6 className="mb-1">Completed</h6><h4 className="fw-bold text-success">{results.submittedCount}</h4></Card></Col>
                                    <Col><Card className="text-center p-3 bg-light border-0"><h6 className="mb-1">Pending</h6><h4 className="fw-bold text-warning">{results.notSubmittedCount}</h4></Card></Col>
                                </Row>
                                <Button variant="outline-dark" className="mt-4" onClick={() => downloadCSV(`${selectedQuiz?.title}-results.csv`, [['S.No', 'Roll No', 'Name', 'Marks'], ...results.list.map(r => [r.sNo, r.rollNo, r.name, r.marks])])}>
                                    Download CSV Report
                                </Button>
                            </Col>
                        </Row>
                    )}
                    <Table bordered responsive hover>
                        <thead className="table-light"><tr><th>S.No</th><th>Roll No</th><th>Name</th><th>Status</th><th>Marks</th>{selectedQuiz?.quizType === 'google_form' && <th>Action</th>}</tr></thead>
                        <tbody>{results?.list.map(r => (
                            <tr key={r.sNo}>
                                <td>{r.sNo}</td>
                                <td>{r.rollNo}</td>
                                <td>{r.name}</td>
                                <td><Badge bg={r.submitted ? 'success' : 'secondary'}>{r.submitted ? 'Completed' : 'Pending'}</Badge></td>
                                <td>
                                    {selectedQuiz?.quizType === 'manual' ? (r.marks || '0') : (
                                        <Form.Control size="sm" type="number" placeholder="Enter Marks" defaultValue={r.marks} onChange={e => setGoogleMarks({ ...googleMarks, [r.studentUserId]: e.target.value })} />
                                    )}
                                </td>
                                {selectedQuiz?.quizType === 'google_form' && (
                                    <td><Button size="sm" variant="primary" onClick={() => saveGoogleMark(r.studentUserId)}>Save</Button></td>
                                )}
                            </tr>
                        ))}</tbody>
                    </Table>
                </Modal.Body>
            </Modal>
        </Container>
    );
};
export default FacultyQuizzes;


