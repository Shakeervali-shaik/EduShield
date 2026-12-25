import React, { useState, useEffect } from 'react';
import { Container, Card, Alert, Spinner, Form } from 'react-bootstrap';
import api from '../../services/api';
import ManageFaculty from './ManageFaculty';

const FacultyPage = () => {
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
        <p className="text-muted mt-2">Loading faculty list...</p>
      </Container>
    );
  }

  // Compute faculty to display
  let facultyToDisplay = [];
  if (selectedSection === 'all') {
    const seen = new Set();
    sectionsList.forEach(sec => {
      (sec.faculty || []).forEach(fa => {
        if (!seen.has(fa._id)) {
          seen.add(fa._id);
          facultyToDisplay.push(fa);
        }
      });
    });
  } else {
    const sec = sectionsList.find(s => s._id === selectedSection);
    if (sec) {
      facultyToDisplay = sec.faculty || [];
    }
  }

  return (
    <Container className="py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4">
        <h3 className="fw-bold text-dark mb-2 mb-md-0">Faculty Directory</h3>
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
      
      <ManageFaculty 
        sectionId={selectedSection !== 'all' ? selectedSection : (activeSectionId || '')} 
        refreshDetails={loadData} 
        faculty={facultyToDisplay}
        sectionsList={sectionsList}
      />
    </Container>
  );
};

export default FacultyPage;
