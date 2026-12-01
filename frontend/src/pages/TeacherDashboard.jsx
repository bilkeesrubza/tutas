import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './TeacherDashboard.css';
import api from '../api';
import { useFeedback } from '../components/FeedbackProvider';

function TeacherDashboard({
  scheduledClasses = [],
  setScheduledClasses,
  teachers = [],
  subjects = [],
  students = [],
  currentUser,
  handleLogout,
  isLoadingData = false,
}) {
  const { notify } = useFeedback();
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const [isLoadingTeacher, setIsLoadingTeacher] = useState(false);

  const [classReports, setClassReports] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const navigate = useNavigate();

  // Report Form Modal States (Requirements 2, 3, 4, 5)
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedClassForReport, setSelectedClassForReport] = useState(null);
  const [reportTopic, setReportTopic] = useState('');
  const [reportPortionCovered, setReportPortionCovered] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportError, setReportError] = useState('');

  // Report Viewing Modal States (Requirement 7)
  const [showViewReportModal, setShowViewReportModal] = useState(false);
  const [selectedReportForView, setSelectedReportForView] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    const fetchTeacherData = async () => {
      setIsLoadingTeacher(true);
      try {
        const [classesRes, reportsRes] = await Promise.all([
          api.get('classes/'),
          api.get('reports/').catch(() => ({ data: [] })),
        ]);

        if (Array.isArray(classesRes.data)) {
          setScheduledClasses(classesRes.data);
        }
        if (Array.isArray(reportsRes.data)) {
          setClassReports(reportsRes.data);
        }
      } catch (error) {
        notify.error('Unable to load your classes. Please refresh.');
      } finally {
        setIsLoadingTeacher(false);
      }
    };

    fetchTeacherData();
  }, [setScheduledClasses, notify]);

  // Find the logged-in teacher
  const teacher = teachers.find(
    (item) => item.email?.toLowerCase() === currentUser?.email?.toLowerCase()
  ) || {};

  const teacherName = teacher.name || 'Teacher';
  const teacherEmail = teacher.email || 'No email available';
  const teacherSubjects = Array.isArray(teacher.subjects)
    ? teacher.subjects
    : [];

  const myClasses = scheduledClasses;

  // Enrollment helper
  const getEnrollment = (item) => {
    if (!item) return null;
    const enrollmentId =
      typeof item.enrollment === 'object' && item.enrollment !== null
        ? item.enrollment.id
        : item.enrollment;

    for (const student of students) {
      const enrollment = student.enrollments?.find(
        (enrollmentItem) => String(enrollmentItem.id) === String(enrollmentId)
      );
      if (enrollment) return enrollment;
    }
    return null;
  };

  // Student helper
  const getStudentForClass = (item) => {
    if (!item) return null;
    const enrollmentId =
      typeof item.enrollment === 'object' && item.enrollment !== null
        ? item.enrollment.id
        : item.enrollment;

    return students.find((student) =>
      student.enrollments?.some(
        (enrollment) => String(enrollment.id) === String(enrollmentId)
      )
    );
  };



  // Subject helper
  const getSubjectName = (item) => {
    if (!item) return 'Subject';
    const enrollment = getEnrollment(item);
    const subject = enrollment?.subject;

    if (typeof subject === 'object' && subject !== null) {
      return subject.name || 'Subject';
    }

    return (
      subjects.find((s) => String(s.id) === String(subject))?.name ||
      item.subject ||
      'Subject'
    );
  };

  // Helper to determine if the scheduled class time has ended (Requirement 2)
  const isClassTimeEnded = (item) => {
    if (!item || !item.scheduled_date || !item.end_time) return false;
    const end = new Date(`${item.scheduled_date}T${item.end_time}`);
    const now = new Date();
    return !Number.isNaN(end.getTime()) && now >= end;
  };

  // Helper to find report for a class
  const getReportForClass = (classItem) => {
    if (!classItem) return null;
    if (classItem.report) return classItem.report;
    return classReports.find((r) => String(r.scheduled_class) === String(classItem.id));
  };

  // Function to determine the status of a class based on date, time, and report submission
  const getClassStatus = (item) => {
    if (item.status === 'completed') {
      return 'Completed';
    }

    const start = new Date(`${item.scheduled_date}T${item.start_time}`);
    const end = new Date(`${item.scheduled_date}T${item.end_time}`);
    const now = new Date();

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return 'Scheduled';
    }

    if (now >= start && now < end) return 'Live';
    if (now >= end) return 'Awaiting Report';

    return 'Upcoming';
  };



  // Open the Submit Class Report Form Modal (Requirements 2, 3)
  const handleOpenReportModal = (classItem) => {
    // Check if report already exists for this session
    const existing = getReportForClass(classItem);
    if (existing) {
      handleOpenViewReport(classItem);
      return;
    }

    setSelectedClassForReport(classItem);
    setReportTopic('');
    setReportPortionCovered('');
    setReportError('');
    setShowReportModal(true);
  };

  // Submit Class Report (Requirements 4, 5, 6)
  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!selectedClassForReport) return;

    const topicTrimmed = reportTopic.trim();
    const portionTrimmed = reportPortionCovered.trim();

    // Validate both fields before submission (Requirement 4 & 5)
    if (!topicTrimmed) {
      setReportError('Please enter what topic was taught.');
      return;
    }
    if (!portionTrimmed) {
      setReportError('Please enter the portion covered (page numbers, chapters, lessons).');
      return;
    }

    setIsSubmittingReport(true);
    setReportError('');

    try {
      // Save report in Django backend (Requirement 5)
      const response = await api.post('reports/', {
        scheduled_class: selectedClassForReport.id,
        topic: topicTrimmed,
        portion_covered: portionTrimmed,
      });

      // Update local report state
      setClassReports((prev) => [response.data, ...prev]);

      // Update session status to Completed ONLY after report is successfully saved (Requirement 6)
      setScheduledClasses((prev) =>
        prev.map((item) =>
          String(item.id) === String(selectedClassForReport.id)
            ? { ...item, status: 'completed', report: response.data }
            : item
        )
      );

      setShowReportModal(false);
      setReportTopic('');
      setReportPortionCovered('');
      setSelectedClassForReport(null);

      notify.success('Class report submitted successfully! The session is now marked as Completed.');
    } catch (err) {
      const errMsg =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        err.response?.data?.topic ||
        'Unable to submit class report. Please try again.';
      setReportError(Array.isArray(errMsg) ? errMsg[0] : errMsg);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Open View Report Modal (Requirement 7)
  const handleOpenViewReport = (classItemOrReport) => {
    if (!classItemOrReport) return;
    // If it's a report directly
    if (classItemOrReport.topic && classItemOrReport.portion_covered) {
      setSelectedReportForView(classItemOrReport);
      setShowViewReportModal(true);
      return;
    }
    // If it's a class item, find its report
    const report = getReportForClass(classItemOrReport);
    if (report) {
      setSelectedReportForView({
        ...report,
        studentName: getStudentForClass(classItemOrReport)?.name || report.student_name,
        teacherName: teacherName,
        subjectName: getSubjectName(classItemOrReport),
        studentClass: getStudentForClass(classItemOrReport)?.student_class || report.student_class,
        scheduledDate: classItemOrReport.scheduled_date || report.scheduled_date,
        scheduledTime: `${classItemOrReport.start_time} – ${classItemOrReport.end_time}`,
      });
      setShowViewReportModal(true);
    } else {
      notify.error('No report found for this session.');
    }
  };

  const logout = () => {
    if (handleLogout) {
      handleLogout();
    }
    navigate('/login');
  };

  const menuItems = [
    { name: 'Dashboard', icon: '▦' },
    { name: 'My Subjects', icon: '▧' },
    { name: 'Class Schedule', icon: '◷' },
    { name: 'Session Reports', icon: '📝' },
    { name: 'Google Meet Links', icon: '↗' },
    { name: 'My Profile', icon: '◉' },
  ];

  const renderEmpty = (message) => (
    <div className="teacher-empty">
      <span className="teacher-empty-icon">◎</span>
      <p>{message}</p>
    </div>
  );

  return (
    <div className="teacher-layout">
      {/* Sidebar with Tutas LMS Branding (Requirement 1) */}
      <aside className="teacher-menu">
        <div className="teacher-logo">
          <div className="teacher-logo-icon">T</div>
          <div>
            <h2>Tutas LMS</h2>
            <p>Teacher Portal</p>
          </div>
        </div>

        <p className="teacher-menu-label">WORKSPACE</p>

        <ul className="teacher-nav">
          {menuItems.map((item) => (
            <li key={item.name}>
              <button
                type="button"
                className={activeMenu === item.name ? 'active' : ''}
                onClick={() => setActiveMenu(item.name)}
              >
                <span className="teacher-nav-icon">{item.icon}</span>
                <span>{item.name}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="teacher-sidebar-bottom">
          <div className="teacher-sidebar-user">
            <div className="teacher-avatar">
              {teacherName.charAt(0).toUpperCase()}
            </div>
            <div className="teacher-sidebar-user-info">
              <strong>{teacherName}</strong>
              <span>Teacher</span>
            </div>
          </div>

          <button
            type="button"
            className="teacher-logout"
            onClick={logout}
          >
            <span>↪</span> Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="teacher-content">
        <header className="teacher-topbar">
          <div>
            <p className="teacher-topbar-label">TEACHER WORKSPACE</p>
            <h1>{activeMenu}</h1>
          </div>

          <div className="teacher-topbar-user">
            <div className="teacher-avatar teacher-avatar-large">
              {teacherName.charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{teacherName}</strong>
              <span>Teacher Account</span>
            </div>
          </div>
        </header>

        {/* Dashboard Overview */}
        {activeMenu === 'Dashboard' && (
          <section>
            <div className="teacher-welcome-banner">
              <div>
                <p>YOUR LEARNING SPACE</p>
                <h2>Welcome back, {teacherName}!</h2>
                <span>
                  Manage your classes, subjects, reports, and teaching schedule
                  from Tutas LMS.
                </span>
              </div>
              <div className="teacher-welcome-symbol">✦</div>
            </div>

            <div className="teacher-stats">
              <div className="teacher-stat-card">
                <div className="teacher-stat-icon purple">▧</div>
                <p>My Subjects</p>
                <h2>{teacherSubjects.length}</h2>
              </div>

              <div className="teacher-stat-card">
                <div className="teacher-stat-icon orange">◷</div>
                <p>My Scheduled Classes</p>
                <h2>{myClasses.length}</h2>
              </div>
            </div>

            <div className="teacher-section-heading">
              <div>
                <h2>Upcoming &amp; Recent Classes</h2>
                <p>Your assigned teaching schedule</p>
              </div>
              <button
                type="button"
                className="teacher-text-button"
                onClick={() => setActiveMenu('Class Schedule')}
              >
                View Schedule →
              </button>
            </div>

            {isLoadingData || isLoadingTeacher ? (
              renderEmpty('Loading your classes and schedule...')
            ) : myClasses.length === 0 ? (
              renderEmpty('No classes assigned to you yet.')
            ) : (
              <div className="teacher-card-list">
                {myClasses.slice(0, 3).map((item) => {
                  const status = getClassStatus(item);
                  return (
                    <div className="teacher-class-card" key={item.id}>
                      <div className="teacher-class-icon">▦</div>
                      <div className="teacher-class-details">
                        <h3>{getSubjectName(item)}</h3>
                        <span>
                          {item.scheduled_date || 'Date not set'} ·{' '}
                          {item.start_time || 'Time not set'}
                        </span>
                      </div>
                      <span
                        className={`teacher-status ${status
                          .toLowerCase()
                          .replace(/\s+/g, '-')}`}
                      >
                        {status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Class Schedule (New Session Completion Workflow - Requirements 2 & 6) */}
        {activeMenu === 'Class Schedule' && (
          <section className="teacher-section">
            <div className="teacher-section-heading">
              <div>
                <h2>Class Schedule</h2>
                <p>Submit class reports after sessions end to mark them as completed</p>
              </div>
            </div>

            {myClasses.length === 0 ? (
              renderEmpty('No classes scheduled for your account yet.')
            ) : (
              <div className="teacher-card-list">
                {myClasses.map((item) => {
                  const status = getClassStatus(item);
                  const student = getStudentForClass(item);
                  const ended = isClassTimeEnded(item);
                  const isCompleted = item.status === 'completed';

                  return (
                    <div className="teacher-schedule-card" key={item.id}>
                      <div className="teacher-schedule-heading">
                        <div>
                          <h3>{getSubjectName(item)}</h3>
                          <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>
                            Student: <strong>{student?.name || 'Assigned Student'}</strong>{' '}
                            {student?.student_class ? `(Class ${student.student_class})` : ''}
                          </p>
                        </div>
                        <span
                          className={`teacher-status ${status
                            .toLowerCase()
                            .replace(/\s+/g, '-')}`}
                        >
                          {status}
                        </span>
                      </div>

                      <div className="teacher-schedule-info">
                        <span>📅 {item.scheduled_date || 'Date not set'}</span>
                        <span>
                          ◷ {item.start_time || '--'} – {item.end_time || '--'}
                        </span>
                      </div>

                      <div className="teacher-schedule-actions">
                        {/* Live: Join Button */}
                        {status === 'Live' && item.meet_link && (
                          <button
                            type="button"
                            className="teacher-join-button"
                            onClick={() =>
                              window.open(item.meet_link, '_blank', 'noopener,noreferrer')
                            }
                          >
                            Join Class →
                          </button>
                        )}

                        {/* After class time ends: Submit Class Report button (Requirement 2) */}
                        {!isCompleted && ended && (
                          <button
                            type="button"
                            className="teacher-report-button"
                            onClick={() => handleOpenReportModal(item)}
                          >
                            📝 Submit Class Report
                          </button>
                        )}

                        {/* If completed: Completed label and View Report button (Requirements 6 & 7) */}
                        {isCompleted && (
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <span className="completed-label">✓ Completed</span>
                            <button
                              type="button"
                              className="teacher-view-report-button"
                              onClick={() => handleOpenViewReport(item)}
                            >
                              📄 View Class Report
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Session Reports Tab (Requirement 7: Teacher viewing submitted reports) */}
        {activeMenu === 'Session Reports' && (
          <section className="teacher-section">
            <div className="teacher-section-heading">
              <div>
                <h2>Submitted Session Reports</h2>
                <p>View all teaching reports and portion coverage records submitted by you</p>
              </div>
            </div>

            {classReports.length === 0 ? (
              renderEmpty('No session reports submitted yet. Submit reports after scheduled class times end.')
            ) : (
              <div className="tutas-reports-grid">
                {classReports.map((report) => (
                  <div className="tutas-report-card" key={report.id}>
                    <div className="tutas-report-card-header">
                      <div>
                        <h4 className="tutas-report-subject">{report.subject_name || 'Subject'}</h4>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>
                          Report #{report.id} · Class #{report.scheduled_class}
                        </span>
                      </div>
                      <span className="tutas-report-badge">✓ Submitted</span>
                    </div>

                    <div className="tutas-report-detail-row">
                      <span>
                        Student: <strong>{report.student_name}</strong>
                      </span>
                      <span>{report.student_class ? `Class ${report.student_class}` : ''}</span>
                    </div>

                    <div className="tutas-report-detail-row">
                      <span>📅 {report.scheduled_date}</span>
                      <span>◷ {report.scheduled_time}</span>
                    </div>

                    <div className="tutas-report-body-box">
                      <span className="tutas-readonly-label">Topic Taught:</span>
                      <h5 className="tutas-report-topic-title">{report.topic}</h5>
                    </div>

                    <div className="tutas-report-body-box">
                      <span className="tutas-readonly-label">Portion Covered:</span>
                      <p className="tutas-report-portion-text">{report.portion_covered}</p>
                    </div>

                    <div style={{ fontSize: '11px', color: '#94a3b8', textAlign: 'right' }}>
                      Submitted on {new Date(report.submitted_at).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* My Subjects */}
        {activeMenu === 'My Subjects' && (
          <section className="teacher-section">
            <div className="teacher-section-heading">
              <div>
                <h2>My Subjects</h2>
                <p>Subjects assigned to your teacher account</p>
              </div>
            </div>

            {teacherSubjects.length === 0 ? (
              renderEmpty('No subjects assigned to your account yet.')
            ) : (
              <div className="teacher-grid">
                {teacherSubjects.map((subject, index) => (
                  <div className="teacher-info-card" key={`${subject}-${index}`}>
                    <div className="teacher-card-top-icon">▧</div>
                    <h3>{subject}</h3>
                    <p>Assigned teaching subject</p>
                    <button
                      className="teacher-view-button"
                      onClick={() => setSelectedSubject(subject)}
                    >
                      View students
                    </button>
                  </div>
                ))}
              </div>
            )}

            {selectedSubject && (
              <div className="teacher-student-list">
                <h3>{selectedSubject} Students</h3>
                {students
                  .filter((st) =>
                    st.enrollments?.some((en) => {
                      const subData = subjects.find((s) => s.name === selectedSubject);
                      return (
                        String(en.subject) === String(subData?.id) &&
                        String(en.teacher) === String(teacher.id) &&
                        en.is_active
                      );
                    })
                  )
                  .map((st) => (
                    <div key={st.id} className="teacher-info-card">
                      <h4>{st.name}</h4>
                      <p>Class: {st.student_class || '—'}</p>
                      <p>Email: {st.email || '—'}</p>
                    </div>
                  ))}
              </div>
            )}
          </section>
        )}

        {/* Google Meet Links */}
        {activeMenu === 'Google Meet Links' && (
          <section className="teacher-section">
            <div className="teacher-section-heading">
              <div>
                <h2>Google Meet Links</h2>
                <p>Open the meeting link for your scheduled classes</p>
              </div>
            </div>

            {myClasses.length === 0 ? (
              renderEmpty('No class meeting links available yet.')
            ) : (
              <div className="teacher-card-list">
                {myClasses.map((item) => (
                  <div className="teacher-class-card" key={item.id}>
                    <div className="teacher-class-icon">↗</div>
                    <div className="teacher-class-details">
                      <h3>{getSubjectName(item)}</h3>
                      <span>
                        {item.scheduled_date || 'Date not set'} ·{' '}
                        {item.start_time || 'Time not set'}
                      </span>
                    </div>

                    {item.meet_link ? (
                      <a
                        className="teacher-meet-link"
                        href={item.meet_link}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open Meet ↗
                      </a>
                    ) : (
                      <span className="teacher-no-link">No link added</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}


        {/* My Profile */}
        {activeMenu === 'My Profile' && (
          <section className="teacher-section">
            <div className="teacher-profile-banner">
              <div className="teacher-profile-avatar">
                {teacherName.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2>{teacherName}</h2>
                <p>Teacher · Tutas Learning Management System</p>
                <span>Teacher Account</span>
              </div>
            </div>

            <div className="teacher-profile-panel">
              <h3>Personal Information</h3>
              <div className="teacher-profile-grid">
                <div>
                  <span>Full Name</span>
                  <strong>{teacherName}</strong>
                </div>
                <div>
                  <span>Email Address</span>
                  <strong>{teacherEmail}</strong>
                </div>
                <div>
                  <span>Role</span>
                  <strong>Teacher</strong>
                </div>
                <div>
                  <span>Assigned Subjects</span>
                  <strong>{teacherSubjects.length}</strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="teacher-profile-logout"
              onClick={logout}
            >
              ↪ Logout from account
            </button>
          </section>
        )}
      </main>

      {/* =====================================================================
          SUBMIT CLASS REPORT MODAL (Requirements 2, 3, 4, 5)
          ===================================================================== */}
      {showReportModal && selectedClassForReport && (
        <div
          className="tutas-report-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('tutas-report-modal-overlay')) {
              setShowReportModal(false);
            }
          }}
        >
          <div className="tutas-report-modal-card">
            <div className="tutas-report-modal-header">
              <div>
                <h3>Submit Class Report</h3>
                <p>Complete session by recording teaching coverage</p>
              </div>
              <button
                type="button"
                className="tutas-report-close-btn"
                onClick={() => setShowReportModal(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitReport}>
              <div className="tutas-report-modal-body">
                {/* Read-Only Session Details (Requirement 3) */}
                <div className="tutas-readonly-details-card">
                  <div className="tutas-readonly-details-title">
                    <span>📌 Session Details (Read-Only)</span>
                  </div>
                  <div className="tutas-readonly-details-grid">
                    <div className="tutas-readonly-item">
                      <span className="tutas-readonly-label">Student Name:</span>
                      <span className="tutas-readonly-value">
                        {getStudentForClass(selectedClassForReport)?.name || 'Student'}
                      </span>
                    </div>

                    <div className="tutas-readonly-item">
                      <span className="tutas-readonly-label">Teacher Name:</span>
                      <span className="tutas-readonly-value">{teacherName}</span>
                    </div>

                    <div className="tutas-readonly-item">
                      <span className="tutas-readonly-label">Subject:</span>
                      <span className="tutas-readonly-value">
                        {getSubjectName(selectedClassForReport)}
                      </span>
                    </div>

                    <div className="tutas-readonly-item">
                      <span className="tutas-readonly-label">Class / Grade:</span>
                      <span className="tutas-readonly-value">
                        {getStudentForClass(selectedClassForReport)?.student_class ||
                          getStudentForClass(selectedClassForReport)?.class ||
                          'Class 10'}
                      </span>
                    </div>

                    <div className="tutas-readonly-item">
                      <span className="tutas-readonly-label">Session Date:</span>
                      <span className="tutas-readonly-value">
                        {selectedClassForReport.scheduled_date}
                      </span>
                    </div>

                    <div className="tutas-readonly-item">
                      <span className="tutas-readonly-label">Scheduled Time:</span>
                      <span className="tutas-readonly-value">
                        {selectedClassForReport.start_time} – {selectedClassForReport.end_time}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Only the Two Editable Fields (Requirement 4) */}
                {/* 1. Topic */}
                <div className="tutas-report-field">
                  <label className="tutas-report-label">
                    Topic Taught <span className="tutas-report-required">*</span>
                  </label>
                  <p className="tutas-report-hint">
                    What topic was taught during the session?
                  </p>
                  <input
                    type="text"
                    className="tutas-report-input"
                    placeholder="e.g. Quadratic Equations - Formula Method"
                    value={reportTopic}
                    onChange={(e) => setReportTopic(e.target.value)}
                    required
                  />
                </div>

                {/* 2. Portion Covered */}
                <div className="tutas-report-field">
                  <label className="tutas-report-label">
                    Portion Covered <span className="tutas-report-required">*</span>
                  </label>
                  <p className="tutas-report-hint">
                    What portion was completed? (page numbers, chapters, lessons, or details)
                  </p>
                  <textarea
                    className="tutas-report-textarea"
                    placeholder="e.g. Chapter 4: Completed Exercise 4.2 (Q1 to Q8), explained textbook examples on pages 78-81."
                    value={reportPortionCovered}
                    onChange={(e) => setReportPortionCovered(e.target.value)}
                    required
                  />
                </div>

                {reportError && (
                  <div style={{ color: '#dc2626', fontSize: '13px', fontWeight: 600 }}>
                    ⚠️ {reportError}
                  </div>
                )}
              </div>

              <div className="tutas-report-modal-footer">
                <button
                  type="button"
                  className="tutas-report-btn-cancel"
                  onClick={() => setShowReportModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="tutas-report-btn-submit"
                  disabled={isSubmittingReport}
                >
                  {isSubmittingReport ? 'Submitting...' : 'Submit Report & Complete Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW CLASS REPORT MODAL (Requirement 7)
          ===================================================================== */}
      {showViewReportModal && selectedReportForView && (
        <div
          className="tutas-report-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('tutas-report-modal-overlay')) {
              setShowViewReportModal(false);
            }
          }}
        >
          <div className="tutas-report-modal-card">
            <div className="tutas-report-modal-header">
              <div>
                <h3>Class Report Details</h3>
                <p>Verified teaching report permanently saved</p>
              </div>
              <button
                type="button"
                className="tutas-report-close-btn"
                onClick={() => setShowViewReportModal(false)}
              >
                ✕
              </button>
            </div>

            <div className="tutas-report-modal-body">
              <div className="tutas-readonly-details-card">
                <div className="tutas-readonly-details-grid">
                  <div className="tutas-readonly-item">
                    <span className="tutas-readonly-label">Student:</span>
                    <span className="tutas-readonly-value">
                      {selectedReportForView.studentName || selectedReportForView.student_name}
                    </span>
                  </div>

                  <div className="tutas-readonly-item">
                    <span className="tutas-readonly-label">Teacher:</span>
                    <span className="tutas-readonly-value">
                      {selectedReportForView.teacherName || selectedReportForView.teacher_name}
                    </span>
                  </div>

                  <div className="tutas-readonly-item">
                    <span className="tutas-readonly-label">Subject:</span>
                    <span className="tutas-readonly-value">
                      {selectedReportForView.subjectName || selectedReportForView.subject_name}
                    </span>
                  </div>

                  <div className="tutas-readonly-item">
                    <span className="tutas-readonly-label">Class / Grade:</span>
                    <span className="tutas-readonly-value">
                      {selectedReportForView.studentClass || selectedReportForView.student_class || 'Class 10'}
                    </span>
                  </div>

                  <div className="tutas-readonly-item">
                    <span className="tutas-readonly-label">Session Date:</span>
                    <span className="tutas-readonly-value">
                      {selectedReportForView.scheduledDate || selectedReportForView.scheduled_date}
                    </span>
                  </div>

                  <div className="tutas-readonly-item">
                    <span className="tutas-readonly-label">Scheduled Time:</span>
                    <span className="tutas-readonly-value">
                      {selectedReportForView.scheduledTime || selectedReportForView.scheduled_time}
                    </span>
                  </div>
                </div>
              </div>

              <div className="tutas-report-body-box">
                <span className="tutas-readonly-label">Topic Taught:</span>
                <h4 className="tutas-report-topic-title">{selectedReportForView.topic}</h4>
              </div>

              <div className="tutas-report-body-box">
                <span className="tutas-readonly-label">Portion Covered:</span>
                <p className="tutas-report-portion-text">{selectedReportForView.portion_covered}</p>
              </div>

              {selectedReportForView.submitted_at && (
                <div style={{ fontSize: '11px', color: '#94a3b8', textAlign: 'right' }}>
                  Submitted: {new Date(selectedReportForView.submitted_at).toLocaleString()}
                </div>
              )}
            </div>

            <div className="tutas-report-modal-footer">
              <button
                type="button"
                className="tutas-report-btn-cancel"
                onClick={() => setShowViewReportModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeacherDashboard;
