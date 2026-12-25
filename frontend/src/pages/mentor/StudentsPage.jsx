import React, { useState, useEffect } from 'react';
import { Container, Card, Alert, Spinner, Form } from 'react-bootstrap';
import api from '../../services/api';
import ManageStudents from './ManageStudents';

const StudentsPage = () => {
  const [sectionsList, setSectionsList] = useState([]);
  const [selectedSection, setSelectedSection] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
        <p className="text-muted mt-2">Loading students list...</p>
      </Container>
    );
  }

  // Compute students to display based on selectedSection
  let studentsToDisplay = [];
  if (selectedSection === 'all') {
    // Combine all students from all sections
    const seen = new Set();
    sectionsList.forEach(sec => {
      (sec.students || []).forEach(st => {
        if (!seen.has(st._id)) {
          seen.add(st._id);
          studentsToDisplay.push({ ...st, sectionName: `${sec.className} - ${sec.sectionName}` });
        }
      });
    });
  } else {
    const sec = sectionsList.find(s => s._id === selectedSection);
    if (sec) {
      studentsToDisplay = (sec.students || []).map(st => ({
        ...st,
        sectionName: `${sec.className} - ${sec.sectionName}`
      }));
    }
  }

  return (
    <Container className="py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <h3 className="fw-bold text-dark mb-2 mb-md-0">Students Registry</h3>
        <Form.Group className="d-flex align-items-center gap-2" style={{ minWidth: '250px' }}>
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
      
      <ManageStudents 
        sectionId={selectedSection !== 'all' ? selectedSection : (activeSectionId || '')} 
        refreshDetails={loadData} 
        students={studentsToDisplay} 
      />
    </Container>
  );
};

export default StudentsPage;
