import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Form, Button, Tabs, Tab, Badge, Spinner, Alert, ListGroup, InputGroup } from 'react-bootstrap';
import { FaComments, FaSearch, FaFilter, FaPaperPlane, FaUserGraduate, FaUserTie, FaCheckDouble } from 'react-icons/fa';
import api from '../../services/api';

const MentorCommunication = () => {
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Navigation / Tabs
  const [activeTab, setActiveTab] = useState('students');
  const [selectedUser, setSelectedUser] = useState(null);
  const [messageText, setMessageText] = useState('');

  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const emojis = ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚','😋','😛','😝','😜','🤪','🤨','🧐','🤓','😎','🤩','🥳','😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤬','🤯','😳','🥵','🥶','😱','😨','😰','😥','😓','🤗','🤔','🤭','🤫','🤥','😶','😐','😑','😬','🙄','😯','😦','😧','😮','😲','🥱','😴','🤤','😪','😵','🤐','🥴','🤢','🤮','🤧','😷','🤒','🤕','🤑','🤠','😈','👿','👹','👺','🤡','💩','👻','💀','☠️','👽','👾','🤖','🎃','😺','😸','😻','😼','😽','🙀','😿','😾','👋','👍','👎','👊','👏','🙌','🙏','❤️','✨','⭐'];
  
  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [sectionsList, setSectionsList] = useState([]);

  // Auto-scroll ref
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, selectedUser]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [usersRes, messagesRes, sectionsRes] = await Promise.all([
        api.get('/mentor/sections/users'),
        api.get('/mentor/messages'),
        api.get('/mentor/sections')
      ]);
      setUsers(usersRes.data);
      setMessages(messagesRes.data);
      setSectionsList(sectionsRes.data);
      setError('');
    } catch (err) {
      setError('Failed to load communication roster or message history.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedUser) return;

    setMsgLoading(true);
    try {
      if (selectedUser.role === 'student') {
        // Send message to student using their Profile ID
        await api.post(`/mentor/students/${selectedUser.profileId}/message`, {
          message: messageText
        });
      } else {
        // Send message to faculty using their Profile ID and Section ID
        await api.post(`/mentor/faculty/${selectedUser.profileId}/message`, {
          message: messageText,
          sectionId: selectedUser.sectionId
        });
      }

      setMessageText('');
      // Reload message history
      const msgRes = await api.get('/mentor/messages');
      setMessages(msgRes.data);
    } catch (err) {
      setError('Failed to send message.');
    } finally {
      setMsgLoading(false);
    }
  };

  // Filter users based on active tab, search, and section filters
  const getFilteredUsers = () => {
    return users.filter(u => {
      const matchesRole = u.role === (activeTab === 'students' ? 'student' : 'faculty');
      const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            u.username.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSection = activeTab === 'students' && selectedSection 
        ? u.sectionName === selectedSection 
        : true;
      return matchesRole && matchesSearch && matchesSection;
    });
  };

  // Filter messages for active chat
  const getActiveConversation = () => {
    if (!selectedUser) return [];
    
    return messages.filter(m => {
      // Message belongs to chat if receiver matches selectedUser._id OR sender matches selectedUser._id
      const matchesSenderReceiver = (m.sender?._id === selectedUser._id || m.receiver?._id === selectedUser._id);
      return matchesSenderReceiver;
    }).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // Chronological order
  };

  const handleUserSelect = (userItem) => {
    setSelectedUser(userItem);
    setError('');
  };

  const handleTabChange = (key) => {
    setActiveTab(key);
    setSelectedUser(null);
    setSearchTerm('');
    setSelectedSection('');
  };

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Opening communication channels...</p>
      </Container>
    );
  }

  const activeChat = getActiveConversation();
  const filteredUsersList = getFilteredUsers();

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">
          <FaComments className="text-primary me-2" /> Section Communication
        </h2>
        <p className="text-muted">Broadcast statements or start secure role-based chats with Students and Faculty.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="rounded-3 shadow-sm border-0">{error}</Alert>}

      <Card className="border-0 shadow-sm rounded-4 overflow-hidden" style={{ height: '70vh' }}>
        <Row className="g-0 h-100">
          {/* Left panel: Contacts list */}
          <Col md={4} className="border-end border-light h-100 d-flex flex-column bg-white">
            <div className="p-3 border-bottom border-light bg-light-subtle">
              <Tabs activeKey={activeTab} onSelect={handleTabChange} className="border-0 nav-justified mb-3 custom-tabs">
                <Tab eventKey="students" title={<span><FaUserGraduate className="me-1" /> Students</span>} />
                <Tab eventKey="faculty" title={<span><FaUserTie className="me-1" /> Faculty</span>} />
              </Tabs>

              {/* Search input */}
              <InputGroup className="mb-2 shadow-sm rounded-3 overflow-hidden border border-light">
                <InputGroup.Text className="bg-white border-0">
                  <FaSearch className="text-muted small" />
                </InputGroup.Text>
                <Form.Control 
                  type="text" 
                  placeholder={`Search ${activeTab}...`} 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border-0 bg-white small"
                  style={{ fontSize: '14px' }}
                />
              </InputGroup>

              {/* Section selector for students */}
              {activeTab === 'students' && (
                <Form.Select 
                  value={selectedSection} 
                  onChange={(e) => setSelectedSection(e.target.value)} 
                  className="rounded-3 shadow-none border-light-subtle small"
                  style={{ fontSize: '13px' }}
                >
                  <option value="">All My Sections</option>
                  {sectionsList.map(s => (
                    <option key={s._id} value={`${s.className} - ${s.sectionName}`}>{s.className} - {s.sectionName}</option>
                  ))}
                </Form.Select>
              )}
            </div>

            {/* Contacts scroll list */}
            <div className="flex-grow-1 overflow-auto" style={{ maxHeight: '100%' }}>
              <ListGroup variant="flush">
                {filteredUsersList.length === 0 ? (
                  <div className="text-center py-5 text-muted small">No contacts found.</div>
                ) : (
                  filteredUsersList.map(u => (
                    <ListGroup.Item 
                      key={u._id} 
                      action 
                      active={selectedUser?._id === u._id}
                      onClick={() => handleUserSelect(u)}
                      className={`px-4 py-3 border-0 border-bottom border-light align-items-center d-flex justify-content-between ${
                        selectedUser?._id === u._id ? 'bg-primary-subtle border-start border-4 border-primary' : ''
                      }`}
                    >
                      <div className="text-start">
                        <div className={`fw-bold ${selectedUser?._id === u._id ? 'text-primary' : 'text-dark'}`}>{u.name}</div>
                        <small className="text-muted block text-truncate" style={{ maxWidth: '200px' }}>
                          {u.username} | {u.sectionName}
                        </small>
                      </div>
                      {u.role === 'faculty' && (
                        <Badge bg="info" className="fw-normal">Faculty</Badge>
                      )}
                    </ListGroup.Item>
                  ))
                )}
              </ListGroup>
            </div>
          </Col>

          {/* Right panel: Active chat window */}
          <Col md={8} className="h-100 d-flex flex-column bg-light-subtle">
            {selectedUser ? (
              <>
                {/* Chat window header */}
                <div className="p-3 bg-white border-bottom border-light d-flex align-items-center justify-content-between shadow-sm">
                  <div>
                    <h5 className="mb-0 fw-bold text-dark">{selectedUser.name}</h5>
                    <small className="text-muted">Username: {selectedUser.username} | {selectedUser.sectionName}</small>
                  </div>
                  <Badge bg={selectedUser.role === 'student' ? 'secondary' : 'info'} className="px-3 py-2 rounded-pill">
                    {selectedUser.role === 'student' ? 'Student' : 'Faculty Member'}
                  </Badge>
                </div>

                {/* Conversation message bubbles */}
                <div className="flex-grow-1 p-4 overflow-auto d-flex flex-column gap-3" style={{ maxHeight: '100%' }}>
                  {activeChat.length === 0 ? (
                    <div className="text-center my-auto text-muted small">
                      💬 Start your conversation with {selectedUser.name} below.
                    </div>
                  ) : (
                    activeChat.map((m, idx) => {
                      const isMe = m.senderRole === 'mentor';
                      return (
                        <div 
                          key={m._id || idx} 
                          className={`d-flex flex-column ${isMe ? 'align-items-end' : 'align-items-start'}`}
                        >
                          <div 
                            className={`p-3 rounded-4 shadow-sm max-w-75 ${
                              isMe ? 'bg-primary text-white rounded-tr-0' : 'bg-white text-dark rounded-tl-0'
                            }`}
                            style={{ maxWidth: '70%', borderRadius: '16px' }}
                          >
                            <div className="small mb-1 font-semibold">{m.message}</div>
                            <div className={`d-flex align-items-center justify-content-end gap-1 mt-1 ${isMe ? 'text-white-50' : 'text-muted'}`} style={{ fontSize: '10px' }}>
                              <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              {isMe && <FaCheckDouble className="text-success-light" />}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Message input bar with inline emoji selector */}
                <div className="p-3 bg-white border-top border-light shadow-sm position-relative">
                  <Form onSubmit={handleSendMessage} className="d-flex gap-2 align-items-center">
                    <div className="position-relative">
                      <Button 
                        type="button" 
                        variant="outline-light" 
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className="rounded-circle p-2 border-light-subtle d-flex align-items-center justify-content-center text-secondary shadow-none"
                        style={{ width: '40px', height: '40px', fontSize: '18px' }}
                      >
                        😀
                      </Button>
                      {showEmojiPicker && (
                        <Card 
                          className="border-0 shadow-lg p-2 position-absolute"
                          style={{
                            bottom: '50px',
                            left: '0',
                            width: '280px',
                            maxHeight: '200px',
                            overflowY: 'auto',
                            zIndex: 1000,
                            borderRadius: '12px'
                          }}
                        >
                          <div className="d-flex flex-wrap gap-2 justify-content-center">
                            {emojis.map(e => (
                              <span 
                                key={e} 
                                onClick={() => {
                                  setMessageText(prev => prev + e);
                                  setShowEmojiPicker(false);
                                }}
                                style={{ cursor: 'pointer', fontSize: '20px', padding: '4px' }}
                                className="emoji-item"
                              >
                                {e}
                              </span>
                            ))}
                          </div>
                        </Card>
                      )}
                    </div>
                    <Form.Control 
                      type="text" 
                      placeholder="Type your message here..." 
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      required 
                      className="rounded-pill shadow-none border-light-subtle px-4"
                      disabled={msgLoading}
                    />
                    <Button variant="primary" type="submit" disabled={msgLoading || !messageText.trim()} className="rounded-circle p-3 d-flex align-items-center justify-content-center shadow" style={{ width: '48px', height: '48px' }}>
                      <FaPaperPlane />
                    </Button>
                  </Form>
                  <style dangerouslySetInnerHTML={{ __html: `
                    .emoji-item:hover { transform: scale(1.2); }
                  `}} />
                </div>
              </>
            ) : (
              <div className="text-center my-auto p-5 text-muted">
                <FaComments className="fs-1 text-primary-subtle mb-3 animate-pulse" />
                <h5 className="fw-bold">No Chat Selected</h5>
                <p className="small mb-0">Select a contact from the roster on the left to start sending messages.</p>
              </div>
            )}
          </Col>
        </Row>
      </Card>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-tabs .nav-link {
          border: 0;
          color: #64748b;
          border-bottom: 2px solid transparent;
          font-weight: 600;
          padding: 8px 16px;
        }
        .custom-tabs .nav-link.active {
          color: #3b82f6;
          border-bottom: 2px solid #3b82f6;
          background: transparent;
        }
        .rounded-tr-0 { border-top-right-radius: 0 !important; }
        .rounded-tl-0 { border-top-left-radius: 0 !important; }
        .text-success-light { color: #86efac; }
      `}} />
    </Container>
  );
};

export default MentorCommunication;
