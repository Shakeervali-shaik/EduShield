import { useEffect, useState } from 'react';
import { Container, Card, Form, Button, Table, Badge, Alert, Spinner, Row, Col } from 'react-bootstrap';
import api from '../../services/api';

const LeaveApply = () => {
    const [leaves, setLeaves] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [msg, setMsg] = useState('');
    const [form, setForm] = useState({ reason: '', fromDate: '', toDate: '', proof: null });

    const load = async () => {
        try {
            const res = await api.get('/student/leaves');
            setLeaves(res.data || []);
        } catch (err) {
            setError('Failed to load leave history');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        setMsg('');

        try {
            const fd = new FormData();
            fd.append('reason', form.reason);
            fd.append('fromDate', form.fromDate);
            fd.append('toDate', form.toDate);
            if (form.proof) fd.append('proof', form.proof);

            await api.post('/student/leaves', fd);
            setMsg('Leave request submitted successfully');
            setForm({ reason: '', fromDate: '', toDate: '', proof: null });
            load();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to submit leave');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="text-center mt-5"><Spinner animation="border" /></div>;

    return (
        <Container className="py-4">
            <h2 className="fw-bold mb-4">Leave Management</h2>

            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
            {msg && <Alert variant="success" dismissible onClose={() => setMsg('')}>{msg}</Alert>}

            <Row>
                <Col lg={4}>
                    <Card className="shadow-sm border-0 mb-4">
                        <Card.Body>
                            <h5 className="fw-bold mb-3">Apply Leave</h5>
                            <Form onSubmit={handleSubmit}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Reason</Form.Label>
                                    <Form.Control 
                                        as="textarea" 
                                        rows={3} 
                                        required 
                                        value={form.reason}
                                        onChange={e => setForm({...form, reason: e.target.value})}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>From Date</Form.Label>
                                    <Form.Control 
                                        type="date" 
                                        required 
                                        value={form.fromDate}
                                        onChange={e => setForm({...form, fromDate: e.target.value})}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>To Date</Form.Label>
                                    <Form.Control 
                                        type="date" 
                                        required 
                                        value={form.toDate}
                                        onChange={e => setForm({...form, toDate: e.target.value})}
                                    />
                                </Form.Group>
                                <Form.Group className="mb-3">
                                    <Form.Label>Proof Document (Optional)</Form.Label>
                                    <Form.Control 
                                        type="file" 
                                        onChange={e => setForm({...form, proof: e.target.files[0]})}
                                    />
                                </Form.Group>
                                <Button variant="primary" type="submit" className="w-100" disabled={submitting}>
                                    {submitting ? <Spinner size="sm" animation="border" /> : 'Submit Request'}
                                </Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>
                <Col lg={8}>
                    <Card className="shadow-sm border-0">
                        <Card.Body>
                            <h5 className="fw-bold mb-3">Leave History</h5>
                            <Table responsive hover bordered>
                                <thead className="table-light">
                                    <tr>
                                        <th>Reason</th>
                                        <th>Dates</th>
                                        <th>Status</th>
                                        <th>Mentor Feedback & Suggestions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {leaves.length === 0 ? (
                                        <tr><td colSpan="4" className="text-center text-muted">No history found.</td></tr>
                                    ) : (
                                        leaves.map(l => (
                                            <tr key={l._id}>
                                                <td>
                                                    <div>{l.reason}</div>
                                                    {l.proofDocument && (
                                                        <a href={`http://localhost:5000${l.proofDocument}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-link p-0 small fw-bold mt-1 d-inline-block">View Proof Document</a>
                                                    )}
                                                </td>
                                                <td className="small">
                                                    {new Date(l.fromDate).toLocaleDateString()} - {new Date(l.toDate).toLocaleDateString()}
                                                </td>
                                                <td>
                                                    <Badge bg={l.status === 'Approved' || l.status === 'approved' ? 'success' : l.status === 'Rejected' || l.status === 'rejected' ? 'danger' : 'warning'}>
                                                        {l.status.toUpperCase()}
                                                    </Badge>
                                                </td>
                                                <td className="small">
                                                    {l.status !== 'Pending' ? (
                                                        <div>
                                                          <div className="mb-1"><strong>Reason:</strong> {l.mentorRemark || 'No reason provided.'}</div>
                                                          {l.mentorSuggestions && (
                                                            <div className="mb-1 text-primary"><strong>Suggestions:</strong> {l.mentorSuggestions}</div>
                                                          )}
                                                          <div className="text-muted" style={{ fontSize: '11px' }}>
                                                            Reviewed on: {l.reviewedAt ? new Date(l.reviewedAt).toLocaleString() : 'N/A'}
                                                          </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted italic">Pending Review</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </Table>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default LeaveApply;
