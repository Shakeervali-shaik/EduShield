import { useState, useEffect } from 'react';
import { Form, Button, Table, Alert, Row, Col, Badge, Modal, Spinner, Dropdown, ButtonGroup, Tabs, Tab, ProgressBar } from 'react-bootstrap';
import api from '../../services/api';

const ManageStudents = ({ sectionId, refreshDetails, students = [] }) => {
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    rollNumber: '',
    bloodGroup: '',
    lastSemesterCgpa: '',
    attendancePercentage: '',
    username: '',
    password: '',
    branch: '',
    year: '',
    collegeEmail: '',
    personalEmail: '',
    mobileNumber: '',
    gender: '',
    dob: '',
    address: '',
    fatherName: '',
    fatherMobile: '',
    fatherEmail: '',
    motherName: '',
    motherMobile: '',
    motherEmail: '',
    guardianName: '',
    guardianRelationship: '',
    guardianMobile: '',
    guardianEmail: ''
  });

  // Modal States
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [showMsgModal, setShowMsgModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showFacultyMsgModal, setShowFacultyMsgModal] = useState(false);
  const [showFullDetailsModal, setShowFullDetailsModal] = useState(false);
  const [showParentDetailsModal, setShowParentDetailsModal] = useState(false);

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
      setInvites(list.filter(i => i.roleAllowed === 'student'));
    } catch (err) {
      console.error('[Error] fetchInvites:', err);
      setInviteError('Failed to load student registration links');
    } finally {
      setInvitesLoading(false);
    }
  };

  useEffect(() => {
    fetchInvites();
  }, [sectionId]);

  const handleGenerateStudentLink = async () => {
    setInviteError('');
    setInviteSuccess('');
    try {
      await api.post(`/mentor/sections/${sectionId}/invite`, { role: 'student', expiresInDays: 7 });
      setInviteSuccess('Student registration link generated successfully!');
      fetchInvites();
    } catch (err) {
      console.error('[Error] handleGenerateStudentLink:', err);
      setInviteError(err.response?.data?.message || 'Failed to generate link');
    }
  };

  const handleRegenerateStudentLink = async (inviteId) => {
    setInviteError('');
    setInviteSuccess('');
    try {
      await api.post(`/mentor/invites/${inviteId}/regenerate`);
      setInviteSuccess('Student registration link regenerated successfully!');
      fetchInvites();
    } catch (err) {
      console.error('[Error] handleRegenerateStudentLink:', err);
      setInviteError('Failed to regenerate link');
    }
  };

  const handleDisableStudentLink = async (inviteId) => {
    if (window.confirm('Disable this student registration link?')) {
      setInviteError('');
      setInviteSuccess('');
      try {
        await api.delete(`/mentor/invites/${inviteId}`);
        setInviteSuccess('Link disabled successfully!');
        fetchInvites();
      } catch (err) {
        console.error('[Error] handleDisableStudentLink:', err);
        setInviteError('Failed to disable link');
      }
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Student registration link copied to clipboard!');
  };

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [progressData, setProgressData] = useState(null);
  const [fullDetailsData, setFullDetailsData] = useState(null);
  const [parentDetails, setParentDetails] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [selectedFacultySubject, setSelectedFacultySubject] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [editFormData, setEditFormData] = useState({});

  const handleOpenParentDetails = async (student) => {
    setSelectedStudent(student);
    setParentDetails(null);
    setShowParentDetailsModal(true);
    try {
      const res = await api.get(`/mentor/students/${student._id}/full-details`);
      setParentDetails(res.data.profile);
    } catch (err) {
      alert('Failed to load parent details');
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleEditChange = (e) => setEditFormData({ ...editFormData, [e.target.name]: e.target.value });

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    console.log('[Form Submission] handleCreateStudent', formData);
    setError(''); setSuccess(''); setSubmitLoading(true);
    try {
      await api.post(`/mentor/sections/${sectionId}/students`, formData);
      console.log('[Form Success] Student created successfully');
      setSuccess('Student added to section successfully!');
      setFormData({
        name: '',
        rollNumber: '',
        bloodGroup: '',
        lastSemesterCgpa: '',
        attendancePercentage: '',
        username: '',
        password: '',
        branch: '',
        year: '',
        collegeEmail: '',
        personalEmail: '',
        mobileNumber: '',
        gender: '',
        dob: '',
        address: '',
        fatherName: '',
        fatherMobile: '',
        fatherEmail: '',
        motherName: '',
        motherMobile: '',
        motherEmail: '',
        guardianName: '',
        guardianRelationship: '',
        guardianMobile: '',
        guardianEmail: ''
      });
      refreshDetails();
    } catch (err) {
      console.error('[Form Error] handleCreateStudent:', err.response?.data || err.message);
      setError(err.response?.data?.message || 'Failed to add student');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEditStudentSubmit = async (e) => {
    e.preventDefault();
    console.log('[Form Submission] handleEditStudentSubmit', selectedStudent?._id, editFormData);
    try {
      await api.put(`/mentor/students/${selectedStudent._id}`, editFormData);
      console.log('[Form Success] Student updated successfully');
      setSuccess('Student updated successfully!');
      setShowEditModal(false);
      refreshDetails();
    } catch (err) {
      console.error('[Form Error] handleEditStudentSubmit:', err.response?.data || err.message);
      alert(err.response?.data?.message || 'Failed to update student');
    }
  };

  const handleDeleteStudent = async (id) => {
    if (window.confirm("Delete this student permanently?")) {
      console.log('[Form Submission] handleDeleteStudent', id);
      try {
        await api.delete(`/mentor/students/${id}`);
        console.log('[Form Success] Student deleted successfully');
        refreshDetails();
      } catch (err) {
        console.error('[Form Error] handleDeleteStudent:', err.response?.data || err.message);
        alert(err.response?.data?.message || 'Failed to delete student');
      }
    }
  };

  const getProgressStats = (student) => {
    let totalMarks = 0;
    let weakCount = 0;
    const subs = student.subjectPerformance || [];

    subs.forEach(s => {
      totalMarks += (s.marks || 0);
      if (s.marks < 50 || s.attendance < 65) weakCount++;
    });

    const avgMarks = subs.length > 0 ? (totalMarks / subs.length).toFixed(2) : 0;
    const cgpa = student.lastSemesterCgpa || 0;
    const att = student.attendancePercentage || 0;

    let status = 'Risk';
    let badge = <Badge bg="danger">Risk</Badge>;

    if (cgpa >= 8 && att >= 75 && avgMarks >= 70) {
      status = 'Good';
      badge = <Badge bg="success">Good</Badge>;
    } else if (cgpa >= 6 && att >= 60 && avgMarks >= 50) {
      status = 'Average';
      badge = <Badge bg="warning" text="dark">Average</Badge>;
    }

    return { avgMarks, weakCount, status, badge };
  };

  const handleViewProgress = async (student) => {
    setSelectedStudent(student);
    try {
      const res = await api.get(`/mentor/students/${student._id}/progress`);
      setProgressData(res.data);
      setShowProgressModal(true);
    } catch (err) {
      alert('Failed to load progress details');
    }
  };

  const handleViewFullDetails = async (student) => {
    setSelectedStudent(student);
    try {
      const res = await api.get(`/mentor/students/${student._id}/full-details`);
      setFullDetailsData(res.data);
      setShowFullDetailsModal(true);
    } catch (err) {
      alert('Failed to load full student details');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!window.confirm("Send message to student?")) return;
    try {
      await api.post(`/mentor/students/${selectedStudent._id}/message`, { message: messageText });
      setSuccess('Message sent to student successfully');
      setShowMsgModal(false);
      setMessageText('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send message');
    }
  };



  const handleIntimateFaculty = async (e) => {
    e.preventDefault();
    if (!window.confirm("Intimate faculty regarding this student?")) return;
    try {
      await api.post(`/mentor/students/${selectedStudent._id}/intimate-faculty`, {
        facultyId: selectedFacultySubject.facultyId,
        subjectName: selectedFacultySubject.subjectName,
        message: messageText
      });
      setSuccess(`Intimation sent to ${selectedFacultySubject.facultyName}`);
      setShowFacultyMsgModal(false);
      setMessageText('');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to send intimation');
    }
  };

  const openMsgModal = (student) => {
    setSelectedStudent(student);
    setMessageText('');
    setShowMsgModal(true);
  };


  const openEditModal = (student) => {
    setSelectedStudent(student);
    setEditFormData({
      name: student.user?.name || '',
      rollNumber: student.rollNo || '',
      bloodGroup: student.bloodGroup || '',
      lastSemesterCgpa: student.lastSemesterCgpa || 0,
      attendancePercentage: student.attendancePercentage || 0,
      branch: student.branch || '',
      year: student.year || '',
      collegeEmail: student.collegeEmail || '',
      personalEmail: student.personalEmail || '',
      mobileNumber: student.mobileNumber || '',
      gender: student.gender || '',
      dob: student.dob ? new Date(student.dob).toISOString().split('T')[0] : '',
      address: student.address || '',
      fatherName: student.fatherName || '',
      fatherMobile: student.fatherMobile || '',
      fatherEmail: student.fatherEmail || '',
      motherName: student.motherName || '',
      motherMobile: student.motherMobile || '',
      motherEmail: student.motherEmail || '',
      guardianName: student.guardianName || '',
      guardianRelationship: student.guardianRelationship || '',
      guardianMobile: student.guardianMobile || '',
      guardianEmail: student.guardianEmail || ''
    });
    setShowEditModal(true);
  };

  const openFacultyIntimateModal = (sub) => {
    setSelectedFacultySubject(sub);
    setMessageText(`This student is weak in ${sub.subjectName}. Please guide them.`);
    setShowFacultyMsgModal(true);
  };

  const filteredStudents = (students || []).filter(s => {
    const query = searchQuery.toLowerCase();
    return (
      (s.user?.name && s.user.name.toLowerCase().includes(query)) ||
      (s.rollNo && s.rollNo.toLowerCase().includes(query))
    );
  });

  return (
    <div>
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      {/* Student Search Bar */}
      <Card className="border-0 shadow-sm rounded-4 mb-4">
        <Card.Body className="p-3">
          <Form.Control
            type="text"
            placeholder="Search student by name or roll number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-3"
          />
        </Card.Body>
      </Card>

      <Table responsive hover className="border">
        <thead className="table-light">
          <tr>
            <th>Full Name</th>
            <th>Roll Number</th>
            <th>Assigned Section</th>
            <th>Branch</th>
            <th>Year</th>
            <th>Contact Number</th>
            <th>Email</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredStudents.length === 0 ? (
            <tr><td colSpan="8" className="text-center py-4 text-muted">No students matching search.</td></tr>
          ) : (
            filteredStudents.map(s => {
              return (
                <tr key={s._id} className="align-middle">
                  <td className="fw-semibold">{s.user?.name}</td>
                  <td>{s.rollNo || 'N/A'}</td>
                  <td>{s.sectionName || 'N/A'}</td>
                  <td>{s.branch || 'N/A'}</td>
                  <td>{s.year || 'N/A'}</td>
                  <td>{s.mobileNumber || 'N/A'}</td>
                  <td>{s.collegeEmail || s.user?.email || 'N/A'}</td>
                  <td className="text-end">
                    <Dropdown as={ButtonGroup}>
                      <Button variant="outline-primary" size="sm" onClick={() => handleViewFullDetails(s)}>View</Button>
                      <Dropdown.Toggle split variant="outline-primary" size="sm" id={`dropdown-split-basic-${s._id}`} />
                      <Dropdown.Menu>
                        <Dropdown.Item onClick={() => handleOpenParentDetails(s)}>Parent Details</Dropdown.Item>
                        <Dropdown.Item onClick={() => handleViewProgress(s)}>Progress Analysis</Dropdown.Item>
                        <Dropdown.Item onClick={() => openMsgModal(s)}>Message Student</Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                  </td>
                </tr>
              )
            })
          )}
        </tbody>
      </Table>




      {/* Progress Details Modal */}
      <Modal show={showProgressModal} onHide={() => setShowProgressModal(false)} size="lg" centered>
        <Modal.Header closeButton className="bg-light">
          <Modal.Title className="fw-bold">Student Progress: {progressData?.student?.user?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {progressData ? (
            <>
              <Row className="mb-4 text-center">
                <Col><Card className="bg-light border-0 shadow-sm"><Card.Body><h6>CGPA</h6><h4>{progressData.student.lastSemesterCgpa}</h4></Card.Body></Card></Col>
                <Col><Card className="bg-light border-0 shadow-sm"><Card.Body><h6>Attendance</h6><h4>{progressData.student.attendancePercentage}%</h4></Card.Body></Card></Col>
                <Col><Card className="bg-light border-0 shadow-sm"><Card.Body><h6>Avg Marks</h6><h4>{progressData.avgMarks}%</h4></Card.Body></Card></Col>
                <Col>
                  <Card className={`border-0 shadow-sm text-white ${progressData.student.riskLevel === 'High' ? 'bg-danger' : progressData.student.riskLevel === 'Medium' ? 'bg-warning text-dark' : 'bg-success'}`}>
                    <Card.Body><h6>Risk Level</h6><h4>{progressData.student.riskLevel}</h4></Card.Body>
                  </Card>
                </Col>
              </Row>

              <h6 className="fw-bold mb-3">Subject Performance</h6>
              <Table size="sm" bordered hover>
                <thead className="table-light">
                  <tr>
                    <th>Subject</th>
                    <th>Faculty</th>
                    <th>Marks</th>
                    <th>Attendance</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {progressData.student.subjectPerformance?.map((sub, idx) => {
                    const isWeak = sub.marks < 50 || sub.attendance < 65;
                    return (
                      <tr key={idx} className={isWeak ? 'table-danger' : ''}>
                        <td className="fw-semibold">{sub.subjectName}</td>
                        <td>{sub.facultyName || 'Unassigned'}</td>
                        <td>{sub.marks}</td>
                        <td>{sub.attendance}%</td>
                        <td>
                          {isWeak && (
                            <Button variant="danger" size="sm" onClick={() => openFacultyIntimateModal(sub)}>
                              Intimate Faculty
                            </Button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </Table>
            </>
          ) : (
            <div className="text-center py-5"><Spinner animation="border" /></div>
          )}
        </Modal.Body>
      </Modal>

      {/* Message Student Modal */}
      <Modal show={showMsgModal} onHide={() => setShowMsgModal(false)} centered>
        <Modal.Header closeButton><Modal.Title>Message Student</Modal.Title></Modal.Header>
        <Form onSubmit={handleSendMessage}>
          <Modal.Body>
            <p>To Student: <strong>{selectedStudent?.user?.name}</strong></p>
            <Form.Group>
              <Form.Label>Message</Form.Label>
              <Form.Control as="textarea" rows={4} value={messageText} onChange={e => setMessageText(e.target.value)} required />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowMsgModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Send</Button>
          </Modal.Footer>
        </Form>
      </Modal>


      {/* Full Details Modal */}
      <Modal show={showFullDetailsModal} onHide={() => setShowFullDetailsModal(false)} size="lg" centered>
        <Modal.Header closeButton className="bg-dark text-white">
          <Modal.Title className="fw-bold">Student Profile Details: {selectedStudent?.user?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {fullDetailsData ? (
            <Tabs defaultActiveKey="profile" className="mb-3">
              <Tab eventKey="profile" title="Basic Profile">
                <div className="mb-4 p-3 bg-light rounded-3">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="fw-bold text-secondary">Profile Completion Rate</span>
                    <span className="fw-bold text-primary">{fullDetailsData.profile.profileCompletion || 0}%</span>
                  </div>
                  <ProgressBar now={fullDetailsData.profile.profileCompletion || 0} variant={fullDetailsData.profile.profileCompletion >= 90 ? "success" : "warning"} style={{ height: '8px' }} />
                </div>
                <Row className="g-3 p-2">
                  <Col md={6}><strong>Roll Number:</strong> {fullDetailsData.profile.rollNo}</Col>
                  <Col md={6}><strong>Gender:</strong> {fullDetailsData.profile.gender || 'N/A'}</Col>
                  <Col md={6}><strong>DOB:</strong> {fullDetailsData.profile.dob ? new Date(fullDetailsData.profile.dob).toLocaleDateString() : 'N/A'}</Col>
                  <Col md={6}><strong>Blood Group:</strong> {fullDetailsData.profile.bloodGroup || 'N/A'}</Col>
                  <Col md={6}><strong>Branch:</strong> {fullDetailsData.profile.branch || 'N/A'}</Col>
                  <Col md={6}><strong>Academic Year:</strong> {fullDetailsData.profile.year || 'N/A'}</Col>
                  <Col md={6}><strong>Mobile:</strong> {fullDetailsData.profile.mobileNumber || 'N/A'}</Col>
                  <Col md={6}><strong>College Email:</strong> {fullDetailsData.profile.collegeEmail || 'N/A'}</Col>
                  <Col md={6}><strong>Personal Email:</strong> {fullDetailsData.profile.personalEmail || 'N/A'}</Col>
                  <Col md={6}><strong>Emergency Contact:</strong> {fullDetailsData.profile.emergencyContact || 'N/A'}</Col>
                  <Col md={12}><strong>Address:</strong> {fullDetailsData.profile.address || 'N/A'}</Col>
                </Row>
              </Tab>
              <Tab eventKey="academics" title="Submissions & Leaves">
                <div className="p-2">
                  <h6 className="fw-bold text-primary mt-2">Assignments Submissions ({fullDetailsData.assignments?.length})</h6>
                  <ul className="list-group list-group-flush mb-3">
                    {fullDetailsData.assignments?.map((a, i) => (
                      <li key={i} className="list-group-item d-flex justify-content-between align-items-center">
                        {a.assignment?.title || 'Assignment'}
                        <Badge bg={a.status === 'Submitted' ? 'success' : 'warning'}>{a.status}</Badge>
                      </li>
                    ))}
                  </ul>

                  <h6 className="fw-bold text-info">Quiz Submissions ({fullDetailsData.quizzes?.length})</h6>
                  <ul className="list-group list-group-flush mb-3">
                    {fullDetailsData.quizzes?.map((q, i) => (
                      <li key={i} className="list-group-item d-flex justify-content-between align-items-center">
                        {q.quiz?.title || 'Quiz'}
                        <Badge bg="success">Score: {q.score}</Badge>
                      </li>
                    ))}
                  </ul>

                  <h6 className="fw-bold text-danger">Leave Applications ({fullDetailsData.leaves?.length})</h6>
                  <ul className="list-group list-group-flush">
                    {fullDetailsData.leaves?.map((l, i) => (
                      <li key={i} className="list-group-item d-flex justify-content-between align-items-center">
                        <div>
                          <strong>Reason:</strong> {l.reason} <br />
                          <small className="text-muted">{new Date(l.fromDate).toLocaleDateString()} - {new Date(l.toDate).toLocaleDateString()}</small>
                        </div>
                        <Badge bg={l.status === 'Approved' ? 'success' : l.status === 'Rejected' ? 'danger' : 'warning'}>{l.status}</Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              </Tab>
            </Tabs>
          ) : (
            <div className="text-center py-4"><Spinner animation="border" /></div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowFullDetailsModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>

      {/* Parent Details Modal */}
      <Modal show={showParentDetailsModal} onHide={() => setShowParentDetailsModal(false)} centered size="lg">
        <Modal.Header closeButton className="bg-success text-white">
          <Modal.Title className="fw-bold">Parent & Guardian Details: {selectedStudent?.user?.name}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          {parentDetails ? (
            <Row className="g-3">
              <Col md={6}>
                <Card className="border border-light-subtle shadow-sm bg-light-subtle h-100">
                  <Card.Body>
                    <h6 className="fw-bold text-success border-bottom pb-2">Father's Information</h6>
                    <div className="mb-2"><strong>Name:</strong> {parentDetails.fatherName || 'N/A'}</div>
                    <div className="mb-2"><strong>Mobile:</strong> {parentDetails.fatherMobile || 'N/A'}</div>
                    <div><strong>Email:</strong> {parentDetails.fatherEmail || 'N/A'}</div>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={6}>
                <Card className="border border-light-subtle shadow-sm bg-light-subtle h-100">
                  <Card.Body>
                    <h6 className="fw-bold text-success border-bottom pb-2">Mother's Information</h6>
                    <div className="mb-2"><strong>Name:</strong> {parentDetails.motherName || 'N/A'}</div>
                    <div className="mb-2"><strong>Mobile:</strong> {parentDetails.motherMobile || 'N/A'}</div>
                    <div><strong>Email:</strong> {parentDetails.motherEmail || 'N/A'}</div>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={12}>
                <Card className="border border-light-subtle shadow-sm bg-light-subtle">
                  <Card.Body>
                    <h6 className="fw-bold text-success border-bottom pb-2">Contact & Addresses</h6>
                    <div className="mb-2"><strong>Primary Parent Email:</strong> {parentDetails.parentEmail || 'N/A'}</div>
                    <div><strong>Permanent Address:</strong> {parentDetails.address || 'N/A'}</div>
                  </Card.Body>
                </Card>
              </Col>
              {(parentDetails.guardianName || parentDetails.guardianMobile || parentDetails.guardianEmail || parentDetails.guardianRelationship) && (
                <Col md={12}>
                  <Card className="border border-light-subtle shadow-sm bg-light-subtle">
                    <Card.Body>
                      <h6 className="fw-bold text-warning border-bottom pb-2">Guardian's Information</h6>
                      <div className="mb-2"><strong>Name:</strong> {parentDetails.guardianName || 'N/A'}</div>
                      <div className="mb-2"><strong>Relationship:</strong> {parentDetails.guardianRelationship || 'N/A'}</div>
                      <div className="mb-2"><strong>Mobile:</strong> {parentDetails.guardianMobile || 'N/A'}</div>
                      <div><strong>Email:</strong> {parentDetails.guardianEmail || 'N/A'}</div>
                    </Card.Body>
                  </Card>
                </Col>
              )}
            </Row>
          ) : (
            <div className="text-center py-4"><Spinner animation="border" /></div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowParentDetailsModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>

      {/* Intimate Faculty Modal */}
      <Modal show={showFacultyMsgModal} onHide={() => setShowFacultyMsgModal(false)} centered>
        <Modal.Header closeButton><Modal.Title>Intimate Faculty</Modal.Title></Modal.Header>
        <Form onSubmit={handleIntimateFaculty}>
          <Modal.Body>
            <p>To Faculty: <strong>{selectedFacultySubject?.facultyName}</strong></p>
            <p>Subject: <strong>{selectedFacultySubject?.subjectName}</strong></p>
            <p>Regarding Student: <strong>{selectedStudent?.user?.name}</strong></p>
            <Form.Group>
              <Form.Label>Message</Form.Label>
              <Form.Control as="textarea" rows={4} value={messageText} onChange={e => setMessageText(e.target.value)} required />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowFacultyMsgModal(false)}>Cancel</Button>
            <Button variant="danger" type="submit">Send Intimation</Button>
          </Modal.Footer>
        </Form>
      </Modal>

    </div>


  );
};

export default ManageStudents;
