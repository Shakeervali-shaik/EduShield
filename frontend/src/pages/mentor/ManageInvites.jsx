import { useState, useEffect } from 'react';
import { Table, Button, Badge, Alert, Spinner, Modal, Form, InputGroup, Row, Col, Card } from 'react-bootstrap';
import api from '../../services/api';

const ManageInvites = ({ sectionId }) => {
  const [invites, setInvites] = useState([]);
  const [stats, setStats] = useState({ registeredStudents: 0, registeredFaculty: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [generateLoading, setGenerateLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    role: 'student',
    expiresInDays: 7
  });

  const fetchInvites = async () => {
    try {
      const res = await api.get(`/mentor/sections/${sectionId}/invites`);
      if (Array.isArray(res.data)) {
        setInvites(res.data);
      } else {
        setInvites(res.data.invites || []);
        setStats(res.data.stats || { registeredStudents: 0, registeredFaculty: 0 });
      }
    } catch (err) {
      setError('Failed to fetch invites');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvites();
  }, [sectionId]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerateLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const res = await api.post(`/mentor/sections/${sectionId}/invite`, formData);
      setSuccess('Invite link generated successfully!');
      fetchInvites();
      setShowModal(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate invite');
    } finally {
      setGenerateLoading(false);
    }
  };

  const handleRevoke = async (inviteId) => {
    if (window.confirm('Are you sure you want to revoke this invite?')) {
      try {
        await api.delete(`/mentor/invites/${inviteId}`);
        setSuccess('Invite revoked successfully');
        fetchInvites();
      } catch (err) {
        setError('Failed to revoke invite');
      }
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Invite link copied to clipboard!');
  };

  if (loading) return <div className="text-center p-4"><Spinner animation="border" size="sm" /></div>;

  return (
    <div className="p-3">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="fw-bold mb-0">Secure Onboarding Invites</h5>
        <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
          + Generate New Invite Link
        </Button>
      </div>

      <Row className="mb-4 g-3">
        <Col md={6}>
          <Card className="border border-light-subtle shadow-sm bg-light">
            <Card.Body className="d-flex align-items-center justify-content-between p-3">
              <div>
                <h6 className="text-muted small text-uppercase mb-1">Total Registered Students</h6>
                <h3 className="fw-bold mb-0 text-primary">{stats.registeredStudents}</h3>
              </div>
              <div className="fs-1">🎓</div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card className="border border-light-subtle shadow-sm bg-light">
            <Card.Body className="d-flex align-items-center justify-content-between p-3">
              <div>
                <h6 className="text-muted small text-uppercase mb-1">Total Registered Faculty</h6>
                <h3 className="fw-bold mb-0 text-success">{stats.registeredFaculty}</h3>
              </div>
              <div className="fs-1">👩‍🏫</div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

      <Table responsive hover bordered>
        <thead className="table-light">
          <tr>
            <th>Role</th>
            <th>Invite Code</th>
            <th>Expires At</th>
            <th>Status</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {invites.length === 0 ? (
            <tr><td colSpan="5" className="text-center py-4 text-muted">No invites generated yet.</td></tr>
          ) : (
            invites.map(invite => {
              const isExpired = new Date() > new Date(invite.expiresAt);
              const inviteLink = `${window.location.origin}/join-section/${invite.inviteCode}`;
              
              return (
                <tr key={invite._id} className="align-middle">
                  <td><Badge bg={invite.roleAllowed === 'student' ? 'info' : 'secondary'}>{invite.roleAllowed.toUpperCase()}</Badge></td>
                  <td><code>{invite.inviteCode.substring(0, 8)}...</code></td>
                  <td>{new Date(invite.expiresAt).toLocaleDateString()}</td>
                  <td>
                    {invite.active && !isExpired ? (
                      <Badge bg="success">Active</Badge>
                    ) : isExpired ? (
                      <Badge bg="danger">Expired</Badge>
                    ) : (
                      <Badge bg="warning">Revoked</Badge>
                    )}
                  </td>
                  <td className="text-end">
                    {invite.active && !isExpired && (
                      <Button 
                        variant="outline-primary" 
                        size="sm" 
                        className="me-2"
                        onClick={() => copyToClipboard(inviteLink)}
                      >
                        Copy Link
                      </Button>
                    )}
                    {invite.active && (
                      <Button variant="outline-danger" size="sm" onClick={() => handleRevoke(invite._id)}>
                        Revoke
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </Table>

      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Generate Secure Invite</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleGenerate}>
            <Form.Group className="mb-3">
              <Form.Label>Allowed Role</Form.Label>
              <Form.Select 
                value={formData.role} 
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
              </Form.Select>
              <Form.Text className="text-muted">
                Only users joining with this role will be accepted.
              </Form.Text>
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label>Expires In (Days)</Form.Label>
              <Form.Control 
                type="number" 
                min="1" 
                max="30" 
                value={formData.expiresInDays}
                onChange={(e) => setFormData({ ...formData, expiresInDays: e.target.value })}
              />
            </Form.Group>

            <Button variant="primary" type="submit" className="w-100 py-2" disabled={generateLoading}>
              {generateLoading ? <Spinner animation="border" size="sm" /> : 'Generate Secure Link'}
            </Button>
          </Form>
        </Modal.Body>
      </Modal>
    </div>
  );
};

export default ManageInvites;
