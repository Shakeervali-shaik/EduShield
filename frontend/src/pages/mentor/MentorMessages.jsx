import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Form, Button, Tabs, Tab, Badge, Spinner, Alert, ListGroup, InputGroup, Modal } from 'react-bootstrap';
import { 
  FaComments, FaSearch, FaPaperPlane, FaUserGraduate, FaUserTie, 
  FaBullhorn, FaSitemap, FaTrash, FaCheckDouble, FaReply 
} from 'react-icons/fa';
import api from '../../services/api';

const MentorMessages = () => {
  // Master lists
  const [sectionsList, setSectionsList] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Active view states
  const [activeTab, setActiveTab] = useState('faculty-chat'); // faculty-chat | faculty-broadcast | student-communication
  
  // Faculty Chat states
  const [facultyList, setFacultyList] = useState([]);
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [facultyChatSearch, setFacultyChatSearch] = useState('');
  
  // Student Communication states
  const [selectedSectionId, setSelectedSectionId] = useState(localStorage.getItem('edushield_active_section') || '');
  const [studentsInSection, setStudentsInSection] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentChatSearch, setStudentChatSearch] = useState('');
  const [isStudentBroadcastMode, setIsStudentBroadcastMode] = useState(false);

  // Common Chat states
  const [chatHistory, setChatHistory] = useState([]);
  const [historySearchTerm, setHistorySearchTerm] = useState('');
  const [messageText, setMessageText] = useState('');
  const [msgLoading, setMsgLoading] = useState(false);
  
  // Broadcast states
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastHistory, setBroadcastHistory] = useState([]);

  // Modals
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedMessageForDelete, setSelectedMessageForDelete] = useState(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedFaculty) {
      loadChatHistory(selectedFaculty.user?._id);
    }
  }, [selectedFaculty]);

  useEffect(() => {
    if (selectedStudent) {
      loadChatHistory(selectedStudent.user?._id);
    }
  }, [selectedStudent]);

  useEffect(() => {
    if (selectedSectionId) {
      loadSectionStudents(selectedSectionId);
      setSelectedStudent(null);
      setIsStudentBroadcastMode(false);
    }
  }, [selectedSectionId]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, selectedFaculty, selectedStudent, isStudentBroadcastMode]);

  const fetchInitialData = async () => {
    setLoading(true);
    setError('');
    try {
      const [secRes, convoRes] = await Promise.all([
        api.get('/mentor/sections'),
        api.get('/messages')
      ]);

      const sections = secRes.data || [];
      setSectionsList(sections);
      setConversations(convoRes.data || []);

      // Extract unique faculty from all sections
      const facultyMap = new Map();
      sections.forEach(sec => {
        (sec.faculty || []).forEach(fac => {
          if (fac && fac.user) {
            facultyMap.set(fac.user._id.toString(), fac);
          }
        });
      });
      setFacultyList(Array.from(facultyMap.values()));

      // Load broadcast history from general messages list
      const msgRes = await api.get('/mentor/messages');
      const broadcasts = (msgRes.data || []).filter(m => m.type === 'mentor_to_faculty_broadcast');
      setBroadcastHistory(broadcasts);

      if (sections.length > 0 && !selectedSectionId) {
        setSelectedSectionId(sections[0]._id);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load sections and chat configurations.');
    } finally {
      setLoading(false);
    }
  };

  const loadSectionStudents = async (secId) => {
    try {
      const res = await api.get(`/mentor/sections/${secId}`);
      setStudentsInSection(res.data?.students || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadChatHistory = async (partnerUserId) => {
    if (!partnerUserId) return;
    try {
      const res = await api.get(`/messages/history?partnerId=${partnerUserId}`);
      setChatHistory(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const refreshConversationsAndHistory = async () => {
    const convoRes = await api.get('/messages');
    setConversations(convoRes.data || []);

    if (selectedFaculty) {
      loadChatHistory(selectedFaculty.user?._id);
    } else if (selectedStudent) {
      loadChatHistory(selectedStudent.user?._id);
    }
  };

  // Chat message send
  const handleSendDirectMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    const partner = selectedFaculty ? selectedFaculty : selectedStudent;
    if (!partner) return;

    setMsgLoading(true);
    setError('');
    try {
      await api.post('/messages', {
        receiverId: partner.user?._id,
        message: messageText,
        sectionId: selectedSectionId || undefined
      });
      setMessageText('');
      await refreshConversationsAndHistory();
    } catch (err) {
      setError('Failed to send message');
    } finally {
      setMsgLoading(false);
    }
  };

  // Broadcast to all Faculty
  const handleFacultyBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastText.trim()) return;

    setMsgLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/messages/broadcast', {
        sectionId: sectionsList[0]?._id, // placeholder section to satisfy routing
        targetRole: 'faculty',
        message: broadcastText
      });
      setSuccess('Broadcast announcement successfully sent to all faculty members!');
      setBroadcastText('');
      
      // Reload history
      const msgRes = await api.get('/mentor/messages');
      const broadcasts = (msgRes.data || []).filter(m => m.type === 'mentor_to_faculty_broadcast');
      setBroadcastHistory(broadcasts);
    } catch (err) {
      setError('Failed to dispatch broadcast');
    } finally {
      setMsgLoading(false);
    }
  };

  // Broadcast to all Students in section
  const handleStudentSectionBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastText.trim() || !selectedSectionId) return;

    setMsgLoading(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/messages/broadcast', {
        sectionId: selectedSectionId,
        targetRole: 'student',
        message: broadcastText
      });
      setSuccess('Broadcast successfully dispatched to all students in section!');
      setBroadcastText('');
      setIsStudentBroadcastMode(false);
      await refreshConversationsAndHistory();
    } catch (err) {
      setError('Failed to dispatch section broadcast');
    } finally {
      setMsgLoading(false);
    }
  };

  // Delete message handler
  const handleDeleteMessage = async (deleteType) => {
    if (!selectedMessageForDelete) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/messages/${selectedMessageForDelete._id}`, {
        data: { deleteType }
      });
      setSuccess(deleteType === 'for_everyone' ? 'Message deleted for everyone' : 'Message deleted');
      setShowDeleteModal(false);
      setSelectedMessageForDelete(null);
      await refreshConversationsAndHistory();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete message');
    }
  };

  // Filters
  const filteredFaculty = facultyList.filter(f => {
    const q = facultyChatSearch.toLowerCase();
    return (f.user?.name || '').toLowerCase().includes(q) || (f.department || '').toLowerCase().includes(q);
  });

  const filteredStudents = studentsInSection.filter(s => {
    const q = studentChatSearch.toLowerCase();
    return (s.user?.name || '').toLowerCase().includes(q) || (s.rollNo || '').toLowerCase().includes(q);
  });

  // Local Search chat history
  const filteredChatHistory = chatHistory.filter(msg => {
    const q = historySearchTerm.toLowerCase();
    return (msg.message || '').toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading communication workspace...</p>
      </Container>
    );
  }

  return (
    <Container fluid className="py-4 px-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1 d-flex align-items-center gap-2">
          <FaComments className="text-primary" /> Communications Ecosystem
        </h2>
        <p className="text-muted small">Send direct chats, manage section broadcasts, and execute message deletion actions.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="border-0 shadow-sm mb-4">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="border-0 shadow-sm mb-4">{success}</Alert>}

      <Tabs 
        activeKey={activeTab} 
        onSelect={(k) => { 
          setActiveTab(k); 
          setSelectedFaculty(null); 
          setSelectedStudent(null);
          setIsStudentBroadcastMode(false);
          setHistorySearchTerm('');
        }} 
        className="mb-4 custom-tabs rounded bg-white p-2 shadow-sm border-0"
      >
        {/* 1. FACULTY CHAT MODULE */}
        <Tab eventKey="faculty-chat" title={<span><FaUserTie className="me-1" /> Faculty Chat</span>}>
          <Row className="g-4 align-items-stretch">
            {/* Contacts sidebar */}
            <Col lg={4} className="d-flex flex-column">
              <Card className="border-0 shadow-sm rounded-4 flex-grow-1 bg-white">
                <Card.Body className="p-4 d-flex flex-column h-100" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                  <Form.Group className="mb-3">
                    <InputGroup className="border rounded-3 overflow-hidden">
                      <InputGroup.Text className="bg-transparent border-0 pe-0 text-muted"><FaSearch size={14} /></InputGroup.Text>
                      <Form.Control 
                        type="text" 
                        placeholder="Search Faculty..." 
                        value={facultyChatSearch}
                        onChange={(e) => setFacultyChatSearch(e.target.value)}
                        className="border-0 shadow-none"
                      />
                    </InputGroup>
                  </Form.Group>
                  <ListGroup variant="flush">
                    {filteredFaculty.map(fac => {
                      const isSelected = selectedFaculty && selectedFaculty._id === fac._id;
                      return (
                        <ListGroup.Item 
                          key={fac._id}
                          action
                          onClick={() => setSelectedFaculty(fac)}
                          className={`rounded-3 border-0 mb-2 py-3 px-3 transition-all d-flex align-items-center justify-content-between ${
                            isSelected ? 'bg-primary text-white shadow-sm' : 'bg-light hover-bg'
                          }`}
                        >
                          <div className="overflow-hidden">
                            <div className="fw-semibold text-truncate">{fac.user?.name}</div>
                            <small className={isSelected ? 'text-white-50' : 'text-muted'}>{fac.department}</small>
                          </div>
                          <Badge bg={isSelected ? 'light' : 'primary'} text={isSelected ? 'primary' : 'light'}>Chat</Badge>
                        </ListGroup.Item>
                      );
                    })}
                  </ListGroup>
                </Card.Body>
              </Card>
            </Col>

            {/* Chat Panel */}
            <Col lg={8} className="d-flex flex-column">
              <Card className="border-0 shadow-sm rounded-4 flex-grow-1 bg-white d-flex flex-column" style={{ minHeight: '500px', maxHeight: '600px', overflow: 'hidden' }}>
                {selectedFaculty ? (
                  renderChatWindow(selectedFaculty.user?.name, `${selectedFaculty.department} • Faculty`, filteredChatHistory)
                ) : (
                  renderPlaceholder('Select a faculty member from the directory to load conversation logs.')
                )}
              </Card>
            </Col>
          </Row>
        </Tab>

        {/* 2. FACULTY BROADCAST MODULE */}
        <Tab eventKey="faculty-broadcast" title={<span><FaBullhorn className="me-1" /> Faculty Broadcast</span>}>
          <Row className="g-4">
            <Col lg={5}>
              <Card className="border-0 shadow-sm rounded-4 bg-white">
                <Card.Header className="bg-light fw-bold py-3">Publish Announcement to All Faculty</Card.Header>
                <Card.Body className="p-4">
                  <Form onSubmit={handleFacultyBroadcast}>
                    <Form.Group className="mb-3">
                      <Form.Label className="small fw-semibold text-muted">Message Broadcast Content</Form.Label>
                      <Form.Control 
                        as="textarea"
                        rows={6}
                        placeholder="Type announcement message to broadcast..."
                        value={broadcastText}
                        onChange={(e) => setBroadcastText(e.target.value)}
                        required
                        className="rounded-3"
                      />
                    </Form.Group>
                    <Button variant="primary" type="submit" disabled={msgLoading} className="w-100 py-2 rounded-3 fw-bold">
                      Publish Faculty Announcement
                    </Button>
                  </Form>
                </Card.Body>
              </Card>
            </Col>

            <Col lg={7}>
              <Card className="border-0 shadow-sm rounded-4 bg-white">
                <Card.Header className="bg-light fw-bold py-3">Faculty Broadcast Logs</Card.Header>
                <Card.Body className="p-4" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {broadcastHistory.length === 0 ? (
                    <p className="text-muted text-center py-5">No announcements dispatched yet.</p>
                  ) : (
                    <ListGroup variant="flush">
                      {broadcastHistory.map(b => (
                        <ListGroup.Item key={b._id} className="py-3 px-0 border-bottom">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="fw-semibold text-dark">Published by {b.sender?.name}</span>
                            <small className="text-muted">{new Date(b.createdAt).toLocaleString()}</small>
                          </div>
                          <div className="text-muted small">{b.message}</div>
                        </ListGroup.Item>
                      ))}
                    </ListGroup>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Tab>

        {/* 3. STUDENT COMMUNICATION MODULE */}
        <Tab eventKey="student-communication" title={<span><FaUserGraduate className="me-1" /> Student Communication</span>}>
          {/* Section Selector Header */}
          <Card className="border-0 shadow-sm rounded-4 mb-4 bg-white">
            <Card.Body className="p-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
              <h6 className="fw-bold mb-0 text-dark d-flex align-items-center gap-2">
                <FaSitemap className="text-primary" /> Filter Section:
              </h6>
              <Form.Select 
                value={selectedSectionId}
                onChange={(e) => setSelectedSectionId(e.target.value)}
                className="rounded-3 shadow-none border"
                style={{ maxWidth: '280px' }}
              >
                <option value="">-- Choose Section --</option>
                {sectionsList.map(s => (
                  <option key={s._id} value={s._id}>{s.className} - {s.sectionName}</option>
                ))}
              </Form.Select>
            </Card.Body>
          </Card>

          {selectedSectionId ? (
            <Row className="g-4 align-items-stretch">
              {/* Left Directory */}
              <Col lg={4} className="d-flex flex-column">
                <Card className="border-0 shadow-sm rounded-4 flex-grow-1 bg-white">
                  <Card.Body className="p-4 d-flex flex-column h-100" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                    <Button 
                      variant="outline-primary"
                      onClick={() => { setIsStudentBroadcastMode(true); setSelectedStudent(null); }}
                      className="w-100 fw-bold py-2 mb-3 rounded-3"
                      active={isStudentBroadcastMode}
                    >
                      <FaBullhorn className="me-1" /> Message All Students
                    </Button>

                    <Form.Group className="mb-3">
                      <InputGroup className="border rounded-3 overflow-hidden">
                        <InputGroup.Text className="bg-transparent border-0 pe-0 text-muted"><FaSearch size={14} /></InputGroup.Text>
                        <Form.Control 
                          type="text" 
                          placeholder="Search Students..." 
                          value={studentChatSearch}
                          onChange={(e) => setStudentChatSearch(e.target.value)}
                          className="border-0 shadow-none"
                        />
                      </InputGroup>
                    </Form.Group>

                    <ListGroup variant="flush">
                      {filteredStudents.map(st => {
                        const isSelected = selectedStudent && selectedStudent._id === st._id;
                        return (
                          <ListGroup.Item 
                            key={st._id}
                            action
                            onClick={() => { setSelectedStudent(st); setIsStudentBroadcastMode(false); }}
                            className={`rounded-3 border-0 mb-2 py-3 px-3 transition-all d-flex align-items-center justify-content-between ${
                              isSelected ? 'bg-primary text-white shadow-sm' : 'bg-light hover-bg'
                            }`}
                          >
                            <div>
                              <div className="fw-semibold text-truncate">{st.user?.name}</div>
                              <small className={isSelected ? 'text-white-50' : 'text-muted'}>{st.rollNo}</small>
                            </div>
                            <Badge bg={isSelected ? 'light' : 'primary'} text={isSelected ? 'primary' : 'light'}>Chat</Badge>
                          </ListGroup.Item>
                        );
                      })}
                    </ListGroup>
                  </Card.Body>
                </Card>
              </Col>

              {/* Chat View */}
              <Col lg={8} className="d-flex flex-column">
                <Card className="border-0 shadow-sm rounded-4 flex-grow-1 bg-white d-flex flex-column" style={{ minHeight: '500px', maxHeight: '600px', overflow: 'hidden' }}>
                  {isStudentBroadcastMode ? (
                    // Section Broadcast
                    <div className="d-flex flex-column h-100 flex-grow-1">
                      <Card.Header className="bg-light border-0 py-3 px-4 d-flex align-items-center gap-2">
                        <FaBullhorn className="text-primary" size={20} />
                        <div>
                          <h6 className="fw-bold mb-0 text-dark">Broadcast to Section Students</h6>
                          <span className="text-muted small">Sends a message to all students assigned to this section.</span>
                        </div>
                      </Card.Header>
                      <Card.Body className="p-4 flex-grow-1 d-flex flex-column">
                        <Form onSubmit={handleStudentSectionBroadcast} className="d-flex flex-column flex-grow-1">
                          <Form.Group className="mb-3 flex-grow-1 d-flex flex-column">
                            <Form.Control 
                              as="textarea"
                              rows={8}
                              placeholder="Type broadcast message for section students..."
                              value={broadcastText}
                              onChange={(e) => setBroadcastText(e.target.value)}
                              required
                              className="rounded-3 flex-grow-1 p-3"
                            />
                          </Form.Group>
                          <div className="text-end">
                            <Button type="submit" variant="primary" disabled={msgLoading} className="px-5 py-2 fw-bold rounded-3">
                              Dispatch Broadcast
                            </Button>
                          </div>
                        </Form>
                      </Card.Body>
                    </div>
                  ) : selectedStudent ? (
                    // Direct Chat
                    renderChatWindow(selectedStudent.user?.name, `Roll No: ${selectedStudent.rollNo} • Student`, filteredChatHistory)
                  ) : (
                    renderPlaceholder('Select a student contact or click section broadcast to initiate chat.')
                  )}
                </Card>
              </Col>
            </Row>
          ) : (
            renderPlaceholder('Choose a section to unlock student communications.')
          )}
        </Tab>
      </Tabs>

      {/* RENDER CHAT WINDOW HELPER METHOD */}
      {/* RENDER PLACEHOLDER HELPER METHOD */}

      {/* DELETE DIALOG MODAL */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered size="sm">
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold fs-5">Delete Message</Modal.Title>
        </Modal.Header>
        <Modal.Body className="pt-2 text-muted small">
          Choose a deletion option. "Delete for Everyone" is available only for messages sent by you within 15 minutes.
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0 d-flex flex-column gap-2">
          <Button variant="danger" className="w-100 rounded-3" onClick={() => handleDeleteMessage('for_me')}>
            Delete For Me
          </Button>
          {selectedMessageForDelete && selectedMessageForDelete.senderRole === 'mentor' && (
            <Button variant="outline-danger" className="w-100 rounded-3" onClick={() => handleDeleteMessage('for_everyone')}>
              Delete For Everyone
            </Button>
          )}
          <Button variant="secondary" className="w-100 rounded-3" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );

  function renderChatWindow(name, details, historyList) {
    return (
      <div className="d-flex flex-column h-100 flex-grow-1 overflow-hidden">
        <Card.Header className="bg-light border-0 py-3 px-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h6 className="fw-bold mb-0 text-dark">{name}</h6>
            <span className="text-muted small">{details}</span>
          </div>
          <div className="d-flex align-items-center gap-2" style={{ maxWidth: '280px' }}>
            <InputGroup size="sm" className="border rounded-pill bg-white overflow-hidden">
              <InputGroup.Text className="bg-transparent border-0 pe-0 text-muted"><FaSearch size={12} /></InputGroup.Text>
              <Form.Control 
                type="text" 
                placeholder="Search history..." 
                value={historySearchTerm}
                onChange={(e) => setHistorySearchTerm(e.target.value)}
                className="border-0 shadow-none text-muted small py-1"
              />
            </InputGroup>
          </div>
        </Card.Header>

        <Card.Body className="p-4 flex-grow-1 overflow-auto d-flex flex-column bg-light-subtle">
          {historyList.length === 0 ? (
            <div className="my-auto text-center text-muted">
              <FaComments size={40} className="mb-2 opacity-50" />
              <p className="small mb-0">No matching messages found in history log.</p>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {historyList.map(msg => {
                const isMe = msg.senderRole === 'mentor';
                const isDeleted = msg.deletedForEveryone;

                return (
                  <div key={msg._id} className={`d-flex flex-column ${isMe ? 'align-items-end' : 'align-items-start'}`}>
                    <div className="d-flex align-items-center gap-2 group-chat-item">
                      {isMe && !isDeleted && (
                        <Button 
                          variant="link" 
                          className="text-danger p-0 opacity-25 hover-opacity-100 delete-btn-hover"
                          onClick={() => { setSelectedMessageForDelete(msg); setShowDeleteModal(true); }}
                        >
                          <FaTrash size={12} />
                        </Button>
                      )}
                      
                      <div 
                        className={`px-3 py-2 rounded-4 text-wrap ${
                          isDeleted 
                            ? 'bg-light text-muted border border-secondary border-dashed font-italic'
                            : (isMe ? 'bg-primary text-white' : 'bg-white text-dark border')
                        }`}
                        style={{ maxWidth: '400px', fontSize: '14px', fontStyle: isDeleted ? 'italic' : 'normal' }}
                      >
                        {msg.message}
                      </div>

                      {!isMe && !isDeleted && (
                        <Button 
                          variant="link" 
                          className="text-danger p-0 opacity-25 hover-opacity-100 delete-btn-hover"
                          onClick={() => { setSelectedMessageForDelete(msg); setShowDeleteModal(true); }}
                        >
                          <FaTrash size={12} />
                        </Button>
                      )}
                    </div>
                    <span className="text-muted small mt-1 px-1" style={{ fontSize: '10px' }}>
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>
          )}
        </Card.Body>

        <Card.Footer className="bg-white border-top p-3">
          <Form onSubmit={handleSendDirectMessage}>
            <InputGroup className="rounded-4 border overflow-hidden">
              <Form.Control 
                type="text" 
                placeholder="Type message here..." 
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                required
                disabled={msgLoading}
                className="border-0 shadow-none py-2 px-3"
              />
              <Button type="submit" variant="primary" disabled={msgLoading || !messageText.trim()} className="px-4">
                <FaPaperPlane />
              </Button>
            </InputGroup>
          </Form>
        </Card.Footer>
        <style dangerouslySetInnerHTML={{ __html: `
          .group-chat-item .delete-btn-hover { display: none; }
          .group-chat-item:hover .delete-btn-hover { display: inline-block; opacity: 0.6; }
          .group-chat-item:hover .delete-btn-hover:hover { opacity: 1; }
        ` }} />
      </div>
    );
  }

  function renderPlaceholder(text) {
    return (
      <div className="my-auto text-center p-5">
        <FaComments className="text-muted mb-3 opacity-25" size={70} />
        <h5 className="fw-bold text-dark">Chat Workspace</h5>
        <p className="text-muted mx-auto small" style={{ maxWidth: '380px' }}>{text}</p>
      </div>
    );
  }
};

export default MentorMessages;
