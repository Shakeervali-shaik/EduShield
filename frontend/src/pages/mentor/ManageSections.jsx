import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Spinner, Alert, Badge, Tabs, Tab, Modal, ListGroup } from 'react-bootstrap';
import { 
  FaPlus, FaTrash, FaUserGraduate, FaChalkboardTeacher, FaComments, 
  FaCalendarCheck, FaClock, FaBullhorn, FaEye, FaEdit, FaChartBar, FaCalendarAlt
} from 'react-icons/fa';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import api from '../../services/api';

const ManageSections = () => {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Selected Active Section
  const [selectedSectionId, setSelectedSectionId] = useState(localStorage.getItem('edushield_active_section') || null);
  const [sectionDetails, setSectionDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Modal controls
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Form inputs
  const [formData, setFormData] = useState({ className: '', year: '1st Year', sectionName: '', description: '' });
  const [editSectionData, setEditSectionData] = useState({ id: '', className: '', year: '1st Year', sectionName: '', description: '' });
  const [timetableForm, setTimetableForm] = useState({ day: 'Monday', startTime: '', endTime: '', subject: '', room: '' });
  const [announcementForm, setAnnouncementForm] = useState({ title: '', message: '', priority: 'Normal' });
  const [selectedStudentForOverride, setSelectedStudentForOverride] = useState(null);
  const [attendanceOverrideForm, setAttendanceOverrideForm] = useState({
    date: new Date().toISOString().split('T')[0],
    status: 'Present',
    remarks: 'Authorized adjustment'
  });

  useEffect(() => {
    fetchSections();
  }, []);

  useEffect(() => {
    if (selectedSectionId) {
      fetchSectionDetails(selectedSectionId);
    } else {
      setSectionDetails(null);
    }
  }, [selectedSectionId]);

  const fetchSections = async () => {
    setLoading(true);
    try {
      const res = await api.get('/mentor/sections');
      setSections(res.data || []);
      const stored = localStorage.getItem('edushield_active_section');
      if (stored && res.data.some(s => s._id === stored)) {
        setSelectedSectionId(stored);
      }
    } catch (err) {
      setError('Failed to load sections list.');
    } finally {
      setLoading(false);
    }
  };

  const fetchSectionDetails = async (id) => {
    setDetailsLoading(true);
    try {
      const res = await api.get(`/mentor/sections/${id}`);
      setSectionDetails(res.data);
    } catch (err) {
      setError('Failed to load section details.');
      setSelectedSectionId(null);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitLoading(true);
    try {
      await api.post('/mentor/sections', formData);
      setSuccess('Section created successfully!');
      setFormData({ className: '', year: '1st Year', sectionName: '', description: '' });
      setShowCreateModal(false);
      fetchSections();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create section.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleUpdateSection = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitLoading(true);
    try {
      await api.put(`/mentor/sections/${editSectionData.id}`, {
        className: editSectionData.className,
        year: editSectionData.year,
        sectionName: editSectionData.sectionName,
        description: editSectionData.description
      });
      setSuccess('Section details updated!');
      setShowEditModal(false);
      fetchSections();
      if (selectedSectionId === editSectionData.id) {
        fetchSectionDetails(selectedSectionId);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update section.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDeleteSection = async (id) => {
    if (!window.confirm('Delete this section permanently? This will unassign all linked students/faculty.')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/mentor/sections/${id}`);
      setSuccess('Section deleted.');
      if (selectedSectionId === id) {
        setSelectedSectionId(null);
        localStorage.removeItem('edushield_active_section');
      }
      fetchSections();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete section.');
    }
  };

  // Timetable additions/deletions
  const handleCreateTimetableSlot = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/mentor/timetable/manual', {
        ...timetableForm,
        sectionId: selectedSectionId
      });
      setSuccess('Timetable slot added successfully!');
      setTimetableForm({ day: 'Monday', startTime: '', endTime: '', subject: '', room: '' });
      fetchSectionDetails(selectedSectionId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add timetable slot.');
    }
  };

  const handleDeleteTimetableSlot = async (slotId) => {
    if (!window.confirm('Remove this scheduled slot?')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/mentor/timetable/${slotId}`);
      setSuccess('Timetable slot removed.');
      fetchSectionDetails(selectedSectionId);
    } catch (err) {
      setError('Failed to delete timetable slot.');
    }
  };

  // Announcements publisher/deletions
  const handleCreateAnnouncement = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.post('/mentor/announcements', {
        ...announcementForm,
        targetType: 'section',
        sectionId: selectedSectionId
      });
      setSuccess('Section announcement published.');
      setAnnouncementForm({ title: '', message: '', priority: 'Normal' });
      fetchSectionDetails(selectedSectionId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish announcement.');
    }
  };

  const handleDeleteAnnouncement = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/mentor/announcements/${id}`);
      setSuccess('Announcement deleted.');
      fetchSectionDetails(selectedSectionId);
    } catch (err) {
      setError('Failed to delete announcement.');
    }
  };

  // Attendance adjustment overrides
  const handleAttendanceOverride = async (e) => {
    e.preventDefault();
    if (!selectedStudentForOverride) return;
    setError('');
    setSuccess('');
    try {
      await api.post('/mentor/attendance/override', {
        studentId: selectedStudentForOverride._id,
        ...attendanceOverrideForm
      });
      setSuccess(`Attendance adjusted for ${selectedStudentForOverride.user?.name || 'student'}`);
      setShowOverrideModal(false);
      fetchSectionDetails(selectedSectionId);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to override attendance.');
    }
  };

  const handleEnterWorkspace = (id) => {
    localStorage.setItem('edushield_active_section', id);
    setSelectedSectionId(id);
  };

  const handleLeaveWorkspace = () => {
    setSelectedSectionId(null);
    localStorage.removeItem('edushield_active_section');
    setSectionDetails(null);
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading your academic sections...</p>
      </Container>
    );
  }

  // Render Section Workspace
  if (selectedSectionId && sectionDetails) {
    const { section = {}, students = [], faculty = [], summary = {}, timetables = [], announcements = [] } = sectionDetails;

    // Build Analytics details
    const attendanceChartData = students.map(s => ({
      name: s.user?.name || s.rollNo || 'Student',
      Attendance: s.attendancePercentage || 0
    }));

    const cgpaChartData = students.map(s => ({
      name: s.user?.name || s.rollNo || 'Student',
      CGPA: s.lastSemesterCgpa || 0
    }));

    const safeCount = students.filter(s => s.riskAnalysis?.riskCategory === 'Safe').length;
    const criticalCount = students.filter(s => s.riskAnalysis?.riskCategory === 'Critical').length;
    const atRiskCount = students.filter(s => s.riskAnalysis?.riskCategory === 'At Risk' || s.riskAnalysis?.riskCategory === 'Moderate').length;

    const riskPieData = [
      { name: 'Safe', value: safeCount, color: '#198754' },
      { name: 'At Risk', value: atRiskCount, color: '#ffc107' },
      { name: 'Critical', value: criticalCount, color: '#dc3545' }
    ].filter(d => d.value > 0);

    return (
      <Container className="py-4">
        {/* Workspace Header */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <Button variant="outline-dark" onClick={handleLeaveWorkspace} className="fw-semibold px-3 py-2 rounded-3 border">
            &larr; Back to Sections List
          </Button>
          <div className="d-flex align-items-center gap-2">
            <Badge bg="primary" className="px-3 py-2 rounded-pill small">
              Session: {section?.year || 'N/A'}
            </Badge>
            <Badge bg="success" className="px-3 py-2 rounded-pill small">
              Students: {students?.length || 0}
            </Badge>
          </div>
        </div>

        <div className="mb-4">
          <h2 className="fw-bold text-dark mb-1">
            Section Workspace: {section?.className} - {section?.sectionName}
          </h2>
          {section?.description && <p className="text-muted mb-0">{section.description}</p>}
        </div>

        {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="border-0 shadow-sm mb-4">{error}</Alert>}
        {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="border-0 shadow-sm mb-4">{success}</Alert>}

        {detailsLoading ? (
          <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>
        ) : (
          <Tabs defaultActiveKey="students" className="mb-4 custom-tabs bg-white p-2 rounded shadow-sm border-0">
            {/* 1. STUDENTS TAB */}
            <Tab eventKey="students" title={<span><FaUserGraduate className="me-1" /> Students</span>}>
              <Card className="border-0 shadow-sm rounded-4">
                <Card.Body className="p-4">
                  <h5 className="fw-bold text-dark mb-3">Section Student Roster</h5>
                  <Table responsive hover className="align-middle border-0">
                    <thead className="table-light border-0">
                      <tr>
                        <th>Name</th>
                        <th>Roll Number</th>
                        <th>Branch</th>
                        <th>Year</th>
                        <th>Mobile</th>
                        <th>College Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="text-center py-4 text-muted">No students assigned to this section yet.</td>
                        </tr>
                      ) : (
                        students.map(st => (
                          <tr key={st._id}>
                            <td className="fw-semibold text-dark">{st.user?.name || 'N/A'}</td>
                            <td><Badge bg="secondary">{st.rollNo || 'N/A'}</Badge></td>
                            <td>{st.branch || 'N/A'}</td>
                            <td>{st.year || 'N/A'}</td>
                            <td>{st.mobileNumber || 'N/A'}</td>
                            <td>{st.collegeEmail || 'N/A'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            </Tab>

            {/* 2. FACULTY TAB */}
            <Tab eventKey="faculty" title={<span><FaChalkboardTeacher className="me-1" /> Faculty</span>}>
              <Card className="border-0 shadow-sm rounded-4">
                <Card.Body className="p-4">
                  <h5 className="fw-bold text-dark mb-3">Assigned Faculty Members</h5>
                  <Table responsive hover className="align-middle border-0">
                    <thead className="table-light border-0">
                      <tr>
                        <th>Faculty Name</th>
                        <th>Subject Assigned</th>
                        <th>Department</th>
                        <th>Specialization</th>
                        <th>Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      {faculty.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center py-4 text-muted">No faculty assigned to this section yet.</td>
                        </tr>
                      ) : (
                        faculty.map(fac => (
                          <tr key={fac._id}>
                            <td className="fw-semibold text-dark">{fac.user?.name || 'N/A'}</td>
                            <td><Badge bg="info">{fac.subject || 'N/A'}</Badge></td>
                            <td>{fac.department || 'N/A'}</td>
                            <td>{fac.specialization || 'N/A'}</td>
                            <td>{fac.collegeEmail || fac.user?.email || 'N/A'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            </Tab>

            {/* 3. ATTENDANCE TAB */}
            <Tab eventKey="attendance" title={<span><FaCalendarCheck className="me-1" /> Attendance</span>}>
              <Card className="border-0 shadow-sm rounded-4">
                <Card.Body className="p-4">
                  <h5 className="fw-bold text-dark mb-3">Attendance Summary & Adjustments</h5>
                  <Table responsive hover className="align-middle border-0">
                    <thead className="table-light border-0">
                      <tr>
                        <th>Student Name</th>
                        <th>Roll Number</th>
                        <th>Attendance Rate</th>
                        <th>Status</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center py-4 text-muted">No students available.</td>
                        </tr>
                      ) : (
                        students.map(st => {
                          const att = st.attendancePercentage || 0;
                          const isRisk = att < 75;
                          return (
                            <tr key={st._id}>
                              <td className="fw-semibold text-dark">{st.user?.name || 'N/A'}</td>
                              <td><Badge bg="secondary">{st.rollNo || 'N/A'}</Badge></td>
                              <td className="fw-bold">{att}%</td>
                              <td>
                                <Badge bg={isRisk ? 'danger' : 'success'}>
                                  {isRisk ? 'Low Attendance' : 'Excellent'}
                                </Badge>
                              </td>
                              <td className="text-end">
                                <Button 
                                  variant="outline-primary" 
                                  size="sm"
                                  onClick={() => { setSelectedStudentForOverride(st); setShowOverrideModal(true); }}
                                >
                                  Override Attendance
                                </Button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </Table>
                </Card.Body>
              </Card>
            </Tab>

            {/* 4. TIMETABLE TAB */}
            <Tab eventKey="timetable" title={<span><FaClock className="me-1" /> Timetable</span>}>
              <Row className="g-4">
                <Col lg={4}>
                  <Card className="border-0 shadow-sm rounded-4 h-100 bg-white">
                    <Card.Header className="bg-light fw-bold py-3">Add Class Slot</Card.Header>
                    <Card.Body className="p-4">
                      <Form onSubmit={handleCreateTimetableSlot}>
                        <Form.Group className="mb-3">
                          <Form.Label className="small fw-semibold text-muted">Select Day</Form.Label>
                          <Form.Select 
                            value={timetableForm.day} 
                            onChange={(e) => setTimetableForm({ ...timetableForm, day: e.target.value })}
                            className="rounded-3"
                          >
                            <option value="Monday">Monday</option>
                            <option value="Tuesday">Tuesday</option>
                            <option value="Wednesday">Wednesday</option>
                            <option value="Thursday">Thursday</option>
                            <option value="Friday">Friday</option>
                            <option value="Saturday">Saturday</option>
                          </Form.Select>
                        </Form.Group>
                        <Form.Group className="mb-3">
                          <Form.Label className="small fw-semibold text-muted">Subject / Lecture</Form.Label>
                          <Form.Control 
                            type="text" 
                            placeholder="e.g. Data Structures"
                            value={timetableForm.subject}
                            onChange={(e) => setTimetableForm({ ...timetableForm, subject: e.target.value })}
                            required
                            className="rounded-3"
                          />
                        </Form.Group>
                        <Form.Group className="mb-3">
                          <Form.Label className="small fw-semibold text-muted">Start Time</Form.Label>
                          <Form.Control 
                            type="text" 
                            placeholder="e.g. 09:00 AM"
                            value={timetableForm.startTime}
                            onChange={(e) => setTimetableForm({ ...timetableForm, startTime: e.target.value })}
                            required
                            className="rounded-3"
                          />
                        </Form.Group>
                        <Form.Group className="mb-3">
                          <Form.Label className="small fw-semibold text-muted">End Time</Form.Label>
                          <Form.Control 
                            type="text" 
                            placeholder="e.g. 10:00 AM"
                            value={timetableForm.endTime}
                            onChange={(e) => setTimetableForm({ ...timetableForm, endTime: e.target.value })}
                            required
                            className="rounded-3"
                          />
                        </Form.Group>
                        <Form.Group className="mb-4">
                          <Form.Label className="small fw-semibold text-muted">Room / Hall</Form.Label>
                          <Form.Control 
                            type="text" 
                            placeholder="e.g. Lecture Hall B"
                            value={timetableForm.room}
                            onChange={(e) => setTimetableForm({ ...timetableForm, room: e.target.value })}
                            required
                            className="rounded-3"
                          />
                        </Form.Group>
                        <Button variant="primary" type="submit" className="w-100 py-2 rounded-3 fw-bold">
                          Create Class Slot
                        </Button>
                      </Form>
                    </Card.Body>
                  </Card>
                </Col>

                <Col lg={8}>
                  <Card className="border-0 shadow-sm rounded-4 bg-white">
                    <Card.Header className="bg-light fw-bold py-3">Scheduled Timetable Grid</Card.Header>
                    <Card.Body className="p-0">
                      <Table responsive hover className="mb-0 align-middle">
                        <thead className="table-light">
                          <tr>
                            <th className="px-4">Day</th>
                            <th>Time Slot</th>
                            <th>Subject</th>
                            <th>Room</th>
                            <th className="text-end px-4">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {timetables.length === 0 ? (
                            <tr>
                              <td colSpan="5" className="text-center py-5 text-muted">No classes scheduled in timetable.</td>
                            </tr>
                          ) : (
                            timetables.map(t => (
                              <tr key={t._id}>
                                <td className="px-4 fw-semibold">{t.day}</td>
                                <td>{t.startTime} - {t.endTime}</td>
                                <td>{t.subject}</td>
                                <td><Badge bg="dark">{t.room}</Badge></td>
                                <td className="text-end px-4">
                                  <Button 
                                    variant="outline-danger" 
                                    size="sm"
                                    onClick={() => handleDeleteTimetableSlot(t._id)}
                                  >
                                    <FaTrash size={12} />
                                  </Button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </Table>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>
            </Tab>

            {/* 5. ANNOUNCEMENTS TAB */}
            <Tab eventKey="announcements" title={<span><FaBullhorn className="me-1" /> Announcements</span>}>
              <Row className="g-4">
                <Col lg={4}>
                  <Card className="border-0 shadow-sm rounded-4 h-100 bg-white">
                    <Card.Header className="bg-light fw-bold py-3">Publish Section Announcement</Card.Header>
                    <Card.Body className="p-4">
                      <Form onSubmit={handleCreateAnnouncement}>
                        <Form.Group className="mb-3">
                          <Form.Label className="small fw-semibold text-muted">Title</Form.Label>
                          <Form.Control 
                            type="text" 
                            placeholder="e.g. Lab internal exams schedule"
                            value={announcementForm.title}
                            onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
                            required
                            className="rounded-3"
                          />
                        </Form.Group>
                        <Form.Group className="mb-3">
                          <Form.Label className="small fw-semibold text-muted">Announcement Content</Form.Label>
                          <Form.Control 
                            as="textarea" 
                            rows={4} 
                            placeholder="Type announcement details here..."
                            value={announcementForm.message}
                            onChange={(e) => setAnnouncementForm({ ...announcementForm, message: e.target.value })}
                            required
                            className="rounded-3"
                          />
                        </Form.Group>
                        <Form.Group className="mb-4">
                          <Form.Label className="small fw-semibold text-muted">Priority</Form.Label>
                          <Form.Select 
                            value={announcementForm.priority} 
                            onChange={(e) => setAnnouncementForm({ ...announcementForm, priority: e.target.value })}
                            className="rounded-3"
                          >
                            <option value="Normal">Normal</option>
                            <option value="Important">Important</option>
                            <option value="Urgent">Urgent</option>
                          </Form.Select>
                        </Form.Group>
                        <Button variant="primary" type="submit" className="w-100 py-2 rounded-3 fw-bold">
                          Publish Announcement
                        </Button>
                      </Form>
                    </Card.Body>
                  </Card>
                </Col>

                <Col lg={8}>
                  <Card className="border-0 shadow-sm rounded-4 bg-white">
                    <Card.Header className="bg-light fw-bold py-3">Announcements Log</Card.Header>
                    <Card.Body className="p-0">
                      <Table responsive hover className="mb-0 align-middle">
                        <thead className="table-light">
                          <tr>
                            <th className="px-4">Date</th>
                            <th>Priority</th>
                            <th>Announcement Info</th>
                            <th className="text-end px-4">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {announcements.length === 0 ? (
                            <tr>
                              <td colSpan="4" className="text-center py-5 text-muted">No announcements published for this section yet.</td>
                            </tr>
                          ) : (
                            announcements.map(ann => (
                              <tr key={ann._id}>
                                <td className="px-4"><small>{new Date(ann.createdAt).toLocaleDateString()}</small></td>
                                <td>
                                  <Badge bg={ann.priority === 'Urgent' ? 'danger' : ann.priority === 'Important' ? 'warning' : 'primary'}>
                                    {ann.priority}
                                  </Badge>
                                </td>
                                <td>
                                  <div className="fw-semibold text-dark">{ann.title}</div>
                                  <div className="text-muted small mt-1">{ann.message}</div>
                                </td>
                                <td className="text-end px-4">
                                  <Button 
                                    variant="outline-danger" 
                                    size="sm"
                                    onClick={() => handleDeleteAnnouncement(ann._id)}
                                  >
                                    <FaTrash size={12} />
                                  </Button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </Table>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>
            </Tab>

            {/* 6. ANALYTICS TAB */}
            <Tab eventKey="analytics" title={<span><FaChartBar className="me-1" /> Analytics</span>}>
              <Row className="mb-4 g-3">
                <Col md={3}>
                  <Card className="border-0 shadow-sm rounded-4 bg-primary text-white text-center py-3">
                    <h3>{students.length}</h3>
                    <small>Total Students</small>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="border-0 shadow-sm rounded-4 bg-info text-white text-center py-3">
                    <h3>{faculty.length}</h3>
                    <small>Faculty Members</small>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="border-0 shadow-sm rounded-4 bg-success text-white text-center py-3">
                    <h3>{summary?.avgAttendance || 0}%</h3>
                    <small>Avg Attendance</small>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="border-0 shadow-sm rounded-4 bg-danger text-white text-center py-3">
                    <h3>{summary?.riskCount || 0}</h3>
                    <small>Critical Cases</small>
                  </Card>
                </Col>
              </Row>

              <Row className="g-4">
                {/* Attendance Chart */}
                <Col lg={6}>
                  <Card className="border-0 shadow-sm rounded-4 p-3 bg-white">
                    <h6 className="fw-bold mb-3 text-dark">Section Attendance Roster</h6>
                    <div style={{ width: '100%', height: '260px' }}>
                      {attendanceChartData.length === 0 ? (
                        <div className="text-center py-5 text-muted">No student records.</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={attendanceChartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                            <YAxis domain={[0, 100]} />
                            <Tooltip />
                            <Bar dataKey="Attendance" fill="#0d6efd" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </Card>
                </Col>

                {/* CGPA Performance Chart */}
                <Col lg={6}>
                  <Card className="border-0 shadow-sm rounded-4 p-3 bg-white">
                    <h6 className="fw-bold mb-3 text-dark">Performance Trends (CGPA)</h6>
                    <div style={{ width: '100%', height: '260px' }}>
                      {cgpaChartData.length === 0 ? (
                        <div className="text-center py-5 text-muted">No CGPA records.</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={cgpaChartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                            <YAxis domain={[0, 10]} />
                            <Tooltip />
                            <Line type="monotone" dataKey="CGPA" stroke="#198754" strokeWidth={2} />
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </Card>
                </Col>

                {/* Risk Distribution Chart */}
                {riskPieData.length > 0 && (
                  <Col lg={6} className="mx-auto">
                    <Card className="border-0 shadow-sm rounded-4 p-3 bg-white text-center">
                      <h6 className="fw-bold mb-3 text-dark">Academic Dropout & Burnout Risk Analysis</h6>
                      <div className="d-flex flex-column align-items-center justify-content-center" style={{ width: '100%', height: '220px' }}>
                        <ResponsiveContainer width="100%" height="80%">
                          <PieChart>
                            <Pie
                              data={riskPieData}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={70}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {riskPieData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="d-flex justify-content-center gap-3 mt-2">
                          {riskPieData.map(entry => (
                            <span key={entry.name} className="small fw-semibold">
                              <span className="badge me-1" style={{ backgroundColor: entry.color }}>&nbsp;</span>
                              {entry.name}: {entry.value}
                            </span>
                          ))}
                        </div>
                      </div>
                    </Card>
                  </Col>
                )}
              </Row>
            </Tab>
          </Tabs>
        )}

        {/* Override Attendance Modal */}
        <Modal show={showOverrideModal} onHide={() => setShowOverrideModal(false)} centered>
          <Modal.Header closeButton>
            <Modal.Title className="fw-bold text-dark">Override Student Attendance</Modal.Title>
          </Modal.Header>
          <Form onSubmit={handleAttendanceOverride}>
            <Modal.Body>
              {selectedStudentForOverride && (
                <div className="alert alert-light border small text-muted mb-3">
                  Adjusting records for: <strong>{selectedStudentForOverride.user?.name}</strong> ({selectedStudentForOverride.rollNo || 'N/A'}).
                </div>
              )}
              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Target Date</Form.Label>
                <Form.Control 
                  type="date"
                  value={attendanceOverrideForm.date}
                  onChange={(e) => setAttendanceOverrideForm({ ...attendanceOverrideForm, date: e.target.value })}
                  required
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Attendance Status</Form.Label>
                <Form.Select 
                  value={attendanceOverrideForm.status}
                  onChange={(e) => setAttendanceOverrideForm({ ...attendanceOverrideForm, status: e.target.value })}
                  required
                >
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Reason / Remarks</Form.Label>
                <Form.Control 
                  type="text"
                  placeholder="e.g. Medical certificate approved"
                  value={attendanceOverrideForm.remarks}
                  onChange={(e) => setAttendanceOverrideForm({ ...attendanceOverrideForm, remarks: e.target.value })}
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setShowOverrideModal(false)}>Cancel</Button>
              <Button variant="primary" type="submit">Apply Adjustment</Button>
            </Modal.Footer>
          </Form>
        </Modal>
      </Container>
    );
  }

  // Render Section Cards List
  return (
    <Container className="py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-5 gap-3">
        <div>
          <h2 className="fw-bold text-dark mb-1">Academic Sections</h2>
          <p className="text-muted mb-0">Create, manage, and audit academic groups, view timetables, and monitor performance analytics.</p>
        </div>
        <Button variant="primary" onClick={() => setShowCreateModal(true)} className="fw-bold px-4 py-2 rounded-3">
          <FaPlus className="me-2" /> Create Section
        </Button>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="border-0 shadow-sm mb-4">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="border-0 shadow-sm mb-4">{success}</Alert>}

      {sections.length === 0 ? (
        <Card className="border-0 shadow-sm rounded-4 text-center p-5">
          <Card.Body>
            <h5 className="fw-bold text-muted mb-2">No sections defined yet.</h5>
            <p className="text-muted small">Create an academic group to begin student onboarding, faculty assignments, and workspace management.</p>
          </Card.Body>
        </Card>
      ) : (
        <Row className="g-4">
          {sections.map(sec => (
            <Col key={sec._id} md={4}>
              <Card className="border-0 shadow-sm rounded-4 h-100 bg-white">
                <Card.Body className="p-4 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <h4 className="fw-bold text-dark mb-0">{sec.className} - {sec.sectionName}</h4>
                      <Badge bg="primary" className="px-2 py-1">{sec.year}</Badge>
                    </div>
                    {sec.description && <p className="text-muted small mb-3">{sec.description}</p>}
                    <hr className="my-3 text-light" />
                    <div className="d-flex justify-content-around text-center py-2 bg-light rounded-3 mb-3">
                      <div>
                        <div className="fw-bold text-dark h5 mb-0">{sec.students?.length || 0}</div>
                        <small className="text-muted small">Students</small>
                      </div>
                      <div>
                        <div className="fw-bold text-dark h5 mb-0">{sec.faculty?.length || 0}</div>
                        <small className="text-muted small">Faculty</small>
                      </div>
                    </div>
                  </div>
                  <div className="d-flex justify-content-between align-items-center gap-2">
                    <Button variant="primary" size="sm" onClick={() => handleEnterWorkspace(sec._id)} className="fw-bold flex-grow-1 py-2">
                      <FaEye className="me-1" /> Workspace
                    </Button>
                    <Button 
                      variant="outline-secondary" 
                      size="sm"
                      onClick={() => {
                        setEditSectionData({
                          id: sec._id,
                          className: sec.className,
                          year: sec.year,
                          sectionName: sec.sectionName,
                          description: sec.description || ''
                        });
                        setShowEditModal(true);
                      }}
                      className="py-2"
                    >
                      <FaEdit />
                    </Button>
                    <Button variant="outline-danger" size="sm" onClick={() => handleDeleteSection(sec._id)} className="py-2">
                      <FaTrash />
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      {/* Create Section Modal */}
      <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold text-dark">Create Section</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleCreateSection}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Class Name</Form.Label>
              <Form.Control 
                type="text" 
                placeholder="e.g. B-TECH-CSE" 
                value={formData.className} 
                onChange={(e) => setFormData({ ...formData, className: e.target.value })} 
                required 
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Academic Year</Form.Label>
              <Form.Select 
                value={formData.year} 
                onChange={(e) => setFormData({ ...formData, year: e.target.value })} 
                required
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Section Name</Form.Label>
              <Form.Control 
                type="text" 
                placeholder="e.g. A" 
                value={formData.sectionName} 
                onChange={(e) => setFormData({ ...formData, sectionName: e.target.value })} 
                required 
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Description (Optional)</Form.Label>
              <Form.Control 
                as="textarea" 
                rows={2} 
                placeholder="Brief section details..." 
                value={formData.description} 
                onChange={(e) => setFormData({ ...formData, description: e.target.value })} 
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowCreateModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={submitLoading}>
              {submitLoading ? 'Creating...' : 'Create'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Edit Section Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold text-dark">Edit Section Details</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleUpdateSection}>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Class Name</Form.Label>
              <Form.Control 
                type="text" 
                value={editSectionData.className} 
                onChange={(e) => setEditSectionData({ ...editSectionData, className: e.target.value })} 
                required 
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Academic Year</Form.Label>
              <Form.Select 
                value={editSectionData.year} 
                onChange={(e) => setEditSectionData({ ...editSectionData, year: e.target.value })} 
                required
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Section Name</Form.Label>
              <Form.Control 
                type="text" 
                value={editSectionData.sectionName} 
                onChange={(e) => setEditSectionData({ ...editSectionData, sectionName: e.target.value })} 
                required 
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Description (Optional)</Form.Label>
              <Form.Control 
                as="textarea" 
                rows={2} 
                value={editSectionData.description} 
                onChange={(e) => setEditSectionData({ ...editSectionData, description: e.target.value })} 
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={submitLoading}>
              {submitLoading ? 'Saving...' : 'Save Changes'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
        .custom-tabs .nav-link { color: #495057; border: 0 !important; font-weight: 600; padding: 0.75rem 1.25rem; border-radius: 8px; margin-right: 4px; transition: all 0.2s; }
        .custom-tabs .nav-link.active { background-color: #0d6efd !important; color: #fff !important; }
      `}} />
    </Container>
  );
};

export default ManageSections;
