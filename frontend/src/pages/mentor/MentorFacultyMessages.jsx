import React, { useState, useEffect } from 'react';
import { Container, Table, Button, Modal, Form, Alert, Badge, Card, Row, Col } from 'react-bootstrap';
import api from '../../services/api';
import { FaPaperPlane, FaUserTie, FaHistory } from 'react-icons/fa';

const MentorFacultyMessages = () => {
    const [faculty, setFaculty] = useState([]);
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [selectedFaculty, setSelectedFaculty] = useState(null);
    const [messageText, setMessageText] = useState('');
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            const [facultyRes, messagesRes] = await Promise.all([
                api.get('/mentor/my-faculty'),
                api.get('/mentor/messages')
            ]);
            setFaculty(facultyRes.data);
            setMessages(messagesRes.data.filter(m => m.receiverRole === 'faculty'));
            setLoading(false);
        } catch (err) {
            setError('Failed to load data');
            setLoading(false);
        }
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!messageText.trim() || !selectedFaculty) return;

        try {
            await api.post(`/mentor/faculty/${selectedFaculty._id}/message`, {
                message: messageText,
                sectionId: selectedFaculty.sectionId
            });
            setSuccess('Message sent successfully');
            setMessageText('');
            setShowModal(false);
            fetchData();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to send message');
        }
    };

    if (loading) return (
        <Container className="p-5 text-center">
            <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
            </div>
        </Container>
    );

    return (
        <Container className="py-5">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2 className="fw-bold text-primary mb-1">
                        <FaUserTie className="me-2" /> Faculty Communication
                    </h2>
                    <p className="text-muted">Communicate with faculty members assigned to your sections.</p>
                </div>
            </div>

            {error && <Alert variant="danger" onClose={() => setError(null)} dismissible className="shadow-sm border-0">{error}</Alert>}
            {success && <Alert variant="success" onClose={() => setSuccess(null)} dismissible className="shadow-sm border-0">{success}</Alert>}

            <Row>
                <Col lg={12}>
                    <Card className="shadow-sm border-0 rounded-4 mb-5">
                        <Card.Header className="bg-white border-0 py-3">
                            <h5 className="mb-0 fw-bold">Assigned Faculty</h5>
                        </Card.Header>
                        <Card.Body className="p-0">
                            <div className="table-responsive">
                                <Table hover className="mb-0 align-middle">
                                    <thead className="bg-light">
                                        <tr>
                                            <th className="px-4">Name</th>
                                            <th>Subject</th>
                                            <th>Section</th>
                                            <th className="text-end px-4">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {faculty.length === 0 ? (
                                            <tr><td colSpan="4" className="text-center py-4 text-muted">No faculty members found in your sections.</td></tr>
                                        ) : (
                                            faculty.map(f => (
                                                <tr key={f._id}>
                                                    <td className="px-4 fw-semibold">{f.user?.name || 'N/A'}</td>
                                                    <td><Badge bg="info" className="fw-normal">{f.subject || 'N/A'}</Badge></td>
                                                    <td>{f.sectionName}</td>
                                                    <td className="text-end px-4">
                                                        <Button 
                                                            variant="primary" 
                                                            size="sm"
                                                            className="rounded-pill px-3 shadow-sm"
                                                            onClick={() => {
                                                                setSelectedFaculty(f);
                                                                setShowModal(true);
                                                            }}
                                                        >
                                                            <FaPaperPlane className="me-1 small" /> Message
                                                        </Button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </Table>
                            </div>
                        </Card.Body>
                    </Card>

                    <Card className="shadow-sm border-0 rounded-4">
                        <Card.Header className="bg-white border-0 py-3 d-flex align-items-center">
                            <FaHistory className="me-2 text-muted" />
                            <h5 className="mb-0 fw-bold">Sent Messages History</h5>
                        </Card.Header>
                        <Card.Body className="p-0">
                            <div className="table-responsive">
                                <Table hover className="mb-0 align-middle">
                                    <thead className="bg-light">
                                        <tr>
                                            <th className="px-4">Recipient</th>
                                            <th>Section</th>
                                            <th>Message</th>
                                            <th>Date</th>
                                            <th className="text-end px-4">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {messages.length === 0 ? (
                                            <tr><td colSpan="5" className="text-center py-4 text-muted">No messages sent yet.</td></tr>
                                        ) : (
                                            messages.map(m => (
                                                <tr key={m._id}>
                                                    <td className="px-4 fw-semibold">{m.receiver?.name || 'Unknown'}</td>
                                                    <td><small className="text-muted">{m.section?.className} - {m.section?.sectionName}</small></td>
                                                    <td className="text-truncate" style={{ maxWidth: '300px' }}>{m.message}</td>
                                                    <td>{new Date(m.createdAt).toLocaleDateString()}</td>
                                                    <td className="text-end px-4"><Badge bg="success" className="fw-normal">{m.status}</Badge></td>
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

            <Modal show={showModal} onHide={() => setShowModal(false)} centered className="border-0">
                <Modal.Header closeButton className="border-0">
                    <Modal.Title className="fw-bold">Send Message to {selectedFaculty?.user?.name}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSendMessage}>
                    <Modal.Body>
                        <Form.Group className="mb-3">
                            <Form.Label className="fw-semibold">Message</Form.Label>
                            <Form.Control 
                                as="textarea" 
                                rows={4} 
                                value={messageText}
                                onChange={(e) => setMessageText(e.target.value)}
                                placeholder="Type your instruction or message here..."
                                className="rounded-3 shadow-none border-1"
                                required
                            />
                        </Form.Group>
                        <Alert variant="info" className="small py-2 border-0 shadow-sm rounded-3">
                            This message will be sent regarding <strong>{selectedFaculty?.sectionName}</strong>
                        </Alert>
                    </Modal.Body>
                    <Modal.Footer className="border-0">
                        <Button variant="light" className="rounded-pill px-4" onClick={() => setShowModal(false)}>Cancel</Button>
                        <Button variant="primary" type="submit" className="rounded-pill px-4 shadow-sm">Send Message</Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </Container>
    );
};

export default MentorFacultyMessages;
