import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Badge, Form, Row, Col, Spinner, Alert } from 'react-bootstrap';
import { FaFileSignature, FaSearch, FaFilter } from 'react-icons/fa';
import api from '../../services/api';

const MentorAuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await api.get('/mentor/audit-logs');
      setLogs(res.data);
      setFilteredLogs(res.data);
    } catch (err) {
      setError('Failed to fetch audit logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let result = logs;

    // Apply Search
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        log =>
          log.user?.name?.toLowerCase().includes(term) ||
          log.user?.username?.toLowerCase().includes(term) ||
          log.action?.toLowerCase().includes(term) ||
          log.targetUser?.name?.toLowerCase().includes(term) ||
          log.targetUser?.username?.toLowerCase().includes(term)
      );
    }

    // Apply Action Filter
    if (actionFilter) {
      result = result.filter(log => log.action === actionFilter);
    }

    // Apply Role Filter
    if (roleFilter) {
      result = result.filter(log => log.role === roleFilter);
    }

    setFilteredLogs(result);
  }, [searchTerm, actionFilter, roleFilter, logs]);

  const getActionBadgeColor = (action) => {
    if (action.includes('Override')) return 'warning';
    if (action.includes('Disable') || action.includes('Lockout')) return 'danger';
    if (action.includes('Enable') || action.includes('Unlock')) return 'success';
    if (action.includes('Password') || action.includes('Reset')) return 'info';
    return 'secondary';
  };

  const getUniqueActions = () => {
    const actions = logs.map(l => l.action);
    return [...new Set(actions)];
  };

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading audit trails...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">
          <FaFileSignature className="text-primary me-2" /> Audit Logs
        </h2>
        <p className="text-muted">Track administrative actions, password resets, account locking, and student attendance overrides.</p>
      </div>

      {error && <Alert variant="danger" className="rounded-3 shadow-sm border-0">{error}</Alert>}

      {/* Search & Filters */}
      <Card className="border-0 shadow-sm rounded-4 mb-4">
        <Card.Body className="p-4">
          <Row className="g-3">
            <Col md={6} lg={4}>
              <Form.Group className="position-relative">
                <Form.Label className="fw-semibold text-muted small">Search Logs</Form.Label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 rounded-start-3">
                    <FaSearch className="text-muted" />
                  </span>
                  <Form.Control 
                    type="text" 
                    placeholder="Search by initiator, target, action..." 
                    value={searchTerm} 
                    onChange={(e) => setSearchTerm(e.target.value)} 
                    className="border-start-0 rounded-end-3"
                  />
                </div>
              </Form.Group>
            </Col>

            <Col md={3} lg={4}>
              <Form.Group>
                <Form.Label className="fw-semibold text-muted small">Filter by Action</Form.Label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 rounded-start-3">
                    <FaFilter className="text-muted" />
                  </span>
                  <Form.Select 
                    value={actionFilter} 
                    onChange={(e) => setActionFilter(e.target.value)} 
                    className="border-start-0 rounded-end-3"
                  >
                    <option value="">-- All Actions --</option>
                    {getUniqueActions().map(act => (
                      <option key={act} value={act}>{act}</option>
                    ))}
                  </Form.Select>
                </div>
              </Form.Group>
            </Col>

            <Col md={3} lg={4}>
              <Form.Group>
                <Form.Label className="fw-semibold text-muted small">Filter by Initiator Role</Form.Label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 rounded-start-3">
                    <FaFilter className="text-muted" />
                  </span>
                  <Form.Select 
                    value={roleFilter} 
                    onChange={(e) => setRoleFilter(e.target.value)} 
                    className="border-start-0 rounded-end-3"
                  >
                    <option value="">-- All Roles --</option>
                    <option value="mentor">Mentor</option>
                    <option value="faculty">Faculty</option>
                    <option value="student">Student</option>
                  </Form.Select>
                </div>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Logs Table */}
      <Card className="border-0 shadow-sm rounded-4 overflow-hidden">
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover className="mb-0 align-middle">
              <thead className="bg-light">
                <tr>
                  <th className="px-4 py-3" style={{ width: '180px' }}>Timestamp</th>
                  <th className="py-3" style={{ width: '180px' }}>Action</th>
                  <th className="py-3">Initiated By</th>
                  <th className="py-3">Target User</th>
                  <th className="py-3">Details / Metadata</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-5 text-muted">No matching audit logs found.</td>
                  </tr>
                ) : (
                  filteredLogs.map(log => (
                    <tr key={log._id}>
                      <td className="px-4 text-muted small">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td>
                        <Badge bg={getActionBadgeColor(log.action)} className="px-2 py-1 rounded">
                          {log.action}
                        </Badge>
                      </td>
                      <td>
                        <div className="fw-bold text-dark">{log.user?.name || 'System'}</div>
                        <small className="text-muted text-capitalize">{log.role || 'System'}</small>
                      </td>
                      <td>
                        {log.targetUser ? (
                          <>
                            <div className="fw-bold text-dark">{log.targetUser.name}</div>
                            <small className="text-muted text-capitalize">{log.targetUser.role}</small>
                          </>
                        ) : (
                          <span className="text-muted small">-</span>
                        )}
                      </td>
                      <td>
                        <div className="small text-secondary bg-light p-2 rounded border border-light" style={{ maxWidth: '350px', overflowX: 'auto' }}>
                          {log.metadata && Object.keys(log.metadata).length > 0 ? (
                            Object.entries(log.metadata).map(([key, val]) => (
                              <div key={key}>
                                <strong>{key}:</strong> {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                              </div>
                            ))
                          ) : (
                            <span className="text-muted italic">No metadata available</span>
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
    </Container>
  );
};

export default MentorAuditLogs;
