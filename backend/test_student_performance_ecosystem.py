import requests

BASE_URL = "http://localhost:5000/api"

def run_performance_ecosystem_tests():
    print("--- STARTING STUDENT PERFORMANCE ECOSYSTEM E2E TESTS ---")

    # Step 1: Login as Faculty
    session_fac = requests.Session()
    login_fac_res = session_fac.post(f"{BASE_URL}/auth/login", json={
        "username": "faculty1",
        "password": "password123"
    })
    token_fac = login_fac_res.json()["token"]
    session_fac.headers.update({"Authorization": f"Bearer {token_fac}"})
    print("SUCCESS: Logged in as Faculty.")

    # Get Assigned Section and Students list
    sections = session_fac.get(f"{BASE_URL}/faculty/sections").json()
    section_id = sections[0]["_id"]
    subject = "Data Structures"
    
    # Get students inside section directly from populated section data
    student_users = sections[0]["students"]
    print(f"SUCCESS: Loaded section roster. Count: {len(student_users)}")

    # Step 2: Faculty enters Bulk Marks (draft state first, then publish)
    marks_data = []
    for st in student_users:
        u_id = st["user"]["_id"]
        # Give first student 18/20, others 14/20
        score = 18 if "student1" in st["user"]["username"] else 14
        marks_data.append({
            "studentId": u_id,
            "marksObtained": score,
            "remarks": "Decent attempt"
        })

    bulk_res = session_fac.post(f"{BASE_URL}/performance/faculty/bulk-marks", json={
        "sectionId": section_id,
        "subject": subject,
        "examType": "Quiz",
        "totalMarks": 20,
        "marksData": marks_data,
        "status": "Published"
      })
    print(f"Faculty Bulk Marks Status: {bulk_res.status_code}")
    assert bulk_res.status_code == 200, "Bulk marks entry failed"
    print("SUCCESS: Bulk marks entry published by Faculty.")

    # Step 3: Login as Student 1
    session_st1 = requests.Session()
    login_st1_res = session_st1.post(f"{BASE_URL}/auth/login", json={
        "username": "student1",
        "password": "password123"
    })
    token_st1 = login_st1_res.json()["token"]
    session_st1.headers.update({"Authorization": f"Bearer {token_st1}"})
    print("SUCCESS: Logged in as Student 1.")

    # Step 4: Student 1 gets Results automatically
    res_st1 = session_st1.get(f"{BASE_URL}/performance/student/results").json()
    my_quiz = next((r for r in res_st1 if r["examType"] == "Quiz" and r["subject"] == subject), None)
    assert my_quiz is not None, "Quiz results not populated for Student 1"
    assert my_quiz["marksObtained"] == 18, "Marks mismatch"
    assert my_quiz["totalMarks"] == 20, "Total marks mismatch"
    print("SUCCESS: Student 1 verified automatic results population.")

    # Step 5: Student 1 fetches Success Hub Insights
    insights_res = session_st1.get(f"{BASE_URL}/performance/success-hub/insights").json()
    print(f"Overall Class Average: {insights_res['overallAverage']}%")
    print(f"Consistency Score: {insights_res['consistencyScore']}")
    print(f"Academic Risk Level: {insights_res['academicRisk']}")
    print(f"Burnout Risk Level: {insights_res['burnoutRisk']}")
    print(f"Learning Difficulty Level: {insights_res['learningDifficulty']}")
    assert "consistencyScore" in insights_res, "Insights parsing failed"
    print("SUCCESS: Success Hub analyzed performance insights cleanly.")

    # Step 6: Login as Mentor
    session_mentor = requests.Session()
    login_mentor_res = session_mentor.post(f"{BASE_URL}/auth/login", json={
        "username": "mentor1",
        "password": "password123"
    })
    token_mentor = login_mentor_res.json()["token"]
    session_mentor.headers.update({"Authorization": f"Bearer {token_mentor}"})
    print("SUCCESS: Logged in as Mentor.")

    # Step 7: Mentor fetches Class Progress Analytics
    analytics_res = session_mentor.get(f"{BASE_URL}/performance/mentor/section-analytics?sectionId={section_id}").json()
    print(f"Section Average Attendance: {analytics_res['averageAttendance']}%")
    print(f"Section Average Marks: {analytics_res['averageMarks']}%")
    print(f"Top Students count: {len(analytics_res['topPerforming'])}")
    assert analytics_res["averageMarks"] > 0, "Average class score calculations failed"
    print("SUCCESS: Mentor loaded section progress aggregates.")

    # Step 8: Mentor fetches Student 1 Detailed modal
    std_profile_id = next((st["_id"] for st in analytics_res["studentsList"] if "student1" in st["name"].lower() or "demo" in st["name"].lower()), None)
    assert std_profile_id is not None, "Student profile ID not found"

    detail_res = session_mentor.get(f"{BASE_URL}/performance/mentor/student-progress/{std_profile_id}").json()
    assert len(detail_res["subjectAnalysis"]) > 0, "No course analysis records returned"
    print("SUCCESS: Mentor verified detailed student progress view.")

    # Step 9: Faculty uploads Support Resource
    up_res = session_fac.post(f"{BASE_URL}/performance/resources", data={
        "title": "DSA 5-Week Placement Study Plan",
        "description": "Weekly guidelines and mock coding challenges.",
        "type": "Study Plan",
        "sectionId": section_id,
        "subject": subject,
        "link": "https://leetcode.com"
    })
    print(f"Faculty Upload Support Resource Status: {up_res.status_code}")
    assert up_res.status_code == 201, "Support resource creation failed"
    resource_id = up_res.json()["_id"]
    print("SUCCESS: Support resource created.")

    # Step 10: Student retrieves Support Resource
    res_list = session_st1.get(f"{BASE_URL}/performance/resources/student").json()
    my_res = next((r for r in res_list if r["_id"] == resource_id), None)
    assert my_res is not None, "Support resource not populated for Student"
    assert my_res["title"] == "DSA 5-Week Placement Study Plan", "Title mismatch"
    print("SUCCESS: Student verified Support Board entries.")

    # Step 11: Student creates help query request
    help_req_res = session_st1.post(f"{BASE_URL}/performance/help-requests", json={
        "subject": subject,
        "message": "I am struggling with Heap Trees complexity analysis. Need extra guidance."
    })
    print(f"Student Help Request Creation Status: {help_req_res.status_code}")
    assert help_req_res.status_code == 201, "Help request submission failed"
    request_id = help_req_res.json()["_id"]

    # Step 12: Faculty replies to Help Request
    fac_help_list = session_fac.get(f"{BASE_URL}/performance/help-requests/faculty").json()
    my_help = next((h for h in fac_help_list if h["_id"] == request_id), None)
    assert my_help is not None, "Help query not visible on Faculty desk"

    reply_res = session_fac.post(f"{BASE_URL}/performance/help-requests/{request_id}/reply", json={
        "message": "Sure, let's discuss this tomorrow at 3 PM after classes."
    })
    print(f"Faculty Reply Status: {reply_res.status_code}")
    assert reply_res.status_code == 200, "Faculty reply failed"

    # Step 13: Student verifies replies
    st_help_list = session_st1.get(f"{BASE_URL}/performance/help-requests/student").json()
    st_help_item = next((h for h in st_help_list if h["_id"] == request_id), None)
    assert len(st_help_item["responses"]) == 1, "Response not appended in thread"
    assert st_help_item["responses"][0]["message"] == "Sure, let's discuss this tomorrow at 3 PM after classes.", "Response content mismatch"
    print("SUCCESS: Student verified academic support query responses thread.")

    print("--- ALL STUDENT PERFORMANCE ECOSYSTEM TESTS PASSED SUCCESSFULLY ---")

if __name__ == "__main__":
    run_performance_ecosystem_tests()
