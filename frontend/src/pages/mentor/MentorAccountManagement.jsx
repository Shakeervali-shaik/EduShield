import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Badge, Button, Alert, Modal, Form, Spinner, Row, Col } from 'react-bootstrap';
import { FaUserShield, FaUnlockAlt, FaUserSlash, FaUserCheck, FaKey, FaHistory } from 'react-icons/fa';
import api from '../../services/api';

const MentorAccountManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  // Student Profile Modal State
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Password reset modal state
  const [showResetModal, setShowResetModal] = useState(false);
  const [targetUser, setTargetUser] = useState(null);
  const [tempPassword, setTempPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/mentor/sections/users');
      setUsers(res.data);
    } catch (err) {
      setError('Failed to load users list');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (userId, action) => {
    setError('');
    setSuccess('');
    try {
      const res = await api.post(`/mentor/users/${userId}/${action}`);
      setSuccess(res.data.message || 'Action executed successfully');
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to perform action: ${action}`);
    }
  };

  const openResetModal = (user) => {
    setTargetUser(user);
    setTempPassword('');
    setShowResetModal(true);
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    if (!tempPassword) return;

    setError('');
    setSuccess('');
    setResetLoading(true);
    try {
      const res = await api.post(`/mentor/users/${targetUser._id}/reset-password`, { tempPassword });
      setSuccess(res.data.message || 'Password reset successfully');
      setShowResetModal(false);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password');
    } finally {
      setResetLoading(false);
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (u.email && u.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          (u.rollNo && u.rollNo.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesRole && matchesSearch;
  });

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading user accounts list...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">
          <FaUserShield className="text-primary me-2" /> Account Management
        </h2>
        <p className="text-muted">Manage passwords, locks, status, and status parameters for students and faculty assigned to your sections.</p>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible className="rounded-3 border-0 shadow-sm">{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible className="rounded-3 shadow-sm border-0">{success}</Alert>}

      {/* Search & Filter Toolbar */}
      <Card className="border-0 shadow-sm rounded-4 mb-4">
        <Card.Body className="p-3">
          <Row className="g-3">
            <Col md={8}>
              <Form.Control
                type="text"
                placeholder="Search by name, username, roll number, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="rounded-3"
              />
            </Col>
            <Col md={4}>
              <Form.Select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-3"
              >
                <option value="all">All Roles</option>
                <option value="student">Students</option>
                <option value="faculty">Faculty</option>
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm rounded-4 overflow-hidden">
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover className="mb-0 align-middle">
              <thead className="bg-light">
                <tr>
                  <th className="px-4 py-3">Name & Role</th>
                  <th className="py-3">Username & Email</th>
                  <th className="py-3">Assigned Section</th>
                  <th className="py-3">Status</th>
                  <th className="py-3">Last Login</th>
                  <th className="py-3 text-end px-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5 text-muted">No users found in your sections.</td>
                  </tr>
                ) : (
                  filteredUsers.map(u => (
                    <tr key={u._id}>
                      <td className="px-4">
                        <div className="fw-bold text-dark">{u.name}</div>
                        <Badge bg={u.role === 'faculty' ? 'info' : 'secondary'} className="text-capitalize">
                          {u.role}
                        </Badge>
                      </td>
                      <td>
                        <div className="fw-semibold">{u.username}</div>
                        <small className="text-muted">{u.email || '-'}</small>
                      </td>
                      <td>
                        <Badge bg="light" text="dark" className="border">
                          {u.sectionName}
                        </Badge>
                      </td>
                      <td>
                        <div className="d-flex flex-column gap-1">
                          {u.isDisabled ? (
                            <Badge bg="danger" className="w-fit">Disabled</Badge>
                          ) : (
                            <Badge bg="success" className="w-fit">Active</Badge>
                          )}
                          {u.isLocked && (
                            <Badge bg="warning" text="dark" className="w-fit">Locked</Badge>
                          )}
                          {u.forcePasswordChange && (
                            <Badge bg="info" className="w-fit">Password Change Forced</Badge>
                          )}
                        </div>
                      </td>
                      <td>
                        {u.lastLogin ? (
                          <div className="small text-muted d-flex align-items-center">
                            <FaHistory className="me-1" />
                            {new Date(u.lastLogin).toLocaleString()}
                          </div>
                        ) : (
                          <span className="small text-muted">-</span>
                        )}
                      </td>
                      <td className="text-end px-4">
                        <div className="d-flex justify-content-end gap-2 flex-wrap">
                          {u.role === 'student' && (
                            <Button
                              variant="outline-info"
                              size="sm"
                              title="View Student Profile Details"
                              onClick={() => {
                                setSelectedStudent(u);
                                setShowProfileModal(true);
                              }}
                              className="rounded-pill px-3"
                            >
                              View Profile
                            </Button>
                          )}

                          {u.isLocked && (
                            <Button 
                              variant="outline-warning" 
                              size="sm" 
                              title="Unlock Account"
                              onClick={() => handleAction(u._id, 'unlock')}
                              className="rounded-pill px-3"
                            >
                              <FaUnlockAlt className="me-1" /> Unlock
                            </Button>
                          )}

                          {u.isDisabled ? (
                            <Button 
                              variant="outline-success" 
                              size="sm" 
                              title="Enable Account"
                              onClick={() => handleAction(u._id, 'enable')}
                              className="rounded-pill px-3"
                            >
                              <FaUserCheck className="me-1" /> Enable
                            </Button>
                          ) : (
                            <Button 
                              variant="outline-danger" 
                              size="sm" 
                              title="Disable Account"
                              onClick={() => handleAction(u._id, 'disable')}
                              className="rounded-pill px-3"
                            >
                              <FaUserSlash className="me-1" /> Disable
                            </Button>
                          )}

                          <Button 
                            variant="outline-primary" 
                            size="sm" 
                            title="Reset Password"
                            onClick={() => openResetModal(u)}
                            className="rounded-pill px-3"
                          >
                            <FaKey className="me-1" /> Reset Pwd
                          </Button>

                          {!u.forcePasswordChange && (
                            <Button 
                              variant="outline-dark" 
                              size="sm" 
                              title="Force password change on next login"
                              onClick={() => handleAction(u._id, 'force-password-change')}
                              className="rounded-pill px-3"
                            >
                              Force Pwd Change
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      {/* Password Reset Modal */}
      <Modal show={showResetModal} onHide={() => setShowResetModal(false)} centered className="border-0">
        <Form onSubmit={handlePasswordReset}>
          <Modal.Header closeButton className="border-0 bg-light py-3">
            <Modal.Title className="fw-bold fs-5">Reset Password for {targetUser?.name}</Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4">
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold text-muted small">Enter Temporary Password</Form.Label>
              <Form.Control 
                type="text" 
                placeholder="temp12345" 
                value={tempPassword} 
                onChange={(e) => setTempPassword(e.target.value)} 
                required 
                className="rounded-3"
              />
              <Form.Text className="text-muted small">
                The user will be forced to change this password immediately upon their next successful login.
              </Form.Text>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer className="border-0 pb-4 pt-0">
            <Button variant="secondary" onClick={() => setShowResetModal(false)} className="rounded-3 px-4">
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={resetLoading} className="rounded-3 px-4">
              {resetLoading ? 'Resetting...' : 'Confirm Reset'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Student Profile Modal */}
      <Modal show={showProfileModal} onHide={() => setShowProfileModal(false)} size="lg" centered>
        <Modal.Header closeButton className="bg-info text-white py-3">
          <Modal.Title className="fw-bold">Student Profile Details</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          {selectedStudent && (
            <Row>
              <Col md={6} className="mb-3">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">Full Name</h6>
                <div className="fw-bold text-dark fs-5">{selectedStudent.name}</div>
              </Col>
              <Col md={6} className="mb-3">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">Roll Number</h6>
                <div className="fw-bold text-dark fs-5">{selectedStudent.rollNo || 'N/A'}</div>
              </Col>
              <Col md={6} className="mb-3">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">Username</h6>
                <div className="text-secondary">{selectedStudent.username}</div>
              </Col>
              <Col md={6} className="mb-3">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">Assigned Section</h6>
                <div className="fw-semibold text-primary">{selectedStudent.sectionName || 'N/A'}</div>
              </Col>
              <Col md={6} className="mb-3">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">Branch</h6>
                <div>{selectedStudent.branch || 'N/A'}</div>
              </Col>
              <Col md={6} className="mb-3">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">Year</h6>
                <div>{selectedStudent.year || 'N/A'}</div>
              </Col>
              <Col md={6} className="mb-3">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">Contact Number</h6>
                <div>{selectedStudent.contactNumber || 'N/A'}</div>
              </Col>
              <Col md={6} className="mb-3">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">College Email</h6>
                <div className="text-truncate">{selectedStudent.collegeEmail || 'N/A'}</div>
              </Col>
              <Col md={6} className="mb-3">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">Personal Email</h6>
                <div className="text-truncate">{selectedStudent.personalEmail || 'N/A'}</div>
              </Col>
              <Col md={6} className="mb-3">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">Profile Completion</h6>
                <div className="d-flex align-items-center gap-2 mt-1">
                  <div className="flex-grow-1" style={{ maxWidth: '150px' }}>
                    <div className="progress" style={{ height: '8px' }}>
                      <div 
                        className="progress-bar bg-success" 
                        role="progressbar" 
                        style={{ width: `${selectedStudent.profileCompletion || 0}%` }} 
                        aria-valuenow={selectedStudent.profileCompletion || 0} 
                        aria-valuemin="0" 
                        aria-valuemax="100"
                      ></div>
                    </div>
                  </div>
                  <span className="fw-bold text-success">{selectedStudent.profileCompletion || 0}%</span>
                </div>
              </Col>
            </Row>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowProfileModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>

      <style dangerouslySetInnerHTML={{ __html: `
        .w-fit { width: fit-content; }
      `}} />
    </Container>
  );
};

export default MentorAccountManagement;
