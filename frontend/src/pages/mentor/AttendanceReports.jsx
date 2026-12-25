import React, { useState, useEffect } from 'react';
import { Container, Card, Form, Button, Table, Badge, Alert, Spinner, Row, Col, ProgressBar, Tabs, Tab } from 'react-bootstrap';
import { FaFileExcel, FaFilePdf, FaCalendarAlt, FaChartBar, FaSearch, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';
import api from '../../services/api';
import * as XLSX from 'xlsx';

const AttendanceReports = () => {
  const [sections, setSections] = useState([]);
  const [uniqueYears, setUniqueYears] = useState([]);
  
  // Selection states
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState(localStorage.getItem('edushield_active_section') || '');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Report results
  const [reportData, setReportData] = useState([]);
  const [subjectAnalytics, setSubjectAnalytics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [genLoading, setGenLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationMsg, setValidationMsg] = useState('');

  useEffect(() => {
    fetchSections();
  }, []);

  const fetchSections = async () => {
    try {
      const res = await api.get('/mentor/sections');
      const sections = res.data;
      setSections(sections);

      if (sections.length > 0) {
        const years = [...new Set(sections.map(s => s.year))].sort();
        setUniqueYears(years);
        setSelectedYear(years[0]);
        
        const cached = localStorage.getItem('edushield_active_section');
        if (cached) {
          setSelectedSectionId(cached);
        } else {
          setSelectedSectionId(sections[0]._id);
        }
      }
    } catch (err) {
      setError('Failed to fetch academic sections.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async (e) => {
    e.preventDefault();
    setValidationMsg('');
    setError('');

    if (!selectedSectionId) {
      setValidationMsg('Please select an active Section.');
      return;
    }
    if (!startDate || !endDate) {
      setValidationMsg('Please specify both Start Date and End Date.');
      return;
    }
    if (new Date(startDate) > new Date(endDate)) {
      setValidationMsg('Start Date cannot be after End Date.');
      return;
    }

    setGenLoading(true);
    try {
      const [res, subRes] = await Promise.all([
        api.get(`/mentor/attendance-report/${selectedSectionId}`, { params: { startDate, endDate } }),
        api.get('/attendance/analytics', { params: { sectionId: selectedSectionId } })
      ]);
      setReportData(res.data || []);
      setSubjectAnalytics(subRes.data || []);
      if (res.data?.length === 0) {
        setError('No attendance records found for this section in the specified range.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate attendance report.');
    } finally {
      setGenLoading(false);
    }
  };

  // Calculations for Section Summary
  const totalStudents = reportData.length;
  const avgAttendance = totalStudents > 0 
    ? Math.round(reportData.reduce((sum, r) => sum + r.percentage, 0) / totalStudents) 
    : 0;
  const above75Count = reportData.filter(r => r.percentage >= 75).length;
  const below75Count = reportData.filter(r => r.percentage < 75).length;
  const below60Count = reportData.filter(r => r.percentage < 60).length;

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'Excellent': return 'success';
      case 'Good': return 'primary';
      case 'Warning': return 'warning text-dark';
      case 'Critical': return 'danger';
      default: return 'secondary';
    }
  };

  // Export Excel
  const handleExportExcel = () => {
    if (reportData.length === 0) return;

    // Prepare data
    const excelData = reportData.map(r => ({
      'Roll Number': r.rollNumber,
      'Student Name': r.name,
      'Present Classes': r.presentCount,
      'Absent Classes': r.absentCount,
      'Attendance %': `${r.percentage}%`,
      'Status': r.status
    }));

    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Attendance Report");
    
    // Auto-fit column widths
    const maxLens = Object.keys(excelData[0]).map(key => 
      Math.max(key.length, ...excelData.map(row => String(row[key] || '').length))
    );
    ws['!cols'] = maxLens.map(len => ({ wch: len + 3 }));

    XLSX.writeFile(wb, `Attendance_Report_${selectedYear}_${startDate}_to_${endDate}.xlsx`);
  };

  // Export PDF (styled printable view)
  const handleExportPDF = () => {
    window.print();
  };

  // Filter sections matching currently selected year
  const filteredSections = sections.filter(s => s.year === selectedYear);

  if (loading) {
    return (
      <Container className="p-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="mt-3 text-muted">Loading Section listings...</p>
      </Container>
    );
  }

  return (
    <Container className="py-4 print-container">
      <div className="mb-4 d-flex justify-content-between align-items-center flex-wrap no-print">
        <div>
          <h2 className="fw-bold text-dark mb-1">
            <FaCalendarAlt className="text-primary me-2" /> Attendance Reports
          </h2>
          <p className="text-muted mb-0">Generate detailed attendance analysis by date range and export as Excel or PDF.</p>
        </div>
      </div>

      {validationMsg && <Alert variant="warning" className="border-0 shadow-sm rounded-3 no-print">{validationMsg}</Alert>}
      {error && <Alert variant="danger" className="border-0 shadow-sm rounded-3 no-print">{error}</Alert>}

      {/* Filter Parameters Form Card */}
      <Card className="border-0 shadow-sm rounded-4 mb-4 no-print">
        <Card.Body className="p-4">
          <Form onSubmit={handleGenerateReport}>
            <Row className="g-3">
              <Col md={3}>
                <Form.Group>
                  <Form.Label className="fw-semibold text-muted small">Academic Year</Form.Label>
                  <Form.Select 
                    value={selectedYear} 
                    onChange={(e) => {
                      setSelectedYear(e.target.value);
                      setSelectedSectionId('');
                    }}
                    required 
                    className="rounded-3"
                  >
                    <option value="">-- Select Year --</option>
                    {uniqueYears.map(yr => (
                      <option key={yr} value={yr}>{yr}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col md={3}>
                <Form.Group>
                  <Form.Label className="fw-semibold text-muted small">Section</Form.Label>
                  <Form.Select 
                    value={selectedSectionId} 
                    onChange={(e) => setSelectedSectionId(e.target.value)} 
                    required 
                    className="rounded-3"
                    disabled={!selectedYear}
                  >
                    <option value="">-- Choose Section --</option>
                    {filteredSections.map(s => (
                      <option key={s._id} value={s._id}>{s.className} - {s.sectionName}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col md={3}>
                <Form.Group>
                  <Form.Label className="fw-semibold text-muted small">Start Date</Form.Label>
                  <Form.Control 
                    type="date" 
                    value={startDate} 
                    onChange={(e) => setStartDate(e.target.value)} 
                    required 
                    className="rounded-3"
                  />
                </Form.Group>
              </Col>

              <Col md={3}>
                <Form.Group>
                  <Form.Label className="fw-semibold text-muted small">End Date</Form.Label>
                  <Form.Control 
                    type="date" 
                    value={endDate} 
                    onChange={(e) => setEndDate(e.target.value)} 
                    required 
                    className="rounded-3"
                  />
                </Form.Group>
              </Col>
            </Row>

            <div className="mt-4 text-end">
              <Button type="submit" variant="primary" className="px-5 rounded-3 fw-bold shadow-sm" disabled={genLoading}>
                {genLoading ? <Spinner animation="border" size="sm" className="me-2" /> : <FaChartBar className="me-2" />}
                Generate Report
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>

      {/* Report View Panel */}
      {reportData.length > 0 && (
        <>
          {/* Printable Report Header */}
          <div className="print-header d-none text-center mb-4">
            <h2 className="fw-bold">EduShield Platform</h2>
            <h4 className="text-secondary">Section Attendance Summary Report</h4>
            <div className="mt-2 text-muted">
              Academic Year: <strong>{selectedYear}</strong> | Date Range: <strong>{startDate} to {endDate}</strong>
            </div>
            <hr />
          </div>

          {/* Section Summary Analytics Row */}
          <Row className="g-3 mb-4">
            {[
              { title: 'Total Enrolled', val: totalStudents, desc: 'Active Students', bg: 'primary' },
              { title: 'Avg Attendance', val: `${avgAttendance}%`, desc: 'Class Average', bg: 'success' },
              { title: 'Above 75%', val: above75Count, desc: `Safe Standing (${totalStudents > 0 ? Math.round((above75Count/totalStudents)*100) : 0}%)`, bg: 'info' },
              { title: 'Below 75%', val: below75Count, desc: `Warnings (${totalStudents > 0 ? Math.round((below75Count/totalStudents)*100) : 0}%)`, bg: 'warning text-dark' },
              { title: 'Below 60%', val: below60Count, desc: `Critical Risks (${totalStudents > 0 ? Math.round((below60Count/totalStudents)*100) : 0}%)`, bg: 'danger' }
            ].map((s, idx) => (
              <Col xs={12} sm={6} md={2.4} key={idx} style={{ flex: '1 0 20%' }}>
                <Card className={`border-0 shadow-sm text-white rounded-3 bg-${s.bg}`}>
                  <Card.Body className="text-center p-3">
                    <h6 className="opacity-75 small fw-semibold text-uppercase mb-1">{s.title}</h6>
                    <h3 className="fw-bold mb-0">{s.val}</h3>
                    <small className="opacity-75 small">{s.desc}</small>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>

          {/* Student Table Details Card */}
          <Card className="border-0 shadow-sm rounded-4 overflow-hidden mb-4">
            <Card.Header className="bg-white border-0 py-3 px-4 d-flex justify-content-between align-items-center flex-wrap gap-2 border-bottom border-light no-print">
              <h5 className="mb-0 fw-bold text-dark">Individual Student Standing</h5>
              <div className="d-flex gap-2">
                <Button variant="outline-success" size="sm" onClick={handleExportExcel} className="rounded-3 px-3">
                  <FaFileExcel className="me-1" /> Export Excel
                </Button>
                <Button variant="outline-danger" size="sm" onClick={handleExportPDF} className="rounded-3 px-3">
                  <FaFilePdf className="me-1" /> Export PDF (Print)
                </Button>
              </div>
            </Card.Header>
            <Card.Body className="p-3">
              <Tabs defaultActiveKey="overall" id="attendance-report-tabs" className="mb-3">
                <Tab eventKey="overall" title="Overall Attendance">
                  <div className="table-responsive">
                    <Table hover className="mb-0 align-middle">
                      <thead className="table-light">
                        <tr className="border-bottom border-light">
                          <th className="px-4 py-3">Roll Number</th>
                          <th className="py-3">Student Name</th>
                          <th className="py-3">Present Classes</th>
                          <th className="py-3">Absent Classes</th>
                          <th className="py-3">Attendance %</th>
                          <th className="py-3 text-end px-4">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportData.map((row) => (
                          <tr key={row.studentId}>
                            <td className="px-4 py-3 fw-semibold text-dark">{row.rollNumber}</td>
                            <td className="fw-bold">{row.name}</td>
                            <td className="text-success fw-semibold">{row.presentCount}</td>
                            <td className="text-danger fw-semibold">{row.absentCount}</td>
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                <span className="fw-bold">{row.percentage}%</span>
                                <ProgressBar now={row.percentage} variant={row.percentage < 60 ? 'danger' : row.percentage < 75 ? 'warning' : 'success'} style={{ width: '60px', height: '4px' }} />
                              </div>
                            </td>
                            <td className="text-end px-4">
                              <Badge bg={getStatusBadgeColor(row.status)} className="px-3 py-2 rounded">
                                {row.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                </Tab>

                <Tab eventKey="subjectWise" title="Subject-wise Breakdown">
                  <div className="table-responsive">
                    {subjectAnalytics.length === 0 ? (
                      <div className="text-muted text-center py-4">No subject breakdown data available.</div>
                    ) : (
                      <Table hover bordered className="mb-0 align-middle">
                        <thead className="table-light">
                          <tr>
                            <th>Student Name</th>
                            <th>Roll Number</th>
                            <th>Subject</th>
                            <th>Classes Conducted</th>
                            <th>Classes Attended</th>
                            <th>Classes Missed</th>
                            <th>Attendance %</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subjectAnalytics.map((item, idx) => (
                            <tr key={idx}>
                              <td className="fw-bold">{item.studentName}</td>
                              <td>{item.rollNo}</td>
                              <td className="fw-semibold text-primary">{item.subject}</td>
                              <td>{item.total}</td>
                              <td className="text-success fw-semibold">{item.attended}</td>
                              <td className="text-danger fw-semibold">{item.missed}</td>
                              <td>
                                <Badge bg={item.percentage >= 75 ? "success" : "danger"} className="px-3 py-2 rounded">
                                  {item.percentage}%
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </div>
                </Tab>
              </Tabs>
            </Card.Body>
          </Card>
        </>
      )}

      {/* Styled inline media queries for print */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body {
            background-color: #fff !important;
            color: #000 !important;
          }
          .no-print {
            display: none !important;
          }
          .print-header {
            display: block !important;
          }
          .print-container {
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .card {
            border: 0 !important;
            box-shadow: none !important;
          }
          .table-responsive {
            overflow: visible !important;
          }
          table {
            width: 100% !important;
            border-collapse: collapse !important;
          }
          th, td {
            border-bottom: 1px solid #ddd !important;
            padding: 8px !important;
          }
        }
      `}} />
    </Container>
  );
};

export default AttendanceReports;