import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Badge, Spinner, Alert, ListGroup, Modal } from 'react-bootstrap';
import { FaPlus, FaComments, FaPaperPlane, FaDownload, FaLifeRing } from 'react-icons/fa';
import api from '../../services/api';

const LearningSupportAdmin = ({ role }) => {
  const [sections, setSections] = useState([]);
  const [resources, setResources] = useState([]);
  const [helpRequests, setHelpRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Upload Form State
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    type: 'Study Plan',
    subject: '',
    sectionId: '',
    link: '',
    file: null
  });
  const [uploadLoading, setUploadLoading] = useState(false);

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
      // 1. Fetch sections to populate dropdown
      let secRes;
      if (role === 'mentor') {
        secRes = await api.get('/mentor/sections');
      } else {
        secRes = await api.get('/faculty/sections');
      }
      setSections(secRes.data || []);
      if (secRes.data?.length > 0) {
        setUploadForm(prev => ({ 
          ...prev, 
          sectionId: secRes.data[0]._id,
          subject: role === 'mentor' ? 'General' : secRes.data[0].facultySubject || ''
        }));
      }

      // 2. Fetch created support resources
      const resourcesRes = await api.get('/performance/resources/faculty');
      setResources(resourcesRes.data || []);

      // 3. Fetch Help Requests
      let helpRes;
      if (role === 'mentor') {
        helpRes = await api.get('/performance/help-requests/mentor');
      } else {
        helpRes = await api.get('/performance/help-requests/faculty');
      }
      setHelpRequests(helpRes.data || []);
    } catch (err) {
      setError('Failed to load support administration boards.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setUploadLoading(true);
    setError('');
    setSuccess('');

    try {
      const fd = new FormData();
      fd.append('title', uploadForm.title);
      fd.append('description', uploadForm.description);
      fd.append('type', uploadForm.type);
      fd.append('subject', uploadForm.subject);
      fd.append('sectionId', uploadForm.sectionId);
      fd.append('link', uploadForm.link);
      if (uploadForm.file) fd.append('file', uploadForm.file);

      await api.post('/performance/resources', fd);
      setSuccess('Academic Support Resource uploaded successfully!');
      setUploadForm(prev => ({
        ...prev,
        title: '',
        description: '',
        link: '',
        file: null
      }));

      // Refresh list
      const resourcesRes = await api.get('/performance/resources/faculty');
      setResources(resourcesRes.data || []);
    } catch (err) {
      setError('Failed to upload support resource.');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!chatMessage.trim() || !activeRequest) return;
    setChatLoading(true);
    try {
      const res = await api.post(`/performance/help-requests/${activeRequest._id}/reply`, {
        message: chatMessage
      });
      setActiveRequest(res.data);
      setChatMessage('');
      
      // Update help lists
      let helpRes;
      if (role === 'mentor') {
        helpRes = await api.get('/performance/help-requests/mentor');
      } else {
        helpRes = await api.get('/performance/help-requests/faculty');
      }
      setHelpRequests(helpRes.data || []);
    } catch (err) {
      setError('Failed to send reply.');
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <Container className="py-5 text-start">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">Learning Support Desk Administrator</h2>
        <p className="text-muted mb-0">Publish study plans, resources, coding sheets, or answer student academic support queries.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible>{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      <Row className="g-4">
        {/* Upload Form Column */}
        <Col lg={4}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2">
              <FaPlus className="text-primary" /> Add Support Resource
            </h5>
            <Form onSubmit={handleUpload}>
              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Class Section</Form.Label>
                <Form.Select 
                  value={uploadForm.sectionId}
                  onChange={(e) => {
                    const sec = sections.find(s => s._id === e.target.value);
                    setUploadForm({
                      ...uploadForm,
                      sectionId: e.target.value,
                      subject: role === 'mentor' ? 'General' : sec?.facultySubject || ''
                    });
                  }}
                  required
                >
                  {sections.map(sec => (
                    <option key={sec._id} value={sec._id}>{sec.className} - {sec.sectionName}</option>
                  ))}
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Subject</Form.Label>
                <Form.Control 
                  type="text" 
                  value={uploadForm.subject} 
                  onChange={(e) => setUploadForm({...uploadForm, subject: e.target.value})}
                  required 
                  className="py-2 bg-light border-light"
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Title</Form.Label>
                <Form.Control 
                  type="text" 
                  placeholder="e.g. Data Structures 5-Week Study Plan"
                  value={uploadForm.title} 
                  onChange={(e) => setUploadForm({...uploadForm, title: e.target.value})}
                  required 
                  className="py-2 bg-light border-light"
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Description</Form.Label>
                <Form.Control 
                  as="textarea"
                  rows={2}
                  placeholder="Explain strategies or instructions..."
                  value={uploadForm.description} 
                  onChange={(e) => setUploadForm({...uploadForm, description: e.target.value})}
                  className="py-2 bg-light border-light"
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Resource Category</Form.Label>
                <Form.Select 
                  value={uploadForm.type}
                  onChange={(e) => setUploadForm({...uploadForm, type: e.target.value})}
                  required
                >
                  {role === 'mentor' ? (
                    <>
                      <option value="Challenge">Learning Challenge</option>
                      <option value="Strategy">Study Strategy</option>
                      <option value="Study Plan">Recommended Roadmap</option>
                    </>
                  ) : (
                    <>
                      <option value="Study Plan">Study Plan</option>
                      <option value="Practice Sheet">Practice Sheet</option>
                      <option value="Coding Exercise">Coding Exercise</option>
                      <option value="Project Task">Project Task</option>
                      <option value="Lab Activity">Lab Activity</option>
                    </>
                  )}
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Web Link Reference (Optional)</Form.Label>
                <Form.Control 
                  type="url" 
                  placeholder="https://..."
                  value={uploadForm.link} 
                  onChange={(e) => setUploadForm({...uploadForm, link: e.target.value})}
                  className="py-2 bg-light border-light"
                />
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Label className="small fw-semibold">Attachment File (Optional)</Form.Label>
                <Form.Control 
                  type="file" 
                  onChange={(e) => setUploadForm({...uploadForm, file: e.target.files[0]})}
                />
              </Form.Group>

              <Button variant="primary" type="submit" disabled={uploadLoading} className="w-100 py-2 rounded-3 fw-bold">
                {uploadLoading ? 'Uploading...' : 'Publish Resource'}
              </Button>
            </Form>
          </Card>
        </Col>

        {/* Help Desk Inbox Panel */}
        <Col lg={8}>
          <Tabs defaultActiveKey="helpRequests" className="mb-4 bg-white p-2 rounded shadow-sm border-0">
            {/* HELP REQUESTS */}
            <Tab eventKey="helpRequests" title={<span><FaLifeRing className="me-1" /> Student Support Queries</span>}>
              <Row className="g-3">
                <Col md={5}>
                  <Card className="border-0 shadow-sm rounded-4 bg-white p-3 h-100" style={{ maxHeight: '480px', overflowY: 'auto' }}>
                    <h6 className="fw-bold mb-3 text-dark">Struggling Students</h6>
                    <ListGroup variant="flush">
                      {helpRequests.length === 0 ? (
                        <p className="text-muted text-center py-4 small">No student support queries submitted.</p>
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
                              <span className="fw-bold small">{req.student?.name}</span>
                              <Badge bg={req.status === 'Resolved' ? 'success' : 'warning'} text={req.status !== 'Resolved' ? 'dark' : ''}>
                                {req.status}
                              </Badge>
                            </div>
                            <div className="text-success small fw-semibold mb-1" style={{ fontSize: '11px' }}>{req.subject}</div>
                            <p className="text-muted small text-truncate mb-0" style={{ fontSize: '12px' }}>{req.message}</p>
                          </ListGroup.Item>
                        ))
                      )}
                    </ListGroup>
                  </Card>
                </Col>

                <Col md={7}>
                  <Card className="border-0 shadow-sm rounded-4 bg-white overflow-hidden" style={{ minHeight: '480px' }}>
                    {activeRequest ? (
                      <div className="d-flex flex-column h-100" style={{ height: '480px' }}>
                        {/* Header */}
                        <Card.Header className="bg-white border-bottom py-3 px-4 d-flex justify-content-between align-items-center">
                          <div>
                            <h6 className="fw-bold mb-0 text-dark">Student: {activeRequest.student?.name}</h6>
                            <small className="text-muted">Subject: {activeRequest.subject}</small>
                          </div>
                          <Badge bg={activeRequest.status === 'Resolved' ? 'success' : 'warning'}>{activeRequest.status}</Badge>
                        </Card.Header>

                        {/* Logs */}
                        <Card.Body className="p-4 overflow-auto flex-grow-1 bg-light d-flex flex-column">
                          <div className="d-flex mb-4 justify-content-start">
                            <div className="p-3 rounded-3 shadow-sm border bg-white text-dark" style={{ maxWidth: '80%' }}>
                              <span className="fw-bold d-block mb-1 text-danger" style={{ fontSize: '10px' }}>STUDENT HELP QUERY</span>
                              <div>{activeRequest.message}</div>
                              <small className="text-muted mt-2 d-block" style={{ fontSize: '9px' }}>
                                {new Date(activeRequest.createdAt).toLocaleString()}
                              </small>
                            </div>
                          </div>

                          {/* Responses */}
                          {(activeRequest.responses || []).map((rep, idx) => {
                            const isMe = rep.sender === undefined 
                              ? false 
                              : rep.sender._id === undefined 
                                ? rep.sender === activeRequest.student
                                : rep.sender._id === activeRequest.student;
                            return (
                              <div key={idx} className={`d-flex mb-3 ${isMe ? 'justify-content-start' : 'justify-content-end'}`}>
                                <div 
                                  className={`p-3 rounded-3 shadow-sm border ${isMe ? 'bg-white text-dark' : 'bg-primary text-white'}`}
                                  style={{ maxWidth: '75%' }}
                                >
                                  <span className={`fw-bold d-block mb-1 ${isMe ? 'text-success' : 'text-white-50'}`} style={{ fontSize: '10px' }}>
                                    {isMe ? `${activeRequest.student?.name || 'Student'}` : 'YOU'}
                                  </span>
                                  <div>{rep.message}</div>
                                  <small className={`${isMe ? 'text-muted' : 'text-white-50'} mt-1 d-block`} style={{ fontSize: '9px' }}>
                                    {new Date(rep.createdAt || new Date()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </small>
                                </div>
                              </div>
                            );
                          })}
                        </Card.Body>

                        {/* Composer */}
                        <Card.Footer className="bg-white border-top p-3">
                          <Form onSubmit={handleSendReply} className="d-flex gap-2">
                            <Form.Control 
                              type="text" 
                              placeholder="Type response back to student..."
                              value={chatMessage}
                              onChange={(e) => setChatMessage(e.target.value)}
                              required
                              className="rounded-3 border py-2"
                            />
                            <Button variant="primary" type="submit" disabled={chatLoading} className="px-4 py-2 rounded-3">
                              <FaPaperPlane />
                            </Button>
                          </Form>
                        </Card.Footer>
                      </div>
                    ) : (
                      <Card.Body className="d-flex align-items-center justify-content-center text-muted text-center py-5">
                        <div>
                          <FaComments size={40} className="mb-3 text-secondary" />
                          <h5>No Query Open</h5>
                          <p className="small mb-0">Select a student query on the left to start tutoring counseling chats.</p>
                        </div>
                      </Card.Body>
                    )}
                  </Card>
                </Col>
              </Row>
            </Tab>

            {/* LIST OF RESOURCES */}
            <Tab eventKey="uploadedResources" title={<span><FaClipboardList className="me-1" /> Published Resources</span>}>
              <Card className="border-0 shadow-sm rounded-4 bg-white p-3">
                {resources.length === 0 ? (
                  <p className="text-muted text-center py-5">No support resources published by you yet.</p>
                ) : (
                  <Table responsive hover className="mb-0">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Section</th>
                        <th>Subject</th>
                        <th>Type</th>
                        <th>File / Link</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resources.map(res => (
                        <tr key={res._id}>
                          <td><strong>{res.title}</strong></td>
                          <td>{res.section?.className} - {res.section?.sectionName}</td>
                          <td>{res.subject}</td>
                          <td><Badge bg="primary">{res.type}</Badge></td>
                          <td>
                            {res.fileUrl ? (
                              <a href={`http://localhost:5000${res.fileUrl}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-link p-0 small">
                                Download File
                              </a>
                            ) : res.link ? (
                              <a href={res.link} target="_blank" rel="noreferrer" className="btn btn-sm btn-link p-0 small">
                                Open Link
                              </a>
                            ) : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card>
            </Tab>
          </Tabs>
        </Col>
      </Row>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
        .chat-contact-item { transition: all 0.2s; }
        .chat-contact-item:hover { background-color: #f1f3f5 !important; }
        .chat-contact-item.active { background-color: #0d6efd !important; color: #fff !important; }
        .chat-contact-item.active .text-muted { color: #f8f9fa !important; }
      `}} />
    </Container>
  );
};

export default LearningSupportAdmin;
