import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Alert, Spinner, Modal, Form, Row, Col, Button } from 'react-bootstrap';
import api from '../../services/api';

const ParentDetailsPage = () => {
  const [sectionsList, setSectionsList] = useState([]);
  const [selectedSection, setSelectedSection] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const activeSectionId = localStorage.getItem('edushield_active_section');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.get('/mentor/sections');
      setSectionsList(res.data || []);
      setError('');
    } catch (err) {
      setError('Failed to fetch sections list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (activeSectionId && selectedSection === 'all') {
      setSelectedSection(activeSectionId);
    }
  }, [activeSectionId]);

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="text-muted mt-2">Loading parent contact registry...</p>
      </Container>
    );
  }

  // Combine or filter students
  let studentsToDisplay = [];
  if (selectedSection === 'all') {
    const seen = new Set();
    sectionsList.forEach(sec => {
      (sec.students || []).filter(st => st !== null && st !== undefined).forEach(st => {
        if (st && st._id && !seen.has(st._id)) {
          seen.add(st._id);
          studentsToDisplay.push({ ...st, sectionName: `${sec.className} - ${sec.sectionName}` });
        }
      });
    });
  } else {
    const sec = sectionsList.find(s => s._id === selectedSection);
    if (sec) {
      studentsToDisplay = (sec.students || []).filter(st => st !== null && st !== undefined).map(st => ({
        ...st,
        sectionName: `${sec.className} - ${sec.sectionName}`
      }));
    }
  }

  const filteredStudents = studentsToDisplay.filter(s => {
    const query = searchQuery.toLowerCase();
    return (
      (s.user?.name && s.user.name.toLowerCase().includes(query)) ||
      (s.rollNo && s.rollNo.toLowerCase().includes(query)) ||
      (s.fatherName && s.fatherName.toLowerCase().includes(query)) ||
      (s.motherName && s.motherName.toLowerCase().includes(query)) ||
      (s.guardianName && s.guardianName.toLowerCase().includes(query))
    );
  });

  return (
    <Container className="py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <div>
          <h3 className="fw-bold text-dark mb-1">Parent & Guardian Directory</h3>
          <p className="text-muted mb-0">Emergency contacts and notification details for students.</p>
        </div>
        <Form.Group className="d-flex align-items-center gap-2 mt-2 mt-md-0" style={{ minWidth: '250px' }}>
          <Form.Label className="small fw-bold text-muted mb-0 text-nowrap">Filter Section:</Form.Label>
          <Form.Select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="rounded-3 shadow-sm border-0"
          >
            <option value="all">All Assigned Sections</option>
            {sectionsList.map(s => (
              <option key={s._id} value={s._id}>{s.className} - {s.sectionName}</option>
            ))}
          </Form.Select>
        </Form.Group>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {/* Search Input */}
      <Card className="border-0 shadow-sm rounded-4 mb-4">
        <Card.Body className="p-3">
          <Form.Control
            type="text"
            placeholder="Search by student name, roll number, parent or guardian name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-3"
          />
        </Card.Body>
      </Card>

      <Card className="border-0 shadow-sm rounded-4 overflow-hidden">
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover className="mb-0 align-middle">
              <thead className="bg-light text-secondary text-uppercase small font-bold">
                <tr>
                  <th className="px-4 py-3">Student (Reference)</th>
                  <th className="py-3">Father Details</th>
                  <th className="py-3">Mother Details</th>
                  <th className="py-3">Guardian Details</th>
                  <th className="py-3 px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-5 text-muted">No records matching search.</td>
                  </tr>
                ) : (
                  filteredStudents.map(s => (
                    <tr key={s._id} className="border-bottom border-light">
                      <td className="px-4 py-3">
                        <div className="fw-bold text-dark">{s.user?.name || 'N/A'}</div>
                        <small className="text-muted fw-semibold">Roll: {s.rollNo || 'N/A'}</small>
                      </td>
                      <td>
                        <div className="fw-semibold">{s.fatherName || 'N/A'}</div>
                        <small className="text-muted d-block">{s.fatherMobile || 'No contact'}</small>
                        <small className="text-muted d-block">{s.parentEmail || 'No email'}</small>
                      </td>
                      <td>
                        <div className="fw-semibold">{s.motherName || 'N/A'}</div>
                        <small className="text-muted d-block">{s.motherMobile || 'No contact'}</small>
                        <small className="text-muted d-block">{s.parentEmail || 'No email'}</small>
                      </td>
                      <td>
                        {s.guardianName ? (
                          <>
                            <div className="fw-semibold">{s.guardianName} ({s.guardianRelationship || s.guardianRelation || 'Guardian'})</div>
                            <small className="text-muted d-block">{s.guardianMobile || 'No contact'}</small>
                            <small className="text-muted d-block">{s.guardianEmail || 'No email'}</small>
                          </>
                        ) : (
                          <span className="text-muted small">Not provided</span>
                        )}
                      </td>
                      <td className="px-4 text-end">
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="rounded-pill px-3"
                          onClick={() => {
                            setSelectedStudent(s);
                            setShowDetailsModal(true);
                          }}
                        >
                          View Details
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      {/* Parent Details Modal */}
      <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} size="lg" centered>
        <Modal.Header closeButton className="bg-primary text-white py-3">
          <Modal.Title className="fw-bold">Parent & Guardian Contact Information</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          {selectedStudent && (
            <div>
              {/* Student Reference */}
              <div className="bg-light p-3 rounded-4 mb-4 border-0 shadow-sm">
                <h6 className="text-muted small text-uppercase fw-bold mb-1">Student Reference</h6>
                <div className="fw-bold text-dark fs-5">{selectedStudent.user?.name}</div>
                <div className="text-muted">Roll Number: {selectedStudent.rollNo || 'N/A'}</div>
              </div>

              <Row>
                {/* Father Info */}
                <Col md={6} className="mb-4">
                  <div className="border rounded-4 p-3 h-100 shadow-sm bg-white">
                    <h5 className="fw-bold text-dark mb-3 border-bottom pb-2">👨 Father Information</h5>
                    <div className="mb-2">
                      <span className="text-muted small d-block">Name</span>
                      <strong className="text-dark">{selectedStudent.fatherName || 'N/A'}</strong>
                    </div>
                    <div className="mb-2">
                      <span className="text-muted small d-block">Contact Number</span>
                      <strong className="text-dark">{selectedStudent.fatherMobile || 'N/A'}</strong>
                    </div>
                    <div>
                      <span className="text-muted small d-block">Email</span>
                      <strong className="text-dark">{selectedStudent.parentEmail || 'N/A'}</strong>
                    </div>
                  </div>
                </Col>

                {/* Mother Info */}
                <Col md={6} className="mb-4">
                  <div className="border rounded-4 p-3 h-100 shadow-sm bg-white">
                    <h5 className="fw-bold text-dark mb-3 border-bottom pb-2">👩 Mother Information</h5>
                    <div className="mb-2">
                      <span className="text-muted small d-block">Name</span>
                      <strong className="text-dark">{selectedStudent.motherName || 'N/A'}</strong>
                    </div>
                    <div className="mb-2">
                      <span className="text-muted small d-block">Contact Number</span>
                      <strong className="text-dark">{selectedStudent.motherMobile || 'N/A'}</strong>
                    </div>
                    <div>
                      <span className="text-muted small d-block">Email</span>
                      <strong className="text-dark">{selectedStudent.parentEmail || 'N/A'}</strong>
                    </div>
                  </div>
                </Col>

                {/* Guardian Info */}
                {selectedStudent.guardianName && (
                  <Col md={12}>
                    <div className="border rounded-4 p-3 shadow-sm bg-white">
                      <h5 className="fw-bold text-dark mb-3 border-bottom pb-2">🛡️ Guardian Information</h5>
                      <Row>
                        <Col md={6} className="mb-2">
                          <span className="text-muted small d-block">Name</span>
                          <strong className="text-dark">{selectedStudent.guardianName}</strong>
                        </Col>
                        <Col md={6} className="mb-2">
                          <span className="text-muted small d-block">Relationship</span>
                          <strong className="text-dark">{selectedStudent.guardianRelationship || selectedStudent.guardianRelation || 'N/A'}</strong>
                        </Col>
                        <Col md={6}>
                          <span className="text-muted small d-block">Contact Number</span>
                          <strong className="text-dark">{selectedStudent.guardianMobile || 'N/A'}</strong>
                        </Col>
                        <Col md={6}>
                          <span className="text-muted small d-block">Email</span>
                          <strong className="text-dark">{selectedStudent.guardianEmail || 'N/A'}</strong>
                        </Col>
                      </Row>
                    </div>
                  </Col>
                )}
              </Row>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default ParentDetailsPage;
