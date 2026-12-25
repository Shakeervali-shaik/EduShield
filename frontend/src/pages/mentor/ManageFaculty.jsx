import { useState, useEffect } from 'react';
import { Form, Button, Table, Alert, Row, Col, Modal, Dropdown, ButtonGroup, Card, Tabs, Tab, Badge, Spinner } from 'react-bootstrap';
import api from '../../services/api';

const ManageFaculty = ({ sectionId, refreshDetails, faculty = [], sectionsList = [] }) => {
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    facultyId: '',
    department: '',
    specialization: '',
    collegeEmail: '',
    personalEmail: '',
    contactNumber: '',
    experience: '',
    username: '',
    password: ''
  });

  // Modal States
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMsgModal, setShowMsgModal] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [editFormData, setEditFormData] = useState({});

  // Invite Link States & Handlers
  const [invites, setInvites] = useState([]);
  const [invitesLoading, setInvitesLoading] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState('');

  const fetchInvites = async () => {
    if (!sectionId) return;
    setInvitesLoading(true);
    setInviteError('');
    try {
      const res = await api.get(`/mentor/sections/${sectionId}/invites`);
      const list = Array.isArray(res.data) ? res.data : (res.data.invites || []);
      setInvites(list.filter(i => i.roleAllowed === 'faculty'));
    } catch (err) {
      console.error('[Error] fetchInvites:', err);
      setInviteError('Failed to load faculty registration links');
    } finally {
      setInvitesLoading(false);
    }
  };

  useEffect(() => {
    fetchInvites();
  }, [sectionId]);

  const handleGenerateFacultyLink = async () => {
    setInviteError('');
    setInviteSuccess('');
    try {
      await api.post(`/mentor/sections/${sectionId}/invite`, { role: 'faculty', expiresInDays: 7 });
      setInviteSuccess('Faculty registration link generated successfully!');
      fetchInvites();
    } catch (err) {
      console.error('[Error] handleGenerateFacultyLink:', err);
      setInviteError(err.response?.data?.message || 'Failed to generate link');
    }
  };

  const handleRegenerateFacultyLink = async (inviteId) => {
    setInviteError('');
    setInviteSuccess('');
    try {
      await api.post(`/mentor/invites/${inviteId}/regenerate`);
      setInviteSuccess('Faculty registration link regenerated successfully!');
      fetchInvites();
    } catch (err) {
      console.error('[Error] handleRegenerateFacultyLink:', err);
      setInviteError('Failed to regenerate link');
    }
  };

  const handleDisableFacultyLink = async (inviteId) => {
    if (window.confirm('Disable this faculty registration link?')) {
      setInviteError('');
      setInviteSuccess('');
      try {
        await api.delete(`/mentor/invites/${inviteId}`);
        setInviteSuccess('Link disabled successfully!');
        fetchInvites();
      } catch (err) {
        console.error('[Error] handleDisableFacultyLink:', err);
        setInviteError('Failed to disable link');
      }
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Faculty registration link copied to clipboard!');
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleEditChange = (e) => setEditFormData({ ...editFormData, [e.target.name]: e.target.value });

  const handleCreateFaculty = async (e) => {
    e.preventDefault();
    console.log('[Form Submission] handleCreateFaculty', formData);
    setError(''); setSuccess(''); setSubmitLoading(true);
    try {
      await api.post(`/mentor/sections/${sectionId}/faculty`, formData);
      console.log('[Form Success] Faculty created successfully');
      setSuccess('Faculty assigned to section successfully!');
      setFormData({
        name: '',
        facultyId: '',
        department: '',
        specialization: '',
        collegeEmail: '',
        personalEmail: '',
        contactNumber: '',
        experience: '',
        username: '',
        password: ''
      });
      refreshDetails();
    } catch (err) {
      console.error('[Form Error] handleCreateFaculty:', err.response?.data || err.message);
      setError(err.response?.data?.message || 'Failed to assign faculty');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEditFacultySubmit = async (e) => {
    e.preventDefault();
    console.log('[Form Submission] handleEditFacultySubmit', selectedFaculty?._id, editFormData);
    try {
      await api.put(`/mentor/faculty/${selectedFaculty._id}`, editFormData);
      console.log('[Form Success] Faculty updated successfully');
      setSuccess('Faculty updated successfully!');
      setShowEditModal(false);
      refreshDetails();
    } catch (err) {
      console.error('[Form Error] handleEditFacultySubmit:', err.response?.data || err.message);
      alert(err.response?.data?.message || 'Failed to update faculty');
    }
  };

  const handleDeleteFaculty = async (id) => {
    if (window.confirm("Delete this faculty permanently?")) {
      console.log('[Form Submission] handleDeleteFaculty', id);
      try {
        await api.delete(`/mentor/faculty/${id}`);
        console.log('[Form Success] Faculty deleted successfully');
        refreshDetails();
      } catch (err) {
        console.error('[Form Error] handleDeleteFaculty:', err.response?.data || err.message);
        alert(err.response?.data?.message || 'Failed to delete faculty');
      }
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!window.confirm("Send message to faculty?")) return;
    try {
      await api.post(`/mentor/faculty/${selectedFaculty._id}/message`, { message: messageText });
      setSuccess('Message sent to faculty successfully');
      setShowMsgModal(false);
      setMessageText('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send message');
    }
  };

  const openMsgModal = (fac) => {
    setSelectedFaculty(fac);
    setMessageText('');
    setShowMsgModal(true);
  };

  const openEditModal = (fac) => {
    setSelectedFaculty(fac);
    setEditFormData({
      name: fac.user?.name || '',
      facultyId: fac.facultyId || '',
      department: fac.department || '',
      specialization: fac.specialization || '',
      collegeEmail: fac.collegeEmail || fac.user?.email || '',
      personalEmail: fac.personalEmail || '',
      contactNumber: fac.contactNumber || '',
      experience: fac.experience || ''
    });
    setShowEditModal(true);
  };

  const getSectionNames = (assignedIds) => {
    if (!assignedIds || !sectionsList) return '-';
    return assignedIds.map(id => {
      const found = sectionsList.find(s => s._id === id);
      return found ? `${found.className}-${found.sectionName}` : null;
    }).filter(Boolean).join(', ') || 'None';
  };

  const filteredFaculty = (faculty || []).filter(f => {
    const query = searchQuery.toLowerCase();
    return (
      (f.user?.name && f.user.name.toLowerCase().includes(query)) ||
      (f.facultyId && f.facultyId.toLowerCase().includes(query)) ||
      (f.department && f.department.toLowerCase().includes(query)) ||
      (f.specialization && f.specialization.toLowerCase().includes(query))
    );
  });

  return (
    <div>
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      {/* Faculty Search Bar */}
      <Card className="border-0 shadow-sm rounded-4 mb-4">
        <Card.Body className="p-3">
          <Form.Control
            type="text"
            placeholder="Search faculty by name, ID, department, or specialization..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-3"
          />
        </Card.Body>
      </Card>
      
      <Card className="shadow-sm border-0 mb-4 rounded-4 overflow-hidden">
        <Card.Header className="bg-light fw-bold py-3">Onboard Faculty</Card.Header>
        <Card.Body>
          <Tabs defaultActiveKey="invite" className="mb-3">
            <Tab eventKey="invite" title="Onboarding Link">
              <div className="py-2">
                {inviteError && <Alert variant="danger" dismissible onClose={() => setInviteError('')}>{inviteError}</Alert>}
                {inviteSuccess && <Alert variant="success" dismissible onClose={() => setInviteSuccess('')}>{inviteSuccess}</Alert>}

                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <h6 className="fw-bold mb-1">Faculty Registration Links</h6>
                    <p className="text-muted small mb-0">Generate unique secure registration URLs for faculty members to join this section.</p>
                  </div>
                  <Button variant="primary" size="sm" onClick={handleGenerateFacultyLink} disabled={invitesLoading}>
                    {invitesLoading ? <Spinner animation="border" size="sm" /> : 'Generate Faculty Registration Link'}
                  </Button>
                </div>

                {invitesLoading && invites.length === 0 ? (
                  <div className="text-center py-3"><Spinner animation="border" variant="primary" size="sm" /></div>
                ) : invites.length === 0 ? (
                  <Alert variant="warning" className="border-0">No faculty registration links generated yet for this section. Click the button above to generate one.</Alert>
                ) : (
                  <Table responsive hover bordered className="align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Registration Link</th>
                        <th>Status</th>
                        <th>Expires</th>
                        <th className="text-center">Registered Count</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invites.map(inv => {
                        const link = `${window.location.origin}/join-section/${inv.inviteCode}`;
                        const isExpired = new Date() > new Date(inv.expiresAt);
                        const isActive = inv.active && !isExpired;

                        return (
                          <tr key={inv._id}>
                            <td>
                              <span className="small text-break"><code>{link}</code></span>
                            </td>
                            <td>
                              {isActive ? (
                                <Badge bg="success">Active</Badge>
                              ) : isExpired ? (
                                <Badge bg="danger">Expired</Badge>
                              ) : (
                                <Badge bg="secondary">Disabled</Badge>
                              )}
                            </td>
                            <td className="small">{new Date(inv.expiresAt).toLocaleDateString()}</td>
                            <td className="text-center fw-bold text-success">{inv.registeredCount || 0}</td>
                            <td className="text-end">
                              <ButtonGroup size="sm">
                                {isActive && (
                                  <Button variant="outline-primary" onClick={() => copyToClipboard(link)}>Copy</Button>
                                )}
                                <Button variant="outline-secondary" onClick={() => handleRegenerateFacultyLink(inv._id)}>Regenerate</Button>
                                {inv.active && (
                                  <Button variant="outline-danger" onClick={() => handleDisableFacultyLink(inv._id)}>Disable</Button>
                                )}
                              </ButtonGroup>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                )}
              </div>
            </Tab>
            <Tab eventKey="manual" title="Add Manually">
              <Form onSubmit={handleCreateFaculty} className="pt-2">
                <Row className="g-2 mb-2">
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Full Name</Form.Label>
                      <Form.Control type="text" name="name" placeholder="Full Name" value={formData.name} onChange={handleChange} required />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Faculty Employee ID</Form.Label>
                      <Form.Control type="text" name="facultyId" placeholder="Faculty ID" value={formData.facultyId} onChange={handleChange} required />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Username</Form.Label>
                      <Form.Control type="text" name="username" placeholder="Username" value={formData.username} onChange={handleChange} required />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Password</Form.Label>
                      <Form.Control type="password" name="password" placeholder="Password" value={formData.password} onChange={handleChange} required />
                    </Form.Group>
                  </Col>
                </Row>
                <Row className="g-2 mb-3">
                  <Col md={2.4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Department</Form.Label>
                      <Form.Control type="text" name="department" placeholder="e.g. CSE" value={formData.department} onChange={handleChange} />
                    </Form.Group>
                  </Col>
                  <Col md={2.4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Specialization</Form.Label>
                      <Form.Control type="text" name="specialization" placeholder="e.g. Machine Learning" value={formData.specialization} onChange={handleChange} />
                    </Form.Group>
                  </Col>
                  <Col md={2.4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">College Email</Form.Label>
                      <Form.Control type="email" name="collegeEmail" placeholder="faculty@college.edu" value={formData.collegeEmail} onChange={handleChange} />
                    </Form.Group>
                  </Col>
                  <Col md={2.4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Personal Email</Form.Label>
                      <Form.Control type="email" name="personalEmail" placeholder="personal@email.com" value={formData.personalEmail} onChange={handleChange} />
                    </Form.Group>
                  </Col>
                  <Col md={2.4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Contact Number</Form.Label>
                      <Form.Control type="text" name="contactNumber" placeholder="Mobile Number" value={formData.contactNumber} onChange={handleChange} />
                    </Form.Group>
                  </Col>
                </Row>
                <div className="text-end">
                  <Button variant="primary" type="submit" disabled={submitLoading} className="px-4">
                    {submitLoading ? 'Assigning...' : 'Assign Faculty'}
                  </Button>
                </div>
              </Form>
            </Tab>
          </Tabs>
        </Card.Body>
      </Card>

      <Table responsive hover className="border">
        <thead className="table-light">
          <tr>
            <th>Full Name</th>
            <th>Department</th>
            <th>Specialization</th>
            <th>Email</th>
            <th>Contact Number</th>
            <th>Assigned Sections</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredFaculty.length === 0 ? (
            <tr><td colSpan="7" className="text-center py-4 text-muted">No faculty matching search criteria.</td></tr>
          ) : (
            filteredFaculty.map(f => (
              <tr key={f._id} className="align-middle">
                <td className="fw-semibold">{f.user?.name}</td>
                <td>{f.department || 'N/A'}</td>
                <td>{f.specialization || 'N/A'}</td>
                <td>{f.collegeEmail || f.user?.email || 'N/A'}</td>
                <td>{f.contactNumber || 'N/A'}</td>
                <td>{getSectionNames(f.assignedSections)}</td>
                <td className="text-end">
                  <Dropdown as={ButtonGroup}>
                    <Button variant="outline-primary" size="sm" onClick={() => openEditModal(f)}>Edit</Button>
                    <Dropdown.Toggle split variant="outline-primary" size="sm" />
                    <Dropdown.Menu>
                      <Dropdown.Item onClick={() => openMsgModal(f)}>Send Message</Dropdown.Item>
                      <Dropdown.Divider />
                      <Dropdown.Item className="text-danger" onClick={() => handleDeleteFaculty(f._id)}>Delete Faculty</Dropdown.Item>
                    </Dropdown.Menu>
                  </Dropdown>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </Table>

      {/* Edit Faculty Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
        <Modal.Header closeButton><Modal.Title>Edit Faculty Profile</Modal.Title></Modal.Header>
        <Form onSubmit={handleEditFacultySubmit}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-2"><Form.Label>Name</Form.Label><Form.Control type="text" name="name" value={editFormData.name} onChange={handleEditChange} required /></Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-2"><Form.Label>Faculty Employee ID</Form.Label><Form.Control type="text" name="facultyId" value={editFormData.facultyId} onChange={handleEditChange} required /></Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-2"><Form.Label>Department</Form.Label><Form.Control type="text" name="department" value={editFormData.department} onChange={handleEditChange} /></Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-2"><Form.Label>Specialization</Form.Label><Form.Control type="text" name="specialization" value={editFormData.specialization} onChange={handleEditChange} /></Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-2"><Form.Label>College Email</Form.Label><Form.Control type="email" name="collegeEmail" value={editFormData.collegeEmail} onChange={handleEditChange} /></Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-2"><Form.Label>Personal Email</Form.Label><Form.Control type="email" name="personalEmail" value={editFormData.personalEmail} onChange={handleEditChange} /></Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-2"><Form.Label>Contact Number</Form.Label><Form.Control type="text" name="contactNumber" value={editFormData.contactNumber} onChange={handleEditChange} /></Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-2"><Form.Label>Experience (Years)</Form.Label><Form.Control type="number" name="experience" value={editFormData.experience} onChange={handleEditChange} /></Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Save Changes</Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Message Faculty Modal */}
      <Modal show={showMsgModal} onHide={() => setShowMsgModal(false)} centered>
        <Modal.Header closeButton><Modal.Title>Message Faculty</Modal.Title></Modal.Header>
        <Form onSubmit={handleSendMessage}>
          <Modal.Body>
            <p>To Faculty: <strong>{selectedFaculty?.user?.name}</strong></p>
            <Form.Group>
              <Form.Label>Message Content</Form.Label>
              <Form.Control as="textarea" rows={4} value={messageText} onChange={e => setMessageText(e.target.value)} required />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowMsgModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Send</Button>
          </Modal.Footer>
        </Form>
      </Modal>

    </div>
  );
};

export default ManageFaculty;
