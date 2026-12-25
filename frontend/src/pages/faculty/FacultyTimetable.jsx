import { useEffect, useState } from "react";
import { Container, Card, Table, Spinner, Alert, Badge } from "react-bootstrap";
import api from "../../services/api";

const FacultyTimetable = () => {
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const activeSecId = localStorage.getItem('edushield_active_section') || '';

  useEffect(() => {
    const loadTimetable = async () => {
      try {
        const res = await api.get("/faculty/timetable");
        setTimetable(res.data || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load timetable");
      } finally {
        setLoading(false);
      }
    };

    loadTimetable();
  }, []);

  if (loading) {
    return <div className="text-center mt-5"><Spinner animation="border" /></div>;
  }

  return (
    <Container className="py-4">
      <h2 className="fw-bold mb-4">My Semester Timetable</h2>

      {error && <Alert variant="danger">{error}</Alert>}

      {timetable.length === 0 ? (
        <Alert variant="info">No timetable assigned yet.</Alert>
      ) : (
        <Card className="shadow-sm border-0">
          <Card.Body>
            <Table responsive bordered hover>
              <thead className="table-light">
                <tr>
                  <th>Day</th>
                  <th>Class</th>
                  <th>Year</th>
                  <th>Section</th>
                  <th>Subject</th>
                  <th>Time</th>
                  <th>Hours</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {timetable.filter(slot => !activeSecId || slot.section?._id === activeSecId).map((slot) => (
                  <tr key={slot._id}>
                    <td>{slot.day}</td>
                    <td>{slot.section?.className || "-"}</td>
                    <td>{slot.section?.year || "-"}</td>
                    <td>{slot.section?.sectionName || "-"}</td>
                    <td>{slot.subject}</td>
                    <td>{slot.startTime} - {slot.endTime}</td>
                    <td>{slot.hours}</td>
                    <td>
                      <Badge bg="success">Semester Fixed</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default FacultyTimetable;