import React, { useState, useEffect, useRef } from 'react';
import './ScheduleClasses.css';

const DAYS_OF_WEEK = [
  { full: 'Monday', short: 'Mon', sub: 'Mo' },
  { full: 'Tuesday', short: 'Tue', sub: 'Tu' },
  { full: 'Wednesday', short: 'Wed', sub: 'We' },
  { full: 'Thursday', short: 'Thu', sub: 'Th' },
  { full: 'Friday', short: 'Fri', sub: 'Fr' },
  { full: 'Saturday', short: 'Sat', sub: 'Sa' },
  { full: 'Sunday', short: 'Sun', sub: 'Su' },
];

const PRESET_SESSIONS = [4, 8, 12, 16, 24];

function ScheduleClasses({ student, teachers = [], subjects = [], onAddSession }) {
  const [showForm, setShowForm] = useState(false);

  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [sessionCount, setSessionCount] = useState('1');
  const [googleMeetLink, setGoogleMeetLink] = useState('');

  const [sessionSchedules, setSessionSchedules] = useState({
    selectedDays: [],
    startDate: '',
    endDate: '',
    startTime: '',
    endTime: '',
  });

  const [error, setError] = useState('');
  const overlayRef = useRef(null);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && showForm) {
        setShowForm(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showForm]);

  // Calculate Auto End Date
  const calculateEndDate = () => {
    if (
      !sessionSchedules.startDate ||
      sessionSchedules.selectedDays.length === 0 ||
      !sessionCount ||
      Number(sessionCount) <= 0
    ) {
      return '';
    }

    const date = new Date(`${sessionSchedules.startDate}T00:00:00`);
    let count = 0;

    while (count < Number(sessionCount)) {
      const dayName = date.toLocaleDateString('en-US', {
        weekday: 'long',
      });

      if (sessionSchedules.selectedDays.includes(dayName)) {
        count++;
      }

      if (count < Number(sessionCount)) {
        date.setDate(date.getDate() + 1);
      }
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  };

  const calculatedEndDate = calculateEndDate();

  // Format date helper for human-readable display
  const formatFriendlyDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(`${dateStr}T00:00:00`);
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Calculate duration between startTime and endTime
  const getSessionDuration = () => {
    if (!sessionSchedules.startTime || !sessionSchedules.endTime) return null;
    const [sh, sm] = sessionSchedules.startTime.split(':').map(Number);
    const [eh, em] = sessionSchedules.endTime.split(':').map(Number);
    const diff = (eh * 60 + em) - (sh * 60 + sm);
    if (diff <= 0) return { valid: false, text: 'End time must be after start time' };
    const hours = Math.floor(diff / 60);
    const mins = diff % 60;
    const parts = [];
    if (hours > 0) parts.push(`${hours} hr${hours > 1 ? 's' : ''}`);
    if (mins > 0) parts.push(`${mins} min${mins > 1 ? 's' : ''}`);
    return { valid: true, text: parts.join(' ') };
  };

  const durationInfo = getSessionDuration();

  const resetForm = () => {
    setSelectedSubject('');
    setSelectedTeacher('');
    setSessionCount('1');
    setGoogleMeetLink('');

    setSessionSchedules({
      selectedDays: [],
      startDate: '',
      endDate: '',
      startTime: '',
      endTime: '',
    });

    setError('');
  };

  const toggleDay = (dayName) => {
    setSessionSchedules((prev) => {
      const exists = prev.selectedDays.includes(dayName);
      return {
        ...prev,
        selectedDays: exists
          ? prev.selectedDays.filter((d) => d !== dayName)
          : [...prev.selectedDays, dayName],
      };
    });
  };

  const selectWeekdays = () => {
    setSessionSchedules((prev) => ({
      ...prev,
      selectedDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    }));
  };

  const selectAllDays = () => {
    setSessionSchedules((prev) => ({
      ...prev,
      selectedDays: DAYS_OF_WEEK.map((d) => d.full),
    }));
  };

  const clearDays = () => {
    setSessionSchedules((prev) => ({
      ...prev,
      selectedDays: [],
    }));
  };

  const handleStepCount = (delta) => {
    const current = parseInt(sessionCount, 10) || 1;
    const nextVal = Math.max(1, current + delta);
    setSessionCount(String(nextVal));
  };

  const handleScheduleClass = (e) => {
    e.preventDefault();

    if (!selectedTeacher || !selectedSubject) {
      setError('Please select both a teacher and subject.');
      return;
    }

    if (sessionSchedules.selectedDays.length === 0) {
      setError('Please select at least one tuition day.');
      return;
    }

    if (!sessionSchedules.startDate) {
      setError('Please choose a starting date.');
      return;
    }

    if (!sessionSchedules.startTime || !sessionSchedules.endTime) {
      setError('Please set both start time and end time.');
      return;
    }

    if (sessionSchedules.endTime <= sessionSchedules.startTime) {
      setError('End time must be later than start time.');
      return;
    }

    const calculatedEnd = calculateEndDate();

    const newSession = {
      id: Date.now(),
      studentId: student.id,
      studentName: student.name,
      subject: selectedSubject,
      teacher: selectedTeacher,
      sessionCount: Number(sessionCount),
      attendedSessions: 0,
      googleMeetLink,
      date: sessionSchedules.startDate,
      time: sessionSchedules.startTime,
      endTime: sessionSchedules.endTime,
      sessions: {
        ...sessionSchedules,
        endDate: calculatedEnd,
      },
    };

    onAddSession(newSession);
    resetForm();
    setShowForm(false);
  };

  // Filter subjects based on selected teacher
  const filteredSubjects = subjects.filter((subject) => {
    return (
      !selectedTeacher ||
      (subject.teachers || []).some(
        (item) => String(typeof item === 'object' ? item.id : item) === String(selectedTeacher)
      )
    );
  });

  const selectedTeacherObj = teachers.find(
    (t) => String(t.id) === String(selectedTeacher)
  );

  return (
    <div className="sc-container">
      <button
        type="button"
        className={`sc-trigger-btn ${showForm ? 'active' : ''}`}
        onClick={() => {
          setError('');
          setShowForm((prev) => !prev);
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <line x1="12" y1="14" x2="12" y2="18" />
          <line x1="10" y1="16" x2="14" y2="16" />
        </svg>
        {showForm ? 'Close Scheduler' : '+ Add Session'}
      </button>

      {showForm && (
        <div
          className="sc-modal-overlay"
          ref={overlayRef}
          onClick={(e) => {
            if (e.target === overlayRef.current) {
              setShowForm(false);
            }
          }}
        >
          <div className="sc-modal-card">
            {/* Header */}
            <div className="sc-modal-header">
              <div className="sc-header-left">
                <div className="sc-header-icon">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                    <path d="M8 14h.01" />
                    <path d="M12 14h.01" />
                    <path d="M16 14h.01" />
                    <path d="M8 18h.01" />
                    <path d="M12 18h.01" />
                    <path d="M16 18h.01" />
                  </svg>
                </div>
                <div className="sc-header-titles">
                  <h2>Schedule Tuition Session</h2>
                  <p className="sc-header-subtitle">
                    Assigning classes for{' '}
                    <span className="sc-student-tag">{student.name}</span>
                    {student.student_class || student.class ? (
                      <span>• Class {student.student_class || student.class}</span>
                    ) : null}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="sc-close-btn"
                onClick={() => setShowForm(false)}
                title="Close (Esc)"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleScheduleClass} className="sc-modal-body">
              {/* Row 1: Teacher & Subject Dropdowns */}
              <div className="sc-grid-2">
                <div className="sc-form-group">
                  <label className="sc-label">
                    <span>
                      Select Teacher <span className="sc-label-required">*</span>
                    </span>
                  </label>
                  <div className="sc-input-box">
                    <span className="sc-input-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </span>
                    <select
                      className="sc-select"
                      value={selectedTeacher}
                      onChange={(e) => {
                        setSelectedTeacher(e.target.value);
                        setSelectedSubject('');
                      }}
                      required
                    >
                      <option value="">Choose a teacher</option>
                      {teachers.map((teacher) => (
                        <option key={teacher.id} value={String(teacher.id)}>
                          {teacher.name}
                        </option>
                      ))}
                    </select>
                    <span className="sc-input-chevron">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </span>
                  </div>
                </div>

                <div className="sc-form-group">
                  <label className="sc-label">
                    <span>
                      Select Subject <span className="sc-label-required">*</span>
                    </span>
                    {selectedTeacher && (
                      <span className="sc-label-hint">
                        {filteredSubjects.length} available
                      </span>
                    )}
                  </label>
                  <div className="sc-input-box">
                    <span className="sc-input-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                      </svg>
                    </span>
                    <select
                      className="sc-select"
                      value={selectedSubject}
                      onChange={(e) => setSelectedSubject(e.target.value)}
                      required
                    >
                      <option value="">
                        {selectedTeacher ? 'Choose a subject' : 'Select teacher first'}
                      </option>
                      {filteredSubjects.map((subject) => (
                        <option key={subject.id} value={subject.name}>
                          {subject.name}
                        </option>
                      ))}
                    </select>
                    <span className="sc-input-chevron">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>

              {/* Row 2: Number of Sessions (Custom Stepper + Quick Presets) */}
              <div className="sc-form-group">
                <label className="sc-label">
                  <span>
                    Number of Sessions <span className="sc-label-required">*</span>
                  </span>
                  <span className="sc-label-hint">Total classes to conduct</span>
                </label>
                <div className="sc-stepper-row">
                  <div className="sc-stepper">
                    <button
                      type="button"
                      className="sc-stepper-btn"
                      onClick={() => handleStepCount(-1)}
                      disabled={Number(sessionCount) <= 1}
                      title="Decrease sessions"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </button>
                    <input
                      type="number"
                      min="1"
                      className="sc-stepper-val"
                      value={sessionCount}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || Number(val) >= 0) {
                          setSessionCount(val);
                        }
                      }}
                      required
                    />
                    <button
                      type="button"
                      className="sc-stepper-btn"
                      onClick={() => handleStepCount(1)}
                      title="Increase sessions"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                    </button>
                  </div>

                  <div className="sc-presets-wrap">
                    {PRESET_SESSIONS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className={`sc-preset-chip ${Number(sessionCount) === preset ? 'active' : ''}`}
                        onClick={() => setSessionCount(String(preset))}
                      >
                        {preset} Classes
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Row 3: Tuition Days (Pill Selector) */}
              <div className="sc-days-card">
                <div className="sc-days-header">
                  <label className="sc-label" style={{ margin: 0 }}>
                    <span>
                      Tuition Days <span className="sc-label-required">*</span>
                    </span>
                  </label>
                  <div className="sc-days-actions">
                    <button
                      type="button"
                      className="sc-action-link"
                      onClick={selectWeekdays}
                    >
                      Weekdays (Mon-Fri)
                    </button>
                    <button
                      type="button"
                      className="sc-action-link"
                      onClick={selectAllDays}
                    >
                      All
                    </button>
                    {sessionSchedules.selectedDays.length > 0 && (
                      <button
                        type="button"
                        className="sc-action-link muted"
                        onClick={clearDays}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="sc-days-pill-grid">
                  {DAYS_OF_WEEK.map((day) => {
                    const isSelected = sessionSchedules.selectedDays.includes(day.full);
                    return (
                      <button
                        type="button"
                        key={day.full}
                        className={`sc-day-pill ${isSelected ? 'active' : ''}`}
                        onClick={() => toggleDay(day.full)}
                        title={day.full}
                      >
                        <span className="sc-day-code">{day.short}</span>
                        <span className="sc-day-sub">{day.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row 4: Start Date & Ending Date (Side-by-side) */}
              <div className="sc-grid-2">
                <div className="sc-form-group">
                  <label className="sc-label">
                    <span>
                      Starting Date <span className="sc-label-required">*</span>
                    </span>
                  </label>
                  <div className="sc-input-box">
                    <span className="sc-input-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                      </svg>
                    </span>
                    <input
                      type="date"
                      className="sc-input"
                      value={sessionSchedules.startDate}
                      onChange={(e) =>
                        setSessionSchedules((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="sc-form-group">
                  <label className="sc-label">
                    <span>Ending Date</span>
                    <span className="sc-calculated-badge">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                      </svg>
                      Auto-calculated
                    </span>
                  </label>
                  <div className={`sc-calculated-box ${calculatedEndDate ? 'has-val' : ''}`}>
                    {calculatedEndDate ? (
                      <div className="sc-calculated-content">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span>{formatFriendlyDate(calculatedEndDate)}</span>
                      </div>
                    ) : (
                      <span className="sc-calculated-empty">
                        Pick start date &amp; days to compute
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Row 5: Time Slots (Start Time & End Time) */}
              <div className="sc-grid-2">
                <div className="sc-form-group">
                  <label className="sc-label">
                    <span>
                      Start Time <span className="sc-label-required">*</span>
                    </span>
                  </label>
                  <div className="sc-input-box">
                    <span className="sc-input-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                    </span>
                    <input
                      type="time"
                      className="sc-input"
                      value={sessionSchedules.startTime}
                      onChange={(e) =>
                        setSessionSchedules((prev) => ({
                          ...prev,
                          startTime: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="sc-form-group">
                  <label className="sc-label">
                    <span>
                      End Time <span className="sc-label-required">*</span>
                    </span>
                    {durationInfo && durationInfo.valid && (
                      <span className="sc-time-duration">
                        ⚡ {durationInfo.text}
                      </span>
                    )}
                  </label>
                  <div className="sc-input-box">
                    <span className="sc-input-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                    </span>
                    <input
                      type="time"
                      className="sc-input"
                      value={sessionSchedules.endTime}
                      onChange={(e) =>
                        setSessionSchedules((prev) => ({
                          ...prev,
                          endTime: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  {durationInfo && !durationInfo.valid && (
                    <span className="sc-time-duration error">
                      {durationInfo.text}
                    </span>
                  )}
                </div>
              </div>

              {/* Row 6: Google Meet Link (Optional) */}
              <div className="sc-form-group">
                <label className="sc-label">
                  <span>Google Meet Link</span>
                  <span className="sc-label-hint">Optional</span>
                </label>
                <div className="sc-input-box">
                  <span className="sc-input-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 7l-7 5 7 5V7z" />
                      <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                    </svg>
                  </span>
                  <input
                    type="url"
                    className="sc-input"
                    placeholder="https://meet.google.com/xxx-xxxx-xxx"
                    value={googleMeetLink}
                    onChange={(e) => setGoogleMeetLink(e.target.value)}
                  />
                </div>
                {googleMeetLink && (
                  <a
                    href={googleMeetLink}
                    target="_blank"
                    rel="noreferrer"
                    className="sc-meet-test-link"
                  >
                    🔗 Test link in new tab ↗
                  </a>
                )}
              </div>

              {/* Live Session Summary Card */}
              {(selectedSubject || sessionSchedules.selectedDays.length > 0) && (
                <div className="sc-summary-card">
                  <div className="sc-summary-title">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                    Session Overview
                  </div>
                  <div className="sc-summary-grid">
                    <div className="sc-summary-item">
                      <span>Subject &amp; Tutor</span>
                      <span>
                        {selectedSubject || '—'}{' '}
                        {selectedTeacherObj ? `(${selectedTeacherObj.name})` : ''}
                      </span>
                    </div>
                    <div className="sc-summary-item">
                      <span>Schedule Days</span>
                      <span>
                        {sessionSchedules.selectedDays.length > 0
                          ? sessionSchedules.selectedDays
                              .map((d) => d.slice(0, 3))
                              .join(', ')
                          : '—'}
                      </span>
                    </div>
                    <div className="sc-summary-item">
                      <span>Sessions &amp; Duration</span>
                      <span>
                        {sessionCount} Classes
                        {durationInfo?.valid ? ` • ${durationInfo.text}/class` : ''}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="sc-error-banner">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {/* Footer Actions */}
              <div className="sc-modal-footer">
                <button
                  type="button"
                  className="sc-btn-cancel"
                  onClick={() => {
                    resetForm();
                    setShowForm(false);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="sc-btn-submit">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Save &amp; Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ScheduleClasses;
