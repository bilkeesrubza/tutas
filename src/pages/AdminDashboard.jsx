import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function AdminDashboard({
  scheduledClasses = [],
  teachers = [],
  setTeachers,
  students = [],
  setStudents,
  subjects = [],
  setSubjects
}) {
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const navigate = useNavigate();

  // Student states
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [studentAge, setStudentAge] = useState('');
  const [studentWhatsApp, setStudentWhatsApp] = useState('');
  const [studentAlternativeMobile, setStudentAlternativeMobile] = useState('');
  const [studentAddress, setStudentAddress] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentSearch, setStudentSearch] = useState('');

  // Subject states
  const [subjectName, setSubjectName] = useState('');
  const [editSubject, setEditSubject] = useState(null);

  // Teacher states
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [teacherSubjects, setTeacherSubjects] = useState([]);

  // Logout
  const handleLogout = () => {
    navigate('/login');
  };

  // Add Student
  const addStudent = (e) => {
    e.preventDefault();

    const newStudent = {
      id: Date.now(),
      name: studentName,
      studentClass,
      age: studentAge,
      whatsapp: studentWhatsApp,
      alternativeMobile: studentAlternativeMobile,
      address: studentAddress,
      email: studentEmail,
      password: studentPassword,
      enrollments: [],
    };

    setStudents((prev) => [...prev, newStudent]);

    setStudentName('');
    setStudentClass('');
    setStudentAge('');
    setStudentWhatsApp('');
    setStudentAlternativeMobile('');
    setStudentAddress('');
    setStudentEmail('');
    setStudentPassword('');

    setShowStudentForm(false);
  };

  // Add or Edit Subject
  const addSubject = (e) => {
    e.preventDefault();

    if (!subjectName.trim()) return;

    if (editSubject !== null) {
      setSubjects((prev) =>
        prev.map((subject) =>
          subject.id === editSubject
            ? { ...subject, name: subjectName.trim() }
            : subject
        )
      );

      setEditSubject(null);
    } else {
      const newSubject = {
        id: Date.now(),
        name: subjectName.trim(),
      };

      setSubjects((prev) => [...prev, newSubject]);
    }

    setSubjectName('');
  };

  // Add Teacher
  const addTeacher = (e) => {
    e.preventDefault();

    const newTeacher = {
      id: Date.now(),
      name: teacherName,
      email: teacherEmail,
      password: teacherPassword,
      subjects: [...teacherSubjects],
    };

    setTeachers((prev) => [...prev, newTeacher]);

    setTeacherName('');
    setTeacherEmail('');
    setTeacherPassword('');
    setTeacherSubjects([]);
  };

  // Toggle Teacher Subjects
  const toggleSubject = (name, selected, setCurrentSubjects) => {
    if (selected) {
      setCurrentSubjects((prev) =>
        prev.includes(name) ? prev : [...prev, name]
      );
    } else {
      setCurrentSubjects((prev) =>
        prev.filter((item) => item !== name)
      );
    }
  };

  return (
    <div className="admin-layout">

      {/* Sidebar */}
      <aside className="admin-sidebar">
        <h2 className="sidebar-logo">Tutas LMS</h2>

        <button onClick={() => setActiveMenu('Dashboard')}>
          Dashboard
        </button>

        <button onClick={() => setActiveMenu('Students')}>
          Students
        </button>

        <button onClick={() => setActiveMenu('Teachers')}>
          Teachers
        </button>

        <button onClick={() => setActiveMenu('Subjects')}>
          Subjects
        </button>

        <button onClick={() => setActiveMenu('Sessions')}>
          Sessions
        </button>

        <button onClick={handleLogout}>
          Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="admin-content">

        {/* Dashboard */}
        {activeMenu === 'Dashboard' && (
          <section className="admin-section admin-home">

            <div className="admin-welcome">
              <div>
                <p className="admin-eyebrow">
                  TUTAS LEARNING MANAGEMENT SYSTEM
                </p>

                <h2>Welcome back, Admin! 👋</h2>

                <p>
                  Manage your students, teachers, courses, and classes
                  in one place.
                </p>
              </div>

              <div className="admin-welcome-icon">✦</div>
            </div>

            <div className="admin-stats">

              <div className="admin-stat-card">
                <span className="admin-stat-icon">🎓</span>
                <p className="admin-stat-label">Total Students</p>
                <h3>{students.length}</h3>
              </div>

              <div className="admin-stat-card">
                <span className="admin-stat-icon">👨‍🏫</span>
                <p className="admin-stat-label">Total Teachers</p>
                <h3>{teachers.length}</h3>
              </div>

              <div className="admin-stat-card">
                <span className="admin-stat-icon">📚</span>
                <p className="admin-stat-label">Total Subjects</p>
                <h3>{subjects.length}</h3>
              </div>

              <div className="admin-stat-card">
                <span className="admin-stat-icon">📅</span>
                <p className="admin-stat-label">Scheduled Classes</p>
                <h3>{scheduledClasses.length}</h3>
              </div>

            </div>

            {/* Quick Actions */}
            <div className="admin-quick-actions">
              <h3>Quick Actions</h3>
              <p>Choose what you'd like to manage today.</p>

              <div className="admin-action-grid">

                <button onClick={() => setActiveMenu('Students')}>
                  <span>🎓</span>
                  <strong>Manage Students</strong>
                  <small>Add and manage student records</small>
                </button>

                <button onClick={() => setActiveMenu('Teachers')}>
                  <span>👨‍🏫</span>
                  <strong>Manage Teachers</strong>
                  <small>Manage teachers and subjects</small>
                </button>

                <button onClick={() => setActiveMenu('Subjects')}>
                  <span>📚</span>
                  <strong>Manage Subjects</strong>
                  <small>Organize your subjects</small>
                </button>

                <button onClick={() => setActiveMenu('Sessions')}>
                  <span>📅</span>
                  <strong>View Sessions</strong>
                  <small>View student tuition sessions</small>
                </button>

              </div>
            </div>

          </section>
        )}

        {/* Students */}
        {activeMenu === 'Students' && (
          <section className="admin-section">

            <div className="students-page-header">
              <div>
                <h2>Students</h2>
                <p>Manage student profiles and tuition details</p>
              </div>

              <button
                className="add-student-btn"
                onClick={() => setShowStudentForm(true)}
              >
                + Add Student
              </button>
            </div>

            <div className="student-directory">
              <div className="directory-heading">
                <h3>Student Directory</h3>
                <p>Search and manage your registered students</p>
              </div>

              <div className="student-search-box">
                <input
                  type="text"
                  placeholder="Search by name or class..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Add Student Form */}
            {showStudentForm && (
              <div className="student-form-overlay">
                <div className="student-form-card">

                  <h2>Add New Student</h2>

                  <form onSubmit={addStudent}>
                    <h3>Student Details</h3>

                    <input
                      type="text"
                      placeholder="Full Name"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      required
                    />

                    <input
                      type="text"
                      placeholder="Class / Grade"
                      value={studentClass}
                      onChange={(e) => setStudentClass(e.target.value)}
                      required
                    />

                    <input
                      type="number"
                      placeholder="Age"
                      min="1"
                      value={studentAge}
                      onChange={(e) => setStudentAge(e.target.value)}
                      required
                    />

                    <input
                      type="tel"
                      placeholder="WhatsApp Number"
                      value={studentWhatsApp}
                      onChange={(e) => setStudentWhatsApp(e.target.value)}
                      required
                    />

                    <input
                      type="tel"
                      placeholder="Alternative Mobile Number"
                      value={studentAlternativeMobile}
                      onChange={(e) =>
                        setStudentAlternativeMobile(e.target.value)
                      }
                    />

                    <textarea
                      placeholder="Full Address"
                      value={studentAddress}
                      onChange={(e) => setStudentAddress(e.target.value)}
                      required
                    />

                    <input
                      type="email"
                      placeholder="Student Email ID"
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      required
                    />

                    <input
                      type="password"
                      placeholder="Create Student Password"
                      value={studentPassword}
                      onChange={(e) => setStudentPassword(e.target.value)}
                      minLength={8}
                      required
                    />

                    <div className="student-form-actions">

                      <button
                        type="button"
                        onClick={() => setShowStudentForm(false)}
                      >
                        Cancel
                      </button>

                      <button type="submit">
                        Add Student
                      </button>

                    </div>
                  </form>

                </div>
              </div>
            )}

            {/* Registered Students */}
            <section className="registered-students-section">

              <h3 className="student-list-title">
                Registered Students
              </h3>

              <div className="student-cards-grid">

                {students
                  .filter((student) =>
                    `${student.name || ''} ${
                      student.studentClass || student.class || ''
                    }`
                      .toLowerCase()
                      .includes(studentSearch.toLowerCase())
                  )
                  .map((student) => {

                    const enrollments = student.enrollments || [];

                    return (
                      <div
                        className="student-summary-card"
                        key={student.id}
                      >

                        <h4>
                          <button
                            type="button"
                            className="student-name-link"
                            onClick={() =>
                              navigate(`/student-profile/${student.id}`)
                            }
                          >
                            {student.name}
                          </button>
                        </h4>

                        <p>
                          <strong>Class:</strong>{' '}
                          {student.studentClass || student.class || '—'}
                        </p>

                        <p>
                          <strong>Tuition Subjects:</strong>{' '}
                          {enrollments
                            .map((item) =>
                              typeof item.subject === 'object'
                                ? item.subject?.name
                                : item.subject
                            )
                            .filter(Boolean)
                            .join(', ') || 'None yet'}
                        </p>

                        <p>
                          <strong>Total Tuition Enrollments:</strong>{' '}
                          {enrollments.length}
                        </p>

                        <p>
                          <strong>Total Sessions:</strong>{' '}
                          {enrollments.reduce(
                            (total, item) =>
                              total + Number(item.sessionCount || 0),
                            0
                          )}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/student-profile/${student.id}`)
                          }
                        >
                          View Full Profile
                        </button>

                      </div>
                    );
                  })}

                {students.length === 0 && (
                  <p>No students added yet.</p>
                )}

              </div>
            </section>

          </section>
        )}

        {/* Teachers */}
        {activeMenu === 'Teachers' && (
          <section className="admin-section">

            <h2>Manage Teachers</h2>

            <form onSubmit={addTeacher}>

              <input
                type="text"
                placeholder="Teacher Name"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                required
              />

              <input
                type="email"
                placeholder="Teacher Email"
                value={teacherEmail}
                onChange={(e) => setTeacherEmail(e.target.value)}
                required
              />

              <label>Password</label>

              <input
                type="password"
                placeholder="Teacher password"
                value={teacherPassword}
                onChange={(e) => setTeacherPassword(e.target.value)}
                required
              />

              <h3>Select Subjects</h3>

              {subjects.length === 0 ? (
                <p>Add subjects first in Manage Subjects.</p>
              ) : (
                subjects.map((subject) => (
                  <label key={subject.id}>

                    <input
                      type="checkbox"
                      checked={teacherSubjects.includes(subject.name)}
                      onChange={(e) =>
                        toggleSubject(
                          subject.name,
                          e.target.checked,
                          setTeacherSubjects
                        )
                      }
                    />

                    {subject.name}

                  </label>
                ))
              )}

              <button type="submit">Add Teacher</button>

            </form>

            <h3>Teacher List</h3>

            {teachers.length === 0 ? (
              <p>No teachers added yet.</p>
            ) : (
              teachers.map((teacher) => (
                <div className="admin-list-card" key={teacher.id}>

                  <div>
                    <p><strong>{teacher.name}</strong></p>
                    <p>Email: {teacher.email}</p>

                    <p>
                      Subjects:{' '}
                      {teacher.subjects?.length
                        ? teacher.subjects.join(', ')
                        : 'No subjects assigned'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setTeachers((prev) =>
                        prev.filter((t) => t.id !== teacher.id)
                      )
                    }
                  >
                    Delete
                  </button>

                </div>
              ))
            )}

          </section>
        )}

        {/* Subjects */}
        {activeMenu === 'Subjects' && (
          <section className="admin-section">

            <h2>Manage Subjects</h2>

            <form
              className="subject-form"
              onSubmit={addSubject}
            >

              <label htmlFor="subjectName">
                Subject Name
              </label>

              <input
                id="subjectName"
                type="text"
                placeholder="Enter subject name"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                required
              />

              <button type="submit">
                {editSubject !== null ? 'Update Subject' : 'Add Subject'}
              </button>

              {editSubject !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setEditSubject(null);
                    setSubjectName('');
                  }}
                >
                  Cancel Edit
                </button>
              )}

            </form>

            <div className="subject-list-card">

              <h3>Subject List ({subjects.length})</h3>

              {subjects.length === 0 ? (
                <p className="subject-empty">
                  No subjects added yet.
                </p>
              ) : (
                <div className="subject-list">

                  {subjects.map((subject) => (
                    <div className="subject-item" key={subject.id}>

                      <span>{subject.name}</span>

                      <div className="subject-actions">

                        <button
                          type="button"
                          className="subject-edit-btn"
                          onClick={() => {
                            setSubjectName(subject.name);
                            setEditSubject(subject.id);
                          }}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="subject-delete-btn"
                          onClick={() => {
                            setSubjects((prev) =>
                              prev.filter((s) => s.id !== subject.id)
                            );

                            if (editSubject === subject.id) {
                              setEditSubject(null);
                              setSubjectName('');
                            }
                          }}
                        >
                          Delete
                        </button>

                      </div>
                    </div>
                  ))}

                </div>
              )}

            </div>
          </section>
        )}

        {/* All Sessions */}
        {activeMenu === 'Sessions' && (
          <section className="admin-section sessions-page">

            <div className="sessions-page-header">
              <h2>All Sessions</h2>
              <p>Student-wise subject and tuition details</p>
            </div>

            {students.length === 0 ? (
              <p>No students registered yet.</p>
            ) : (
              <div className="all-student-sessions">

                {students.map((student) => {
                  const enrollments = student.enrollments || [];

                  return enrollments.length === 0 ? null : (
                    enrollments.map((enrollment) => {

                      const total = Number(enrollment.sessionCount) || 0;

                      const attended =
                        Number(enrollment.attendedSessions) || 0;

                      const teacher = teachers.find(
                        (item) =>
                          String(item.id) === String(enrollment.teacher)
                      );

                      const enrollmentSubject =
                        typeof enrollment.subject === 'object'
                          ? enrollment.subject?.name
                          : enrollment.subject;

                      return (
                        <div
                          className="single-session-card"
                          key={`${student.id}-${enrollment.id}`}
                        >

                          <div className="single-session-header">

                            <span className="session-student-icon">
                              {student.name?.charAt(0).toUpperCase()}
                            </span>

                            <div>
                              <h3>{student.name}</h3>
                              <p>{enrollmentSubject || 'Subject'}</p>
                            </div>

                          </div>

                          <div className="single-session-details">

                            <p>
                              <strong>Teacher:</strong>{' '}
                              {teacher?.name ||
                                enrollment.teacherName ||
                                '—'}
                            </p>

                            <div className="session-counts">

                              <div>
                                <span>Total</span>
                                <strong>{total}</strong>
                              </div>

                              <div>
                                <span>Attended</span>
                                <strong>{attended}</strong>
                              </div>

                              <div>
                                <span>Remaining</span>
                                <strong>
                                  {Math.max(0, total - attended)}
                                </strong>
                              </div>

                            </div>

                            <p>
                              <strong>Tuition Days:</strong>{' '}
                              {enrollment.sessions?.selectedDays?.join(', ') || '—'}
                            </p>

                            <p>
                              <strong>Start Date:</strong>{' '}
                              {enrollment.sessions?.startDate || '—'}
                            </p>

                            <p>
                              <strong>End Date:</strong>{' '}
                              {enrollment.sessions?.endDate || '—'}
                            </p>

                            <p>
                              <strong>Time:</strong>{' '}
                              {enrollment.sessions?.startTime || '—'} –{' '}
                              {enrollment.sessions?.endTime || '—'}
                            </p>

                          </div>

                        </div>
                      );
                    })
                  );
                })}

              </div>
            )}

          </section>
        )}

      </main>
    </div>
  );
}

export default AdminDashboard;