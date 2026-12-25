import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Badge, Button, Form, Spinner, Alert, Row, Col, Modal } from 'react-bootstrap';
import { FaFileCode, FaUpload, FaCheckCircle, FaHourglassHalf, FaExternalLinkAlt, FaClipboardCheck } from 'react-icons/fa';
import api from '../../services/api';

const PracticalLearning = () => {
  const [tasks, setTasks] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Submit Modal state
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const tasksRes = await api.get('/success-hub/practical/tasks');
      setTasks(tasksRes.data || []);

      const subsRes = await api.get('/success-hub/practical/submissions');
      setSubmissions(subsRes.data || []);
    } catch (err) {
      setError('Failed to load practical exercises data.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSubmitModal = (task) => {
    setSelectedTask(task);
    const existing = submissions.find(s => s.task?._id === task._id);
    setSubmissionText(existing?.submissionText || '');
    setFile(null);
    setShowSubmitModal(true);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      fd.append('taskId', selectedTask._id);
      fd.append('submissionText', submissionText);
      if (file) fd.append('file', file);

      await api.post('/success-hub/practical/submit', fd);
      setSuccess('Practical exercise submitted successfully!');
      setShowSubmitModal(false);
      fetchInitialData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit work.');
    } finally {
      setSubmitting(false);
    }
  };

  const getSubmissionStatusBadge = (task) => {
    const sub = submissions.find(s => s.task?._id === task._id);
    if (!sub) return <Badge bg="secondary">Unsubmitted</Badge>;
    if (sub.status === 'Reviewed') return <Badge bg="success">Reviewed & Graded</Badge>;
    return <Badge bg="warning" text="dark">Submitted</Badge>;
  };

  const getSubmissionDetails = (task) => {
    return submissions.find(s => s.task?._id === task._id);
  };

  if (loading) return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <Container className="py-5">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">Practical Learning Hub</h2>
        <p className="text-muted mb-0">Submit solutions, mini-projects, coding labs, and challenges set by your section instructors.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible>{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      <Row className="g-4 text-start">
        {/* Assigned Exercises Log */}
        <Col lg={7}>
          <Card className="border-0 shadow-sm rounded-4 bg-white p-4">
            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2">
              <FaFileCode className="text-primary" /> Active Tasks & Exercises
            </h5>
            {tasks.length === 0 ? (
              <p className="text-muted py-5 text-center">No practical exercises uploaded yet.</p>
            ) : (
              <div className="d-flex flex-column gap-3">
                {tasks.map(task => (
                  <Card key={task._id} className="border bg-light rounded-3 p-3">
                    <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                      <div>
                        <h6 className="fw-bold mb-1 text-dark">{task.title}</h6>
                        <small className="text-success fw-semibold">{task.subject} • {task.type}</small>
                      </div>
                      {getSubmissionStatusBadge(task)}
                    </div>
                    <p className="text-muted small mb-3">{task.description}</p>
                    {task.attachment && (
                      <div className="mb-3">
                        <a 
                          href={`http://localhost:5000${task.attachment}`} 
                          target="_blank" 
                          rel="noreferrer" 
                          className="btn btn-sm btn-link p-0 small fw-bold text-decoration-none"
                        >
                          <FaExternalLinkAlt size={10} className="me-1" /> View Task Guidelines
                        </a>
                      </div>
                    )}
                    <div className="d-flex justify-content-between align-items-center border-top pt-2">
                      <span className="small text-muted">
                        Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}
                      </span>
                      <Button variant="primary" size="sm" onClick={() => handleOpenSubmitModal(task)}>
                        {getSubmissionDetails(task) ? 'Resubmit Solution' : 'Submit Work'}
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </Card>
        </Col>

        {/* Feedback Logs */}
        <Col lg={5}>
          <Card className="border-0 shadow-sm rounded-4 bg-white p-4">
            <h5 className="fw-bold mb-4 d-flex align-items-center gap-2">
              <FaClipboardCheck className="text-success" /> Submissions & Feedback
            </h5>
            {submissions.length === 0 ? (
              <p className="text-muted py-5 text-center">No submissions tracked yet.</p>
            ) : (
              <div className="d-flex flex-column gap-3">
                {submissions.map(sub => (
                  <Card key={sub._id} className="border rounded-3 p-3">
                    <h6 className="fw-bold mb-1 text-dark">{sub.task?.title || 'Unknown Task'}</h6>
                    <small className="text-muted d-block mb-2">Submitted on {new Date(sub.updatedAt).toLocaleDateString()}</small>
                    
                    {sub.submissionText && (
                      <div className="bg-light p-2 rounded text-truncate small mb-2">
                        <strong>Git Link/Text:</strong> {sub.submissionText}
                      </div>
                    )}

                    {sub.fileUrl && (
                      <div className="mb-3">
                        <a href={`http://localhost:5000${sub.fileUrl}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-secondary py-1 px-2 small">
                          View Uploaded File
                        </a>
                      </div>
                    )}

                    {sub.status === 'Reviewed' ? (
                      <div className="border-top pt-2 mt-2 bg-success-subtle p-2 rounded text-success-emphasis">
                        <div className="fw-semibold small">Score: {sub.score} / 100</div>
                        <div className="small"><strong>Feedback:</strong> {sub.feedback || 'Excellent work.'}</div>
                      </div>
                    ) : (
                      <div className="border-top pt-2 mt-2 text-muted small d-flex align-items-center gap-2">
                        <FaHourglassHalf className="text-warning" /> Pending Instructor Review
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </Card>
        </Col>
      </Row>

      {/* Submission Modal */}
      <Modal show={showSubmitModal} onHide={() => setShowSubmitModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold text-dark">Submit Exercise Work</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleUploadSubmit}>
          <Modal.Body>
            <p>Task: <strong>{selectedTask?.title}</strong></p>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Solution Description / Git URL</Form.Label>
              <Form.Control 
                as="textarea"
                rows={3}
                placeholder="Paste Git repository link or solution code description..."
                value={submissionText}
                onChange={(e) => setSubmissionText(e.target.value)}
                required
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">Upload File (Optional)</Form.Label>
              <Form.Control 
                type="file"
                onChange={(e) => setFile(e.target.files[0])}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowSubmitModal(false)}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Confirm Submission'}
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

export default PracticalLearning;
