import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Badge, Spinner, Alert, Modal } from 'react-bootstrap';
import { FaFileCode, FaClipboardList, FaPlus, FaCheckCircle, FaUserCheck } from 'react-icons/fa';
import api from '../../services/api';

const FacultyPracticalWork = () => {
  const [tasks, setTasks] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create Task Form State
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    type: 'Coding Exercise',
    sectionId: '',
    subject: '',
    dueDate: '',
    file: null
  });
  const [submitting, setSubmitting] = useState(false);

  // Submissions Modal State
  const [showSubmissionsModal, setShowSubmissionsModal] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [subsLoading, setSubsLoading] = useState(false);

  // Grading Modal State
  const [showGradingModal, setShowGradingModal] = useState(false);
  const [activeSubmission, setActiveSubmission] = useState(null);
  const [gradingForm, setGradingForm] = useState({ score: '', feedback: '' });
  const [gradingSubmitting, setGradingSubmitting] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const sectionsRes = await api.get('/faculty/sections');
      setSections(sectionsRes.data || []);
      if (sectionsRes.data?.length > 0) {
        setTaskForm(prev => ({ 
          ...prev, 
          sectionId: sectionsRes.data[0]._id,
          subject: sectionsRes.data[0].facultySubject || ''
        }));
      }

      const tasksRes = await api.get('/success-hub/faculty/practical-tasks');
      setTasks(tasksRes.data || []);
    } catch (err) {
      setError('Failed to load initial practical exercises directory.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const fd = new FormData();
      fd.append('title', taskForm.title);
      fd.append('description', taskForm.description);
      fd.append('type', taskForm.type);
      fd.append('sectionId', taskForm.sectionId);
      fd.append('subject', taskForm.subject);
      fd.append('dueDate', taskForm.dueDate);
      if (taskForm.file) fd.append('file', taskForm.file);

      await api.post('/success-hub/faculty/practical-tasks', fd);
      setSuccess('Practical task created and assigned successfully!');
      setTaskForm(prev => ({
        ...prev,
        title: '',
        description: '',
        dueDate: '',
        file: null
      }));
      
      // Refresh tasks list
      const tasksRes = await api.get('/success-hub/faculty/practical-tasks');
      setTasks(tasksRes.data || []);
    } catch (err) {
      setError('Failed to create practical task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewSubmissions = async (task) => {
    setActiveTask(task);
    setShowSubmissionsModal(true);
    setSubsLoading(true);
    try {
      const res = await api.get(`/success-hub/faculty/practical-submissions/${task._id}`);
      setSubmissions(res.data || []);
    } catch (err) {
      console.error('Failed to load submissions:', err);
    } finally {
      setSubsLoading(false);
    }
  };

  const handleOpenGradingModal = (sub) => {
    setActiveSubmission(sub);
    setGradingForm({ score: sub.score || '', feedback: sub.feedback || '' });
    setShowGradingModal(true);
  };

  const handleGradingSubmit = async (e) => {
    e.preventDefault();
    setGradingSubmitting(true);
    try {
      await api.put(`/success-hub/faculty/practical-submissions/${activeSubmission._id}/feedback`, gradingForm);
      setSuccess('Student submission graded successfully.');
      setShowGradingModal(false);
      
      // Refresh submissions in background
      if (activeTask) {
        const res = await api.get(`/success-hub/faculty/practical-submissions/${activeTask._id}`);
        setSubmissions(res.data || []);
      }
    } catch (err) {
      setError('Failed to submit grading results.');
    } finally {
      setGradingSubmitting(false);
    }
  };

  if (loading) return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <Container className="py-5">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">Faculty Practical Work Board</h2>
        <p className="text-muted mb-0">Upload lab guidelines, coding exercises, mini-project statements, and review student code submissions.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible>{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      <Row className="g-4 text-start">
        {/* Upload Task Form Column */}
        <Col lg={4}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2">
              <FaPlus className="text-primary" /> Create Practical Task
            </h5>
            <Form onSubmit={handleCreateTask}>
              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Target Section</Form.Label>
                <Form.Select 
                  value={taskForm.sectionId}
                  onChange={(e) => {
                    const sec = sections.find(s => s._id === e.target.value);
                    setTaskForm({
                      ...taskForm,
                      sectionId: e.target.value,
                      subject: sec?.facultySubject || ''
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
                <Form.Label className="small fw-semibold">Subject / Course</Form.Label>
                <Form.Control 
                  type="text" 
                  value={taskForm.subject} 
                  onChange={(e) => setTaskForm({...taskForm, subject: e.target.value})}
                  required 
                  className="py-2 bg-light border-light"
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Task Title</Form.Label>
                <Form.Control 
                  type="text" 
                  placeholder="e.g. Lab Exercise 1: Linked List"
                  value={taskForm.title} 
                  onChange={(e) => setTaskForm({...taskForm, title: e.target.value})}
                  required 
                  className="py-2 bg-light border-light"
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Task Description / Instructions</Form.Label>
                <Form.Control 
                  as="textarea"
                  rows={3}
                  placeholder="State guidelines, required git branch structure, details..."
                  value={taskForm.description} 
                  onChange={(e) => setTaskForm({...taskForm, description: e.target.value})}
                  required 
                  className="py-2 bg-light border-light"
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Task Type</Form.Label>
                <Form.Select 
                  value={taskForm.type}
                  onChange={(e) => setTaskForm({...taskForm, type: e.target.value})}
                  required
                >
                  <option value="Mini Project">Mini Project</option>
                  <option value="Practice Lab">Practice Lab</option>
                  <option value="Coding Exercise">Coding Exercise</option>
                  <option value="Case Study">Case Study</option>
                  <option value="Challenge">Challenge</option>
                </Form.Select>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label className="small fw-semibold">Due Date</Form.Label>
                <Form.Control 
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({...taskForm, dueDate: e.target.value})}
                  required 
                  className="py-2 bg-light border-light"
                />
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Label className="small fw-semibold">Guidelines Attachment File</Form.Label>
                <Form.Control 
                  type="file"
                  onChange={(e) => setTaskForm({...taskForm, file: e.target.files[0]})}
                />
              </Form.Group>

              <Button variant="primary" type="submit" disabled={submitting} className="w-100 py-2 rounded-3 fw-bold">
                {submitting ? 'Creating task...' : 'Publish Task'}
              </Button>
            </Form>
          </Card>
        </Col>

        {/* List Published Tasks */}
        <Col lg={8}>
          <Card className="border-0 shadow-sm rounded-4 bg-white p-4">
            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2">
              <FaClipboardList className="text-success" /> Published Tasks Log
            </h5>
            {tasks.length === 0 ? (
              <p className="text-muted text-center py-5">No practical tasks published yet.</p>
            ) : (
              <Table responsive hover className="mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Title</th>
                    <th>Section</th>
                    <th>Subject</th>
                    <th>Type</th>
                    <th>Due Date</th>
                    <th className="text-end">Submissions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map(task => (
                    <tr key={task._id} className="align-middle">
                      <td><span className="fw-semibold text-dark">{task.title}</span></td>
                      <td>{task.section?.className} - {task.section?.sectionName}</td>
                      <td>{task.subject}</td>
                      <td><Badge bg="info" className="py-1 px-2">{task.type}</Badge></td>
                      <td>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}</td>
                      <td className="text-end">
                        <Button variant="outline-primary" size="sm" onClick={() => handleViewSubmissions(task)}>
                          Review Submissions
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        </Col>
      </Row>

      {/* Review Submissions Modal */}
      <Modal show={showSubmissionsModal} onHide={() => setShowSubmissionsModal(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold text-dark">Submissions: {activeTask?.title}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {subsLoading ? (
            <div className="text-center py-4"><Spinner animation="border" /></div>
          ) : submissions.length === 0 ? (
            <p className="text-muted text-center py-4">No student submissions logged yet.</p>
          ) : (
            <Table responsive hover>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll No</th>
                  <th>Submitted Text / Git URL</th>
                  <th>File</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map(sub => (
                  <tr key={sub._id} className="align-middle">
                    <td><strong>{sub.studentProfile?.user?.name}</strong></td>
                    <td>{sub.studentProfile?.rollNo}</td>
                    <td className="small text-truncate" style={{ maxWidth: '180px' }} title={sub.submissionText}>
                      {sub.submissionText}
                    </td>
                    <td>
                      {sub.fileUrl ? (
                        <a href={`http://localhost:5000${sub.fileUrl}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-link p-0 small">
                          View File
                        </a>
                      ) : 'None'}
                    </td>
                    <td>
                      <Badge bg={sub.status === 'Reviewed' ? 'success' : 'warning'} text={sub.status !== 'Reviewed' ? 'dark' : ''}>
                        {sub.status}
                      </Badge>
                    </td>
                    <td>{sub.score !== undefined ? `${sub.score} / 100` : 'N/A'}</td>
                    <td className="text-end">
                      <Button variant="primary" size="sm" onClick={() => handleOpenGradingModal(sub)}>
                        Review & Grade
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowSubmissionsModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>

      {/* Grading Review Modal */}
      <Modal show={showGradingModal} onHide={() => setShowGradingModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold text-dark">Submit Feedback & Grade</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleGradingSubmit}>
          <Modal.Body>
            <p>Student: <strong>{activeSubmission?.studentProfile?.user?.name}</strong></p>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Score / Grade (0 - 100)</Form.Label>
              <Form.Control 
                type="number"
                min="0"
                max="100"
                value={gradingForm.score}
                onChange={(e) => setGradingForm({...gradingForm, score: e.target.value})}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Feedback / Evaluation Notes</Form.Label>
              <Form.Control 
                as="textarea"
                rows={3}
                placeholder="Good code architecture, clean documentation, missing lab tests..."
                value={gradingForm.feedback}
                onChange={(e) => setGradingForm({...gradingForm, feedback: e.target.value})}
                required
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowGradingModal(false)}>Cancel</Button>
            <Button variant="success" type="submit" disabled={gradingSubmitting}>
              {gradingSubmitting ? 'Grading...' : 'Save Feedback'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
      `}} />
    </Container>
  );
};

export default FacultyPracticalWork;
