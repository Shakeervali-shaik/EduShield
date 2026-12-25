import { useEffect, useState } from 'react';
import { Container, Card, Alert, Button, Form, Badge, Spinner, Row, Col } from 'react-bootstrap';
import api from '../../services/api';

const StudentQuizzes = () => {
    const [quizzes, setQuizzes] = useState([]);
    const [answers, setAnswers] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [msg, setMsg] = useState('');

    const load = async () => {
        try {
            const res = await api.get('/student/quizzes');
            setQuizzes(res.data || []);
        } catch (err) {
            setError('Failed to load quizzes');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const handleAnswerChange = (quizId, questionIndex, answer) => {
        const currentAnswers = answers[quizId] || [];
        currentAnswers[questionIndex] = answer;
        setAnswers({ ...answers, [quizId]: [...currentAnswers] });
    };

    const submit = async (quiz) => {
        const quizAnswers = answers[quiz._id] || [];
        if (quizAnswers.length < quiz.questions.length) {
            alert('Please answer all questions before submitting.');
            return;
        }

        try {
            const res = await api.post(`/student/quizzes/${quiz._id}/submit`, { 
                answers: quizAnswers 
            });
            setMsg(`Quiz submitted! Your marks: ${res.data.marks}`);
            load();
        } catch (err) {
            setError('Failed to submit quiz');
        }
    };

    if (loading) return <div className="text-center mt-5"><Spinner animation="border" /></div>;

    return (
        <Container className="py-4">
            <h2 className="fw-bold mb-4">Available Quizzes</h2>
            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
            {msg && <Alert variant="success" dismissible onClose={() => setMsg('')}>{msg}</Alert>}

            {quizzes.length === 0 ? (
                <Alert variant="info">No quizzes found for your section.</Alert>
            ) : (
                quizzes.map(q => (
                    <Card className="shadow-sm border-0 mb-4" key={q._id}>
                        <Card.Body>
                            <div className="d-flex justify-content-between align-items-start mb-3">
                                <div>
                                    <h4 className="fw-bold mb-1">{q.title}</h4>
                                    <Badge bg="secondary" className="me-2">{q.subject}</Badge>
                                    <Badge bg={q.quizType === 'manual' ? 'primary' : 'info'}>{q.quizType}</Badge>
                                </div>
                                {q.submission && (
                                    <div className="text-end">
                                        <Badge bg="success" className="d-block mb-1 p-2">Completed</Badge>
                                        <h5 className="fw-bold text-success mb-0">Marks: {q.submission.marks}</h5>
                                    </div>
                                )}
                            </div>

                            <p className="text-muted">{q.description}</p>

                            {!q.submission && (
                                <>
                                    {q.quizType === 'google_form' ? (
                                        <div className="p-3 bg-light rounded text-center">
                                            <p>This quiz is hosted on Google Forms. Click below to participate.</p>
                                            <Button variant="primary" href={q.googleFormLink} target="_blank">
                                                Participate on Google Form
                                            </Button>
                                            <Alert variant="warning" className="mt-3 mb-0 py-2 small">
                                                Note: Marks will be updated manually by faculty later.
                                            </Alert>
                                        </div>
                                    ) : (
                                        <div className="mt-4">
                                            <h6 className="fw-bold mb-3 border-bottom pb-2">Quiz Questions</h6>
                                            {q.questions.map((ques, qi) => (
                                                <div key={qi} className="mb-4 p-3 border-start border-4 border-primary bg-light rounded">
                                                    <p className="fw-bold mb-2">{qi + 1}. {ques.question}</p>
                                                    <Row>
                                                        {ques.options.map((op, oi) => (
                                                            <Col md={6} key={oi} className="mb-2">
                                                                <Form.Check 
                                                                    type="radio" 
                                                                    name={`quiz-${q._id}-ques-${qi}`} 
                                                                    id={`quiz-${q._id}-ques-${qi}-opt-${oi}`}
                                                                    label={op} 
                                                                    checked={(answers[q._id] || [])[qi] === op}
                                                                    onChange={() => handleAnswerChange(q._id, qi, op)} 
                                                                />
                                                            </Col>
                                                        ))}
                                                    </Row>
                                                </div>
                                            ))}
                                            <Button 
                                                variant="success" 
                                                className="mt-2 px-4" 
                                                onClick={() => submit(q)}
                                            >
                                                Submit Answers
                                            </Button>
                                        </div>
                                    )}
                                </>
                            )}
                        </Card.Body>
                    </Card>
                ))
            )}
        </Container>
    );
};

export default StudentQuizzes;