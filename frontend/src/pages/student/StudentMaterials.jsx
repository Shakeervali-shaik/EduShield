import { useEffect, useState } from 'react';
import { Container, Card, Row, Col, Button, Alert, Spinner, Form, Badge, InputGroup } from 'react-bootstrap';
import api from '../../services/api';

const StudentMaterials = () => {
  const [materials, setMaterials] = useState([]);
  const [filteredMaterials, setFilteredMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');

  const materialTypes = ['Class Notes', 'PPT', 'PDF', 'Lab Manual', 'Reference Book', 'Important Questions', 'Other'];

  useEffect(() => {
    api.get('/student/materials')
      .then(res => {
        setMaterials(res.data || []);
        setFilteredMaterials(res.data || []);
      })
      .catch(err => setError('Failed to load materials'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let filtered = materials.filter(m => {
      const matchesSearch = m.title.toLowerCase().includes(search.toLowerCase()) || 
                           m.subject.toLowerCase().includes(search.toLowerCase()) ||
                           (m.tags && m.tags.some(t => t.toLowerCase().includes(search.toLowerCase())));
      const matchesType = typeFilter === '' || m.materialType === typeFilter;
      const matchesSubject = subjectFilter === '' || m.subject === subjectFilter;
      return matchesSearch && matchesType && matchesSubject;
    });
    setFilteredMaterials(filtered);
  }, [search, typeFilter, subjectFilter, materials]);

  const uniqueSubjects = [...new Set(materials.map(m => m.subject))];

  const getFileIcon = (type) => {
    switch(type) {
      case 'PDF': return '📕';
      case 'PPT': return '📙';
      case 'Class Notes': return '📝';
      case 'Lab Manual': return '🔬';
      case 'Reference Book': return '📚';
      case 'Important Questions': return '⭐';
      default: return '📄';
    }
  };

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ height: '80vh' }}>
      <Spinner animation="border" variant="primary" />
    </div>
  );

  const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

  return (
    <Container className="py-4">
      <div className="mb-4">
        <h2 className="fw-bold mb-1">Study Materials</h2>
        <p className="text-muted">Access all course materials and notes shared by your faculty.</p>
      </div>

      {error && <Alert variant="danger" className="border-0 shadow-sm">{error}</Alert>}

      <Card className="shadow-sm border-0 mb-4 bg-light overflow-hidden">
        <Card.Body className="p-4">
          <Row className="g-3">
            <Col lg={6}>
              <InputGroup className="shadow-sm rounded">
                <InputGroup.Text className="bg-white border-end-0">🔍</InputGroup.Text>
                <Form.Control 
                  placeholder="Search materials, subjects or tags..." 
                  className="border-start-0 shadow-none py-2"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={6} lg={3}>
              <Form.Select className="shadow-sm border-0 py-2" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                <option value="">All Types</option>
                {materialTypes.map(t => <option key={t} value={t}>{t}</option>)}
              </Form.Select>
            </Col>
            <Col md={6} lg={3}>
              <Form.Select className="shadow-sm border-0 py-2" value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}>
                <option value="">All Subjects</option>
                {uniqueSubjects.map(s => <option key={s} value={s}>{s}</option>)}
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {filteredMaterials.length === 0 ? (
        <div className="text-center py-5 bg-white rounded shadow-sm">
          <div className="display-1 text-muted mb-3 opacity-25">📚</div>
          <h4 className="text-muted fw-bold">No materials found.</h4>
          <p className="text-muted mb-4">Try adjusting your filters or search keywords.</p>
          <Button variant="outline-primary" className="rounded-pill px-4" onClick={() => { setSearch(''); setTypeFilter(''); setSubjectFilter(''); }}>
            Reset Filters
          </Button>
        </div>
      ) : (
        <Row className="g-4">
          {filteredMaterials.map(m => (
            <Col md={6} lg={4} key={m._id}>
              <Card className="shadow-sm border-0 h-100 material-card-premium overflow-hidden transition-all hover-shadow-lg">
                <div className="p-1 bg-primary"></div>
                <Card.Body className="d-flex flex-column p-4">
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <Badge bg="info" className="bg-opacity-10 text-info fw-normal px-3 py-2 rounded-pill">
                      {m.materialType}
                    </Badge>
                    <small className="text-muted bg-light px-2 py-1 rounded small">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </small>
                  </div>
                  
                  <div className="d-flex align-items-center mb-3">
                    <span className="fs-1 me-3">{getFileIcon(m.materialType)}</span>
                    <div>
                      <h5 className="fw-bold mb-0 text-dark">{m.title}</h5>
                      <div className="text-primary small fw-medium">{m.subject} {m.unit && `• Unit ${m.unit}`}</div>
                    </div>
                  </div>
                  
                  <Card.Text className="text-muted small mb-4 flex-grow-1" style={{ minHeight: '3rem' }}>
                    {m.description || 'Access this resource for your studies.'}
                  </Card.Text>

                  {m.tags && m.tags.length > 0 && (
                    <div className="mb-4 d-flex flex-wrap gap-2">
                      {m.tags.map((tag, i) => (
                        <Badge key={i} bg="light" text="dark" className="border-0 bg-secondary bg-opacity-10 text-secondary fw-normal">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="pt-3 border-top mt-auto d-flex justify-content-between align-items-center">
                    <div className="d-flex align-items-center">
                      <div className="rounded-circle bg-light d-flex align-items-center justify-content-center me-2" style={{ width: '32px', height: '32px' }}>
                        👤
                      </div>
                      <div className="small text-muted">
                        <div className="fw-bold text-dark lh-1 mb-1" style={{ fontSize: '0.75rem' }}>{m.faculty?.name || 'Faculty'}</div>
                        <div style={{ fontSize: '0.65rem' }}>Instructor</div>
                      </div>
                    </div>
                    <a 
                      href={`${baseUrl}${m.fileUrl}`} 
                      target="_blank" 
                      rel="noreferrer" 
                      className="btn btn-primary btn-sm px-4 rounded-pill shadow-sm py-2 fw-bold"
                    >
                      Download
                    </a>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <style>{`
        .material-card-premium {
          transition: all 0.3s ease;
          border-radius: 12px;
        }
        .material-card-premium:hover {
          transform: translateY(-5px);
          box-shadow: 0 10px 20px rgba(0,0,0,0.1) !important;
        }
        .hover-shadow-lg:hover {
          box-shadow: 0 1rem 3rem rgba(0,0,0,.175)!important;
        }
      `}</style>
    </Container>
  );
};

export default StudentMaterials;