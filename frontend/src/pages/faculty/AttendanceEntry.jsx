import { useEffect, useState } from "react";
import { Container, Card, Table, Alert, Spinner, Button, Form } from "react-bootstrap";
import api from "../../services/api";

const AttendanceEntry = () => {
  const [timetable, setTimetable] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const loadTimetable = async () => {
    try {
      const res = await api.get("/faculty/timetable");
      setTimetable(res.data);
    } catch {
      setMsg("Failed to load timetable");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTimetable();
  }, []);

  const selectClass = async (cls) => {
    setSelectedClass(cls);
    try {
      const res = await api.get(`/faculty/attendance/students/${cls.section._id}`);
      setStudents(res.data);
      
      // Pre-populate all hourly values to "Present" to prevent accidental absences
      const initialAttendance = {};
      res.data.forEach((s) => {
        for (let h = 1; h <= cls.hours; h++) {
          initialAttendance[`${s._id}-${h}`] = "Present";
        }
      });
      setAttendance(initialAttendance);
    } catch {
      setMsg("Failed to load students for attendance");
    }
  };

  const mark = (studentId, hour, status) => {
    setAttendance((prev) => ({
      ...prev,
      [`${studentId}-${hour}`]: status,
    }));
  };

  const save = async () => {
    const records = [];

    students.forEach((s) => {
      for (let h = 1; h <= selectedClass.hours; h++) {
        records.push({
          student: s._id,
          hour: h,
          status: attendance[`${s._id}-${h}`] || "Present",
        });
      }
    });

    try {
      await api.post("/faculty/attendance/mark", {
        section: selectedClass.section._id,
        subject: selectedClass.subject,
        timetable: selectedClass._id,
        date: new Date().toISOString().slice(0, 10),
        records,
      });
      setMsg("Attendance Saved Successfully");
      setSelectedClass(null);
      loadTimetable();
    } catch (err) {
      setMsg(err.response?.data?.message || "Failed to save attendance");
    }
  };

  // Helper formatting for faculty display
  const renderFacultyNames = (cls) => {
    const names = [];
    if (cls.faculty && cls.faculty.length > 0) {
      cls.faculty.forEach((f) => {
        const name = f.user?.name || f.name;
        if (name) names.push(name);
      });
    }
    if (cls.customFaculty) {
      names.push(cls.customFaculty);
    }
    return names.join(", ") || "N/A";
  };

  if (loading) return (
    <Container className="py-5 text-center">
      <Spinner animation="border" variant="primary" />
    </Container>
  );

  return (
    <Container className="py-4">
      <h3 className="fw-bold mb-4">Class Attendance</h3>

      {msg && <Alert variant="info" dismissible onClose={() => setMsg("")} className="border-0 shadow-sm">{msg}</Alert>}

      {/* TIMETABLE LIST */}
      {!selectedClass && (
        <div className="d-flex flex-column gap-3">
          {timetable.length === 0 ? (
            <Alert variant="warning">No classes scheduled for today.</Alert>
          ) : (
            timetable.map((cls) => (
              <Card key={cls._id} className="border-0 shadow-sm rounded-3">
                <Card.Body className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <div>
                    <h5 className="fw-bold text-primary mb-1">{cls.subject}</h5>
                    <div className="text-secondary small">
                      Section: <strong>{cls.section?.className} - {cls.section?.sectionName}</strong> | 
                      Time: <strong>{cls.startTime} - {cls.endTime}</strong> | 
                      Duration: <strong>{cls.hours} {cls.hours === 1 ? "Hour" : "Hours"}</strong>
                    </div>
                    <div className="text-muted small mt-1">
                      Faculty: <em>{renderFacultyNames(cls)}</em>
                    </div>
                  </div>
                  <Button onClick={() => selectClass(cls)} variant="primary" className="rounded-3 px-4">
                    Take Attendance
                  </Button>
                </Card.Body>
              </Card>
            ))
          )}
        </div>
      )}

      {/* STUDENT LIST FOR ATTENDANCE */}
      {selectedClass && (
        <Card className="border-0 shadow-sm rounded-4">
          <Card.Header className="bg-dark text-white py-3 px-4 d-flex justify-content-between align-items-center">
            <div>
              <h5 className="mb-0 fw-bold">{selectedClass.subject}</h5>
              <small className="opacity-75">
                Section: {selectedClass.section?.className} - {selectedClass.section?.sectionName}
              </small>
            </div>
            <Button variant="outline-light" size="sm" onClick={() => setSelectedClass(null)} className="rounded-3">
              ← Change Class
            </Button>
          </Card.Header>
          <Card.Body className="p-4">
            {students.length === 0 ? (
              <p className="text-muted text-center py-4">No students enrolled in this section.</p>
            ) : (
              <>
                <Table responsive bordered hover className="align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Roll Number</th>
                      <th>Student Name</th>
                      {Array.from({ length: selectedClass.hours }).map((_, idx) => (
                        <th key={idx}>Hour {idx + 1}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s._id}>
                        <td>{s.rollNo}</td>
                        <td className="fw-semibold">{s.user?.name}</td>
                        {Array.from({ length: selectedClass.hours }).map((_, idx) => {
                          const hour = idx + 1;
                          const value = attendance[`${s._id}-${hour}`] || "Present";
                          return (
                            <td key={idx}>
                              <Form.Select
                                value={value}
                                onChange={(e) => mark(s._id, hour, e.target.value)}
                                className="rounded-3 py-1"
                                style={{ width: "120px" }}
                              >
                                <option value="Present">Present</option>
                                <option value="Absent">Absent</option>
                              </Form.Select>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </Table>

                <div className="text-end mt-4">
                  <Button variant="success" onClick={save} className="rounded-3 px-5 py-2 fw-semibold">
                    Submit Attendance
                  </Button>
                </div>
              </>
            )}
          </Card.Body>
        </Card>
      )}
    </Container>
  );
};

export default AttendanceEntry;