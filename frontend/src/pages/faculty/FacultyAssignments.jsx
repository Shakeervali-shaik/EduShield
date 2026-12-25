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

const FacultyAssignments = () => {
    const [sections, setSections] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [selected, setSelected] = useState(null);
    const [submissions, setSubmissions] = useState(null);
    const [marks, setMarks] = useState({});
    const [msg, setMsg] = useState('');
    const [error, setError] = useState('');
    const [form, setForm] = useState({ 
        sectionId: localStorage.getItem('edushield_active_section') || '', 
        title: '', 
        description: '', 
        subject: '', 
        deadline: '', 
        maxMarks: 100, 
        questionFile: null 
    });

    const activeSecId = localStorage.getItem('edushield_active_section') || '';

    const load = async () => {
        try {
            setSections((await api.get('/faculty/sections')).data || []);
            setAssignments((await api.get('/faculty/assignments')).data || []);
        } catch (err) {
            setError('Failed to load data');
        }
    };
    useEffect(() => { load(); }, []);

    const createAssignment = async (e) => {
        e.preventDefault();
        try {
            const fd = new FormData();
            Object.entries(form).forEach(([k, v]) => v !== null && fd.append(k, v));
            await api.post('/faculty/assignments', fd);
            setMsg('Assignment posted successfully');
            setForm({ 
                sectionId: localStorage.getItem('edushield_active_section') || '', 
                title: '', 
                description: '', 
                subject: '', 
                deadline: '', 
                maxMarks: 100, 
                questionFile: null 
            });
            load();
        } catch (err) {
            setError('Failed to post assignment');
        }
    };

    const openSubmissions = async (assignment) => {
        try {
            setSelected(assignment);
            const res = await api.get(`/faculty/assignments/${assignment._id}/submissions`);
            setSubmissions(res.data);
        } catch (err) {
            setError('Failed to load submissions');
        }
    };

    const saveMarks = async (submissionId) => {
        try {
            await api.put(`/assignments/submissions/${submissionId}/marks`, { marks: marks[submissionId] });
            setMsg('Marks saved');
            openSubmissions(selected);
        } catch (err) {
            setError('Failed to save marks');
        }
    };

    const chartData = submissions ? [
        { name: 'Submitted', value: submissions.submittedCount },
        { name: 'Pending', value: submissions.notSubmittedCount }
    ] : [];

    const COLORS = ['#0088FE', '#FFBB28'];

    return (
        <Container className="py-4">
            <h3 className="fw-bold mb-3">Assignments</h3>
            {msg && <Alert variant="success" dismissible onClose={() => setMsg('')}>{msg}</Alert>}
            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}

            <Card className="shadow-sm border-0 mb-4"><Card.Body>
                <h5 className="fw-bold">Post Assignment</h5>
                <Form onSubmit={createAssignment}>
                    <Form.Select className="mb-2" value={form.sectionId} onChange={e => setForm({ ...form, sectionId: e.target.value })} required>
                        <option value="">Select Section</option>
                        {sections.map(s => <option key={s._id} value={s._id}>{s.className} - {s.year} - {s.sectionName}</option>)}
                    </Form.Select>
                    <Form.Control className="mb-2" placeholder="Subject" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} required />
                    <Form.Control className="mb-2" placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
                    <Form.Control className="mb-2" as="textarea" placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                    <Form.Control className="mb-2" type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} required />
                    <Form.Control className="mb-2" type="number" value={form.maxMarks} onChange={e => setForm({ ...form, maxMarks: e.target.value })} />
                    <Form.Group className="mb-3">
                        <Form.Label>Question File (PDF/PPT/DOC)</Form.Label>
                        <Form.Control type="file" onChange={e => setForm({ ...form, questionFile: e.target.files[0] })} />
                    </Form.Group>
                    <Button type="submit">Post Assignment</Button>
                </Form>
            </Card.Body></Card>

            <Card className="shadow-sm border-0"><Card.Body>
                <h5 className="fw-bold">My Assignments</h5>
                <Table responsive bordered hover>
                    <thead className="table-light"><tr><th>Title</th><th>Subject</th><th>Section</th><th>Deadline</th><th>Actions</th></tr></thead>
                    <tbody>{assignments.filter(a => !activeSecId || a.section?._id === activeSecId).map(a => (
                        <tr key={a._id}>
                            <td>{a.title}</td>
                            <td>{a.subject}</td>
                            <td>{a.section?.className} - {a.section?.sectionName}</td>
                            <td>{a.deadline}</td>
                            <td><Button size="sm" variant="success" onClick={() => openSubmissions(a)}>Submissions</Button></td>
                        </tr>
                    ))}</tbody>
                </Table>
            </Card.Body></Card>

            <Modal show={!!submissions} onHide={() => setSubmissions(null)} size="xl" centered>
                <Modal.Header closeButton><Modal.Title className="fw-bold">Submissions: {selected?.title}</Modal.Title></Modal.Header>
                <Modal.Body>
                    {submissions && (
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
                                    <Col><Card className="text-center p-3 bg-light border-0"><h6 className="mb-1">Total Students</h6><h4 className="fw-bold text-primary">{submissions.totalStudents}</h4></Card></Col>
                                    <Col><Card className="text-center p-3 bg-light border-0"><h6 className="mb-1">Submitted</h6><h4 className="fw-bold text-success">{submissions.submittedCount}</h4></Card></Col>
                                    <Col><Card className="text-center p-3 bg-light border-0"><h6 className="mb-1">Pending</h6><h4 className="fw-bold text-warning">{submissions.notSubmittedCount}</h4></Card></Col>
                                </Row>
                                <Button variant="outline-dark" className="mt-4" onClick={() => downloadCSV(`${selected?.title}-submissions.csv`, [['S.No', 'Roll No', 'Name', 'Submitted', 'Marks'], ...submissions.list.map(r => [r.sNo, r.rollNo, r.name, r.submitted ? 'Yes' : 'No', r.marks])])}>
                                    Download CSV Report
                                </Button>
                            </Col>
                        </Row>
                    )}
                    <Table bordered responsive hover>
                        <thead className="table-light"><tr><th>S.No</th><th>Roll No</th><th>Name</th><th>Status</th><th>Answer</th><th>Marks</th><th>Save</th></tr></thead>
                        <tbody>{submissions?.list.map(r => (
                            <tr key={r.studentUserId}>
                                <td>{r.sNo}</td>
                                <td>{r.rollNo}</td>
                                <td>{r.name}</td>
                                <td><Badge bg={r.submitted ? 'success' : 'secondary'}>{r.submitted ? 'Submitted' : 'Pending'}</Badge></td>
                                <td>{r.answerFile ? <a href={`http://localhost:5000${r.answerFile}`} target="_blank" rel="noreferrer">View PDF</a> : '-'}</td>
                                <td><Form.Control disabled={!r.submissionId} size="sm" type="number" defaultValue={r.marks} onChange={e => setMarks({ ...marks, [r.submissionId]: e.target.value })} /></td>
                                <td><Button disabled={!r.submissionId} size="sm" variant="primary" onClick={() => saveMarks(r.submissionId)}>Save</Button></td>
                            </tr>
                        ))}</tbody>
                    </Table>
                </Modal.Body>
            </Modal>
        </Container>
    );
};

export default FacultyAssignments;