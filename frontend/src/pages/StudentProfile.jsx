import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import ScheduleClasses from './ScheduleClasses';
import './StudentProfile.css';

function StudentProfile({
  students = [],
  setStudents,
  teachers = [],
  subjects = [],
  onAddSession,
  scheduledClasses = [],
  setScheduledClasses,
}) {
  const { studentId } = useParams();
  const navigate = useNavigate();

  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Delete Enrollment confirmation modal state
  const [confirmDeleteEnrollment, setConfirmDeleteEnrollment] = useState(null);
  const [deletingEnrollmentId, setDeletingEnrollmentId] = useState(null);

  // Edit Enrollment modal state
  const [editingEnrollment, setEditingEnrollment] = useState(null);
  const [editSubjectId, setEditSubjectId] = useState('');
  const [editTeacherId, setEditTeacherId] = useState('');
  const [editTotalSessions, setEditTotalSessions] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const student = students.find(
    (item) => String(item.id) === String(studentId)
  );

  if (!student) {
    return (
      <div className="student-profile-page">
        <div className="sp-container">
          <button
            type="button"
            className="profile-back-button"
            onClick={() => navigate(-1)}
          >
            ← Back to Students
          </button>
          <div className="sp-empty-card">
            <h2>Student not found</h2>
            <p>Please return to the student list and select a student.</p>
          </div>
        </div>
      </div>
    );
  }

  const enrollments = student.enrollments || [];

  const studentSessions = scheduledClasses.filter((item) => {
    const enrollmentId =
      typeof item.enrollment === 'object' && item.enrollment !== null
        ? item.enrollment.id
        : item.enrollment;
    return enrollments.some((enr) => String(enr.id) === String(enrollmentId));
  });

  const getSubjectName = (subjectIdOrObj) => {
    if (!subjectIdOrObj) return 'Subject';
    if (typeof subjectIdOrObj === 'object' && subjectIdOrObj !== null) {
      return subjectIdOrObj.name || 'Subject';
    }
    return (
      subjects.find((s) => String(s.id) === String(subjectIdOrObj))?.name ||
      'Subject'
    );
  };

  const getTeacherName = (teacherIdOrName) => {
    if (!teacherIdOrName) return 'Not assigned';
    const found = teachers.find((t) => String(t.id) === String(teacherIdOrName));
    return (
      found?.name ||
      (typeof teacherIdOrName === 'string' ? teacherIdOrName : 'Not assigned')
    );
  };

  // Refresh enrollments and classes from Django backend
  const refreshEnrollmentsFromBackend = async () => {
    const [classesRes, enrollmentsRes] = await Promise.all([
      api.get('classes/'),
      api.get('enrollments/'),
    ]);

    if (setScheduledClasses) {
      setScheduledClasses(classesRes.data);
    }

    if (setStudents) {
      setStudents((prevStudents) =>
        prevStudents.map((st) => ({
          ...st,
          enrollments: enrollmentsRes.data
            .filter((enr) => String(enr.student) === String(st.id))
            .map((enr) => ({
              ...enr,
              enrollmentId: enr.id,
              sessionCount: enr.total_sessions,
              attendedSessions: enr.completed_sessions_count || 0,
              scheduledClasses: classesRes.data.filter(
                (cls) => cls.enrollment === enr.id
              ),
            })),
        }))
      );
    }
  };

  // Open Edit Enrollment modal
  const openEditEnrollmentModal = (enrollment) => {
    const subjId =
      typeof enrollment.subject === 'object' && enrollment.subject !== null
        ? enrollment.subject.id
        : enrollment.subject;
    const teaId =
      typeof enrollment.teacher === 'object' && enrollment.teacher !== null
        ? enrollment.teacher.id
        : enrollment.teacher;

    setEditingEnrollment(enrollment);
    setEditSubjectId(subjId ? String(subjId) : '');
    setEditTeacherId(teaId ? String(teaId) : '');
    setEditTotalSessions(
      String(enrollment.sessionCount || enrollment.total_sessions || 1)
    );
    setEditIsActive(enrollment.is_active !== false);
  };

  // Save edited enrollment to Django backend
  const handleSaveEditEnrollment = async (e) => {
    e.preventDefault();
    if (!editingEnrollment) return;

    const totalNum = Number(editTotalSessions);
    if (!editSubjectId || !editTeacherId || !totalNum || totalNum < 1) {
      setFeedback({
        type: 'error',
        message: 'Please select a subject, teacher, and valid number of sessions.',
      });
      return;
    }

    setIsSavingEdit(true);
    setFeedback({ type: '', message: '' });

    try {
      await api.patch(`enrollments/${editingEnrollment.id}/`, {
        subject: Number(editSubjectId),
        teacher: Number(editTeacherId),
        total_sessions: totalNum,
        is_active: editIsActive,
      });
      await refreshEnrollmentsFromBackend();
      setEditingEnrollment(null);
      setFeedback({
        type: 'success',
        message: 'Enrolled subject updated successfully.',
      });
    } catch (error) {
      const msg =
        error.response?.data?.detail ||
        'Unable to update enrolled subject. Please try again.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Delete selected enrollment after confirmation
  const handleConfirmDeleteEnrollment = async () => {
    if (!confirmDeleteEnrollment) return;
    const enrollmentId = confirmDeleteEnrollment.id;
    setDeletingEnrollmentId(enrollmentId);
    setFeedback({ type: '', message: '' });

    try {
      await api.delete(`enrollments/${enrollmentId}/`);
      await refreshEnrollmentsFromBackend();
      setConfirmDeleteEnrollment(null);
      setFeedback({
        type: 'success',
        message: 'Enrolled subject deleted successfully.',
      });
    } catch (error) {
      const msg =
        error.response?.data?.detail ||
        'Unable to delete enrolled subject. Please try again.';
      setFeedback({ type: 'error', message: msg });
    } finally {
      setDeletingEnrollmentId(null);
    }
  };

  const completedCount = studentSessions.filter(
    (s) => s.status?.toLowerCase() === 'completed'
  ).length;
  const totalEnrolledSessions = enrollments.reduce(
    (sum, enr) => sum + Number(enr.sessionCount || enr.total_sessions || 0),
    0
  );

  return (
    <div className="student-profile-page">
      <div className="sp-container">
        {/* Top Navigation Bar */}
        <div className="sp-topbar">
          <button
            type="button"
            className="profile-back-button"
            onClick={() => navigate(-1)}
          >
            ← Back to Students
          </button>
          <span className="sp-brand-pill">Tutas LMS · Student Profile</span>
        </div>

        {/* Hero Profile Banner */}
        <header className="student-profile-header">
          <div className="sp-header-identity">
            <div className="sp-avatar">
              {(student.name || 'S').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="sp-name-row">
                <h1>{student.name}</h1>
                <span className="sp-id-badge">
                  TUT/STU/{String(student.id).padStart(5, '0')}
                </span>
              </div>
              <div className="sp-meta-chips">
                <span className="sp-chip">
                  🎓 Class {student.student_class || student.class || '—'}
                </span>
                <span className="sp-chip">🎂 Age {student.age || '—'}</span>
                <span className="sp-chip">
                  📚 {enrollments.length} Subject{enrollments.length === 1 ? '' : 's'}
                </span>
                <span className="sp-chip">
                  ✅ {completedCount}/{totalEnrolledSessions || studentSessions.length} Completed
                </span>
              </div>
            </div>
          </div>

          <div className="profile-schedule-button">
            <ScheduleClasses
              student={student}
              teachers={teachers}
              subjects={subjects}
              onAddSession={onAddSession}
            />
          </div>
        </header>

        {/* Custom Notification Banner */}
        {feedback.message && (
          <div className={`sp-feedback ${feedback.type}`}>
            <span>
              {feedback.type === 'success' ? '✓' : '⚠️'} {feedback.message}
            </span>
            <button
              type="button"
              onClick={() => setFeedback({ type: '', message: '' })}
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        )}

        {/* Organized Student Details Cards */}
        <section className="student-profile-details">
          <div className="sp-section-head">
            <div>
              <h2>Student Information</h2>
              <p>Academic, contact, and residential details</p>
            </div>
          </div>

          <div className="profile-details-grid">
            <div className="sp-info-card">
              <span className="sp-info-label">WhatsApp Number</span>
              <strong>{student.whatsapp_number || '—'}</strong>
            </div>

            <div className="sp-info-card">
              <span className="sp-info-label">Alternative Mobile</span>
              <strong>{student.alternative_mobile || '—'}</strong>
            </div>

            <div className="sp-info-card">
              <span className="sp-info-label">Email Address</span>
              <strong>{student.email || '—'}</strong>
            </div>

            <div className="sp-info-card">
              <span className="sp-info-label">Class &amp; Age</span>
              <strong>
                Class {student.student_class || student.class || '—'} · Age{' '}
                {student.age || '—'}
              </strong>
            </div>

            <div className="sp-info-card sp-info-card-wide">
              <span className="sp-info-label">Residential Address</span>
              <strong>{student.address || 'Not provided'}</strong>
            </div>
          </div>
        </section>

        {/* Enrolled Subjects Section with Edit & Delete Buttons */}
        <section className="student-profile-sessions">
          <div className="sp-section-head">
            <div>
              <h2>Enrolled Subjects</h2>
              <p>Active tuition packages and session counts</p>
            </div>
          </div>

          {enrollments.length === 0 ? (
            <div className="sp-empty-state">
              <p>No tuition subjects have been assigned to this student yet.</p>
            </div>
          ) : (
            <div className="profile-tuition-grid">
              {enrollments.map((enrollment) => {
                const enrollmentClasses = studentSessions.filter((item) => {
                  const eid =
                    typeof item.enrollment === 'object'
                      ? item.enrollment.id
                      : item.enrollment;
                  return String(eid) === String(enrollment.id);
                });

                const total = Number(
                  enrollment.sessionCount || enrollment.total_sessions || 0
                );
                const completed = enrollmentClasses.filter(
                  (c) => c.status?.toLowerCase() === 'completed'
                ).length;
                const remaining = Math.max(0, total - completed);
                const progress =
                  total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;

                const subjectLabel = getSubjectName(enrollment.subject);

                return (
                  <article className="profile-tuition-card" key={enrollment.id}>
                    <div className="sp-tuition-top">
                      <h3>{subjectLabel}</h3>
                      <span className="sp-progress-pill">{progress}% Done</span>
                    </div>

                    <p className="sp-tuition-teacher">
                      <strong>Teacher:</strong> {getTeacherName(enrollment.teacher)}
                    </p>

                    <div className="sp-tuition-metrics">
                      <div>
                        <span>Total</span>
                        <strong>{total}</strong>
                      </div>
                      <div>
                        <span>Completed</span>
                        <strong className="sp-green">{completed}</strong>
                      </div>
                      <div>
                        <span>Remaining</span>
                        <strong className="sp-orange">{remaining}</strong>
                      </div>
                    </div>

                    <div className="sp-progress-track">
                      <div
                        className="sp-progress-fill"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="sp-tuition-actions">
                      <button
                        type="button"
                        className="sp-btn-edit"
                        onClick={() => openEditEnrollmentModal(enrollment)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="sp-btn-delete"
                        disabled={deletingEnrollmentId === enrollment.id}
                        onClick={() =>
                          setConfirmDeleteEnrollment({
                            ...enrollment,
                            subjectLabel,
                          })
                        }
                      >
                        {deletingEnrollmentId === enrollment.id
                          ? 'Deleting...'
                          : 'Delete'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Custom Confirmation Popup for Deleting Enrollment */}
      {confirmDeleteEnrollment && (
        <div
          className="sp-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('sp-modal-overlay')) {
              setConfirmDeleteEnrollment(null);
            }
          }}
        >
          <div className="sp-modal-card sp-modal-sm">
            <div className="sp-modal-header">
              <h3>Confirm Delete Enrollment</h3>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setConfirmDeleteEnrollment(null)}
              >
                ✕
              </button>
            </div>
            <div className="sp-modal-body">
              <p className="sp-confirm-text">
                Are you sure you want to delete the{' '}
                <strong>{confirmDeleteEnrollment.subjectLabel}</strong> enrollment for{' '}
                <strong>{student.name}</strong>?
              </p>
              <p className="sp-confirm-sub">
                Only this enrolled subject and its associated classes will be removed. Student details and other enrolled subjects will not be affected.
              </p>
            </div>
            <div className="sp-modal-footer">
              <button
                type="button"
                className="sp-btn-cancel"
                onClick={() => setConfirmDeleteEnrollment(null)}
                disabled={deletingEnrollmentId !== null}
              >
                Cancel
              </button>
              <button
                type="button"
                className="sp-btn-danger-solid"
                onClick={handleConfirmDeleteEnrollment}
                disabled={deletingEnrollmentId !== null}
              >
                {deletingEnrollmentId !== null ? 'Deleting...' : 'Delete Enrollment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Enrollment Modal */}
      {editingEnrollment && (
        <div
          className="sp-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('sp-modal-overlay')) {
              setEditingEnrollment(null);
            }
          }}
        >
          <div className="sp-modal-card">
            <div className="sp-modal-header">
              <h3>Edit Enrolled Subject</h3>
              <button
                type="button"
                className="sp-modal-close"
                onClick={() => setEditingEnrollment(null)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSaveEditEnrollment}>
              <div className="sp-modal-body">
                <div className="sp-form-group">
                  <label>Subject *</label>
                  <select
                    value={editSubjectId}
                    onChange={(e) => setEditSubjectId(e.target.value)}
                    required
                  >
                    <option value="">Select Subject</option>
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sp-form-group">
                  <label>Teacher *</label>
                  <select
                    value={editTeacherId}
                    onChange={(e) => setEditTeacherId(e.target.value)}
                    required
                  >
                    <option value="">Select Teacher</option>
                    {teachers.map((tea) => (
                      <option key={tea.id} value={tea.id}>
                        {tea.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sp-form-row">
                  <div className="sp-form-group">
                    <label>Total Sessions *</label>
                    <input
                      type="number"
                      min="1"
                      value={editTotalSessions}
                      onChange={(e) => setEditTotalSessions(e.target.value)}
                      required
                    />
                  </div>

                  <div className="sp-form-group">
                    <label>Status</label>
                    <select
                      value={editIsActive ? 'active' : 'inactive'}
                      onChange={(e) =>
                        setEditIsActive(e.target.value === 'active')
                      }
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="sp-modal-footer">
                <button
                  type="button"
                  className="sp-btn-cancel"
                  onClick={() => setEditingEnrollment(null)}
                  disabled={isSavingEdit}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="sp-btn-primary"
                  disabled={isSavingEdit}
                >
                  {isSavingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentProfile;
