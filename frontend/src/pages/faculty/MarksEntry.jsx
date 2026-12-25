import React, { useState, useEffect } from 'react';
import { Container, Card, Form, Table, Button, Spinner, Alert, Row, Col } from 'react-bootstrap';
import { FaEdit, FaSave, FaCheck, FaFileExport, FaFilter } from 'react-icons/fa';
import api from '../../services/api';
import * as XLSX from 'xlsx';

const MarksEntry = () => {
  const [sections, setSections] = useState([]);
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [subject, setSubject] = useState('');
  const [examType, setExamType] = useState('Assignment');
  const [totalMarks, setTotalMarks] = useState('100');

  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({}); // { studentId: { marksObtained: '', remarks: '' } }
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const examTypes = [
    'Assignment', 'Quiz', 'Mid 1', 'Mid 2', 
    'Semester Internal', 'Lab Internal', 'Practical Exam', 
    'Project Evaluation', 'Viva', 'Other'
  ];

  useEffect(() => {
    fetchSections();
  }, []);

  useEffect(() => {
    if (selectedSectionId) {
      const activeSec = sections.find(s => s._id === selectedSectionId);
      setSubject(activeSec?.facultySubject || '');
      fetchStudents(selectedSectionId);
    } else {
      setStudents([]);
    }
  }, [selectedSectionId]);

  const fetchSections = async () => {
    try {
      const res = await api.get('/faculty/sections');
      setSections(res.data || []);
      if (res.data?.length > 0) {
        setSelectedSectionId(res.data[0]._id);
      }
    } catch (err) {
      setError('Failed to load faculty sections');
    }
  };

  const fetchStudents = async (sectionId) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/sections/${sectionId}`);
      const studentsList = res.data?.students || [];
      setStudents(studentsList);

      // Load existing marks if they exist
      const marksRes = await api.get(`/performance/faculty/bulk-marks?sectionId=${sectionId}&subject=${subject || 'Data Structures'}&examType=${examType}`);
      const existingMarks = {};
      marksRes.data?.forEach(r => {
        existingMarks[r.student] = {
          marksObtained: r.marksObtained,
          remarks: r.remarks || ''
        };
        if (r.totalMarks) setTotalMarks(String(r.totalMarks));
      });

      // Initialize missing students
      const initialMarks = { ...existingMarks };
      studentsList.forEach(st => {
        const uId = st.user?._id;
        if (!initialMarks[uId]) {
          initialMarks[uId] = { marksObtained: '', remarks: '' };
        }
      });
      setMarks(initialMarks);
    } catch (err) {
      setError('Failed to fetch section student list');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkChange = (studentId, field, value) => {
    setMarks(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value
      }
    }));
  };

  const handleSave = async (statusType) => {
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const marksData = Object.keys(marks).map(stId => ({
        studentId: stId,
        marksObtained: Number(marks[stId].marksObtained || 0),
        remarks: marks[stId].remarks || ''
      }));

      await api.post('/performance/faculty/bulk-marks', {
        sectionId: selectedSectionId,
        subject,
        examType,
        totalMarks: Number(totalMarks),
        marksData,
        status: statusType
      });

      setSuccess(`Marks successfully saved as ${statusType}!`);
      fetchStudents(selectedSectionId);
    } catch (err) {
      setError('Failed to save academic marks.');
    } finally {
      setSubmitting(false);
    }
  };

  const exportToExcel = () => {
    if (students.length === 0) return;
    const data = students.map(st => {
      const uId = st.user?._id;
      return {
        'Student Name': st.user?.name,
        'Roll Number': st.rollNo,
        'Subject': subject,
        'Exam Type': examType,
        'Marks Obtained': marks[uId]?.marksObtained || '',
        'Total Marks': totalMarks,
        'Remarks': marks[uId]?.remarks || ''
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Marks Sheet');
    XLSX.writeFile(workbook, `${subject}_${examType}_Marks.xlsx`);
  };

  return (
    <Container className="py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold text-dark mb-1">Bulk Marks Entry</h2>
          <p className="text-muted mb-0">Record exam scores, internals, quizzes, and projects for students in your assigned sections.</p>
        </div>
        <div className="d-flex gap-2">
          <Button variant="outline-success" onClick={exportToExcel} disabled={students.length === 0} className="fw-bold px-3 py-2 rounded-3">
            <FaFileExport className="me-2" /> Export Marks
          </Button>
        </div>
      </div>

      {error && <Alert variant="danger" onClose={() => setError('')} dismissible>{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess('')} dismissible>{success}</Alert>}

      {/* Filter Options */}
      <Card className="border-0 shadow-sm rounded-4 p-4 bg-white mb-4 text-start">
        <Card.Body className="p-0">
          <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
            <FaFilter className="text-primary" /> Select Section & Exam
          </h6>
          <Row className="g-3">
            <Col md={3}>
              <Form.Group>
                <Form.Label className="small fw-semibold">Class Section</Form.Label>
                <Form.Select 
                  value={selectedSectionId} 
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  className="bg-light border-light rounded-3"
                >
                  {sections.map(sec => (
                    <option key={sec._id} value={sec._id}>{sec.className} - {sec.sectionName}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Group>
                <Form.Label className="small fw-semibold">Assigned Subject</Form.Label>
                <Form.Control 
                  type="text" 
                  value={subject} 
                  onChange={(e) => setSubject(e.target.value)} 
                  required 
                  className="py-2 bg-light border-light"
                />
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Group>
                <Form.Label className="small fw-semibold">Exam Type</Form.Label>
                <Form.Select 
                  value={examType} 
                  onChange={(e) => setExamType(e.target.value)}
                  className="bg-light border-light rounded-3"
                >
                  {examTypes.map((t, idx) => (
                    <option key={idx} value={t}>{t}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Group>
                <Form.Label className="small fw-semibold">Total Marks</Form.Label>
                <Form.Control 
                  type="number" 
                  value={totalMarks} 
                  onChange={(e) => setTotalMarks(e.target.value)} 
                  required 
                  className="py-2 bg-light border-light"
                />
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Roster Bulk Sheet */}
      <Card className="border-0 shadow-sm rounded-4 bg-white overflow-hidden text-start">
        <Card.Body className="p-0">
          {loading ? (
            <div className="text-center py-5"><Spinner animation="border" /></div>
          ) : students.length === 0 ? (
            <p className="text-muted text-center py-5">Select a section to view student roster list.</p>
          ) : (
            <>
              <Table responsive hover className="mb-0 align-middle">
                <thead className="table-light">
                  <tr>
                    <th>Student Name</th>
                    <th>Roll Number</th>
                    <th style={{ width: '180px' }}>Marks Obtained</th>
                    <th>Total Marks</th>
                    <th>Teacher Remarks / Feedback</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map(st => {
                    const uId = st.user?._id;
                    return (
                      <tr key={st._id}>
                        <td><span className="fw-semibold text-dark">{st.user?.name}</span></td>
                        <td>{st.rollNo}</td>
                        <td>
                          <Form.Control 
                            type="number"
                            min="0"
                            max={totalMarks}
                            value={marks[uId]?.marksObtained || ''}
                            onChange={(e) => handleMarkChange(uId, 'marksObtained', e.target.value)}
                            placeholder="Score"
                            className="bg-light border-light py-1"
                          />
                        </td>
                        <td className="text-muted">{totalMarks}</td>
                        <td>
                          <Form.Control 
                            type="text"
                            value={marks[uId]?.remarks || ''}
                            onChange={(e) => handleMarkChange(uId, 'remarks', e.target.value)}
                            placeholder="e.g. Excellent work, Good effort"
                            className="bg-light border-light py-1"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>

              <Card.Footer className="bg-white border-top p-4 d-flex justify-content-end gap-3">
                <Button 
                  variant="secondary" 
                  onClick={() => handleSave('Draft')} 
                  disabled={submitting} 
                  className="px-4 py-2 rounded-3 fw-semibold"
                >
                  <FaSave className="me-2" /> Save Draft
                </Button>
                <Button 
                  variant="primary" 
                  onClick={() => handleSave('Published')} 
                  disabled={submitting} 
                  className="px-4 py-2 rounded-3 fw-bold"
                >
                  <FaCheck className="me-2" /> Publish Marks
                </Button>
              </Card.Footer>
            </>
          )}
        </Card.Body>
      </Card>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
      `}} />
    </Container>
  );
};

export default MarksEntry;
