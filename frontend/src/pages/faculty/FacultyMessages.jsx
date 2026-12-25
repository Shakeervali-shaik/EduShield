import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, ListGroup, InputGroup, Badge, Spinner, Alert, Tabs, Tab, Modal } from 'react-bootstrap';
import { FaUserShield, FaChalkboardTeacher, FaUserGraduate, FaPaperPlane, FaSearch, FaTrash, FaComments, FaBullhorn } from 'react-icons/fa';
import api from '../../services/api';

const FacultyMessages = () => {
  const [contacts, setContacts] = useState([]);
  const [activePartner, setActivePartner] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Search & input
  const [searchText, setSearchText] = useState('');
  const [chatSearchText, setChatSearchText] = useState('');
  const [newMsgText, setNewMsgText] = useState('');
  const [activeTab, setActiveTab] = useState('mentor');

  // Broadcast modal
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastText, setBroadcastText] = useState('');
  const [selectedSectionForBroadcast, setSelectedSectionForBroadcast] = useState('');
  const [facultySections, setFacultySections] = useState([]);

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedMessageForDelete, setSelectedMessageForDelete] = useState(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (activePartner) {
      fetchChatHistory(activePartner._id);
    } else {
      setHistory([]);
    }
  }, [activePartner]);

  const fetchInitialData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch contacts (which are already filtered on backend by section rules!)
      const contactsRes = await api.get('/messages/contacts');
      setContacts(contactsRes.data || []);

      // 2. Fetch assigned sections for broadcast scope
      const sectionsRes = await api.get('/faculty/sections');
      setFacultySections(sectionsRes.data || []);
      if (sectionsRes.data?.length > 0) {
        setSelectedSectionForBroadcast(sectionsRes.data[0]._id);
      }
    } catch (err) {
      setError('Failed to load messages and directory.');
    } finally {
      setLoading(false);
    }
  };

  const fetchChatHistory = async (partnerId) => {
    setHistoryLoading(true);
    try {
      const res = await api.get(`/messages/history?partnerId=${partnerId}`);
      setHistory(res.data || []);
    } catch (err) {
      console.error('Failed to load chat history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!activePartner || !newMsgText.trim()) return;

    try {
      const res = await api.post('/messages', {
        receiverId: activePartner._id,
        message: newMsgText
      });
      setHistory(prev => [...prev, res.data]);
      setNewMsgText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message.');
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastText.trim() || !selectedSectionForBroadcast) return;
    setError('');
    setSuccess('');
    try {
      await api.post('/messages/broadcast', {
        sectionId: selectedSectionForBroadcast,
        targetRole: 'student',
        message: broadcastText
      });
      setSuccess('Section broadcast sent successfully!');
      setBroadcastText('');
      setShowBroadcastModal(false);
    } catch (err) {
      setError('Failed to dispatch section broadcast.');
    }
  };

  const handleDeleteMessage = async () => {
    if (!selectedMessageForDelete) return;
    try {
      await api.delete(`/messages/${selectedMessageForDelete._id}`, {
        data: { deleteType: 'for_me' }
      });
      setSuccess('Message deleted.');
      if (activePartner) {
        fetchChatHistory(activePartner._id);
      }
      setShowDeleteModal(false);
      setSelectedMessageForDelete(null);
    } catch (err) {
      setError('Failed to delete message.');
    }
  };

  // Directories partitioned by tab
  const mentorsList = contacts.filter(c => c.role === 'mentor' && c.name.toLowerCase().includes(searchText.toLowerCase()));
  const peersList = contacts.filter(c => c.role === 'faculty' && c.name.toLowerCase().includes(searchText.toLowerCase()));
  const studentsList = contacts.filter(c => c.role === 'student' && c.name.toLowerCase().includes(searchText.toLowerCase()));

  // Filter direct chat history based on search query
  const filteredHistory = history.filter(h => 
    h.message.toLowerCase().includes(chatSearchText.toLowerCase())
  );

  return (
    <Container className="py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold text-dark mb-1">Faculty Message Board</h2>
          <p className="text-muted mb-0">Direct chats with section advisors, peer colleagues, and assigned course students.</p>
        </div>
        <Button variant="primary" onClick={() => setShowBroadcastModal(true)} className="fw-bold px-4 py-2 rounded-3">
          <FaBullhorn className="me-2" /> Section Broadcast
        </Button>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="border-0 shadow-sm mb-4">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="border-0 shadow-sm mb-4">{success}</Alert>}

      {loading ? (
        <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>
      ) : (
        <Row className="g-4">
          <Col lg={4}>
            <Card className="border-0 shadow-sm rounded-4 bg-white p-4" style={{ minHeight: '520px' }}>
              <Form.Group className="mb-3">
                <InputGroup className="bg-light rounded-3 overflow-hidden border">
                  <InputGroup.Text className="bg-transparent border-0"><FaSearch className="text-muted" /></InputGroup.Text>
                  <Form.Control 
                    type="text" 
                    placeholder="Search directory..." 
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    className="bg-transparent border-0 py-2 small"
                  />
                </InputGroup>
              </Form.Group>

              <Tabs 
                activeKey={activeTab} 
                onSelect={(k) => { setActiveTab(k); setActivePartner(null); }} 
                className="mb-3 border-0 custom-msg-tabs bg-light p-1 rounded-3"
              >
                {/* 1. MENTOR TAB */}
                <Tab eventKey="mentor" title={<span><FaUserShield className="me-1" /> Mentor</span>}>
                  <ListGroup variant="flush" className="overflow-auto" style={{ maxHeight: '360px' }}>
                    {mentorsList.length === 0 ? (
                      <p className="text-muted text-center py-4 small">No assigned section mentors.</p>
                    ) : (
                      mentorsList.map(mentor => (
                        <ListGroup.Item 
                          key={mentor._id} 
                          active={activePartner?._id === mentor._id}
                          onClick={() => setActivePartner(mentor)}
                          className="border-0 rounded-3 mb-2 p-3 text-start chat-contact-item"
                          style={{ cursor: 'pointer' }}
                        >
                          <div className="fw-semibold">{mentor.name}</div>
                          <small className="text-muted small d-block">{mentor.details || 'Section Advisor'}</small>
                        </ListGroup.Item>
                      ))
                    )}
                  </ListGroup>
                </Tab>

                {/* 2. FACULTY TAB */}
                <Tab eventKey="faculty" title={<span><FaChalkboardTeacher className="me-1" /> Faculty</span>}>
                  <ListGroup variant="flush" className="overflow-auto" style={{ maxHeight: '360px' }}>
                    {peersList.length === 0 ? (
                      <p className="text-muted text-center py-4 small">No peer section colleagues found.</p>
                    ) : (
                      peersList.map(peer => (
                        <ListGroup.Item 
                          key={peer._id} 
                          active={activePartner?._id === peer._id}
                          onClick={() => setActivePartner(peer)}
                          className="border-0 rounded-3 mb-2 p-3 text-start chat-contact-item"
                          style={{ cursor: 'pointer' }}
                        >
                          <div className="fw-semibold">{peer.name}</div>
                          <small className="text-muted small d-block">{peer.details || 'Faculty Colleague'}</small>
                        </ListGroup.Item>
                      ))
                    )}
                  </ListGroup>
                </Tab>

                {/* 3. STUDENTS TAB */}
                <Tab eventKey="students" title={<span><FaUserGraduate className="me-1" /> Students</span>}>
                  <ListGroup variant="flush" className="overflow-auto" style={{ maxHeight: '360px' }}>
                    {studentsList.length === 0 ? (
                      <p className="text-muted text-center py-4 small">No section students assigned.</p>
                    ) : (
                      studentsList.map(student => (
                        <ListGroup.Item 
                          key={student._id} 
                          active={activePartner?._id === student._id}
                          onClick={() => setActivePartner(student)}
                          className="border-0 rounded-3 mb-2 p-3 text-start chat-contact-item"
                          style={{ cursor: 'pointer' }}
                        >
                          <div className="fw-semibold">{student.name}</div>
                          <small className="text-muted small d-block">Roll: {student.details || 'Student'}</small>
                        </ListGroup.Item>
                      ))
                    )}
                  </ListGroup>
                </Tab>
              </Tabs>
            </Card>
          </Col>

          <Col lg={8}>
            <Card className="border-0 shadow-sm rounded-4 bg-white overflow-hidden" style={{ minHeight: '520px' }}>
              {activePartner ? (
                <div className="d-flex flex-column h-100" style={{ height: '520px' }}>
                  {/* Chat Header */}
                  <Card.Header className="bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
                    <div>
                      <h6 className="fw-bold mb-0 text-dark">{activePartner.name}</h6>
                      <small className="text-muted">
                        {activePartner.role === 'mentor' ? 'Section Mentor' : activePartner.role === 'faculty' ? 'Faculty Colleague' : 'Course Student'}
                      </small>
                    </div>
                    <Form.Group className="mb-0" style={{ maxWidth: '180px' }}>
                      <InputGroup size="sm" className="bg-light rounded border">
                        <InputGroup.Text className="bg-transparent border-0"><FaSearch size={10} /></InputGroup.Text>
                        <Form.Control 
                          type="text" 
                          placeholder="Search chat..." 
                          value={chatSearchText}
                          onChange={(e) => setChatSearchText(e.target.value)}
                          className="bg-transparent border-0 small"
                        />
                      </InputGroup>
                    </Form.Group>
                  </Card.Header>

                  {/* Chat Logs */}
                  <Card.Body className="p-4 overflow-auto flex-grow-1 bg-light d-flex flex-column">
                    {historyLoading ? (
                      <div className="text-center my-auto"><Spinner animation="border" variant="secondary" /></div>
                    ) : filteredHistory.length === 0 ? (
                      <div className="text-center my-auto text-muted small">No message history. Write your query below to chat.</div>
                    ) : (
                      filteredHistory.map(msg => {
                        const isMe = msg.sender?._id === undefined 
                          ? msg.sender === activePartner._id ? false : true
                          : msg.sender._id === activePartner._id ? false : true;
                        return (
                          <div key={msg._id} className={`d-flex mb-3 ${isMe ? 'justify-content-end' : 'justify-content-start'}`}>
                            <div 
                              className={`p-3 rounded-3 shadow-sm border position-relative ${isMe ? 'bg-primary text-white' : 'bg-white text-dark'}`}
                              style={{ maxWidth: '70%' }}
                            >
                              <div>{msg.message}</div>
                              <div className="d-flex justify-content-between align-items-center mt-2">
                                <small style={{ fontSize: '9px', opacity: 0.8 }}>
                                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </small>
                                <Button 
                                  variant="link" 
                                  className={`p-0 ms-3 border-0 ${isMe ? 'text-white-50' : 'text-muted'}`}
                                  onClick={() => { setSelectedMessageForDelete(msg); setShowDeleteModal(true); }}
                                  style={{ textDecoration: 'none' }}
                                >
                                  <FaTrash size={10} />
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </Card.Body>

                  {/* Composer */}
                  <Card.Footer className="bg-white border-top p-3">
                    <Form onSubmit={handleSendMessage} className="d-flex gap-2">
                      <Form.Control 
                        type="text" 
                        placeholder={`Type a message to ${activePartner.name}...`}
                        value={newMsgText}
                        onChange={(e) => setNewMsgText(e.target.value)}
                        required
                        className="rounded-3 border py-2"
                      />
                      <Button variant="primary" type="submit" className="px-4 py-2 rounded-3">
                        <FaPaperPlane />
                      </Button>
                    </Form>
                  </Card.Footer>
                </div>
              ) : (
                <Card.Body className="d-flex align-items-center justify-content-center text-muted text-center py-5">
                  <div>
                    <FaComments size={40} className="mb-3 text-secondary" />
                    <h5>No Conversation Open</h5>
                    <p className="small mb-0">Select a section advisor, peer colleague, or assigned student from the left directory to chat.</p>
                  </div>
                </Card.Body>
              )}
            </Card>
          </Col>
        </Row>
      )}

      {/* Section Broadcast Modal */}
      <Modal show={showBroadcastModal} onHide={() => setShowBroadcastModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold text-dark">Section Broadcast</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleBroadcast}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Target Section</Form.Label>
              <Form.Select 
                value={selectedSectionForBroadcast}
                onChange={(e) => setSelectedSectionForBroadcast(e.target.value)}
                required
              >
                {facultySections.map(sec => (
                  <option key={sec._id} value={sec._id}>{sec.className} - {sec.sectionName}</option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Broadcast Announcement</Form.Label>
              <Form.Control 
                as="textarea"
                rows={4}
                placeholder="Enter message to broadcast to all students in section..."
                value={broadcastText}
                onChange={(e) => setBroadcastText(e.target.value)}
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowBroadcastModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Send Broadcast</Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered size="sm">
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold h6">Delete Message</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center py-3">
          Delete this message for yourself? This action is permanent.
        </Modal.Body>
        <Modal.Footer className="justify-content-center border-0 pt-0">
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>Cancel</Button>
          <Button variant="danger" onClick={handleDeleteMessage}>Delete</Button>
        </Modal.Footer>
      </Modal>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
        .chat-contact-item { transition: all 0.2s; }
        .chat-contact-item:hover { background-color: #f1f3f5 !important; }
        .chat-contact-item.active { background-color: #0d6efd !important; color: #fff !important; }
        .chat-contact-item.active .text-muted { color: #f8f9fa !important; }
        .custom-msg-tabs .nav-link { color: #495057; border: 0 !important; font-weight: 600; padding: 0.5rem 1rem; border-radius: 6px; margin-right: 4px; transition: all 0.2s; font-size: 13px; }
        .custom-msg-tabs .nav-link.active { background-color: #0d6efd !important; color: #fff !important; }
      `}} />
    </Container>
  );
};

export default FacultyMessages;
