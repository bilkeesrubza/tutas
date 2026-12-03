import { useState, useEffect } from 'react';
import './StudentDashboard.css';
import { useNavigate } from 'react-router-dom';
import api from '../api';

function StudentDashboard({
  students = [],
  scheduledClasses = [],
  teachers = [],
  currentUser,
  handleLogout,
  subjects = [],
  isLoadingData = false,
}) {
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const [classReports, setClassReports] = useState([]);
  const [viewingReport, setViewingReport] = useState(null);
  const [sessionFilter, setSessionFilter] = useState('All');
  const navigate = useNavigate();

  // Find the actual registered student
  const matchedStudent = students.find(
    (item) =>
      item.email?.toLowerCase() ===
      currentUser?.email?.toLowerCase()
  );
  const student = matchedStudent || (isLoadingData ? null : currentUser);

  // Each student can have multiple tuition enrollments
  const enrollments = student?.enrollments || [];

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    const fetchReports = async () => {
      try {
        const res = await api.get('reports/');
        if (Array.isArray(res.data)) {
          setClassReports(res.data);
        }
      } catch (e) {
        // Keep existing reports state if fetch fails
      }
    };
    fetchReports();
  }, []);

  const logout = () => {
    handleLogout();
    navigate('/login');
  };

  const getSubjectName = (enrollment) => {
    if (!enrollment) return 'Subject';
    const subject = enrollment.subject;

    if (typeof subject === 'object' && subject !== null) {
      return subject.name || 'Subject';
    }

    return (
      subjects.find(
        (item) => String(item.id) === String(subject)
      )?.name || 'Subject'
    );
  };

  const getTeacherName = (enrollment) => {
    if (!enrollment) return 'Not assigned';
    const teacher = teachers.find(
      (item) =>
        String(item.id) === String(enrollment.teacher)
    );

    return (
      teacher?.name ||
      (typeof enrollment.teacher === 'string'
        ? enrollment.teacher
        : 'Not assigned')
    );
  };

  // Get enrollment for a class item
  const getEnrollmentForClass = (item) => {
    const enrollmentId =
      typeof item.enrollment === 'object'
        ? item.enrollment.id
        : item.enrollment;
    return enrollments.find(
      (enrollment) => String(enrollment.id) === String(enrollmentId)
    );
  };

  const getSubjectForClass = (item) => {
    const enrollment = getEnrollmentForClass(item);
    return getSubjectName(enrollment);
  };

  const getTeacherForClass = (item) => {
    const enrollment = getEnrollmentForClass(item);
    return getTeacherName(enrollment);
  };

  // Only show classes explicitly linked to this student
  const myClasses = scheduledClasses.filter((item) => {
    const classEnrollmentId =
      typeof item.enrollment === 'object'
        ? item.enrollment.id
        : item.enrollment;

    return enrollments.some(
      (enrollment) =>
        String(enrollment.id) === String(classEnrollmentId)
    );
  });

  // Session status logic
  const getSessionStatus = (item) => {
    if (item.status?.toLowerCase() === 'completed') return 'Completed';

    const now = new Date();
    const start = new Date(`${item.scheduled_date}T${item.start_time}`);
    const end = new Date(`${item.scheduled_date}T${item.end_time}`);

    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      if (now >= start && now < end) return 'Active';
    }

    return 'Upcoming';
  };

  // Filtered sessions based on tab
  const getFilteredSessions = () => {
    if (sessionFilter === 'All') return myClasses;
    if (sessionFilter === 'Upcoming') return myClasses.filter((c) => getSessionStatus(c) === 'Upcoming');
    if (sessionFilter === 'Active') return myClasses.filter((c) => getSessionStatus(c) === 'Active');
    if (sessionFilter === 'Completed') return myClasses.filter((c) => getSessionStatus(c) === 'Completed');
    return myClasses;
  };

  const filteredSessions = getFilteredSessions();

  // Tab counts
  const tabCounts = {
    All: myClasses.length,
    Upcoming: myClasses.filter((c) => getSessionStatus(c) === 'Upcoming').length,
    Active: myClasses.filter((c) => getSessionStatus(c) === 'Active').length,
    Completed: myClasses.filter((c) => getSessionStatus(c) === 'Completed').length,
  };

  // Can join class (for active sessions with meet link)
  const canJoinClass = (item) => {
    return getSessionStatus(item) === 'Active' && item.meet_link;
  };

  const getReportForClass = (classItem) => {
    if (classItem.report) return classItem.report;
    return classReports.find((r) => String(r.scheduled_class) === String(classItem.id));
  };

  // Format time nicely
  const formatTime = (timeStr) => {
    if (!timeStr) return '—';
    try {
      return new Date(`1970-01-01T${timeStr}`).toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return timeStr;
    }
  };

  // Format date nicely
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // ====== PROGRESSION LOGIC (Based on actual completed classes, NOT attendance) ======
  // Count completed sessions per enrollment from actual scheduled classes
  const getCompletedCountForEnrollment = (enrollment) => {
    const enrollmentClasses = myClasses.filter((c) => {
      const cEnrollmentId = typeof c.enrollment === 'object' ? c.enrollment.id : c.enrollment;
      return String(cEnrollmentId) === String(enrollment.id);
    });
    return enrollmentClasses.filter((c) => c.status?.toLowerCase() === 'completed').length;
  };

  const totalAllowedSessions = enrollments.reduce(
    (total, enrollment) =>
      total + Number(enrollment.sessionCount || enrollment.total_sessions || 0),
    0
  );

  const totalCompletedSessions = myClasses.filter(
    (c) => c.status?.toLowerCase() === 'completed'
  ).length;

  const remainingSessions = Math.max(0, totalAllowedSessions - totalCompletedSessions);

  const progressPercentage =
    totalAllowedSessions > 0
      ? Math.min(100, parseFloat(((totalCompletedSessions / totalAllowedSessions) * 100).toFixed(2)))
      : 0;

  const getStudentAvatarSrc = (studentObj) => {
    const g = studentObj?.gender?.toLowerCase();
    if (g === 'female') return '/avatars/girl-avatar.jpg';
    if (g === 'male') return '/avatars/boy-avatar.jpg';
    return null;
  };

  const avatarSrc = getStudentAvatarSrc(student);

  const renderAvatarContent = () =>
    avatarSrc ? (
      <img
        src={avatarSrc}
        alt={`${student?.name || 'Student'} avatar`}
        className="stu-cartoon-avatar-img"
      />
    ) : (
      (student?.name || 'S').charAt(0).toUpperCase()
    );

  const menuItems = [
    { name: 'Dashboard', icon: '▦' },
    { name: 'Sessions', icon: '◷' },
    { name: 'My Subjects', icon: '▧' },
    { name: 'My Progress', icon: '◉' },
    { name: 'Session Reports', icon: '📝' },
    { name: 'My Profile', icon: '◈' },
  ];

  return (
    <div className="student-dashboard">
      <aside className="student-sidebar">
        <div className="stu-logo">
          <div className="stu-logo-icon">T</div>
          <div>
            <h2>Tutas LMS</h2>
            <p className="student-role">Student Panel</p>
          </div>
        </div>

        <p className="stu-menu-label">WORKSPACE</p>

        <nav>
          <ul className="stu-nav">
            {menuItems.map((item) => (
              <li key={item.name}>
                <button
                  type="button"
                  className={activeMenu === item.name ? 'student-menu active' : 'student-menu'}
                  onClick={() => setActiveMenu(item.name)}
                >
                  <span className="stu-nav-icon">{item.icon}</span>
                  <span>{item.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="stu-sidebar-bottom">
          <div className="stu-sidebar-user">
            <div className="stu-avatar-sm">
              {renderAvatarContent()}
            </div>
            <div className="stu-sidebar-user-info">
              <strong>{student?.name || 'Student'}</strong>
              <span>Student</span>
            </div>
          </div>
          <button type="button" className="stu-logout-btn" onClick={logout}>
            <span>↪</span> Logout
          </button>
        </div>
      </aside>

      <main className="student-main">
        <header className="student-header">
          <div className="stu-topbar-info">
            <p className="stu-topbar-label">STUDENT WORKSPACE</p>
            <h1>{activeMenu}</h1>
          </div>
          <div className="stu-topbar-user">
            <div className="stu-avatar-lg">
              {renderAvatarContent()}
            </div>
            <div>
              <strong>{student?.name || 'Student'}</strong>
              <span>Student Account</span>
            </div>
          </div>
        </header>

        {isLoadingData && !matchedStudent ? (
          <section className="student-content">
            <div className="stu-empty-state">
              <div className="stu-empty-icon">⏳</div>
              <h3>Loading Your Dashboard</h3>
              <p>Fetching your subjects, sessions, and learning progress...</p>
            </div>
          </section>
        ) : !student ? (
          <section className="student-content">
            <div className="stu-empty-state">
              <div className="stu-empty-icon">🔒</div>
              <h3>Account Not Found</h3>
              <p>Student profile not found. Please log in with your registered student account.</p>
            </div>
          </section>
        ) : (
          <>
            {/* =================== DASHBOARD =================== */}
            {activeMenu === 'Dashboard' && (() => {
              const donutRadius = 44;
              const donutCirc = 2 * Math.PI * donutRadius;
              const donutOffset = donutCirc * (1 - progressPercentage / 100);
              const upcomingOrActive = myClasses
                .filter((c) => getSessionStatus(c) !== 'Completed')
                .slice(0, 4);

              return (
                <section className="student-content">
                  <div className="stu-clay-bento">
                    {/* Top Row: Pastel Greeting + 3 Clay KPI Cards */}
                    <div className="stu-clay-top-row">
                      <div className="stu-clay-greeting">
                        <div className="stu-clay-avatar-badge">
                          {renderAvatarContent()}
                        </div>
                        <div>
                          <h2>Welcome back, {student?.name || 'Student'}! 👋</h2>
                          <p>
                            Let&apos;s make today&apos;s learning amazing! Track your classes and progress here.
                          </p>
                        </div>
                      </div>

                      <div
                        className="stu-clay-kpi lavender"
                        onClick={() => setActiveMenu('My Subjects')}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="stu-clay-kpi-label">My Subjects</span>
                          <span className="stu-clay-kpi-icon lavender">▧</span>
                        </div>
                        <div className="stu-clay-kpi-value">{enrollments.length}</div>
                        <span className="stu-clay-kpi-sub">Active enrollments</span>
                      </div>

                      <div
                        className="stu-clay-kpi peach"
                        onClick={() => setActiveMenu('Sessions')}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="stu-clay-kpi-label">Total Sessions</span>
                          <span className="stu-clay-kpi-icon peach">◷</span>
                        </div>
                        <div className="stu-clay-kpi-value">{totalAllowedSessions}</div>
                        <span className="stu-clay-kpi-sub">{remainingSessions} remaining</span>
                      </div>

                      <div
                        className="stu-clay-kpi mint"
                        onClick={() => setActiveMenu('My Progress')}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="stu-clay-kpi-label">Completed</span>
                          <span className="stu-clay-kpi-icon mint">✓</span>
                        </div>
                        <div className="stu-clay-kpi-value">{totalCompletedSessions}</div>
                        <span className="stu-clay-kpi-sub">{progressPercentage}% done</span>
                      </div>
                    </div>

                    {/* Middle Row: Learning Progress Bars + My Sessions */}
                    <div className="stu-clay-mid-row">
                      <div className="stu-clay-panel">
                        <div className="stu-clay-panel-head">
                          <h3>Subject Progress Overview</h3>
                          <button
                            type="button"
                            className="stu-text-button"
                            onClick={() => setActiveMenu('My Progress')}
                          >
                            Details →
                          </button>
                        </div>

                        {enrollments.length === 0 ? (
                          <p style={{ color: '#8b82a3', fontSize: '13px', margin: 0 }}>
                            No tuition subjects enrolled yet.
                          </p>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {enrollments.map((enrollment) => {
                              const total = Number(enrollment.sessionCount || enrollment.total_sessions || 0);
                              const completed = getCompletedCountForEnrollment(enrollment);
                              const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
                              return (
                                <div key={enrollment.id}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '5px' }}>
                                    <strong>{getSubjectName(enrollment)}</strong>
                                    <span style={{ color: '#5b3ec4', fontWeight: 700 }}>
                                      {completed}/{total} ({pct}%)
                                    </span>
                                  </div>
                                  <div className="stu-progress-bar-track">
                                    <div
                                      className="stu-progress-bar-fill"
                                      style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #8b6ff7, #5b3ec4)' }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="stu-clay-panel">
                        <div className="stu-clay-panel-head">
                          <h3>My Sessions</h3>
                          <button
                            type="button"
                            className="stu-text-button"
                            onClick={() => setActiveMenu('Sessions')}
                          >
                            View All →
                          </button>
                        </div>

                        {upcomingOrActive.length === 0 ? (
                          <p style={{ color: '#8b82a3', fontSize: '13px', margin: 0 }}>
                            No upcoming or active sessions right now.
                          </p>
                        ) : (
                          <div className="stu-clay-task-list">
                            {upcomingOrActive.map((cls) => {
                              const status = getSessionStatus(cls);
                              return (
                                <div className="stu-clay-task-item" key={cls.id}>
                                  <div className="stu-clay-task-info">
                                    <strong>{getSubjectForClass(cls)}</strong>
                                    <span>
                                      {formatDate(cls.scheduled_date)} · {formatTime(cls.start_time)}
                                    </span>
                                  </div>
                                  <span className={`stu-status-badge ${status.toLowerCase()}`}>
                                    {status}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Bottom Row: Overall Progress Donut + Reminder + Encouragement */}
                    <div className="stu-clay-bottom-row">
                      <div className="stu-clay-panel">
                        <div className="stu-clay-panel-head">
                          <h3>Overall Progress</h3>
                        </div>
                        <div className="stu-clay-donut-wrap">
                          <svg width="116" height="116" viewBox="0 0 116 116">
                            <circle
                              cx="58"
                              cy="58"
                              r={donutRadius}
                              fill="transparent"
                              stroke="#efeaff"
                              strokeWidth="14"
                            />
                            <circle
                              cx="58"
                              cy="58"
                              r={donutRadius}
                              fill="transparent"
                              stroke="#6d4aff"
                              strokeWidth="14"
                              strokeLinecap="round"
                              strokeDasharray={donutCirc}
                              strokeDashoffset={donutOffset}
                              transform="rotate(-90 58 58)"
                            />
                            <text
                              x="58"
                              y="55"
                              textAnchor="middle"
                              fontSize="19"
                              fontWeight="800"
                              fill="#251d3a"
                            >
                              {Math.round(progressPercentage)}%
                            </text>
                            <text
                              x="58"
                              y="70"
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="600"
                              fill="#8b82a3"
                            >
                              Completed
                            </text>
                          </svg>

                          <div>
                            <p style={{ margin: '0 0 6px', fontSize: '13.5px', fontWeight: 700, color: '#251d3a' }}>
                              {totalCompletedSessions} of {totalAllowedSessions} sessions done
                            </p>
                            <p style={{ margin: 0, fontSize: '12.5px', color: '#8b82a3' }}>
                              {remainingSessions} sessions remaining across {enrollments.length} subject{enrollments.length === 1 ? '' : 's'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="stu-clay-reminder">
                        <div>
                          <h3>Don&apos;t forget!</h3>
                          <p style={{ marginTop: '6px' }}>
                            You have <strong>{tabCounts.Upcoming}</strong> upcoming and{' '}
                            <strong>{tabCounts.Active}</strong> active session{tabCounts.Active === 1 ? '' : 's'}.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="stu-clay-reminder-btn"
                          onClick={() => setActiveMenu('Sessions')}
                        >
                          Open Sessions
                        </button>
                      </div>

                      <div className="stu-clay-encourage">
                        <h3>You&apos;re doing great! 🌟</h3>
                        <p>
                          {totalCompletedSessions > 0
                            ? `You've completed ${totalCompletedSessions} class${totalCompletedSessions === 1 ? '' : 'es'} so far. Keep up the steady momentum!`
                            : 'Your learning journey is ready. Join your scheduled classes to start progressing!'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Quick Subject Cards */}
                  <div className="stu-section-heading">
                    <div>
                      <h2>My Tuition Subjects</h2>
                      <p>Your enrolled subjects and progress</p>
                    </div>
                    <button
                      type="button"
                      className="stu-text-button"
                      onClick={() => setActiveMenu('My Subjects')}
                    >
                      View All →
                    </button>
                  </div>

                  {enrollments.length > 0 ? (
                    <div className="stu-subjects-grid">
                      {enrollments.map((enrollment) => {
                        const total = Number(enrollment.sessionCount || enrollment.total_sessions || 0);
                        const completed = getCompletedCountForEnrollment(enrollment);
                        const remaining = Math.max(0, total - completed);
                        const progress = total > 0 ? Math.min(100, parseFloat(((completed / total) * 100).toFixed(2))) : 0;

                        return (
                          <div className="stu-subject-card" key={enrollment.id}>
                            <div className="stu-subject-card-top">
                              <div className="stu-subject-icon">▧</div>
                              <span className="stu-subject-badge">{completed}/{total}</span>
                            </div>
                            <h3>{getSubjectName(enrollment)}</h3>
                            <p className="stu-subject-teacher">Teacher: {getTeacherName(enrollment)}</p>
                            <div className="stu-mini-progress-container">
                              <div className="stu-mini-progress-track">
                                <div className="stu-mini-progress-fill" style={{ width: `${progress}%` }} />
                              </div>
                              <span>{progress}%</span>
                            </div>
                            <div className="stu-subject-stats">
                              <span>✓ {completed} done</span>
                              <span>⧖ {remaining} left</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="stu-empty-state">
                      <div className="stu-empty-icon">📚</div>
                      <h3>No Subjects Enrolled</h3>
                      <p>No tuition sessions have been assigned yet.</p>
                    </div>
                  )}
                </section>
              );
            })()}

            {/* =================== SESSIONS (Redesigned with Tabs) =================== */}
            {activeMenu === 'Sessions' && (
              <section className="student-content">
                {/* Filter Tabs */}
                <div className="stu-filter-tabs-bar">
                  {['All', 'Upcoming', 'Active', 'Completed'].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      className={`stu-filter-tab ${sessionFilter === tab ? 'active' : ''}`}
                      onClick={() => setSessionFilter(tab)}
                    >
                      <span className="stu-tab-circle" />
                      <span>{tab}</span>
                      <span className="stu-tab-count">{tabCounts[tab]}</span>
                    </button>
                  ))}
                </div>

                {/* Sessions Grid */}
                {filteredSessions.length === 0 ? (
                  <div className="stu-empty-state">
                    <div className="stu-empty-icon">📅</div>
                    <h3>No sessions found</h3>
                    <p>No classes match the filter <strong>{sessionFilter}</strong>.</p>
                  </div>
                ) : (
                  <div className="stu-sessions-grid">
                    {filteredSessions.map((item) => {
                      const status = getSessionStatus(item);
                      const report = getReportForClass(item);

                      return (
                        <article className="stu-session-card" key={item.id}>
                          {/* Card Header */}
                          <div className="stu-card-header">
                            <span className="stu-card-id">
                              ID ..{String(item.id).slice(-4).padStart(4, '0')}
                            </span>
                            <span className={`stu-status-badge ${status.toLowerCase()}`}>
                              {status}
                            </span>
                          </div>

                          {/* Subject & Teacher Row */}
                          <div className="stu-people-grid">
                            <div className="stu-person-block">
                              <span className="stu-person-label">SUBJECT</span>
                              <div className="stu-person-content">
                                <div className="stu-avatar-circle">
                                  {getSubjectForClass(item).charAt(0).toUpperCase()}
                                </div>
                                <div className="stu-person-info">
                                  <h4 className="stu-person-name">{getSubjectForClass(item)}</h4>
                                </div>
                              </div>
                            </div>

                            <div className="stu-person-block">
                              <span className="stu-person-label">TEACHER</span>
                              <div className="stu-person-content">
                                <div className="stu-avatar-circle teacher">
                                  {getTeacherForClass(item).charAt(0).toUpperCase()}
                                </div>
                                <div className="stu-person-info">
                                  <h4 className="stu-person-name">{getTeacherForClass(item)}</h4>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Date & Time Inner Boxes */}
                          <div className="stu-details-box-grid">
                            <div className="stu-inner-box">
                              <div className="stu-box-header">
                                <span>📅</span>
                                <span>DATE</span>
                              </div>
                              <h5 className="stu-box-title">{formatDate(item.scheduled_date)}</h5>
                            </div>
                            <div className="stu-inner-box">
                              <div className="stu-box-header">
                                <span>🕒</span>
                                <span>TIME</span>
                              </div>
                              <h5 className="stu-box-title">
                                {formatTime(item.start_time)} – {formatTime(item.end_time)}
                              </h5>
                            </div>
                          </div>

                          {/* Completed: Show Report Info */}
                          {status === 'Completed' && report && (
                            <div className="stu-report-preview">
                              <div className="stu-report-preview-row">
                                <span className="stu-report-preview-label">Topic:</span>
                                <span className="stu-report-preview-value">{report.topic}</span>
                              </div>
                              <div className="stu-report-preview-row">
                                <span className="stu-report-preview-label">Portion:</span>
                                <span className="stu-report-preview-value">{report.portion_covered}</span>
                              </div>
                            </div>
                          )}

                          {/* Card Actions */}
                          <div className="stu-card-actions">
                            {/* Join Class for Active sessions */}
                            {canJoinClass(item) && (
                              <a
                                href={item.meet_link}
                                target="_blank"
                                rel="noreferrer"
                                className="stu-join-btn"
                              >
                                🎥 Join Class
                              </a>
                            )}

                            {/* View Report for Completed sessions */}
                            {status === 'Completed' && report && (
                              <button
                                type="button"
                                className="stu-view-report-btn"
                                onClick={() =>
                                  setViewingReport({
                                    ...report,
                                    subjectName: getSubjectForClass(item),
                                    teacherName: getTeacherForClass(item),
                                    scheduledDate: item.scheduled_date,
                                    scheduledTime: `${item.start_time} – ${item.end_time}`,
                                  })
                                }
                              >
                                📄 View Report
                              </button>
                            )}

                            {/* Meet link for Upcoming */}
                            {status === 'Upcoming' && item.meet_link && (
                              <a
                                href={item.meet_link}
                                target="_blank"
                                rel="noreferrer"
                                className="stu-meet-link"
                              >
                                🔗 Meet Link
                              </a>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* =================== MY SUBJECTS =================== */}
            {activeMenu === 'My Subjects' && (
              <section className="student-content">
                <div className="stu-section-heading">
                  <div>
                    <h2>My Tuition Subjects</h2>
                    <p>Subjects assigned to your student account</p>
                  </div>
                </div>

                {enrollments.length > 0 ? (
                  <div className="stu-subjects-grid">
                    {enrollments.map((enrollment) => {
                      const total = Number(enrollment.sessionCount || enrollment.total_sessions || 0);
                      const completed = getCompletedCountForEnrollment(enrollment);
                      const remaining = Math.max(0, total - completed);
                      const progress = total > 0 ? Math.min(100, parseFloat(((completed / total) * 100).toFixed(2))) : 0;

                      return (
                        <div className="stu-subject-detail-card" key={enrollment.id}>
                          <div className="stu-subject-card-top">
                            <div className="stu-subject-icon">▧</div>
                            <span className={`stu-status-badge ${progress === 100 ? 'completed' : 'upcoming'}`}>
                              {progress === 100 ? 'Complete' : 'In Progress'}
                            </span>
                          </div>
                          <h3>{getSubjectName(enrollment)}</h3>
                          <div className="stu-subject-info-grid">
                            <div>
                              <span className="stu-info-label">Teacher</span>
                              <strong>{getTeacherName(enrollment)}</strong>
                            </div>
                            <div>
                              <span className="stu-info-label">Total Sessions</span>
                              <strong>{total}</strong>
                            </div>
                            <div>
                              <span className="stu-info-label">Completed</span>
                              <strong className="stu-text-green">{completed}</strong>
                            </div>
                            <div>
                              <span className="stu-info-label">Remaining</span>
                              <strong className="stu-text-orange">{remaining}</strong>
                            </div>
                          </div>
                          <div className="stu-mini-progress-container">
                            <div className="stu-mini-progress-track">
                              <div className="stu-mini-progress-fill" style={{ width: `${progress}%` }} />
                            </div>
                            <span>{progress}%</span>
                          </div>
                          <p className="stu-subject-schedule-info">
                            <strong>Days:</strong>{' '}
                            {enrollment.sessions?.selectedDays?.join(', ') || 'Not scheduled'}
                            {' · '}
                            <strong>Time:</strong>{' '}
                            {enrollment.sessions?.startTime || '—'} – {enrollment.sessions?.endTime || '—'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="stu-empty-state">
                    <div className="stu-empty-icon">📚</div>
                    <h3>No Subjects</h3>
                    <p>No subjects assigned yet.</p>
                  </div>
                )}
              </section>
            )}

            {/* =================== MY PROGRESS =================== */}
            {activeMenu === 'My Progress' && (
              <section className="student-content">
                <div className="stu-section-heading">
                  <div>
                    <h2>My Learning Progress</h2>
                    <p>Track your overall and subject-wise progression</p>
                  </div>
                </div>

                {/* Overall Progress */}
                <div className="stu-progress-overview large">
                  <h3>Overall Progress</h3>
                  <div className="stu-overall-stats">
                    <div className="stu-overall-stat">
                      <span className="stu-overall-stat-value">{totalAllowedSessions}</span>
                      <span className="stu-overall-stat-label">Total Sessions</span>
                    </div>
                    <div className="stu-overall-stat">
                      <span className="stu-overall-stat-value stu-text-green">{totalCompletedSessions}</span>
                      <span className="stu-overall-stat-label">Completed</span>
                    </div>
                    <div className="stu-overall-stat">
                      <span className="stu-overall-stat-value stu-text-orange">{remainingSessions}</span>
                      <span className="stu-overall-stat-label">Remaining</span>
                    </div>
                  </div>

                  <div className="stu-progress-bar-container large">
                    <div className="stu-progress-bar-track">
                      <div
                        className="stu-progress-bar-fill"
                        style={{ width: `${progressPercentage}%` }}
                      />
                    </div>
                    <span className="stu-progress-percent">{progressPercentage}%</span>
                  </div>
                  <p className="stu-progress-summary">
                    {totalCompletedSessions} of {totalAllowedSessions} sessions completed
                  </p>
                </div>

                {/* Subject-Wise Progress */}
                <div className="stu-section-heading" style={{ marginTop: '30px' }}>
                  <div>
                    <h2>Subject-Wise Progression</h2>
                    <p>Individual progress for each enrolled subject</p>
                  </div>
                </div>

                {enrollments.length > 0 ? (
                  <div className="stu-progress-subjects-grid">
                    {enrollments.map((enrollment) => {
                      const total = Number(enrollment.sessionCount || enrollment.total_sessions || 0);
                      const completed = getCompletedCountForEnrollment(enrollment);
                      const remaining = Math.max(0, total - completed);
                      const progress = total > 0 ? Math.min(100, parseFloat(((completed / total) * 100).toFixed(2))) : 0;

                      return (
                        <div className="stu-progress-subject-card" key={enrollment.id}>
                          <div className="stu-progress-subject-header">
                            <div className="stu-subject-icon-sm">▧</div>
                            <div>
                              <h4>{getSubjectName(enrollment)}</h4>
                              <span>Teacher: {getTeacherName(enrollment)}</span>
                            </div>
                            <span className="stu-progress-percent-badge">{progress}%</span>
                          </div>

                          <div className="stu-progress-bar-container">
                            <div className="stu-progress-bar-track">
                              <div className="stu-progress-bar-fill" style={{ width: `${progress}%` }} />
                            </div>
                          </div>

                          <div className="stu-progress-subject-stats">
                            <div>
                              <span className="stu-pss-value">{total}</span>
                              <span className="stu-pss-label">Total</span>
                            </div>
                            <div>
                              <span className="stu-pss-value stu-text-green">{completed}</span>
                              <span className="stu-pss-label">Done</span>
                            </div>
                            <div>
                              <span className="stu-pss-value stu-text-orange">{remaining}</span>
                              <span className="stu-pss-label">Left</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="stu-empty-state">
                    <div className="stu-empty-icon">📊</div>
                    <h3>No Progression Data</h3>
                    <p>No subjects enrolled yet. Progress tracking begins when sessions are assigned.</p>
                  </div>
                )}
              </section>
            )}

            {/* =================== SESSION REPORTS =================== */}
            {activeMenu === 'Session Reports' && (
              <section className="student-content">
                <div className="stu-section-heading">
                  <div>
                    <h2>My Session Reports</h2>
                    <p>Teaching summaries and portion coverage submitted by your instructors</p>
                  </div>
                </div>

                {classReports.length === 0 ? (
                  <div className="stu-empty-state">
                    <div className="stu-empty-icon">📝</div>
                    <h3>No Reports Yet</h3>
                    <p>No session reports submitted for your classes yet.</p>
                  </div>
                ) : (
                  <div className="stu-reports-grid">
                    {classReports.map((report) => (
                      <div className="stu-report-card" key={report.id}>
                        <div className="stu-report-card-header">
                          <div>
                            <h4>{report.subject_name || 'Subject'}</h4>
                            <span className="stu-report-meta">
                              Report #{report.id} · Class #{report.scheduled_class}
                            </span>
                          </div>
                          <span className="stu-report-badge">✓ Verified</span>
                        </div>

                        <div className="stu-report-detail-row">
                          <span>Teacher: <strong>{report.teacher_name || 'Instructor'}</strong></span>
                          <span>{report.student_class ? `Class ${report.student_class}` : ''}</span>
                        </div>

                        <div className="stu-report-detail-row">
                          <span>📅 {report.scheduled_date}</span>
                          <span>◷ {report.scheduled_time}</span>
                        </div>

                        <div className="stu-report-body-box">
                          <span className="stu-report-label">Topic Taught:</span>
                          <h5>{report.topic}</h5>
                        </div>

                        <div className="stu-report-body-box">
                          <span className="stu-report-label">Portion Covered:</span>
                          <p>{report.portion_covered}</p>
                        </div>

                        {report.submitted_at && (
                          <div className="stu-report-submitted-at">
                            Submitted on {new Date(report.submitted_at).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* =================== MY PROFILE =================== */}
            {activeMenu === 'My Profile' && (
              <section className="student-content">
                <div className="stu-profile-banner">
                  <div className="stu-profile-avatar">
                    {renderAvatarContent()}
                  </div>
                  <div>
                    <h2>{student?.name || 'Student'}</h2>
                    <p>Student · Tutas Learning Management System</p>
                    <span className="stu-profile-role-badge">Student Account</span>
                  </div>
                </div>

                <div className="stu-profile-panel">
                  <h3>Personal Information</h3>
                  <div className="stu-profile-grid">
                    <div>
                      <span>Full Name</span>
                      <strong>{student?.name || '—'}</strong>
                    </div>
                    <div>
                      <span>Class</span>
                      <strong>{student?.student_class || '—'}</strong>
                    </div>
                    <div>
                      <span>Age</span>
                      <strong>{student?.age || '—'}</strong>
                    </div>
                    <div>
                      <span>Email</span>
                      <strong>{student?.email || '—'}</strong>
                    </div>
                    <div>
                      <span>WhatsApp</span>
                      <strong>{student?.whatsapp_number || '—'}</strong>
                    </div>
                    <div>
                      <span>Alt. Mobile</span>
                      <strong>{student?.alternative_mobile || '—'}</strong>
                    </div>
                  </div>
                </div>

                {student?.address && (
                  <div className="stu-profile-panel">
                    <h3>Address</h3>
                    <p style={{ color: '#475569', lineHeight: '1.6' }}>{student.address}</p>
                  </div>
                )}

                <button type="button" className="stu-profile-logout" onClick={logout}>
                  ↪ Logout from account
                </button>
              </section>
            )}
          </>
        )}
      </main>

      {/* =====================================================================
          VIEW REPORT MODAL
          ===================================================================== */}
      {viewingReport && (
        <div
          className="tutas-report-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('tutas-report-modal-overlay')) {
              setViewingReport(null);
            }
          }}
        >
          <div className="tutas-report-modal-card">
            <div className="tutas-report-modal-header">
              <div>
                <h3>Class Session Report</h3>
                <p>Teaching portion and coverage summary</p>
              </div>
              <button
                type="button"
                className="tutas-report-close-btn"
                onClick={() => setViewingReport(null)}
              >
                ✕
              </button>
            </div>

            <div className="tutas-report-modal-body">
              <div className="tutas-readonly-details-card">
                <div className="tutas-readonly-details-grid">
                  <div className="tutas-readonly-item">
                    <span className="tutas-readonly-label">Subject:</span>
                    <span className="tutas-readonly-value">
                      {viewingReport.subjectName || viewingReport.subject_name}
                    </span>
                  </div>

                  <div className="tutas-readonly-item">
                    <span className="tutas-readonly-label">Teacher:</span>
                    <span className="tutas-readonly-value">
                      {viewingReport.teacherName || viewingReport.teacher_name}
                    </span>
                  </div>

                  <div className="tutas-readonly-item">
                    <span className="tutas-readonly-label">Session Date:</span>
                    <span className="tutas-readonly-value">
                      {viewingReport.scheduledDate || viewingReport.scheduled_date}
                    </span>
                  </div>

                  <div className="tutas-readonly-item">
                    <span className="tutas-readonly-label">Scheduled Time:</span>
                    <span className="tutas-readonly-value">
                      {viewingReport.scheduledTime || viewingReport.scheduled_time}
                    </span>
                  </div>
                </div>
              </div>

              <div className="tutas-report-body-box">
                <span className="tutas-readonly-label">Topic Taught:</span>
                <h4 className="tutas-report-topic-title">{viewingReport.topic}</h4>
              </div>

              <div className="tutas-report-body-box">
                <span className="tutas-readonly-label">Portion Covered:</span>
                <p className="tutas-report-portion-text">{viewingReport.portion_covered}</p>
              </div>
            </div>

            <div className="tutas-report-modal-footer">
              <button
                type="button"
                className="stu-modal-close-btn"
                onClick={() => setViewingReport(null)}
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

export default StudentDashboard;
