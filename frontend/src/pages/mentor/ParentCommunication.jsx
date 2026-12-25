import React, { useState, useEffect } from 'react';
import { Container, Card, Form, Button, Row, Col, Table, Alert, Spinner, Badge } from 'react-bootstrap';
import { FaPaperPlane, FaHistory, FaSms, FaSearch } from 'react-icons/fa';
import api from '../../services/api';

const ParentCommunication = () => {
  // Lists
  const [sectionsList, setSectionsList] = useState([]);
  const [studentsList, setStudentsList] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Composer State
  const [sendMode, setSendMode] = useState('individual'); // individual | section | institution
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedParentType, setSelectedParentType] = useState('father'); // father | mother | guardian
  const [smsMessage, setSmsMessage] = useState('');

  // History Search
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setError('');
    try {
      const [secRes, stRes, histRes] = await Promise.all([
        api.get('/mentor/sections'),
        api.get('/mentor/students'),
        api.get('/mentor/messages/sms/history')
      ]);
      setSectionsList(secRes.data || []);
      setStudentsList(stRes.data || []);
      setHistory(histRes.data || []);

      if (secRes.data && secRes.data.length > 0) {
        setSelectedSectionId(secRes.data[0]._id);
      }
      if (stRes.data && stRes.data.length > 0) {
        setSelectedStudentId(stRes.data[0]._id);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to fetch initial contacts data');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get('/mentor/messages/sms/history');
      setHistory(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendSMS = async (e) => {
    e.preventDefault();
    if (!smsMessage.trim()) {
      setError('Message content cannot be empty');
      return;
    }
    setError('');
    setSuccess('');
    setSubmitLoading(true);

    const payload = {
      message: smsMessage,
      parentType: selectedParentType
    };

    if (sendMode === 'individual') {
      payload.studentId = selectedStudentId;
    } else if (sendMode === 'section') {
      payload.sectionId = selectedSectionId;
    } else {
      payload.broadcastType = 'institution';
    }

    try {
      const res = await api.post('/mentor/messages/sms', payload);
      setSuccess(`SMS dispatched successfully! Total sent: ${res.data.count}`);
      setSmsMessage('');
      fetchHistory();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to dispatch SMS message');
    } finally {
      setSubmitLoading(false);
    }
  };

  const filteredHistory = history.filter(item => {
    if (!item) return false;
    const q = searchQuery.toLowerCase();
    return (
      (item.smsRecipientName && item.smsRecipientName.toLowerCase().includes(q)) ||
      (item.smsRecipientPhone && item.smsRecipientPhone.toLowerCase().includes(q)) ||
      (item.message && item.message.toLowerCase().includes(q))
    );
  });

  if (loading) return <div className="text-center mt-5"><Spinner animation="border" /></div>;

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">
          <FaSms className="text-primary me-2" /> Parent SMS Communication
        </h2>
        <p className="text-muted">Broadcast emergency alerts or contact parent details directly via text-only SMS. No parent accounts required.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="border-0 shadow-sm">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="border-0 shadow-sm">{success}</Alert>}

      <Row className="g-4">
        {/* COMPOSER CARD */}
        <Col lg={5}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-light fw-bold py-3">Compose Parent SMS</Card.Header>
            <Card.Body className="p-4">
              <Form onSubmit={handleSendSMS}>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-semibold text-muted">Delivery Range</Form.Label>
                  <div className="d-flex gap-2">
                    <Button 
                      variant={sendMode === 'individual' ? 'primary' : 'outline-primary'} 
                      onClick={() => setSendMode('individual')}
                      className="w-100 py-2 fw-semibold"
                    >
                      Individual
                    </Button>
                    <Button 
                      variant={sendMode === 'section' ? 'primary' : 'outline-primary'} 
                      onClick={() => setSendMode('section')}
                      className="w-100 py-2 fw-semibold"
                    >
                      Section
                    </Button>
                    <Button 
                      variant={sendMode === 'institution' ? 'primary' : 'outline-primary'} 
                      onClick={() => setSendMode('institution')}
                      className="w-100 py-2 fw-semibold"
                    >
                      All Parents
                    </Button>
                  </div>
                </Form.Group>

                {sendMode === 'individual' && (
                  <>
                    <Form.Group className="mb-3">
                      <Form.Label className="small fw-semibold text-muted">Select Student</Form.Label>
                      <Form.Select 
                        value={selectedStudentId} 
                        onChange={(e) => setSelectedStudentId(e.target.value)}
                        required
                        className="rounded-3 shadow-none border"
                      >
                        <option value="">Choose Student...</option>
                        {studentsList.map(st => (
                          <option key={st._id} value={st._id}>
                            {st.user?.name} ({st.rollNo})
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>

                    <Form.Group className="mb-3">
                      <Form.Label className="small fw-semibold text-muted">Select Parent Contact</Form.Label>
                      <Form.Select 
                        value={selectedParentType} 
                        onChange={(e) => setSelectedParentType(e.target.value)}
                        className="rounded-3 shadow-none border"
                      >
                        <option value="father">Father</option>
                        <option value="mother">Mother</option>
                        <option value="guardian">Guardian</option>
                      </Form.Select>
                    </Form.Group>
                  </>
                )}

                {sendMode === 'section' && (
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold text-muted">Select Target Section</Form.Label>
                    <Form.Select 
                      value={selectedSectionId} 
                      onChange={(e) => setSelectedSectionId(e.target.value)}
                      required
                      className="rounded-3 shadow-none border"
                    >
                      {sectionsList.map(s => (
                        <option key={s._id} value={s._id}>
                          {s.className} - {s.sectionName}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                )}

                {sendMode === 'institution' && (
                  <Alert variant="info" className="small border-0 mb-3">
                    This SMS will be dispatched to all registered mother and father contact numbers in the system.
                  </Alert>
                )}

                <Form.Group className="mb-4">
                  <Form.Label className="small fw-semibold text-muted">SMS Content (Text Only)</Form.Label>
                  <Form.Control 
                    as="textarea" 
                    rows={5} 
                    placeholder="Enter message details..." 
                    value={smsMessage}
                    onChange={(e) => setSmsMessage(e.target.value)}
                    required
                    maxLength={160}
                    className="rounded-3 shadow-none border"
                  />
                  <div className="text-end text-muted small mt-1">
                    {smsMessage.length}/160 characters (1 SMS credit)
                  </div>
                </Form.Group>

                <Button 
                  variant="primary" 
                  type="submit" 
                  disabled={submitLoading} 
                  className="w-100 py-2 fw-bold d-flex align-items-center justify-content-center gap-2"
                >
                  {submitLoading ? <Spinner animation="border" size="sm" /> : <><FaPaperPlane /> Dispatch SMS Message</>}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        {/* LOG HISTORY CARD */}
        <Col lg={7}>
          <Card className="border-0 shadow-sm rounded-4 h-100">
            <Card.Header className="bg-light fw-bold py-3 d-flex justify-content-between align-items-center">
              <span><FaHistory className="me-1" /> SMS Log History</span>
              <Form.Control 
                type="text" 
                placeholder="Search history..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="sm"
                className="rounded-3 shadow-none border"
                style={{ maxWidth: '200px' }}
              />
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive" style={{ maxHeight: '60vh' }}>
                <Table hover responsive className="mb-0 align-middle">
                  <thead className="table-light">
                    <tr>
                      <th className="ps-3">Recipient</th>
                      <th>Mobile Number</th>
                      <th>Message</th>
                      <th>Date</th>
                      <th className="pe-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredHistory.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-5 text-muted small">No SMS records found.</td>
                      </tr>
                    ) : (
                      filteredHistory.map(item => (
                        <tr key={item._id}>
                          <td className="ps-3 fw-semibold text-dark">{item.smsRecipientName || 'Parent'}</td>
                          <td><code>{item.smsRecipientPhone || 'N/A'}</code></td>
                          <td style={{ maxWidth: '200px' }} className="text-wrap small text-secondary">{item.message}</td>
                          <td className="small">{new Date(item.createdAt).toLocaleString()}</td>
                          <td className="pe-3">
                            <Badge bg={item.smsDeliveryStatus === 'delivered' ? 'success' : 'danger'}>
                              {item.smsDeliveryStatus.toUpperCase()}
                            </Badge>
                          </td>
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
    </Container>
  );
};

export default ParentCommunication;
