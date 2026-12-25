import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Form, Button, Row, Col, Badge, Modal, Spinner, Dropdown, ButtonGroup, Tabs, Tab, Alert } from 'react-bootstrap';
import { FaUserPlus, FaLink, FaListAlt, FaSearch, FaFilter, FaTrashAlt, FaEdit, FaEye, FaClipboard } from 'react-icons/fa';
import api from '../../services/api';

const StudentManagement = () => {
  // Master lists
  const [sectionsList, setSectionsList] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    rollNumber: '',
    username: '',
    password: '',
    branch: '',
    year: '',
    sectionId: '',
    dob: '',
    bloodGroup: '',
    mobileNumber: '',
    collegeEmail: '',
    personalEmail: '',
    address: '',
    gender: '',
    fatherName: '',
    fatherMobile: '',
    motherName: '',
    motherMobile: '',
    guardianName: '',
    guardianRelationship: '',
    guardianMobile: ''
  });

  const [editFormData, setEditFormData] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Invite states
  const [invites, setInvites] = useState([]);
  const [selectedLinkSection, setSelectedLinkSection] = useState('');
  const [invitesLoading, setInvitesLoading] = useState(false);

  // Search & filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSection, setFilterSection] = useState(localStorage.getItem('edushield_active_section') || 'all');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setError('');
    try {
      const [secRes, stRes] = await Promise.all([
        api.get('/mentor/sections'),
        api.get('/mentor/students')
      ]);
      const sections = secRes.data || [];
      setSectionsList(sections);
      setStudents(stRes.data || []);

      const activeSecId = localStorage.getItem('edushield_active_section');
      if (activeSecId && sections.some(s => s._id === activeSecId)) {
        setFormData(prev => ({ ...prev, sectionId: activeSecId }));
        setFilterSection(activeSecId);
        setSelectedLinkSection(activeSecId);
        fetchSectionInvites(activeSecId);
      } else if (sections.length > 0) {
        setFormData(prev => ({ ...prev, sectionId: sections[0]._id }));
        setSelectedLinkSection(sections[0]._id);
        fetchSectionInvites(sections[0]._id);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load sections or student lists');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await api.get('/mentor/students');
      setStudents(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSectionInvites = async (secId) => {
    if (!secId) return;
    setInvitesLoading(true);
    try {
      const res = await api.get(`/mentor/sections/${secId}/invites`);
      const list = Array.isArray(res.data) ? res.data : (res.data.invites || []);
      setInvites(list.filter(inv => inv.roleAllowed === 'student'));
    } catch (err) {
      console.error(err);
    } finally {
      setInvitesLoading(false);
    }
  };

  const handleLinkSectionChange = (e) => {
    const val = e.target.value;
    setSelectedLinkSection(val);
    fetchSectionInvites(val);
  };

  // Onboard manual student
  const handleCreateStudent = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!formData.sectionId) {
      setError('Please select a section');
      return;
    }
    try {
      await api.post('/mentor/students', formData);
      setSuccess('Student added manually successfully!');
      setFormData({
        name: '',
        rollNumber: '',
        username: '',
        password: '',
        branch: '',
        year: '',
        sectionId: sectionsList[0]?._id || '',
        dob: '',
        bloodGroup: '',
        mobileNumber: '',
        collegeEmail: '',
        personalEmail: '',
        address: '',
        gender: '',
        fatherName: '',
        fatherMobile: '',
        motherName: '',
        motherMobile: '',
        guardianName: '',
        guardianRelationship: '',
        guardianMobile: ''
      });
      fetchStudents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add student');
    }
  };

  // Generate invite link
  const handleGenerateLink = async () => {
    if (!selectedLinkSection) return;
    setError('');
    setSuccess('');
    try {
      await api.post(`/mentor/sections/${selectedLinkSection}/invite`, { role: 'student', expiresInDays: 7 });
      setSuccess('Registration invitation link generated successfully!');
      fetchSectionInvites(selectedLinkSection);
    } catch (err) {
      setError('Failed to generate invite link');
    }
  };

  const handleRegenerateLink = async (inviteId) => {
    try {
      await api.post(`/mentor/invites/${inviteId}/regenerate`);
      setSuccess('Registration invitation link regenerated!');
      fetchSectionInvites(selectedLinkSection);
    } catch (err) {
      setError('Failed to regenerate invite link');
    }
  };

  const handleDisableLink = async (inviteId) => {
    if (!window.confirm('Are you sure you want to disable this registration link?')) return;
    try {
      await api.delete(`/mentor/invites/${inviteId}`);
      setSuccess('Registration invitation link disabled!');
      fetchSectionInvites(selectedLinkSection);
    } catch (err) {
      setError('Failed to disable invite link');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Link copied to clipboard!');
  };

  // Delete student
  const handleDeleteStudent = async (studentId) => {
    if (!window.confirm('Are you sure you want to delete this student account? This cannot be undone.')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/mentor/students/${studentId}`);
      setSuccess('Student account and profile deleted successfully');
      fetchStudents();
    } catch (err) {
      setError('Failed to delete student profile');
    }
  };

  // Edit student
  const handleOpenEditModal = (student) => {
    setSelectedStudent(student);
    setEditFormData({
      name: student.user?.name || '',
      rollNumber: student.rollNo || '',
      branch: student.branch || '',
      year: student.year || '',
      dob: student.dob ? new Date(student.dob).toISOString().split('T')[0] : '',
      bloodGroup: student.bloodGroup || '',
      mobileNumber: student.mobileNumber || '',
      collegeEmail: student.collegeEmail || student.user?.email || '',
      personalEmail: student.personalEmail || '',
      address: student.address || '',
      gender: student.gender || '',
      fatherName: student.fatherName || '',
      fatherMobile: student.fatherMobile || '',
      motherName: student.motherName || '',
      motherMobile: student.motherMobile || '',
      guardianName: student.guardianName || '',
      guardianRelationship: student.guardianRelationship || '',
      guardianMobile: student.guardianMobile || ''
    });
    setShowEditModal(true);
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/mentor/students/${selectedStudent._id}`, editFormData);
      setSuccess('Student profile updated successfully!');
      setShowEditModal(false);
      fetchStudents();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update student profile');
    }
  };

  // Filter & Search students
  const filteredStudents = students.filter(s => {
    if (!s) return false;
    const matchesSection = filterSection === 'all' || s.section?._id === filterSection;
    const q = searchTerm.toLowerCase();
    const matchesSearch = 
      (s.user?.name && s.user.name.toLowerCase().includes(q)) ||
      (s.rollNo && s.rollNo.toLowerCase().includes(q)) ||
      (s.collegeEmail && s.collegeEmail.toLowerCase().includes(q)) ||
      (s.branch && s.branch.toLowerCase().includes(q));
    return matchesSection && matchesSearch;
  });

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">Student Management Hub</h2>
        <p className="text-muted">Onboard students manually, generate registration codes, or manage directory profiles.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="border-0 shadow-sm">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="border-0 shadow-sm">{success}</Alert>}

      <Tabs defaultActiveKey="directory" className="mb-4 custom-tabs shadow-sm rounded bg-white p-2">
        {/* DIRECTORY TAB */}
        <Tab eventKey="directory" title={<span><FaListAlt className="me-1" /> Directory</span>}>
          <Card className="border-0 shadow-sm rounded-4">
            <Card.Body className="p-4">
              <Row className="mb-4 g-3">
                <Col md={6}>
                  <Form.Group className="position-relative">
                    <Form.Control 
                      type="text" 
                      placeholder="Search by name, roll no, email..." 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="rounded-3 shadow-none border"
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="d-flex align-items-center gap-2 justify-content-md-end">
                    <Form.Label className="small fw-bold text-muted mb-0 text-nowrap">Filter Section:</Form.Label>
                    <Form.Select 
                      value={filterSection} 
                      onChange={(e) => setFilterSection(e.target.value)}
                      className="rounded-3 border shadow-none"
                      style={{ maxWidth: '250px' }}
                    >
                      <option value="all">All Assigned Sections</option>
                      {sectionsList.map(s => (
                        <option key={s._id} value={s._id}>{s.className} - {s.sectionName}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>

              <Table responsive hover className="align-middle border-0">
                <thead className="table-light border-0">
                  <tr>
                    <th>Full Name</th>
                    <th>Roll Number</th>
                    <th>Section</th>
                    <th>Branch / Year</th>
                    <th>Contact Number</th>
                    <th>College Email</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="text-center py-5">
                        <Spinner animation="border" variant="primary" />
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center py-4 text-muted">No students found matching your criteria.</td>
                    </tr>
                  ) : (
                    filteredStudents.map(s => (
                      <tr key={s._id}>
                        <td className="fw-semibold text-dark">{s.user?.name || 'N/A'}</td>
                        <td><Badge bg="secondary" className="px-2 py-1">{s.rollNo || 'N/A'}</Badge></td>
                        <td>{s.section ? `${s.section.className} - ${s.section.sectionName}` : 'Unassigned'}</td>
                        <td>{s.branch || 'N/A'} / {s.year || 'N/A'}</td>
                        <td>{s.mobileNumber || 'N/A'}</td>
                        <td>{s.collegeEmail || s.user?.email || 'N/A'}</td>
                        <td className="text-end">
                          <ButtonGroup size="sm">
                            <Button variant="outline-primary" onClick={() => { setSelectedStudent(s); setShowViewModal(true); }}>
                              <FaEye />
                            </Button>
                            <Button variant="outline-success" onClick={() => handleOpenEditModal(s)}>
                              <FaEdit />
                            </Button>
                            <Button variant="outline-danger" onClick={() => handleDeleteStudent(s._id)}>
                              <FaTrashAlt />
                            </Button>
                          </ButtonGroup>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        </Tab>

        {/* MANUAL ADD TAB */}
        <Tab eventKey="add-manual" title={<span><FaUserPlus className="me-1" /> Add Student Manually</span>}>
          <Card className="border-0 shadow-sm rounded-4">
            <Card.Body className="p-4">
              <Form onSubmit={handleCreateStudent}>
                <h5 className="fw-bold mb-3 text-primary">Basic Information</h5>
                <Row className="g-3 mb-4">
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Full Name</Form.Label>
                      <Form.Control type="text" placeholder="Full Name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Username</Form.Label>
                      <Form.Control type="text" placeholder="Username" value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Password</Form.Label>
                      <Form.Control type="password" placeholder="Password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Roll Number</Form.Label>
                      <Form.Control type="text" placeholder="Roll Number" value={formData.rollNumber} onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Gender</Form.Label>
                      <Form.Select value={formData.gender} onChange={(e) => setFormData({ ...formData, gender: e.target.value })} required>
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Branch</Form.Label>
                      <Form.Control type="text" placeholder="e.g. CSE" value={formData.branch} onChange={(e) => setFormData({ ...formData, branch: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Year</Form.Label>
                      <Form.Control type="text" placeholder="e.g. 3rd Year" value={formData.year} onChange={(e) => setFormData({ ...formData, year: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Section</Form.Label>
                      <Form.Select value={formData.sectionId} onChange={(e) => setFormData({ ...formData, sectionId: e.target.value })} required>
                        <option value="">Select Section</option>
                        {sectionsList.map(s => (
                          <option key={s._id} value={s._id}>{s.className} - {s.sectionName}</option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Date of Birth</Form.Label>
                      <Form.Control type="date" value={formData.dob} onChange={(e) => setFormData({ ...formData, dob: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Blood Group</Form.Label>
                      <Form.Select value={formData.bloodGroup} onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}>
                        <option value="">Select Blood Group</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </Row>

                <h5 className="fw-bold mb-3 text-primary">Contact Information</h5>
                <Row className="g-3 mb-4">
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Student Mobile Number</Form.Label>
                      <Form.Control type="text" placeholder="Mobile Number" value={formData.mobileNumber} onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">College Email</Form.Label>
                      <Form.Control type="email" placeholder="email@college.edu" value={formData.collegeEmail} onChange={(e) => setFormData({ ...formData, collegeEmail: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Personal Email</Form.Label>
                      <Form.Control type="email" placeholder="personal@email.com" value={formData.personalEmail} onChange={(e) => setFormData({ ...formData, personalEmail: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Address</Form.Label>
                      <Form.Control type="text" placeholder="Full Permanent Address" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} required />
                    </Form.Group>
                  </Col>
                </Row>

                <h5 className="fw-bold mb-3 text-primary">Parent Information</h5>
                <Row className="g-3 mb-4">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Father's Name</Form.Label>
                      <Form.Control type="text" placeholder="Father's Full Name" value={formData.fatherName} onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Father's Mobile Number</Form.Label>
                      <Form.Control type="text" placeholder="Father's Contact No" value={formData.fatherMobile} onChange={(e) => setFormData({ ...formData, fatherMobile: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Mother's Name</Form.Label>
                      <Form.Control type="text" placeholder="Mother's Full Name" value={formData.motherName} onChange={(e) => setFormData({ ...formData, motherName: e.target.value })} required />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Mother's Mobile Number</Form.Label>
                      <Form.Control type="text" placeholder="Mother's Contact No" value={formData.motherMobile} onChange={(e) => setFormData({ ...formData, motherMobile: e.target.value })} required />
                    </Form.Group>
                  </Col>
                </Row>

                <h5 className="fw-bold mb-3 text-primary">Guardian Information (Optional)</h5>
                <Row className="g-3 mb-4">
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Guardian Name</Form.Label>
                      <Form.Control type="text" placeholder="Guardian's Name" value={formData.guardianName} onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })} />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Relationship</Form.Label>
                      <Form.Control type="text" placeholder="e.g. Uncle" value={formData.guardianRelationship} onChange={(e) => setFormData({ ...formData, guardianRelationship: e.target.value })} />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold text-muted">Guardian Mobile Number</Form.Label>
                      <Form.Control type="text" placeholder="Guardian's Contact No" value={formData.guardianMobile} onChange={(e) => setFormData({ ...formData, guardianMobile: e.target.value })} />
                    </Form.Group>
                  </Col>
                </Row>

                <div className="text-end">
                  <Button variant="primary" type="submit" className="px-5 py-2 fw-semibold">Add Student Account</Button>
                </div>
              </Form>
            </Card.Body>
          </Card>
        </Tab>

        {/* REGISTRATION LINKS TAB */}
        <Tab eventKey="invite-links" title={<span><FaLink className="me-1" /> Student Registration Links</span>}>
          <Card className="border-0 shadow-sm rounded-4">
            <Card.Body className="p-4">
              <Row className="mb-4 align-items-end g-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="fw-semibold text-muted">Select Section for Invite Link</Form.Label>
                    <Form.Select value={selectedLinkSection} onChange={handleLinkSectionChange} className="rounded-3 shadow-none border">
                      {sectionsList.map(s => (
                        <option key={s._id} value={s._id}>{s.className} - {s.sectionName}</option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Button variant="primary" onClick={handleGenerateLink} className="fw-semibold px-4 w-100 w-md-auto">
                    Generate Registration Link
                  </Button>
                </Col>
              </Row>

              <hr />

              {invitesLoading ? (
                <div className="text-center py-5"><Spinner animation="border" /></div>
              ) : invites.length === 0 ? (
                <Alert variant="warning" className="border-0">No student registration links generated for this section yet.</Alert>
              ) : (
                <Table responsive hover bordered className="align-middle mt-3">
                  <thead className="table-light">
                    <tr>
                      <th>Link URL</th>
                      <th>Status</th>
                      <th>Expiry</th>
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
                          <td><code>{link}</code></td>
                          <td>
                            {isActive ? (
                              <Badge bg="success">Active</Badge>
                            ) : isExpired ? (
                              <Badge bg="danger">Expired</Badge>
                            ) : (
                              <Badge bg="secondary">Disabled</Badge>
                            )}
                          </td>
                          <td>{new Date(inv.expiresAt).toLocaleDateString()}</td>
                          <td className="text-center fw-bold">{inv.registeredCount || 0}</td>
                          <td className="text-end">
                            <ButtonGroup size="sm">
                              {isActive && (
                                <Button variant="outline-primary" onClick={() => copyToClipboard(link)}>Copy</Button>
                              )}
                              <Button variant="outline-secondary" onClick={() => handleRegenerateLink(inv._id)}>Regenerate</Button>
                              {inv.active && (
                                <Button variant="outline-danger" onClick={() => handleDisableLink(inv._id)}>Disable</Button>
                              )}
                            </ButtonGroup>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Tab>
      </Tabs>

      {/* VIEW DETAILS MODAL */}
      <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered>
        <Modal.Header closeButton className="bg-light">
          <Modal.Title className="fw-bold">Student Profile Details</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          {selectedStudent && (
            <div>
              <h4 className="fw-bold text-primary mb-3">{selectedStudent.user?.name}</h4>
              <Row className="g-3">
                <Col md={6}><strong>Roll Number:</strong> {selectedStudent.rollNo || 'N/A'}</Col>
                <Col md={6}><strong>Section:</strong> {selectedStudent.section ? `${selectedStudent.section.className} - ${selectedStudent.section.sectionName}` : 'Unassigned'}</Col>
                <Col md={6}><strong>Branch / Year:</strong> {selectedStudent.branch || 'N/A'} / {selectedStudent.year || 'N/A'}</Col>
                <Col md={6}><strong>Gender / Blood Group:</strong> {selectedStudent.gender || 'N/A'} / {selectedStudent.bloodGroup || 'N/A'}</Col>
                <Col md={6}><strong>Date of Birth:</strong> {selectedStudent.dob ? new Date(selectedStudent.dob).toLocaleDateString() : 'N/A'}</Col>
                <Col md={6}><strong>Contact Number:</strong> {selectedStudent.mobileNumber || 'N/A'}</Col>
                <Col md={6}><strong>College Email:</strong> {selectedStudent.collegeEmail || 'N/A'}</Col>
                <Col md={6}><strong>Personal Email:</strong> {selectedStudent.personalEmail || 'N/A'}</Col>
                <Col md={12}><strong>Permanent Address:</strong> {selectedStudent.address || 'N/A'}</Col>

                <Col md={12} className="border-top pt-3 mt-3">
                  <h6 className="fw-bold text-secondary">Parent / Guardian Details</h6>
                </Col>
                <Col md={6}><strong>Father's Name:</strong> {selectedStudent.fatherName || 'N/A'}</Col>
                <Col md={6}><strong>Father's Contact:</strong> {selectedStudent.fatherMobile || 'N/A'}</Col>
                <Col md={6}><strong>Mother's Name:</strong> {selectedStudent.motherName || 'N/A'}</Col>
                <Col md={6}><strong>Mother's Contact:</strong> {selectedStudent.motherMobile || 'N/A'}</Col>
                {selectedStudent.guardianName && (
                  <>
                    <Col md={6}><strong>Guardian's Name:</strong> {selectedStudent.guardianName || 'N/A'}</Col>
                    <Col md={6}><strong>Guardian's Contact ({selectedStudent.guardianRelationship}):</strong> {selectedStudent.guardianMobile || 'N/A'}</Col>
                  </>
                )}
              </Row>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowViewModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>

      {/* EDIT MODAL */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold">Edit Student Profile</Modal.Title>
        </Modal.Header>
        {editFormData && (
          <Form onSubmit={handleUpdateStudent}>
            <Modal.Body className="p-4">
              <h6 className="fw-bold text-primary mb-3">Profile Information</h6>
              <Row className="g-3 mb-4">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Full Name</Form.Label>
                    <Form.Control type="text" value={editFormData.name} onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })} required />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Roll Number</Form.Label>
                    <Form.Control type="text" value={editFormData.rollNumber} onChange={(e) => setEditFormData({ ...editFormData, rollNumber: e.target.value })} required />
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Branch</Form.Label>
                    <Form.Control type="text" value={editFormData.branch} onChange={(e) => setEditFormData({ ...editFormData, branch: e.target.value })} required />
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Year</Form.Label>
                    <Form.Control type="text" value={editFormData.year} onChange={(e) => setEditFormData({ ...editFormData, year: e.target.value })} required />
                  </Form.Group>
                </Col>
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Blood Group</Form.Label>
                    <Form.Control type="text" value={editFormData.bloodGroup} onChange={(e) => setEditFormData({ ...editFormData, bloodGroup: e.target.value })} />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Mobile Number</Form.Label>
                    <Form.Control type="text" value={editFormData.mobileNumber} onChange={(e) => setEditFormData({ ...editFormData, mobileNumber: e.target.value })} required />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">College Email</Form.Label>
                    <Form.Control type="email" value={editFormData.collegeEmail} onChange={(e) => setEditFormData({ ...editFormData, collegeEmail: e.target.value })} required />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Personal Email</Form.Label>
                    <Form.Control type="email" value={editFormData.personalEmail} onChange={(e) => setEditFormData({ ...editFormData, personalEmail: e.target.value })} required />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Address</Form.Label>
                    <Form.Control type="text" value={editFormData.address} onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })} required />
                  </Form.Group>
                </Col>
              </Row>

              <h6 className="fw-bold text-primary mb-3">Parent Information</h6>
              <Row className="g-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Father's Name</Form.Label>
                    <Form.Control type="text" value={editFormData.fatherName} onChange={(e) => setEditFormData({ ...editFormData, fatherName: e.target.value })} required />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Father's Contact</Form.Label>
                    <Form.Control type="text" value={editFormData.fatherMobile} onChange={(e) => setEditFormData({ ...editFormData, fatherMobile: e.target.value })} required />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Mother's Name</Form.Label>
                    <Form.Control type="text" value={editFormData.motherName} onChange={(e) => setEditFormData({ ...editFormData, motherName: e.target.value })} required />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Mother's Contact</Form.Label>
                    <Form.Control type="text" value={editFormData.motherMobile} onChange={(e) => setEditFormData({ ...editFormData, motherMobile: e.target.value })} required />
                  </Form.Group>
                </Col>
              </Row>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
              <Button variant="primary" type="submit">Save Changes</Button>
            </Modal.Footer>
          </Form>
        )}
      </Modal>
    </Container>
  );
};

export default StudentManagement;
