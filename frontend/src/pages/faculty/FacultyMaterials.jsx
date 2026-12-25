import { useEffect, useState } from 'react';
import { Container, Card, Form, Button, Alert, Table, Row, Col, Badge, Spinner, Modal, InputGroup } from 'react-bootstrap';
import api from '../../services/api';

const FacultyMaterials = () => {
  const [sections, setSections] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [filteredMaterials, setFilteredMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [btnLoading, setBtnLoading] = useState(false);
  const [form, setForm] = useState({ 
    sectionId: localStorage.getItem('edushield_active_section') || '', 
    subject: '', 
    materialType: '', 
    title: '', 
    description: '', 
    unit: '', 
    tags: '', 
    file: null 
  });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [showModal, setShowModal] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState(localStorage.getItem('edushield_active_section') || '');

  const materialTypes = ['Class Notes', 'PPT', 'PDF', 'Lab Manual', 'Reference Book', 'Important Questions', 'Other'];

  const load = async () => {
    try {
      setLoading(true);
      const [secRes, matRes] = await Promise.all([
        api.get('/faculty/sections'),
        api.get('/faculty/materials')
      ]);
      setSections(secRes.data || []);
      setMaterials(matRes.data || []);
      setFilteredMaterials(matRes.data || []);
    } catch (err) {
      setMsg({ type: 'danger', text: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    let filtered = materials.filter(m => {
      const matchesSearch = m.title.toLowerCase().includes(search.toLowerCase()) || 
                           m.subject.toLowerCase().includes(search.toLowerCase());
      const matchesType = typeFilter === '' || m.materialType === typeFilter;
      const matchesSection = sectionFilter === '' || m.section?._id === sectionFilter;
      return matchesSearch && matchesType && matchesSection;
    });
    setFilteredMaterials(filtered);
  }, [search, typeFilter, sectionFilter, materials]);

  const submit = async (e) => {
    e.preventDefault();
    setBtnLoading(true);
    setMsg({ type: '', text: '' });

    const fd = new FormData();
    Object.keys(form).forEach(key => {
      if (form[key]) fd.append(key, form[key]);
    });

    try {
      await api.post('/faculty/materials', fd);
      setMsg({ type: 'success', text: 'Material uploaded successfully' });
      setForm({ sectionId: localStorage.getItem('edushield_active_section') || '', subject: '', materialType: '', title: '', description: '', unit: '', tags: '', file: null });
      setShowModal(false);
      load();
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.message || 'Upload failed' });
    } finally {
      setBtnLoading(false);
    }
  };

  const deleteMaterial = async (id) => {
    if (!window.confirm('Are you sure you want to delete this material?')) return;
    try {
      await api.delete(`/faculty/materials/${id}`);
      setMsg({ type: 'success', text: 'Material deleted successfully' });
      load();
    } catch (err) {
      setMsg({ type: 'danger', text: 'Failed to delete material' });
    }
  };

  const getFileIcon = (type) => {
    switch(type) {
      case 'PDF': return '📕';
      case 'PPT': return '📙';
      case 'Class Notes': return '📝';
      case 'Lab Manual': return '🔬';
      default: return '📄';
    }
  };

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ height: '80vh' }}>
      <Spinner animation="border" variant="primary" />
    </div>
  );

  return (
    <Container className="py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold mb-1">Course Materials</h2>
          <p className="text-muted mb-0">Upload and manage learning resources for your students.</p>
        </div>
        <Button variant="primary" className="px-4 py-2 shadow-sm rounded-pill" onClick={() => setShowModal(true)}>
          + Upload Material
        </Button>
      </div>

      {msg.text && (
        <Alert variant={msg.type} dismissible onClose={() => setMsg({ type: '', text: '' })} className="shadow-sm border-0 mb-4">
          {msg.text}
        </Alert>
      )}

      {/* Filter Card */}
      <Card className="shadow-sm border-0 mb-4 bg-light">
        <Card.Body>
          <Row className="g-3">
            <Col md={4}>
              <InputGroup>
                <InputGroup.Text className="bg-white border-end-0">🔍</InputGroup.Text>
                <Form.Control 
                  placeholder="Search title or subject..." 
                  className="border-start-0 shadow-none"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={4}>
              <Form.Select className="shadow-none" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                <option value="">All Types</option>
                {materialTypes.map(t => <option key={t} value={t}>{t}</option>)}
              </Form.Select>
            </Col>
            <Col md={4}>
              <Form.Select className="shadow-none" value={sectionFilter} onChange={e => setSectionFilter(e.target.value)}>
                <option value="">All Sections</option>
                {sections.map(s => <option key={s._id} value={s._id}>{s.className} - {s.sectionName}</option>)}
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="shadow-sm border-0 overflow-hidden">
        <Card.Body className="p-0">
          <Table responsive hover className="mb-0 align-middle">
            <thead className="bg-white border-bottom text-muted small text-uppercase fw-bold">
              <tr>
                <th className="px-4 py-3">Material Details</th>
                <th className="py-3">Subject & Section</th>
                <th className="py-3 text-center">Type</th>
                <th className="py-3">Uploaded Date</th>
                <th className="py-3 text-end px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMaterials.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-5">
                    <div className="py-4">
                      <div className="display-1 text-muted mb-3">📁</div>
                      <h5 className="text-muted">No materials found.</h5>
                      <Button variant="link" onClick={() => { setSearch(''); setTypeFilter(''); setSectionFilter(''); }}>Clear Filters</Button>
                    </div>
                  </td>
                </tr>
              ) : filteredMaterials.map(m => (
                <tr key={m._id}>
                  <td className="px-4 py-3">
                    <div className="d-flex align-items-center">
                      <span className="fs-3 me-3">{getFileIcon(m.materialType)}</span>
                      <div>
                        <div className="fw-bold text-dark mb-0">{m.title}</div>
                        <div className="text-muted small">{m.unit ? `Unit: ${m.unit}` : 'General Material'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3">
                    <div className="fw-medium text-primary">{m.subject}</div>
                    <div className="text-muted small">{m.section?.className} - {m.section?.sectionName}</div>
                  </td>
                  <td className="py-3 text-center">
                    <Badge bg="info" className="bg-opacity-10 text-info fw-normal px-3 py-2 rounded-pill">
                      {m.materialType}
                    </Badge>
                  </td>
                  <td className="py-3 text-muted small">
                    {new Date(m.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </td>
                  <td className="py-3 text-end px-4">
                    <div className="d-flex justify-content-end gap-2">
                      <a 
                        href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${m.fileUrl}`} 
                        target="_blank" 
                        rel="noreferrer" 
                        className="btn btn-sm btn-outline-primary rounded-pill px-3"
                      >
                        View
                      </a>
                      <Button 
                        variant="outline-danger" 
                        size="sm" 
                        className="rounded-pill px-3"
                        onClick={() => deleteMaterial(m._id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered>
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold">Upload New Material</Modal.Title>
        </Modal.Header>
        <Modal.Body className="pt-4">
          <Form onSubmit={submit}>
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-bold">Target Section</Form.Label>
                  <Form.Select value={form.sectionId} onChange={e => setForm({ ...form, sectionId: e.target.value })} required className="shadow-none">
                    <option value="">Select Section</option>
                    {sections.map(s => <option key={s._id} value={s._id}>{s.className} - {s.sectionName} ({s.year})</option>)}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-bold">Subject Name</Form.Label>
                  <Form.Control placeholder="e.g. Data Structures" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} required className="shadow-none" />
                </Form.Group>
              </Col>
            </Row>

            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-bold">Material Type</Form.Label>
                  <Form.Select value={form.materialType} onChange={e => setForm({ ...form, materialType: e.target.value })} required className="shadow-none">
                    <option value="">Select Type</option>
                    {materialTypes.map(t => <option key={t} value={t}>{t}</option>)}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-bold">Unit / Chapter (Optional)</Form.Label>
                  <Form.Control placeholder="e.g. Unit 1" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} className="shadow-none" />
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label className="small fw-bold">Title</Form.Label>
              <Form.Control placeholder="Material Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required className="shadow-none" />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="small fw-bold">Description</Form.Label>
              <Form.Control as="textarea" rows={3} placeholder="Brief description of the content..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="shadow-none" />
            </Form.Group>

            <Row className="mb-4">
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-bold">Tags (Comma separated)</Form.Label>
                  <Form.Control placeholder="e.g. notes, important" value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} className="shadow-none" />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-bold">File Upload</Form.Label>
                  <Form.Control type="file" onChange={e => setForm({ ...form, file: e.target.files[0] })} required className="shadow-none" />
                  <Form.Text className="text-muted small">Supported: PDF, PPTX, DOCX, XLSX, Images</Form.Text>
                </Form.Group>
              </Col>
            </Row>

            <div className="d-flex justify-content-end gap-2 border-top pt-4 mt-2">
              <Button variant="light" className="px-4 rounded-pill" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button type="submit" variant="primary" className="px-4 rounded-pill" disabled={btnLoading}>
                {btnLoading ? (
                  <>
                    <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" className="me-2" />
                    Uploading...
                  </>
                ) : 'Upload Material'}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </Container>
  );
};

export default FacultyMaterials;