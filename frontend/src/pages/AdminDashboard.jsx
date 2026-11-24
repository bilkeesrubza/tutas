import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

function AdminDashboard({
  scheduledClasses = [],
  setScheduledClasses,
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
  const [editStudent, setEditStudent] = useState(null);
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
  const [editTeacher, setEditTeacher] = useState(null);
  // Logout
  const handleLogout = () => {
    navigate('/login');
  };

  // Add Student
const addStudent = async (e) => {
  e.preventDefault();

  try {
    if (editStudent !== null) {
      const response = await api.patch(
        `students/${editStudent}/`,
        {
          name: studentName,
          email: studentEmail,
          student_class: studentClass,
          age: Number(studentAge),
          whatsapp_number: studentWhatsApp,
          alternative_mobile: studentAlternativeMobile,
          address: studentAddress,
        }
      );

      setStudents((prev) =>
        prev.map((student) =>
          student.id === editStudent
            ? {
                ...student,
                ...response.data,
                studentClass: response.data.student_class,
                whatsapp: response.data.whatsapp_number,
                alternativeMobile: response.data.alternative_mobile,
              }
            : student
        )
      );

      setEditStudent(null);

      alert('Student updated successfully!');

    } else {
      const response = await api.post('students/', {
        name: studentName,
        email: studentEmail,
        password: studentPassword,
        student_class: studentClass,
        age: Number(studentAge),
        whatsapp_number: studentWhatsApp,
        alternative_mobile: studentAlternativeMobile,
        address: studentAddress,
      });

      setStudents((prev) => [...prev, {
        ...response.data,
        studentClass: response.data.student_class,
        whatsapp: response.data.whatsapp_number,
        alternativeMobile: response.data.alternative_mobile,
        enrollments: [],
      }]);

      alert('Student added successfully!');
    }

    setStudentName('');
    setStudentClass('');
    setStudentAge('');
    setStudentWhatsApp('');
    setStudentAlternativeMobile('');
    setStudentAddress('');
    setStudentEmail('');
    setStudentPassword('');

    setShowStudentForm(false);

  } catch (error) {
    console.log('Student error:', error.response?.data);
    alert('Unable to save student. Please check the details.');
  }
};

// Edit Student
const handleEditStudent = (student) => {
  setEditStudent(student.id);
  setStudentName(student.name || '');
  setStudentClass(student.student_class || '');
  setStudentAge(student.age || '');
  setStudentWhatsApp(student.whatsapp_number || '');
  setStudentAlternativeMobile(student.alternative_mobile || '');
  setStudentAddress(student.address || '');
  setStudentEmail(student.email || '');
  setStudentPassword('');
  setShowStudentForm(true);
};

// Delete Student
const handleDeleteStudent = async (id) => {
  try {
    await api.delete(`students/${id}/`);

    setStudents((prev) =>
      prev.filter((student) => student.id !== id)
    );

    alert('Student deleted successfully!');
  } catch (error) {
    console.log('Student deletion error:', error.response?.data);
    alert('Unable to delete student.');
  }
};


  // Add or Edit Subject
 const addSubject = async (e) => {
  e.preventDefault();

  if (!subjectName.trim()) return;

  try {
    if (editSubject !== null) {

      // Update existing subject in Django
      const response = await api.patch(
        `subjects/${editSubject}/`,
        { name: subjectName.trim() }
      );

      setSubjects((prev) =>
        prev.map((subject) =>
          subject.id === editSubject
            ? response.data
            : subject
        )
      );

      setEditSubject(null);

    } else {

      // Create new subject in Django
      const response = await api.post('subjects/', {
        name: subjectName.trim(),
      });

      setSubjects((prev) => [...prev, response.data]);
    }

    setSubjectName('');

  } catch (error) {
    console.log('Subject error:', error.response?.data);
    alert('Unable to save subject. Please try again.');
  }
};

  // Add Teacher
 const addTeacher = async (e) => {
  e.preventDefault();

  try {
    await api.post('teachers/', {
      name: teacherName,
      email: teacherEmail,
      password: teacherPassword,
      subjects: teacherSubjects,
    });

    const response = await api.get('teachers/');
    setTeachers(response.data);

    setTeacherName('');
    setTeacherEmail('');
    setTeacherPassword('');
    setTeacherSubjects([]);

    alert('Teacher added successfully!');

  } catch (error) {
    console.log('Teacher creation error:', error.response?.data);
    alert('Unable to add teacher. Please check the details.');
  }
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
  // Update Teacher
  const updateTeacher = async (e) => {
  e.preventDefault();

  try {
    await api.patch(`teachers/${editTeacher}/`, {
      name: teacherName,
      email: teacherEmail,
      subjects: teacherSubjects,
    });

    const response = await api.get('teachers/');
    setTeachers(response.data);

    setTeacherName('');
    setTeacherEmail('');
    setTeacherSubjects([]);
    setEditTeacher(null);

    alert('Teacher updated successfully!');
  } catch (error) {
    console.log('Teacher update error:', error.response?.data);
    alert('Unable to update teacher.');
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

                    {editStudent === null && (
                        <input
                          type="password"
                          placeholder="Student Password"
                          value={studentPassword}
                          onChange={(e) => setStudentPassword(e.target.value)}
                          required
                        />
                    )}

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
                      student.student_class || student.class || ''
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
                          {student.student_class || '_'}
                        </p>
                        <p>
                            <strong>Tuition Subjects:</strong>{' '}
                            {[...new Set(
                              enrollments
                                .map((item) =>
                                  typeof item.subject === 'object' && item.subject !== null
                                    ? item.subject.name
                                    : subjects.find(
                                        (subject) =>
                                          String(subject.id) === String(item.subject)
                                      )?.name
                                )
                                .filter(Boolean)
                            )].join(', ') || 'None yet'}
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
                        <div style={{ display: 'flex', gap: '10px' }}>

                        {/* Edit icon */}
                        <button
                          type="button"
                          title="Edit Student"
                          onClick={() => handleEditStudent(student)}>
                          
                        
                          ✏️
                        </button>

                        {/* Delete icon */}
                        <button
                          type="button"
                          title="Delete Student"
                          style={{ color: 'white', backgroundColor: '#dc3545' }}
                          onClick={() => handleDeleteStudent(student.id)}
                        >
                          🗑️
                        </button>

                         </div>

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

              <form onSubmit={editTeacher !== null ? updateTeacher : addTeacher}>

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

                {/* Show password only when adding a new teacher */}
                {editTeacher === null && (
                  <>
                    <label>Password</label>

                    <input
                      type="password"
                      placeholder="Teacher password"
                      value={teacherPassword}
                      onChange={(e) => setTeacherPassword(e.target.value)}
                      required
                    />
                  </>
                )}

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

                <button type="submit">
                  {editTeacher !== null ? 'Update Teacher' : 'Add Teacher'}
                </button>

                {editTeacher !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditTeacher(null);
                      setTeacherName('');
                      setTeacherEmail('');
                      setTeacherSubjects([]);
                      setTeacherPassword('');
                    }}
                  >
                    Cancel
                  </button>
                )}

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

                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditTeacher(teacher.id);
                          setTeacherName(teacher.name);
                          setTeacherEmail(teacher.email);
                          setTeacherSubjects(teacher.subjects || []);
                          setTeacherPassword('');
                        }}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        style={{

                          backgroundColor: '#dc3545',
                          color: 'white',
                          border: 'none',
                          padding: '8px 14px',
                          borderRadius: '5px',
                          cursor: 'pointer'

                          }}
                        onClick={async () => {
                          try {
                            await api.delete(`teachers/${teacher.id}/`);

                            setTeachers((prev) =>
                              prev.filter((t) => t.id !== teacher.id)
                            );

                            alert('Teacher deleted successfully!');
                          } catch (error) {
                            console.log('Teacher deletion error:', error.response?.data);
                            alert('Unable to delete teacher.');
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>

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
                          onClick={async () => {
                        try {
                          await api.delete(`subjects/${subject.id}/`);

                          setSubjects((prev) =>
                            prev.filter((s) => s.id !== subject.id)
                          );

                          if (editSubject === subject.id) {
                            setEditSubject(null);
                            setSubjectName('');
                          }

                          alert('Subject deleted successfully!');

                        } catch (error) {
                          console.log('Subject deletion error:', error.response?.data);
                          alert('Unable to delete subject.');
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
                        typeof enrollment.subject === 'object' &&
                        enrollment.subject !== null
                          ? enrollment.subject.name
                          : subjects.find(
                              (item) =>
                                String(item.id) === String(enrollment.subject)
                            )?.name || 'Subject';

                      const enrollmentClasses = scheduledClasses
                          .filter((item) => {
                            const classEnrollmentId =
                              typeof item.enrollment === 'object'
                                ? item.enrollment.id
                                : item.enrollment;

                            return String(classEnrollmentId) === String(enrollment.id);
                          })
                          .sort((a, b) =>
                            new Date(a.scheduled_date) - new Date(b.scheduled_date)
                          );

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
                              {enrollmentClasses.length > 0
                                ? [...new Set(
                                    enrollmentClasses.map((item) =>
                                      new Date(item.scheduled_date + 'T00:00:00').toLocaleDateString(
                                        'en-US',
                                        { weekday: 'long' }
                                      )
                                    )
                                  )].join(', ')
                                : '—'}
                            </p>

                            <p>
                              <strong>Start Date:</strong>{' '}
                              {enrollmentClasses[0]?.scheduled_date || '—'}
                            </p>

                            <p>
                              <strong>End Date:</strong>{' '}
                              {enrollmentClasses.length > 0
                                ? enrollmentClasses[enrollmentClasses.length - 1].scheduled_date
                                : '—'}
                            </p>

                            <p>
                            <strong>Time:</strong>{' '}
                            {enrollmentClasses.length > 0
                              ? `${new Date(`1970-01-01T${enrollmentClasses[0].start_time}`).toLocaleTimeString('en-IN', {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                  hour12: true
                                })} – ${new Date(`1970-01-01T${enrollmentClasses[0].end_time}`).toLocaleTimeString('en-IN', {
                                  hour: 'numeric',
                                  minute: '2-digit',
                                  hour12: true
                                })}`
                              : '—'}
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