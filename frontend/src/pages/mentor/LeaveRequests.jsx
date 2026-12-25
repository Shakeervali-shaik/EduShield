import { useState, useEffect } from 'react';
import { Container, Card, Table, Badge, Button, Spinner, Alert, Modal, Form } from 'react-bootstrap';
import api from '../../services/api';

const LeaveRequests = () => {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [reviewData, setReviewData] = useState({ status: '', mentorRemark: '', mentorSuggestions: '' });
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchLeaves = async () => {
    try {
      const res = await api.get('/mentor/leaves');
      setLeaves(res.data);
    } catch (err) {
      setError('Failed to fetch leave requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const openReviewModal = (leave, status) => {
    setSelectedLeave(leave);
    setReviewData({ 
      status, 
      mentorRemark: leave.mentorRemark || '', 
      mentorSuggestions: leave.mentorSuggestions || '' 
    });
    setShowReviewModal(true);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewData.mentorRemark || !reviewData.mentorRemark.trim()) {
      alert('Mentor reason/remark is mandatory.');
      return;
    }
    setSubmitLoading(true);
    try {
      await api.put(`/mentor/leaves/${selectedLeave._id}/status`, reviewData);
      setSuccess(`Leave ${reviewData.status} successfully.`);
      setShowReviewModal(false);
      fetchLeaves();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update leave status');
    } finally {
      setSubmitLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved': return <Badge bg="success">Approved</Badge>;
      case 'Rejected': return <Badge bg="danger">Rejected</Badge>;
      default: return <Badge bg="warning" text="dark">Pending</Badge>;
    }
  };

  if (loading) return <div className="text-center mt-5"><Spinner animation="border" /></div>;

  return (
    <Container className="py-4">
      <h2 className="mb-4 fw-bold">Student Leave Requests</h2>
      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      <Card className="shadow-sm border-0">
        <Card.Header className="bg-dark text-white fw-bold">All Requests</Card.Header>
        <Card.Body className="p-0">
          <Table responsive hover className="mb-0">
            <thead className="table-light">
              <tr>
                <th>Applied On</th>
                <th>Student</th>
                <th>Roll No</th>
                <th>Section</th>
                <th>Reason</th>
                <th>Dates</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {leaves.length === 0 ? (
                <tr><td colSpan="8" className="text-center py-4 text-muted">No leave requests found.</td></tr>
              ) : (
                leaves.map(leave => (
                  <tr key={leave._id} className="align-middle">
                    <td>{new Date(leave.createdAt).toLocaleDateString()}</td>
                    <td className="fw-semibold">{leave.student?.name}</td>
                    <td>{leave.rollNo}</td>
                    <td>{leave.section?.className} - {leave.section?.sectionName}</td>
                    <td>{leave.reason}</td>
                    <td>{new Date(leave.fromDate).toLocaleDateString()} to {new Date(leave.toDate).toLocaleDateString()}</td>
                    <td>{getStatusBadge(leave.status)}</td>
                    <td className="text-end">
                      {leave.status === 'Pending' ? (
                        <>
                          <Button variant="success" size="sm" className="me-2" onClick={() => openReviewModal(leave, 'Approved')}>Approve</Button>
                          <Button variant="danger" size="sm" onClick={() => openReviewModal(leave, 'Rejected')}>Reject</Button>
                        </>
                      ) : (
                        <span className="text-muted small">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      {/* Review Modal */}
      <Modal show={showReviewModal} onHide={() => setShowReviewModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Review Leave Request</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleReviewSubmit}>
          <Modal.Body>
            <p>Student: <strong>{selectedLeave?.student?.name}</strong></p>
            <p>Action: <strong className={reviewData.status === 'Approved' ? 'text-success' : 'text-danger'}>{reviewData.status}</strong></p>
            <Form.Group className="mb-3">
              <Form.Label className="fw-bold text-dark">Mentor Reason (Mandatory)</Form.Label>
              <Form.Control as="textarea" rows={3} value={reviewData.mentorRemark} onChange={(e) => setReviewData({...reviewData, mentorRemark: e.target.value})} placeholder="State the reason for approval/rejection..." required />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="fw-bold text-dark">Mentor Suggestions (Optional)</Form.Label>
              <Form.Control as="textarea" rows={3} value={reviewData.mentorSuggestions} onChange={(e) => setReviewData({...reviewData, mentorSuggestions: e.target.value})} placeholder="e.g. Focus on attendance, submit missed assignments..." />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowReviewModal(false)}>Cancel</Button>
            <Button variant={reviewData.status === 'Approved' ? 'success' : 'danger'} type="submit" disabled={submitLoading}>
              Confirm {reviewData.status}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default LeaveRequests;
