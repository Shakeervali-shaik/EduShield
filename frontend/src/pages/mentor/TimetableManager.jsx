import { useEffect, useState, useMemo } from "react";
import { Alert, Button, Card, Col, Form, Row, Table } from "react-bootstrap";
import api from "../../services/api";

const TimetableManager = () => {
  const [sections, setSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState("");
  const [sectionDetails, setSectionDetails] = useState(null);
  const [timetable, setTimetable] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    subject: "",
    day: "Monday",
    startTime: "",
    endTime: "",
    hours: 1,
    customFaculty: "",
  });

  const [selectedFacultyIds, setSelectedFacultyIds] = useState([]);

  const loadSections = async () => {
    try {
      const res = await api.get("/mentor/sections");
      setSections(res.data || []);
    } catch {
      setError("Failed to load sections");
    }
  };

  const loadSectionDetails = async (sectionId) => {
    if (!sectionId) return;
    try {
      const res = await api.get(`/mentor/sections/${sectionId}`);
      setSectionDetails(res.data);
      const timeRes = await api.get(`/mentor/timetable/${sectionId}`);
      setTimetable(timeRes.data || []);
    } catch {
      setError("Failed to load section details");
    }
  };

  useEffect(() => {
    loadSections();
  }, []);

  // Pre-load section if already selected in global context
  useEffect(() => {
    const cachedSection = localStorage.getItem("edushield_active_section");
    if (cachedSection) {
      setSelectedSection(cachedSection);
      loadSectionDetails(cachedSection);
    }
  }, []);

  const handleSectionChange = (e) => {
    const value = e.target.value;
    setSelectedSection(value);
    localStorage.setItem("edushield_active_section", value);
    loadSectionDetails(value);
  };

  const handleFacultyCheck = (id) => {
    setSelectedFacultyIds((prev) =>
      prev.includes(id) ? prev.filter((fId) => fId !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (selectedFacultyIds.length === 0 && !form.customFaculty.trim()) {
      setError("Please select at least one faculty or type a custom faculty name.");
      return;
    }

    try {
      await api.post("/mentor/timetable/manual", {
        section: selectedSection,
        subject: form.subject,
        faculty: selectedFacultyIds,
        customFaculty: form.customFaculty,
        day: form.day,
        startTime: form.startTime,
        endTime: form.endTime,
        hours: form.hours,
      });

      setMessage("Timetable slot created successfully");
      setForm({
        subject: "",
        day: "Monday",
        startTime: "",
        endTime: "",
        hours: 1,
        customFaculty: "",
      });
      setSelectedFacultyIds([]);

      loadSectionDetails(selectedSection);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create timetable");
    }
  };

  const deleteSlot = async (id) => {
    if (!window.confirm("Delete this timetable slot?")) return;

    try {
      await api.delete(`/mentor/timetable/${id}`);
      loadSectionDetails(selectedSection);
    } catch {
      setError("Failed to delete timetable slot");
    }
  };

  const facultyList = sectionDetails?.faculty || sectionDetails?.section?.faculty || [];

  // Compute unique subjects list for searchable datalist selection
  const uniqueSubjects = useMemo(() => {
    const set = new Set();
    timetable.forEach((t) => {
      if (t.subject) set.add(t.subject);
    });
    facultyList.forEach((f) => {
      if (f.subject) set.add(f.subject);
    });
    return Array.from(set).sort();
  }, [timetable, facultyList]);

  // Formats faculty list display (comma-separated populated faculty and custom text)
  const renderFacultyDisplay = (t) => {
    const list = [];
    if (t.faculty && t.faculty.length > 0) {
      t.faculty.forEach((f) => {
        const name = f.user?.name || f.name;
        if (name) list.push(name);
      });
    }
    if (t.customFaculty) {
      list.push(t.customFaculty);
    }
    return list.join(", ") || "N/A";
  };

  return (
    <div className="container-fluid">
      <h3 className="fw-bold mb-3">Timetable Manager</h3>

      {message && <Alert variant="success">{message}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}

      <Card className="shadow-sm border-0 mb-4">
        <Card.Body>
          <Form.Group className="mb-0">
            <Form.Label className="fw-semibold small">Active Management Section</Form.Label>
            <Form.Select value={selectedSection} onChange={handleSectionChange}>
              <option value="">Choose section</option>
              {sections.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.className || s.name} - {s.year || ""} - {s.sectionName || s.name}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
        </Card.Body>
      </Card>

      {selectedSection && (
        <Row>
          <Col lg={4} md={12}>
            <Card className="shadow-sm border-0 mb-4">
              <Card.Body>
                <h5 className="fw-bold mb-3">Create Timetable Slot</h5>

                <Form onSubmit={handleSubmit}>
                  {/* Searchable Subject Input (datalist) */}
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold text-muted">Subject</Form.Label>
                    <Form.Control
                      list="subjects-datalist"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      placeholder="Type or select subject (e.g. Computer Networks)"
                      required
                      className="rounded-3"
                    />
                    <datalist id="subjects-datalist">
                      {uniqueSubjects.map((sub) => (
                        <option key={sub} value={sub} />
                      ))}
                    </datalist>
                  </Form.Group>

                  {/* Multi-Faculty Selector Checkboxes */}
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold text-muted">Select Faculty (Check all that apply)</Form.Label>
                    <div className="border rounded p-3 bg-light-subtle" style={{ maxHeight: "150px", overflowY: "auto" }}>
                      {facultyList.length === 0 ? (
                        <span className="text-muted small">No assigned faculty.</span>
                      ) : (
                        facultyList.map((f) => {
                          const isChecked = selectedFacultyIds.includes(f._id);
                          return (
                            <Form.Check
                              key={f._id}
                              type="checkbox"
                              id={`fac-check-${f._id}`}
                              label={`${f.user?.name || f.name || "Faculty"} (${f.subject || "General"})`}
                              checked={isChecked}
                              onChange={() => handleFacultyCheck(f._id)}
                              className="mb-2 small"
                            />
                          );
                        })
                      )}
                    </div>
                  </Form.Group>

                  {/* Custom Typed Faculty String */}
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold text-muted">Or Type Custom Faculty Name</Form.Label>
                    <Form.Control
                      value={form.customFaculty}
                      onChange={(e) => setForm({ ...form, customFaculty: e.target.value })}
                      placeholder="e.g. Guest Instructor / Faculty Name"
                      className="rounded-3"
                    />
                  </Form.Group>

                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold text-muted">Day</Form.Label>
                    <Form.Select
                      value={form.day}
                      onChange={(e) => setForm({ ...form, day: e.target.value })}
                      className="rounded-3"
                    >
                      {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(
                        (d) => (
                          <option key={d}>{d}</option>
                        )
                      )}
                    </Form.Select>
                  </Form.Group>

                  <Row>
                    <Col>
                      <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold text-muted">Start Time</Form.Label>
                        <Form.Control
                          type="time"
                          value={form.startTime}
                          onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                          required
                          className="rounded-3"
                        />
                      </Form.Group>
                    </Col>
                    <Col>
                      <Form.Group className="mb-3">
                        <Form.Label className="small fw-semibold text-muted">End Time</Form.Label>
                        <Form.Control
                          type="time"
                          value={form.endTime}
                          onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                          required
                          className="rounded-3"
                        />
                      </Form.Group>
                    </Col>
                  </Row>

                  {/* Extended Durations Support (1-3 Hours) */}
                  <Form.Group className="mb-3">
                    <Form.Label className="small fw-semibold text-muted">Period Duration</Form.Label>
                    <Form.Select
                      value={form.hours}
                      onChange={(e) => setForm({ ...form, hours: Number(e.target.value) })}
                      className="rounded-3"
                    >
                      <option value={1}>1 Hour (Theory Class)</option>
                      <option value={2}>2 Hours (Workshop)</option>
                      <option value={3}>3 Hours (Lab Session)</option>
                    </Form.Select>
                  </Form.Group>

                  <Button type="submit" className="w-100 py-2 fw-semibold rounded-3 shadow-sm">
                    Save Timetable Slot
                  </Button>
                </Form>
              </Card.Body>
            </Card>
          </Col>

          <Col lg={8} md={12}>
            <Card className="shadow-sm border-0 mb-4">
              <Card.Body>
                <h5 className="fw-bold mb-3">Section Timetable</h5>

                {timetable.length === 0 ? (
                  <p className="text-muted">No timetable created yet.</p>
                ) : (
                  <Table responsive bordered hover className="align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Day</th>
                        <th>Subject</th>
                        <th>Faculty</th>
                        <th>Time Window</th>
                        <th>Duration</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {timetable.map((t) => (
                        <tr key={t._id}>
                          <td className="fw-semibold">{t.day}</td>
                          <td>{t.subject}</td>
                          <td>{renderFacultyDisplay(t)}</td>
                          <td className="small text-muted">
                            {t.startTime} - {t.endTime}
                          </td>
                          <td>
                            <Badge bg={t.hours === 3 ? "danger" : t.hours === 2 ? "warning text-dark" : "success"}>
                              {t.hours} {t.hours === 1 ? "Hour" : "Hours"}
                            </Badge>
                          </td>
                          <td className="text-end">
                            <Button
                              size="sm"
                              variant="outline-danger"
                              onClick={() => deleteSlot(t._id)}
                            >
                              Delete
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default TimetableManager;