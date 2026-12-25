import React, { useState, useEffect } from 'react';
import { Container, Card, Form, Button, Spinner, Alert, Row, Col } from 'react-bootstrap';
import { FaUserGraduate, FaRobot, FaSearchLocation, FaClipboardList } from 'react-icons/fa';
import api from '../../services/api';

const CareerGuidance = () => {
  const [recommendation, setRecommendation] = useState(null);
  const [interest, setInterest] = useState('');
  const [skills, setSkills] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchRecommendation();
  }, []);

  const fetchRecommendation = async () => {
    setLoading(true);
    try {
      const res = await api.get('/success-hub/career-guidance');
      setRecommendation(res.data);
      if (res.data) {
        setInterest(res.data.interest);
        setSkills(res.data.skills);
      }
    } catch (err) {
      console.error('Failed to fetch guidance recommendation:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!interest.trim()) return;

    setGenerating(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/success-hub/career-guidance/roadmap', { interest, skills });
      setRecommendation(res.data);
      setSuccess('AI Career Roadmap generated successfully!');
    } catch (err) {
      setError('Failed to query AI Career Guidance. Try again later.');
    } finally {
      setGenerating(false);
    }
  };

  const parseMarkdown = (text) => {
    if (!text) return '';
    return text.split('\n').map((line, idx) => {
      if (line.startsWith('### ')) {
        return <h5 key={idx} className="fw-bold mt-3 text-dark">{line.replace('### ', '')}</h5>;
      }
      if (line.startsWith('## ')) {
        return <h4 key={idx} className="fw-bold mt-4 text-dark border-bottom pb-2">{line.replace('## ', '')}</h4>;
      }
      if (line.startsWith('# ')) {
        return <h3 key={idx} className="fw-bold mt-4 text-dark border-bottom pb-2">{line.replace('# ', '')}</h3>;
      }
      if (line.startsWith('* ') || line.startsWith('- ')) {
        return <li key={idx} className="ms-3 mb-1 text-muted small">{line.substring(2)}</li>;
      }
      if (/^\d+\.\s/.test(line)) {
        return <li key={idx} className="ms-3 mb-1 text-muted small">{line.replace(/^\d+\.\s/, '')}</li>;
      }
      if (!line.trim()) return <div key={idx} className="my-2" />;
      return <p key={idx} className="text-muted small mb-2">{line}</p>;
    });
  };

  if (loading) return <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>;

  return (
    <Container className="py-5">
      <div className="mb-4">
        <h2 className="fw-bold text-dark mb-1">AI Career Guidance</h2>
        <p className="text-muted mb-0">Leverage advanced generative intelligence to align your academic progress with your dream placements.</p>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Row className="g-4">
        {/* Input Form Column */}
        <Col lg={4}>
          <Card className="border-0 shadow-sm rounded-4 p-4 bg-white">
            <Card.Body className="p-0">
              <h5 className="fw-bold mb-4 d-flex align-items-center gap-2">
                <FaRobot className="text-primary" /> Counselor Form
              </h5>
              <Form onSubmit={handleGenerate}>
                <Form.Group className="mb-3">
                  <Form.Label className="small fw-semibold">Career Interest / Target Role</Form.Label>
                  <Form.Control 
                    type="text" 
                    placeholder="e.g. AI Engineer, Fullstack Web Developer" 
                    value={interest} 
                    onChange={(e) => setInterest(e.target.value)} 
                    required 
                    className="py-2 border-light bg-light rounded-3"
                  />
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label className="small fw-semibold">Your Current Skills</Form.Label>
                  <Form.Control 
                    as="textarea"
                    rows={3}
                    placeholder="e.g. Python, SQL, React, Data Structures (optional)" 
                    value={skills} 
                    onChange={(e) => setSkills(e.target.value)} 
                    className="py-2 border-light bg-light rounded-3"
                  />
                </Form.Group>

                <Button variant="primary" type="submit" disabled={generating} className="w-100 py-2 rounded-3 fw-bold">
                  {generating ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-2" />
                      Consulting Gemini...
                    </>
                  ) : 'Generate AI Roadmap'}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>

        {/* Output Roadmap Column */}
        <Col lg={8}>
          <Card className="border-0 shadow-sm rounded-4 bg-white overflow-hidden" style={{ minHeight: '420px' }}>
            <Card.Header className="bg-white border-bottom py-3 px-4 d-flex align-items-center gap-2">
              <FaClipboardList className="text-success" />
              <h6 className="fw-bold mb-0 text-dark">Personalized Career Blueprint</h6>
            </Card.Header>
            <Card.Body className="p-4" style={{ backgroundColor: '#fdfdfd' }}>
              {recommendation ? (
                <div className="markdown-roadmap text-start">
                  {parseMarkdown(recommendation.roadmap)}
                </div>
              ) : (
                <div className="text-center py-5 my-auto text-muted">
                  <SearchLocationIcon className="mb-3" />
                  <h5>No Roadmap Generated Yet</h5>
                  <p className="small mb-0">Fill out the career counselor form to generate your step-by-step career path.</p>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <style dangerouslySetInnerHTML={{ __html: `
        .rounded-4 { border-radius: 1rem !important; }
        .markdown-roadmap h1, .markdown-roadmap h2, .markdown-roadmap h3 {
          font-weight: 700;
          color: #212529;
          margin-top: 1.5rem;
          margin-bottom: 0.75rem;
        }
        .markdown-roadmap h1 { font-size: 1.4rem; border-bottom: 2px solid #eaecef; padding-bottom: 0.3em; }
        .markdown-roadmap h2 { font-size: 1.2rem; }
        .markdown-roadmap p { font-size: 0.95rem; line-height: 1.6; color: #495057; }
        .markdown-roadmap ul, .markdown-roadmap ol { padding-left: 1.5rem; margin-bottom: 1rem; }
        .markdown-roadmap li { font-size: 0.95rem; line-height: 1.6; color: #495057; margin-bottom: 0.25rem; }
      `}} />
    </Container>
  );
};

// Fallback search icon
const SearchLocationIcon = ({ className }) => (
  <svg className={className} width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.4 }}>
    <circle cx="12" cy="12" r="10"></circle>
    <line x1="22" y1="22" x2="16" y2="16"></line>
  </svg>
);

export default CareerGuidance;
