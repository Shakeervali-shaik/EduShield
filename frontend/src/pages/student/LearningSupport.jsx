import React, { useState, useEffect } from 'react';
import { Container as BContainer, Card as BCard, Form, Button, Row, Col, Spinner, Alert, Badge, ListGroup, Modal, Tabs, Tab } from 'react-bootstrap';
import { FaBookOpen, FaDownload, FaFilter, FaFileAlt, FaLifeRing, FaPaperPlane, FaComments, FaCheckCircle, FaUserCheck } from 'react-icons/fa';
import api from '../../services/api';

const LearningSupport = () => {
  const [resources, setResources] = useState([]);
  const [helpRequests, setHelpRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters for resources
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedCreator, setSelectedCreator] = useState('');

  // Help Request Modal State
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [helpSubject, setHelpSubject] = useState('');
  const [helpMessage, setHelpMessage] = useState('');
  const [helpSubmitting, setHelpSubmitting] = useState(false);

  // Active help request chat state
  const [activeRequest, setActiveRequest] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setError('');
    try {
      const [resRes, helpRes] = await Promise.all([
        api.get('/performance/resources/student'),
        api.get('/performance/help-requests/student')
      ]);
      setResources(resRes.data || []);
      setHelpRequests(helpRes.data || []);
    } catch (err) {
      setError('Failed to load learning support database.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateHelpRequest = async (e) => {
    e.preventDefault();
    if (!helpSubject.trim() || !helpMessage.trim()) return;
    setHelpSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/performance/help-requests', {
        subject: helpSubject,
        message: helpMessage
      });
      setSuccess('Help request submitted successfully! Faculty and mentors have been notified.');
      setHelpSubject('');
      setHelpMessage('');
      setShowHelpModal(false);
      
      // Refresh list
      const helpRes = await api.get('/performance/help-requests/student');
      setHelpRequests(helpRes.data || []);
    } catch (err) {
      setError('Failed to submit academic support request.');
    } finally {
      setHelpSubmitting(false);
    }
  };

  const handleSendHelpReply = async (e) => {
    e.preventDefault();
    if (!chatMessage.trim() || !activeRequest) return;
    setChatLoading(true);
    try {
      const res = await api.post(`/performance/help-requests/${activeRequest._id}/reply`, {
        message: chatMessage
      });
      setActiveRequest(res.data);
      setChatMessage('');
      
      // Update roster
      const helpRes = await api.get('/performance/help-requests/student');
      setHelpRequests(helpRes.data || []);
    } catch (err) {
      setError('Failed to post reply.');
    } finally {
      setChatLoading(false);
    }
  };

  // Directories partitioned by tab
  const subjects = [...new Set(resources.map(r => r.subject))].filter(Boolean);
  const types = [...new Set(resources.map(r => r.type))].filter(Boolean);
  const creators = [...new Set(resources.map(r => r.creator?.name))].filter(Boolean);

  const filteredResources = resources.filter(r => {
    const matchSubj = selectedSubject ? r.subject === selectedSubject : true;
    const matchType = selectedType ? r.type === selectedType : true;
    const matchCreator = selectedCreator ? r.creator?.name === selectedCreator : true;
    return matchSubj && matchType && matchCreator;
  });

  if (loading) return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <BContainer className="py-5 text-start">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold text-dark mb-1">Learning Support Desk</h2>
          <p className="text-muted mb-0">Browse resources from your teachers and advisors, or query academic support request desks.</p>
        </div>
        <Button variant="primary" onClick={() => setShowHelpModal(true)} className="fw-bold px-4 py-2 rounded-3">
          <FaLifeRing className="me-2" /> Request Academic Help
        </Button>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible>{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      <Tabs defaultActiveKey="resources" className="mb-4 custom-support-tabs bg-white p-2 rounded shadow-sm border-0">
        {/* TAB 1: SUPPORT RESOURCES */}
        <Tab eventKey="resources" title={<span><FaBookOpen className="me-1" /> Guidance & Support Sheets</span>}>
          {/* Filters */}
          <BCard className="border-0 shadow-sm rounded-4 p-4 bg-white mb-4">
            <BCard.Body className="p-0">
              <Row className="g-3">
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Subject Filter</Form.Label>
                    <Form.Select 
                      value={selectedSubject} 
                      onChange={(e) => setSelectedSubject(e.target.value)}
                      className="bg-light border-light rounded-3"
                    >
                      <option value="">All Subjects</option>
                      {subjects.map((sub, idx) => (
                        <option key={idx} value={sub}>{sub}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Resource Type</Form.Label>
                    <Form.Select 
                      value={selectedType} 
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="bg-light border-light rounded-3"
                    >
                      <option value="">All Types</option>
                      {types.map((t, idx) => (
                        <option key={idx} value={t}>{t}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Author / Advisor</Form.Label>
                    <Form.Select 
                      value={selectedCreator} 
                      onChange={(e) => setSelectedCreator(e.target.value)}
                      className="bg-light border-light rounded-3"
                    >
                      <option value="">All Authors</option>
                      {creators.map((c, idx) => (
                        <option key={idx} value={c}>{c}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>
            </BCard.Body>
          </BCard>

          {/* Resources Log */}
          {filteredResources.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <FaBookOpen size={48} className="mb-3 text-secondary" style={{ opacity: 0.3 }} />
              <h5>No Support Materials</h5>
              <p className="small mb-0">Advisors and course teachers have not uploaded any strategies or challenge logs.</p>
            </div>
          ) : (
            <Row className="g-4">
              {filteredResources.map(res => (
                <Col key={res._id} md={6} lg={4}>
                  <BCard className="border-0 shadow-sm rounded-4 bg-white h-100 hover-shadow transition-all">
                    <BCard.Body className="p-4 d-flex flex-column justify-content-between h-100">
                      <div>
                        <div className="d-flex justify-content-between align-items-start mb-3">
                          <Badge bg="primary" className="py-2 px-3 rounded-pill small">{res.type}</Badge>
                          <small className="text-muted">{new Date(res.createdAt).toLocaleDateString()}</small>
                        </div>
                        <h5 className="fw-bold text-dark mb-1 text-truncate" title={res.title}>{res.title}</h5>
                        <div className="text-success small fw-semibold mb-2">{res.subject}</div>
                        <p className="text-muted small mb-3">{res.description || 'No description provided.'}</p>
                      </div>
                      <div className="border-top pt-3 mt-2 d-flex justify-content-between align-items-center">
                        <div>
                          <small className="text-muted d-block" style={{ fontSize: '11px' }}>UPLOADED BY</small>
                          <span className="fw-semibold text-dark small">{res.creator?.name} ({res.creatorRole.toUpperCase()})</span>
                        </div>
                        {res.fileUrl ? (
                          <Button 
                            variant="primary" 
                            size="sm" 
                            href={`http://localhost:5000${res.fileUrl}`} 
                            target="_blank" 
                            rel="noreferrer"
                            className="rounded-circle p-2 d-flex align-items-center justify-content-center"
                          >
                            <FaDownload size={12} />
                          </Button>
                        ) : res.link ? (
                          <Button 
                            variant="outline-primary" 
                            size="sm" 
                            href={res.link} 
                            target="_blank" 
                            rel="noreferrer"
                            className="rounded-pill px-3 py-1"
                          >
                            View Link
                          </Button>
                        ) : null}
                      </div>
                    </BCard.Body>
                  </BCard>
                </Col>
              ))}
            </Row>
          )}
        </Tab>

        {/* TAB 2: HELP DESK INBOX */}
        <Tab eventKey="help" title={<span><FaComments className="me-1" /> Help Request Workspace</span>}>
          <Row className="g-4">
            <Col lg={4}>
              <BCard className="border-0 shadow-sm rounded-4 bg-white p-4 h-100" style={{ maxHeight: '520px', overflowY: 'auto' }}>
                <h6 className="fw-bold mb-3">Struggling Topics & Queries</h6>
                <ListGroup variant="flush">
                  {helpRequests.length === 0 ? (
                    <p className="text-muted text-center py-4 small">No help requests created yet.</p>
                  ) : (
                    helpRequests.map(req => (
                      <ListGroup.Item 
                        key={req._id}
                        active={activeRequest?._id === req._id}
                        onClick={() => setActiveRequest(req)}
                        className="border-0 rounded-3 mb-2 p-3 text-start chat-contact-item"
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="fw-semibold small">{req.subject}</span>
                          <Badge bg={req.status === 'Resolved' ? 'success' : 'warning'} text={req.status !== 'Resolved' ? 'dark' : ''}>
                            {req.status}
                          </Badge>
                        </div>
                        <p className="text-muted small text-truncate mb-0" style={{ fontSize: '12px' }}>{req.message}</p>
                      </ListGroup.Item>
                    ))
                  )}
                </ListGroup>
              </BCard>
            </Col>

            <Col lg={8}>
              <BCard className="border-0 shadow-sm rounded-4 bg-white overflow-hidden" style={{ minHeight: '520px' }}>
                {activeRequest ? (
                  <div className="d-flex flex-column h-100" style={{ height: '520px' }}>
                    {/* Header */}
                    <BCard.Header className="bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
                      <div>
                        <h6 className="fw-bold mb-0 text-dark">Subject: {activeRequest.subject}</h6>
                        <small className="text-muted">Query Desk Workspace</small>
                      </div>
                      <Badge bg={activeRequest.status === 'Resolved' ? 'success' : 'warning'}>{activeRequest.status}</Badge>
                    </BCard.Header>

                    {/* Chat Logs */}
                    <BCard.Body className="p-4 overflow-auto flex-grow-1 bg-light d-flex flex-column">
                      {/* Student's Original Help Query */}
                      <div className="d-flex mb-4 justify-content-start">
                        <div className="p-3 rounded-3 shadow-sm border bg-white text-dark" style={{ maxWidth: '80%' }}>
                          <span className="fw-bold d-block mb-1 text-secondary" style={{ fontSize: '10px' }}>YOUR ORIGINAL QUERY</span>
                          <div>{activeRequest.message}</div>
                          <small className="text-muted mt-2 d-block" style={{ fontSize: '9px' }}>
                            {new Date(activeRequest.createdAt).toLocaleString()}
                          </small>
                        </div>
                      </div>

                      {/* Instructor/Advisor replies */}
                      {(activeRequest.responses || []).map((rep, idx) => {
                        const isMe = rep.sender === undefined 
                          ? false // fallback
                          : rep.sender._id === undefined 
                            ? rep.sender === activeRequest.student
                            : rep.sender._id === activeRequest.student;
                        return (
                          <div key={idx} className={`d-flex mb-3 ${isMe ? 'justify-content-end' : 'justify-content-start'}`}>
                            <div 
                              className={`p-3 rounded-3 shadow-sm border ${isMe ? 'bg-primary text-white' : 'bg-white text-dark'}`}
                              style={{ maxWidth: '75%' }}
                            >
                              <span className={`fw-bold d-block mb-1 ${isMe ? 'text-white-50' : 'text-success'}`} style={{ fontSize: '10px' }}>
                                {isMe ? 'YOU' : `${rep.sender?.name || 'Instructor'} (${rep.senderRole.toUpperCase()})`}
                              </span>
                              <div>{rep.message}</div>
                              <small className={`${isMe ? 'text-white-50' : 'text-muted'} mt-1 d-block`} style={{ fontSize: '9px' }}>
                                {new Date(rep.createdAt || new Date()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </small>
                            </div>
                          </div>
                        );
                      })}
                    </BCard.Body>

                    {/* Composer */}
                    <BCard.Footer className="bg-white border-top p-3">
                      <Form onSubmit={handleSendHelpReply} className="d-flex gap-2">
                        <Form.Control 
                          type="text" 
                          placeholder="Type reply to instructor / mentor..."
                          value={chatMessage}
                          onChange={(e) => setChatMessage(e.target.value)}
                          required
                          className="rounded-3 border py-2"
                        />
                        <Button variant="primary" type="submit" disabled={chatLoading} className="px-4 py-2 rounded-3">
                          <FaPaperPlane />
                        </Button>
                      </Form>
                    </BCard.Footer>
                  </div>
                ) : (
                  <BCard.Body className="d-flex align-items-center justify-content-center text-muted text-center py-5">
                    <div>
                      <FaComments size={40} className="mb-3 text-secondary" />
                      <h5>No Open Query Selected</h5>
                      <p className="small mb-0">Select an existing help request from the list or click "Request Academic Help" to start a new inquiry.</p>
                    </div>
                  </BCard.Body>
                )}
              </BCard>
            </Col>
          </Row>
        </Tab>
      </Tabs>

      {/* New Help Request Modal */}
      <Modal show={showHelpModal} onHide={() => setShowHelpModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold text-dark">Submit Support Request</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleCreateHelpRequest}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Struggling Subject</Form.Label>
              <Form.Control 
                type="text"
                placeholder="e.g. Data Structures, Java Programming"
                value={helpSubject}
                onChange={(e) => setHelpSubject(e.target.value)}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Explain your difficulty</Form.Label>
              <Form.Control 
                as="textarea"
                rows={4}
                placeholder="Detail what topic or assignment you need tutoring on..."
                value={helpMessage}
                onChange={(e) => setHelpMessage(e.target.value)}
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowHelpModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={helpSubmitting}>
              {helpSubmitting ? 'Submitting...' : 'Send Help Request'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
        .hover-shadow { transition: transform 0.2s, box-shadow 0.2s; }
        .hover-shadow:hover { transform: translateY(-3px); box-shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.08) !important; }
        .chat-contact-item { transition: all 0.2s; }
        .chat-contact-item:hover { background-color: #f1f3f5 !important; }
        .chat-contact-item.active { background-color: #0d6efd !important; color: #fff !important; }
        .chat-contact-item.active .text-muted { color: #f8f9fa !important; }
        .custom-support-tabs .nav-link { color: #495057; border: 0 !important; font-weight: 600; padding: 0.75rem 1.25rem; border-radius: 8px; margin-right: 4px; transition: all 0.2s; }
        .custom-support-tabs .nav-link.active { background-color: #0d6efd !important; color: #fff !important; }
      `}} />
    </BContainer>
  );
};

export default LearningSupport;
