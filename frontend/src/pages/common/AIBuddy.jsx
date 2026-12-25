import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Form, Button, ListGroup, Badge, Spinner, Alert, Modal, InputGroup } from 'react-bootstrap';
import { FaRobot, FaFolderPlus, FaTrashAlt, FaFolder, FaFolderOpen, FaArrowRight, FaDownload, FaTags, FaPlus } from 'react-icons/fa';
import api from '../../services/api';

const AIBuddy = ({ portal }) => {
  const [labels, setLabels] = useState([]);
  const [selectedLabelId, setSelectedLabelId] = useState('');
  const [selectedSubLabelId, setSelectedSubLabelId] = useState('');
  
  // Chat History
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states
  const [prompt, setPrompt] = useState('');
  const [showAddLabelModal, setShowAddLabelModal] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelParent, setNewLabelParent] = useState(''); // If set, it's a sub-label

  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchLabels();
  }, [portal]);

  useEffect(() => {
    fetchHistory();
  }, [selectedLabelId, selectedSubLabelId]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [history]);

  const fetchLabels = async () => {
    try {
      const res = await api.get('/ai/labels', { params: { portal } });
      setLabels(res.data || []);
      
      // Auto-select first label if any
      const mainLabels = (res.data || []).filter(l => !l.parentLabel);
      if (mainLabels.length > 0) {
        setSelectedLabelId(mainLabels[0]._id);
        const subLabels = (res.data || []).filter(l => l.parentLabel === mainLabels[0]._id);
        if (subLabels.length > 0) {
          setSelectedSubLabelId(subLabels[0]._id);
        } else {
          setSelectedSubLabelId('');
        }
      } else {
        setSelectedLabelId('');
        setSelectedSubLabelId('');
      }
      setError('');
    } catch (err) {
      setError('Failed to fetch custom categories/labels.');
    } finally {
      setPageLoading(false);
    }
  };

  const fetchHistory = async () => {
    if (!selectedLabelId) {
      setHistory([]);
      return;
    }
    try {
      const res = await api.get('/ai/history', {
        params: {
          portal,
          labelId: selectedLabelId,
          subLabelId: selectedSubLabelId || undefined
        }
      });
      setHistory(res.data || []);
    } catch (err) {
      setError('Failed to load chat history.');
    }
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    if (!selectedLabelId) {
      setError('Please select or create a label to category this chat.');
      return;
    }

    setLoading(true);
    setError('');
    const userPrompt = prompt;
    setPrompt('');

    // Optimistically update UI
    setHistory(prev => [...prev, { prompt: userPrompt, response: 'Generating response...', createdAt: new Date() }]);

    try {
      const res = await api.post('/ai/chat', {
        prompt: userPrompt,
        portal,
        labelId: selectedLabelId,
        subLabelId: selectedSubLabelId || undefined
      });
      
      // Reload history to ensure accurate timestamps and IDs
      fetchHistory();
    } catch (err) {
      setError(err.response?.data?.message || 'Buddy AI failed to generate response. Please try again.');
      // Remove optimistic pending message
      fetchHistory();
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLabel = async (e) => {
    e.preventDefault();
    if (!newLabelName.trim()) return;

    try {
      const res = await api.post('/ai/labels', {
        name: newLabelName,
        portal,
        parentLabel: newLabelParent || undefined
      });

      setNewLabelName('');
      setNewLabelParent('');
      setShowAddLabelModal(false);
      
      // Refresh labels and select the newly created one
      const refreshedLabels = await api.get('/ai/labels', { params: { portal } });
      setLabels(refreshedLabels.data || []);
      
      if (res.data.parentLabel) {
        setSelectedLabelId(res.data.parentLabel);
        setSelectedSubLabelId(res.data._id);
      } else {
        setSelectedLabelId(res.data._id);
        setSelectedSubLabelId('');
      }

      setSuccess('Category label created successfully.');
    } catch (err) {
      setError('Failed to create category label.');
    }
  };

  const handleDeleteLabel = async (labelId) => {
    if (!window.confirm('Are you sure you want to delete this category label? All sub-labels and associated chats will be permanently deleted.')) {
      return;
    }

    try {
      await api.delete(`/ai/labels/${labelId}`);
      setSelectedLabelId('');
      setSelectedSubLabelId('');
      fetchLabels();
      setSuccess('Category label deleted successfully.');
    } catch (err) {
      setError('Failed to delete label.');
    }
  };

  const downloadAsDocx = () => {
    if (history.length === 0) return;

    const activeLabelObj = labels.find(l => l._id === selectedLabelId);
    const activeSubLabelObj = labels.find(l => l._id === selectedSubLabelId);
    const labelTitle = activeSubLabelObj 
      ? `${activeLabelObj?.name} > ${activeSubLabelObj?.name}`
      : (activeLabelObj?.name || 'General');

    // Build Microsoft Word compatible HTML document
    const htmlString = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <title>AI Buddy Conversation History</title>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          body {
            font-family: 'Segoe UI', Arial, sans-serif;
            margin: 20px;
            color: #333333;
          }
          h1 {
            color: #3b82f6;
            font-size: 24px;
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 10px;
          }
          .meta-info {
            font-size: 12px;
            color: #718096;
            margin-bottom: 20px;
          }
          .chat-item {
            margin-bottom: 15px;
            padding: 15px;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
          }
          .sender-user {
            background-color: #f8fafc;
            border-left: 4px solid #64748b;
          }
          .sender-ai {
            background-color: #eff6ff;
            border-left: 4px solid #3b82f6;
          }
          .sender-title {
            font-weight: bold;
            font-size: 14px;
            margin-bottom: 5px;
          }
          .sender-text {
            font-size: 13px;
            line-height: 1.5;
            white-space: pre-wrap;
          }
        </style>
      </head>
      <body>
        <h1 style="color: #3b82f6;">AI Buddy Conversation Export</h1>
        <div class="meta-info" style="margin-bottom: 25px; border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; font-size: 13px; color: #4a5568; line-height: 1.6;">
          <div><strong>Portal:</strong> ${portal.toUpperCase()} Portal</div>
          <div><strong>Main Label:</strong> ${activeLabelObj?.name || 'N/A'}</div>
          <div><strong>Sub-Label:</strong> ${activeSubLabelObj?.name || 'N/A'}</div>
          <div><strong>Export Date & Time:</strong> ${new Date().toLocaleString()}</div>
        </div>
        
        ${history.map(item => `
          <div class="chat-item sender-user" style="margin-bottom: 15px; padding: 15px; border-left: 4px solid #64748b; background-color: #f8fafc;">
            <div class="sender-title" style="font-weight: bold; font-size: 14px; margin-bottom: 5px;">User (${new Date(item.createdAt).toLocaleString()})</div>
            <div class="sender-text" style="font-size: 13px; line-height: 1.5; white-space: pre-wrap;">${item.prompt}</div>
          </div>
          <div class="chat-item sender-ai" style="margin-bottom: 15px; padding: 15px; border-left: 4px solid #3b82f6; background-color: #eff6ff;">
            <div class="sender-title" style="font-weight: bold; font-size: 14px; margin-bottom: 5px;">AI Buddy (${new Date(item.createdAt).toLocaleString()})</div>
            <div class="sender-text" style="font-size: 13px; line-height: 1.5; white-space: pre-wrap;">${item.response}</div>
          </div>
        `).join('')}
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff' + htmlString], {
      type: 'application/msword'
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AI_Buddy_${labelTitle.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().slice(0, 10)}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenAddLabel = (parentId = '') => {
    setNewLabelParent(parentId);
    setNewLabelName('');
    setShowAddLabelModal(true);
  };

  if (pageLoading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Opening AI Buddy console...</p>
      </Container>
    );
  }

  // Group labels into main and nested sub-labels
  const mainLabelsList = labels.filter(l => !l.parentLabel);
  const activeLabelObj = labels.find(l => l._id === selectedLabelId);
  const activeSubLabelObj = labels.find(l => l._id === selectedSubLabelId);

  return (
    <Container className="py-4">
      <div className="mb-4 d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div>
          <h2 className="fw-bold text-dark mb-1">
            <FaRobot className="text-primary me-2 animate-pulse" /> AI Buddy
          </h2>
          <p className="text-muted mb-0">Custom label-categorized teaching assistant, powered by Gemini.</p>
        </div>
        {history.length > 0 && selectedSubLabelId !== '' && (
          <Button variant="success" size="sm" onClick={downloadAsDocx} className="rounded-pill px-3 shadow-sm d-flex align-items-center gap-2 fw-bold">
            <FaDownload /> Export History (.docx)
          </Button>
        )}
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="border-0 shadow-sm">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="border-0 shadow-sm">{success}</Alert>}

      <Row className="g-4">
        {/* Left Side: Labels Manager Sidebar */}
        <Col lg={4}>
          <Card className="border-0 shadow-sm rounded-4 overflow-hidden mb-4">
            <Card.Header className="bg-dark text-white py-3 px-4 d-flex justify-content-between align-items-center">
              <h6 className="mb-0 fw-bold d-flex align-items-center gap-2">
                <FaTags /> Category Labels
              </h6>
              <Button variant="outline-light" size="sm" onClick={() => handleOpenAddLabel('')} className="rounded-circle p-1 d-flex align-items-center justify-content-center" style={{ width: '28px', height: '28px' }}>
                <FaPlus size={12} />
              </Button>
            </Card.Header>
            <Card.Body className="p-0">
              <ListGroup variant="flush">
                {mainLabelsList.length === 0 ? (
                  <div className="text-center py-5 text-muted small">No categories configured yet.</div>
                ) : (
                  mainLabelsList.map(main => {
                    const subLabels = labels.filter(l => l.parentLabel === main._id);
                    const isSelected = selectedLabelId === main._id;

                    return (
                      <div key={main._id} className="border-bottom border-light">
                        {/* Main Label Row */}
                        <div className={`p-3 d-flex align-items-center justify-content-between cursor-pointer transition-all ${isSelected ? 'bg-primary-subtle border-start border-4 border-primary' : 'hover-bg'}`} onClick={() => {
                          setSelectedLabelId(main._id);
                          setSelectedSubLabelId('');
                        }} style={{ cursor: 'pointer' }}>
                          <span className={`fw-bold d-flex align-items-center gap-2 ${isSelected ? 'text-primary' : 'text-dark'}`}>
                            {isSelected ? <FaFolderOpen /> : <FaFolder />} {main.name}
                          </span>
                          <div className="d-flex align-items-center gap-2">
                            <Button variant="link" className="p-0 text-success" onClick={(e) => {
                              e.stopPropagation();
                              handleOpenAddLabel(main._id);
                            }} title="Add nested sub-label">
                              <FaFolderPlus size={14} />
                            </Button>
                            <Button variant="link" className="p-0 text-danger" onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteLabel(main._id);
                            }} title="Delete Label">
                              <FaTrashAlt size={14} />
                            </Button>
                          </div>
                        </div>

                        {/* Nested Sub-labels */}
                        {subLabels.length > 0 && (
                          <div className="bg-light-subtle ps-4 border-top border-light">
                            {subLabels.map(sub => {
                              const isSubSelected = selectedSubLabelId === sub._id;
                              return (
                                <div key={sub._id} className={`p-2 pe-3 d-flex align-items-center justify-content-between cursor-pointer border-bottom border-light ${isSubSelected ? 'bg-info-subtle border-start border-3 border-info fw-bold text-info' : 'text-secondary hover-bg-sub'}`} onClick={() => {
                                  setSelectedLabelId(main._id);
                                  setSelectedSubLabelId(sub._id);
                                }} style={{ cursor: 'pointer', fontSize: '13px' }}>
                                  <span className="d-flex align-items-center gap-2">
                                    <FaArrowRight size={10} /> {sub.name}
                                  </span>
                                  <Button variant="link" className="p-0 text-danger" onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteLabel(sub._id);
                                  }} title="Delete Sub-label">
                                    <FaTrashAlt size={12} />
                                  </Button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </ListGroup>
            </Card.Body>
          </Card>
        </Col>

        {/* Right Side: Chat Window */}
        <Col lg={8}>
          <Card className="border-0 shadow-sm rounded-4 overflow-hidden d-flex flex-column" style={{ height: '70vh' }}>
            {selectedLabelId ? (
              <>
                {/* Active Chat Header */}
                <Card.Header className="bg-white border-0 py-3 px-4 d-flex justify-content-between align-items-center border-bottom border-light shadow-sm">
                  <div>
                    <h5 className="mb-0 fw-bold text-dark">
                      {activeLabelObj?.name} {activeSubLabelObj && ` > ${activeSubLabelObj.name}`}
                    </h5>
                    <small className="text-muted">Chat category selected for classification</small>
                  </div>
                  <Badge bg="primary" className="px-3 py-2 rounded-pill">
                    AI Buddy
                  </Badge>
                </Card.Header>

                {/* Conversation message feed */}
                <div className="flex-grow-1 p-4 overflow-auto bg-light-subtle d-flex flex-column gap-3" style={{ maxHeight: '100%' }}>
                  {history.length === 0 ? (
                    <div className="text-center my-auto text-muted p-5">
                      <FaRobot className="fs-1 text-primary-subtle mb-3 animate-bounce" />
                      <h5 className="fw-bold">Welcome to AI Buddy!</h5>
                      <p className="small mb-0">Ask anything related to <strong>{activeSubLabelObj?.name || activeLabelObj?.name}</strong>. Buddy will automatically categorize this chat under this label.</p>
                    </div>
                  ) : (
                    history.map((item, idx) => (
                      <div key={item._id || idx} className="d-flex flex-column gap-1">
                        {/* User Prompt */}
                        <div className="align-self-end bg-dark text-white p-3 rounded-4 shadow-sm" style={{ maxWidth: '75%', borderRadius: '16px 16px 0 16px' }}>
                          <div className="small mb-1 font-semibold">{item.prompt}</div>
                          <div className="text-white-50 text-end" style={{ fontSize: '9px' }}>
                            {item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </div>
                        </div>

                        {/* AI Response */}
                        <div className="align-self-start bg-white text-dark p-3 rounded-4 shadow-sm border border-light" style={{ maxWidth: '75%', borderRadius: '16px 16px 16px 0' }}>
                          <div className="small mb-1 font-semibold" style={{ whiteSpace: 'pre-wrap' }}>
                            {item.response}
                          </div>
                          <div className="text-muted text-end" style={{ fontSize: '9px' }}>
                            {item.createdAt ? new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Question form input */}
                <Card.Footer className="bg-white border-top border-light p-3 shadow-sm">
                  <Form onSubmit={handleAsk} className="d-flex gap-2">
                    <Form.Control
                      type="text"
                      placeholder={`Ask Buddy about ${activeSubLabelObj?.name || activeLabelObj?.name}...`}
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      required
                      className="rounded-pill shadow-none border-light-subtle px-4 py-2"
                      style={{ fontSize: '14px' }}
                      disabled={loading}
                    />
                    <Button type="submit" variant="primary" disabled={loading || !prompt.trim()} className="rounded-circle p-3 d-flex align-items-center justify-content-center shadow" style={{ width: '46px', height: '46px' }}>
                      <FaArrowRight />
                    </Button>
                  </Form>
                </Card.Footer>
              </>
            ) : (
              <div className="text-center my-auto p-5 text-muted">
                <FaRobot className="fs-1 text-primary-subtle mb-3 animate-pulse" />
                <h5 className="fw-bold">No Category Selected</h5>
                <p className="small mb-0">Select or create a label in the category sidebar to unlock your AI Buddy.</p>
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Add Label/Sub-label Modal */}
      <Modal show={showAddLabelModal} onHide={() => setShowAddLabelModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold">{newLabelParent ? 'Add Nested Sub-label' : 'Create Category Label'}</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleCreateLabel}>
          <Modal.Body>
            <Form.Group>
              <Form.Label className="small fw-semibold text-muted">Label Name</Form.Label>
              <Form.Control
                type="text"
                value={newLabelName}
                onChange={(e) => setNewLabelName(e.target.value)}
                placeholder="e.g. Placement Preparation, Resume Building, DBMS..."
                required
                className="rounded-3"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" size="sm" onClick={() => setShowAddLabelModal(false)} className="rounded-3">Cancel</Button>
            <Button type="submit" variant="primary" size="sm" className="rounded-3 px-4">Create</Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <style dangerouslySetInnerHTML={{ __html: `
        .hover-bg:hover { background-color: #f8fafc; }
        .hover-bg-sub:hover { background-color: #f1f5f9; }
        .cursor-pointer { cursor: pointer; }
        .transition-all { transition: all 0.2s ease-in-out; }
      `}} />
    </Container>
  );
};

export default AIBuddy;
