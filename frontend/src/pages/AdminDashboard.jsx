import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useFeedback } from '../components/FeedbackProvider';
import './AdminDashboard.css';

function AdminDashboard({
  scheduledClasses = [],
  setScheduledClasses,
  teachers = [],
  setTeachers,
  students = [],
  setStudents,
  subjects = [],
  setSubjects,
  currentUser,
  handleLogout: propLogout
}) {
  const navigate = useNavigate();
  const { notify, confirm } = useFeedback();

  // Active Sidebar Menu: Default to 'Home' (Main Dashboard)
  const [activeMenu, setActiveMenu] = useState('Home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSessionTab, setActiveSessionTab] = useState('Active');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [searchQuery, setSearchQuery] = useState('');

  // Reschedule Modal State
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [selectedSessionForReschedule, setSelectedSessionForReschedule] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newStartTime, setNewStartTime] = useState('');
  const [newEndTime, setNewEndTime] = useState('');
  const [newMeetLink, setNewMeetLink] = useState('');
  const [isSubmittingReschedule, setIsSubmittingReschedule] = useState(false);

  // Request / Add Session Modal State
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [reqStudentId, setReqStudentId] = useState('');
  const [reqTeacherId, setReqTeacherId] = useState('');
  const [reqSubjectName, setReqSubjectName] = useState('');
  const [reqSessionCount, setReqSessionCount] = useState('4');
  const [reqStartDate, setReqStartDate] = useState('');
  const [reqStartTime, setReqStartTime] = useState('11:30');
  const [reqEndTime, setReqEndTime] = useState('12:30');
  const [reqMeetLink, setReqMeetLink] = useState('');
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  // Wallet Top-Up Modal State (Requirement 3 & 4)
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [walletSelectedStudent, setWalletSelectedStudent] = useState(null);
  const [walletSelectedEnrollmentId, setWalletSelectedEnrollmentId] = useState('');
  const [walletAddCredits, setWalletAddCredits] = useState(4);
  const [walletPaymentNote, setWalletPaymentNote] = useState('');
  const [isSubmittingWallet, setIsSubmittingWallet] = useState(false);
  const [walletLedger, setWalletLedger] = useState([]);

  // Class Reports State (Requirement 7: Admin viewing all session reports)
  const [classReports, setClassReports] = useState([]);
  const [selectedReportForView, setSelectedReportForView] = useState(null);
  const [showViewReportModal, setShowViewReportModal] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    const fetchAdminReports = async () => {
      try {
        const res = await api.get('reports/');
        if (Array.isArray(res.data)) {
          setClassReports(res.data);
        }
      } catch (err) {
        // Reports list remains empty if unavailable
      }
    };
    fetchAdminReports();
  }, []);

  // Student CRUD states (preserved from existing code)
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [editStudent, setEditStudent] = useState(null);
  const [studentAge, setStudentAge] = useState('');
  const [studentGender, setStudentGender] = useState('not_specified');
  const [studentWhatsApp, setStudentWhatsApp] = useState('');
  const [studentAlternativeMobile, setStudentAlternativeMobile] = useState('');
  const [studentAddress, setStudentAddress] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [studentFormErrors, setStudentFormErrors] = useState({});
  const [isSavingStudent, setIsSavingStudent] = useState(false);
  const [usersSubTab, setUsersSubTab] = useState('students'); // 'students' or 'teachers'

  // Teacher CRUD states
  const [showTeacherForm, setShowTeacherForm] = useState(false);
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [teacherSubjects, setTeacherSubjects] = useState([]);
  const [editTeacher, setEditTeacher] = useState(null);
  const [teacherSaving, setTeacherSaving] = useState(false);
  const [teacherError, setTeacherError] = useState('');
  const [deletingTeacherId, setDeletingTeacherId] = useState(null);

  // Chat states
  const [chatContacts, setChatContacts] = useState([]);
  const [selectedChatUser, setSelectedChatUser] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatSearch, setChatSearch] = useState('');
  const [chatRoleFilter, setChatRoleFilter] = useState('all');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const chatMessagesEndRef = useRef(null);

  // Subject CRUD states (preserved from existing code)
  const [subjectName, setSubjectName] = useState('');
  const [editSubject, setEditSubject] = useState(null);

  const fetchChatContacts = useCallback(async () => {
    if (!localStorage.getItem('token')) return;
    try {
      const res = await api.get('accounts/chat-contacts/');
      if (Array.isArray(res.data)) {
        setChatContacts(res.data);
      }
    } catch (err) {
      // Keep existing contacts if polling fails
    }
  }, []);

  const fetchChatMessages = useCallback(async (userId, silent = false) => {
    if (!userId) return;
    if (!silent) setChatLoading(true);
    setChatError('');
    try {
      const res = await api.get(`accounts/messages/?user_id=${userId}`);
      if (Array.isArray(res.data)) {
        setChatMessages(res.data);
        setChatContacts((prev) =>
          prev.map((c) => (c.id === userId ? { ...c, unread_count: 0 } : c))
        );
      }
    } catch (err) {
      if (!silent) {
        setChatError('Unable to load chat messages.');
      }
    } finally {
      if (!silent) setChatLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChatContacts();
  }, [fetchChatContacts]);

  useEffect(() => {
    if (activeMenu !== 'Chat') return;
    const interval = setInterval(() => {
      fetchChatContacts();
      if (selectedChatUser) {
        fetchChatMessages(selectedChatUser.id, true);
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [activeMenu, selectedChatUser, fetchChatContacts, fetchChatMessages]);

  useEffect(() => {
    if (activeMenu === 'Chat' && chatMessagesEndRef.current) {
      chatMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, activeMenu]);

  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    if (!selectedChatUser || !chatInput.trim() || chatSending) return;
    setChatSending(true);
    setChatError('');
    try {
      const res = await api.post('accounts/messages/', {
        recipient: selectedChatUser.id,
        message: chatInput.trim(),
      });
      setChatMessages((prev) => [...prev, res.data]);
      setChatContacts((prev) =>
        prev.map((c) =>
          c.id === selectedChatUser.id
            ? {
                ...c,
                last_message: res.data.message,
                last_message_time: res.data.created_at,
              }
            : c
        )
      );
      setChatInput('');
    } catch (err) {
      const msg =
        err.response?.data?.detail || 'Unable to send message. Please try again.';
      setChatError(msg);
    } finally {
      setChatSending(false);
    }
  };

  const totalUnreadChat = chatContacts.reduce(
    (sum, c) => sum + (c.unread_count || 0),
    0
  );

  const handleSelectMenu = (menuName) => {
    setActiveMenu(menuName);
    setMobileMenuOpen(false);
  };

  // Logout handler
  const handleLogout = () => {
    if (propLogout) {
      propLogout();
    }
    navigate('/login');
  };

  // -------------------------------------------------------------------------
  // DATA NORMALIZATION: Build sessions matching the reference image layout
  // -------------------------------------------------------------------------
  const normalizedSessions = scheduledClasses.map((item) => {
    const enrollmentId =
      typeof item.enrollment === 'object' && item.enrollment !== null
        ? item.enrollment.id
        : item.enrollment;

    let student = null;
    let enrollment = null;
    for (const s of students) {
      const en = (s.enrollments || []).find(
        (e) => String(e.id || e.enrollmentId) === String(enrollmentId)
      );
      if (en) {
        student = s;
        enrollment = en;
        break;
      }
    }

    if (!student && item.studentId) {
      student = students.find((s) => String(s.id) === String(item.studentId));
    }

    if (students.length > 0 && !student) {
      return null;
    }

    const teacherId = item.teacher || enrollment?.teacher;
    const teacher = teachers.find((t) => String(t.id) === String(teacherId));

    const subjectId = enrollment?.subject?.id || enrollment?.subject || item.subject;
    const subjectObj = subjects.find(
      (s) => String(s.id) === String(subjectId) || s.name === item.subject
    );
    const subjectName =
      subjectObj?.name ||
      (typeof enrollment?.subject === 'object' ? enrollment.subject.name : '') ||
      item.subject ||
      'Subject';

    const totalSessions = Number(
      enrollment?.sessionCount || enrollment?.total_sessions || item.sessionCount || 10
    );
    const attended = Number(enrollment?.attendedSessions || 0);
    const remaining = Math.max(0, totalSessions - attended);
    const isLowBalance = remaining <= 1;

    return {
      classId: item.id,
      hexId: `ID _${(item.id || 0).toString(16).padStart(4, '0')}`,
      rawItem: item,
      student,
      studentName: student?.name || item.studentName || 'Student',
      studentCode: `TUT/STU/${String(student?.id || item.id || '01').padStart(5, '0')}`,
      studentClass: student?.student_class || student?.class || '10',
      teacher,
      teacherName: teacher?.name || item.teacherName || 'Teacher',
      teacherCode: `TUT/TEA/${String(teacher?.id || '01').padStart(5, '0')}`,
      subjectName,
      scheduledDate: item.scheduled_date || item.date || '',
      startTime: item.start_time || item.time || '',
      endTime: item.end_time || item.endTime || '',
      meetLink: item.meet_link || item.googleMeetLink || '',
      status: item.status || 'scheduled',
      enrollmentId,
      enrollment,
      totalSessions,
      attendedSessions: attended,
      remainingSessions: remaining,
      isLowBalance,
    };
  }).filter(Boolean);

  // Also include any enrollments without scheduled class entries so they appear
  students.forEach((student) => {
    (student.enrollments || []).forEach((enrollment) => {
      const hasClass = scheduledClasses.some((c) => {
        const cEnId = typeof c.enrollment === 'object' ? c.enrollment?.id : c.enrollment;
        return String(cEnId) === String(enrollment.id || enrollment.enrollmentId);
      });
      if (!hasClass) {
        const teacher = teachers.find((t) => String(t.id) === String(enrollment.teacher));
        const subjectObj = subjects.find(
          (s) => String(s.id) === String(enrollment.subject?.id || enrollment.subject)
        );
        const totalSessions = Number(enrollment.sessionCount || enrollment.total_sessions || 8);
        const attended = Number(enrollment.attendedSessions || 0);
        const remaining = Math.max(0, totalSessions - attended);
        normalizedSessions.push({
          classId: `en-${enrollment.id}`,
          hexId: `ID _${(enrollment.id || 1).toString(16).padStart(4, '0')}`,
          rawItem: null,
          student,
          studentName: student.name,
          studentCode: `TUT/STU/${String(student.id).padStart(5, '0')}`,
          studentClass: student.student_class || student.class || '10',
          teacher,
          teacherName: teacher?.name || 'Assigned Tutor',
          teacherCode: `TUT/TEA/${String(teacher?.id || '01').padStart(5, '0')}`,
          subjectName: subjectObj?.name || 'Subject',
          scheduledDate: enrollment.date || '2026-11-24',
          startTime: enrollment.time || '11:30:00',
          endTime: enrollment.endTime || '12:30:00',
          meetLink: enrollment.googleMeetLink || '',
          status: 'scheduled',
          enrollmentId: enrollment.id,
          enrollment,
          totalSessions,
          attendedSessions: attended,
          remainingSessions: remaining,
          isLowBalance: remaining <= 1,
        });
      }
    });
  });

  // Helpers for date and time formatting
  const formatScheduleDate = (dateStr) => {
    if (!dateStr) return 'Date TBD';
    try {
      const d = new Date(`${dateStr}T00:00:00`);
      return d.toLocaleDateString('en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const formatTimeRange = (startTime, endTime) => {
    if (!startTime) return 'Time not set';
    try {
      const formatSingle = (t) => {
        const [h, m] = t.split(':').map(Number);
        const period = h >= 12 ? 'PM' : 'AM';
        const hour12 = h % 12 || 12;
        const minStr = String(m || 0).padStart(2, '0');
        return `${hour12}:${minStr} ${period}`;
      };
      const s = formatSingle(startTime);
      if (!endTime) return s;
      const e = formatSingle(endTime);
      return `${s} – ${e}`;
    } catch {
      return `${startTime} – ${endTime || ''}`;
    }
  };

  // -------------------------------------------------------------------------
  // FILTERING LOGIC: Tabs (Active, Action, Low Balance, Upcoming, etc.)
  // -------------------------------------------------------------------------
  const filteredSessions = normalizedSessions.filter((session) => {
    // Search query filter
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      const matchName = session.studentName.toLowerCase().includes(q);
      const matchTeacher = session.teacherName.toLowerCase().includes(q);
      const matchSubject = session.subjectName.toLowerCase().includes(q);
      const matchId = session.hexId.toLowerCase().includes(q);
      if (!matchName && !matchTeacher && !matchSubject && !matchId) {
        return false;
      }
    }

    // Tab filter
    if (activeSessionTab === 'Active') {
      return session.status === 'scheduled' || session.status === 'started';
    }
    if (activeSessionTab === 'Action') {
      return session.isLowBalance || !session.meetLink;
    }
    if (activeSessionTab === 'Low Balance') {
      return session.isLowBalance;
    }
    if (activeSessionTab === 'Upcoming') {
      return session.status === 'scheduled';
    }
    if (activeSessionTab === 'Pending') {
      return !session.meetLink || session.status === 'pending';
    }
    if (activeSessionTab === 'Completed') {
      return session.status === 'completed';
    }
    if (activeSessionTab === 'Meets') {
      return Boolean(session.meetLink);
    }
    return true;
  });

  // Tab counts
  const tabCounts = {
    Active: normalizedSessions.filter((s) => s.status === 'scheduled' || s.status === 'started').length,
    Action: normalizedSessions.filter((s) => s.isLowBalance || !s.meetLink).length,
    'Low Balance': normalizedSessions.filter((s) => s.isLowBalance).length,
    Upcoming: normalizedSessions.filter((s) => s.status === 'scheduled').length,
    Pending: normalizedSessions.filter((s) => !s.meetLink).length,
    Completed: normalizedSessions.filter((s) => s.status === 'completed').length,
    Meets: normalizedSessions.filter((s) => Boolean(s.meetLink)).length,
  };

  // -------------------------------------------------------------------------
  // RESCHEDULE FUNCTIONALITY
  // -------------------------------------------------------------------------
  const openRescheduleModal = (session) => {
    setSelectedSessionForReschedule(session);
    setNewDate(session.scheduledDate || '');
    setNewStartTime(session.startTime ? session.startTime.slice(0, 5) : '11:30');
    setNewEndTime(session.endTime ? session.endTime.slice(0, 5) : '12:30');
    setNewMeetLink(session.meetLink || '');
    setRescheduleModalOpen(true);
  };

  const handleSaveReschedule = async (e) => {
    e.preventDefault();
    if (!selectedSessionForReschedule) return;
    setIsSubmittingReschedule(true);

    try {
      const classId = selectedSessionForReschedule.classId;

      // If it's a real scheduled class in Django
      if (typeof classId === 'number' || !String(classId).startsWith('en-')) {
        await api.patch(`classes/${classId}/`, {
          scheduled_date: newDate,
          start_time: newStartTime,
          end_time: newEndTime,
          meet_link: newMeetLink,
        });

        // Update local state
        setScheduledClasses((prev) =>
          prev.map((c) =>
            c.id === classId
              ? {
                ...c,
                scheduled_date: newDate,
                start_time: newStartTime,
                end_time: newEndTime,
                meet_link: newMeetLink,
              }
              : c
          )
        );
      } else {
        // Fallback for enrollment-derived session
        notify.info('Session rescheduled locally!');
      }

      setRescheduleModalOpen(false);
      notify.success('Class rescheduled successfully!');
    } catch (err) {
      notify.error(err.response?.data?.detail || 'Failed to reschedule class. Please try again.');
    } finally {
      setIsSubmittingReschedule(false);
    }
  };

  // -------------------------------------------------------------------------
  // REQUEST / SCHEDULE SESSION FUNCTIONALITY
  // -------------------------------------------------------------------------
  const handleCreateRequestSession = async (e) => {
    e.preventDefault();
    if (!reqStudentId || !reqTeacherId || !reqSubjectName) {
      notify.error('Please fill in student, teacher, and subject.');
      return;
    }
    setIsSubmittingRequest(true);

    try {
      const subjectObj = subjects.find((s) => s.name === reqSubjectName);

      // 1. Create Enrollment in Django
      const enrollmentRes = await api.post('enrollments/', {
        student: Number(reqStudentId),
        subject: subjectObj?.id || 1,
        teacher: Number(reqTeacherId),
        total_sessions: Number(reqSessionCount),
        is_active: true,
      });

      const newEnrollmentId = enrollmentRes.data.id;

      // 2. Create the first scheduled class
      const classRes = await api.post('classes/', {
        enrollment: newEnrollmentId,
        scheduled_date: reqStartDate,
        start_time: reqStartTime,
        end_time: reqEndTime,
        meet_link: reqMeetLink,
        status: 'scheduled',
      });

      // 3. Update React state
      setScheduledClasses((prev) => [...prev, classRes.data]);

      // Update student enrollment in state
      setStudents((prev) =>
        prev.map((st) =>
          String(st.id) === String(reqStudentId)
            ? {
              ...st,
              enrollments: [
                ...(st.enrollments || []),
                {
                  ...enrollmentRes.data,
                  enrollmentId: newEnrollmentId,
                  sessionCount: Number(reqSessionCount),
                  attendedSessions: 0,
                },
              ],
            }
            : st
        )
      );

      setRequestModalOpen(false);
      notify.success('New session scheduled successfully!');
    } catch (err) {
      notify.error(err.response?.data?.detail || 'Failed to schedule session.');
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  // -------------------------------------------------------------------------
  // WALLET MANAGEMENT (Requirement 3 & 4)
  // -------------------------------------------------------------------------
  // Standard rate per session: ₹500
  const RATE_PER_SESSION = 500;

  // Calculate overall metrics
  const totalEnrolledSessions = students.reduce(
    (sum, st) =>
      sum +
      (st.enrollments || []).reduce(
        (sub, en) => sub + Number(en.sessionCount || en.total_sessions || 0),
        0
      ),
    0
  );

  const totalAttendedSessions = students.reduce(
    (sum, st) =>
      sum +
      (st.enrollments || []).reduce(
        (sub, en) => sub + Number(en.attendedSessions || 0),
        0
      ),
    0
  );

  const totalRemainingCredits = Math.max(0, totalEnrolledSessions - totalAttendedSessions);
  const totalWalletMonetaryValue = totalRemainingCredits * RATE_PER_SESSION;
  const lowBalanceStudentsCount = students.filter((st) =>
    (st.enrollments || []).some(
      (en) =>
        Number(en.sessionCount || en.total_sessions || 0) -
        Number(en.attendedSessions || 0) <=
        1
    )
  ).length;

  const openWalletTopUpModal = (student, enrollmentId = null) => {
    setWalletSelectedStudent(student);
    const validEnId =
      enrollmentId ||
      (student.enrollments && student.enrollments[0]
        ? student.enrollments[0].id || student.enrollments[0].enrollmentId
        : '');
    setWalletSelectedEnrollmentId(String(validEnId));
    setWalletAddCredits(4);
    setWalletPaymentNote('');
    setWalletModalOpen(true);
  };

  const handleConfirmWalletCredit = async (e) => {
    e.preventDefault();
    if (!walletSelectedStudent || !walletSelectedEnrollmentId) {
      notify.error('Please select student enrollment.');
      return;
    }
    setIsSubmittingWallet(true);

    try {
      const enrollment = (walletSelectedStudent.enrollments || []).find(
        (en) => String(en.id || en.enrollmentId) === String(walletSelectedEnrollmentId)
      );

      const currentTotal = Number(enrollment?.sessionCount || enrollment?.total_sessions || 0);
      const newTotal = currentTotal + Number(walletAddCredits);

      // PATCH enrollment in Django backend
      await api.patch(`enrollments/${walletSelectedEnrollmentId}/`, {
        total_sessions: newTotal,
      });

      // Update student in state
      setStudents((prev) =>
        prev.map((st) =>
          st.id === walletSelectedStudent.id
            ? {
              ...st,
              enrollments: (st.enrollments || []).map((en) =>
                String(en.id || en.enrollmentId) === String(walletSelectedEnrollmentId)
                  ? { ...en, total_sessions: newTotal, sessionCount: newTotal }
                  : en
              ),
            }
            : st
        )
      );

      // Log transaction
      const newTx = {
        id: Date.now(),
        date: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        studentName: walletSelectedStudent.name,
        creditsAdded: walletAddCredits,
        amount: walletAddCredits * RATE_PER_SESSION,
        note: walletPaymentNote || 'Standard Wallet Recharge',
        status: 'Completed',
      };
      setWalletLedger((prev) => [newTx, ...prev]);

      setWalletModalOpen(false);
      notify.success(`Successfully added ${walletAddCredits} session credits (₹${(walletAddCredits * RATE_PER_SESSION).toLocaleString('en-IN')})!`);
    } catch (err) {
      notify.error(err.response?.data?.detail || 'Failed to update wallet balance.');
    } finally {
      setIsSubmittingWallet(false);
    }
  };

  // -------------------------------------------------------------------------
  // STUDENT & TEACHER CRUD (Preserved from existing application)
  // -------------------------------------------------------------------------
  const addStudent = async (e) => {
    e.preventDefault();
    const validationErrors = {};
    const trimmedName = studentName.trim();
    const trimmedClass = studentClass.trim();
    const trimmedEmail = studentEmail.trim().toLowerCase();
    const trimmedWhatsApp = studentWhatsApp.trim();
    const trimmedAltMobile = studentAlternativeMobile.trim();
    const trimmedAddress = studentAddress.trim();
    const ageNum = Number(studentAge);

    if (!trimmedName) validationErrors.name = 'Full name is required.';
    if (!trimmedClass) validationErrors.student_class = 'Class / Grade is required.';
    if (!ageNum || ageNum < 1) validationErrors.age = 'Please enter a valid age.';
    if (!trimmedWhatsApp) {
      validationErrors.whatsapp_number = 'WhatsApp number is required.';
    } else if (trimmedWhatsApp.length > 15) {
      validationErrors.whatsapp_number = 'WhatsApp number cannot exceed 15 characters.';
    }
    if (trimmedAltMobile.length > 15) {
      validationErrors.alternative_mobile = 'Alternative phone cannot exceed 15 characters.';
    }
    if (!trimmedEmail) validationErrors.email = 'Email address is required.';
    if (editStudent === null && !studentPassword.trim()) {
      validationErrors.password = 'Password is required.';
    }
    if (!trimmedAddress) validationErrors.address = 'Residential address is required.';

    if (Object.keys(validationErrors).length > 0) {
      setStudentFormErrors(validationErrors);
      notify.error(Object.values(validationErrors)[0]);
      return;
    }

    setStudentFormErrors({});
    setIsSavingStudent(true);

    try {
      const payload = {
        name: trimmedName,
        email: trimmedEmail,
        student_class: trimmedClass,
        age: ageNum,
        gender: studentGender || 'not_specified',
        whatsapp_number: trimmedWhatsApp,
        alternative_mobile: trimmedAltMobile,
        address: trimmedAddress,
      };

      if (editStudent !== null) {
        if (studentPassword.trim()) {
          payload.password = studentPassword.trim();
        }
        const response = await api.patch(`students/${editStudent}/`, payload);

        setStudents((prev) =>
          prev.map((student) =>
            student.id === editStudent
              ? {
                ...student,
                ...response.data,
                studentClass: response.data.student_class,
              }
              : student
          )
        );
        setEditStudent(null);
        notify.success('Student updated successfully!');
      } else {
        payload.password = studentPassword;
        const response = await api.post('students/', payload);

        const listRes = await api.get('students/').catch(() => null);
        if (listRes && Array.isArray(listRes.data)) {
          setStudents((prev) =>
            listRes.data.map((st) => {
              const existing = prev.find((p) => String(p.id) === String(st.id));
              return {
                ...st,
                studentClass: st.student_class,
                enrollments: existing?.enrollments || [],
              };
            })
          );
        } else {
          setStudents((prev) => [
            ...prev,
            {
              ...response.data,
              studentClass: response.data.student_class,
              enrollments: [],
            },
          ]);
        }
        notify.success('Student added successfully!');
      }

      setStudentName('');
      setStudentClass('');
      setStudentAge('');
      setStudentGender('not_specified');
      setStudentWhatsApp('');
      setStudentAlternativeMobile('');
      setStudentAddress('');
      setStudentEmail('');
      setStudentPassword('');
      setStudentFormErrors({});
      setShowStudentForm(false);
    } catch (error) {
      const errData = error.response?.data;
      const parsedErrors = {};
      if (errData && typeof errData === 'object' && !Array.isArray(errData)) {
        Object.entries(errData).forEach(([key, val]) => {
          parsedErrors[key] = Array.isArray(val) ? val[0] : String(val);
        });
      }
      setStudentFormErrors(parsedErrors);
      const firstMsg =
        parsedErrors.detail ||
        parsedErrors.non_field_errors ||
        Object.values(parsedErrors)[0] ||
        'Unable to save student. Please check details.';
      notify.error(firstMsg);
    } finally {
      setIsSavingStudent(false);
    }
  };

  const handleEditStudent = (st) => {
    setEditStudent(st.id);
    setStudentName(st.name || '');
    setStudentClass(st.student_class || st.class || '');
    setStudentAge(st.age || '');
    setStudentGender(st.gender || 'not_specified');
    setStudentWhatsApp(st.whatsapp_number || '');
    setStudentAlternativeMobile(st.alternative_mobile || '');
    setStudentAddress(st.address || '');
    setStudentEmail(st.email || '');
    setStudentPassword('');
    setStudentFormErrors({});
    setShowStudentForm(true);
  };

  const handleDeleteStudent = async (id) => {
    const confirmed = await confirm({
      title: 'Delete Student',
      message: 'Are you sure you want to delete this student?',
      subMessage: 'This will permanently remove the student profile, enrollments, and all scheduled sessions for this student.',
      confirmText: 'Delete Student',
      cancelText: 'Cancel',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      const studentToDelete = students.find((s) => String(s.id) === String(id));
      const deletedEnrollmentIds = new Set(
        (studentToDelete?.enrollments || []).map((en) =>
          String(en.id || en.enrollmentId)
        )
      );

      await api.delete(`students/${id}/`);

      setStudents((prev) => prev.filter((s) => String(s.id) !== String(id)));
      setScheduledClasses((prev) =>
        prev.filter((cls) => {
          const eid =
            typeof cls.enrollment === 'object' && cls.enrollment !== null
              ? cls.enrollment.id
              : cls.enrollment;
          return !deletedEnrollmentIds.has(String(eid));
        })
      );
      setClassReports((prev) =>
        prev.filter((r) => String(r.student) !== String(id))
      );
      notify.success('Student and all related sessions deleted successfully!');
    } catch (error) {
      notify.error(error.response?.data?.detail || 'Unable to delete student.');
    }
  };

  const addTeacher = async (e) => {
    e.preventDefault();
    setTeacherSaving(true);
    setTeacherError('');
    try {
      await api.post('teachers/', {
        name: teacherName.trim(),
        email: teacherEmail.trim(),
        password: teacherPassword,
        subjects: teacherSubjects,
      });
      const response = await api.get('teachers/');
      setTeachers(response.data);
      setTeacherName('');
      setTeacherEmail('');
      setTeacherPassword('');
      setTeacherSubjects([]);
      setShowTeacherForm(false);
      notify.success('Teacher added successfully!');
    } catch (error) {
      const errData = error.response?.data;
      const msg =
        errData?.detail ||
        errData?.email?.[0] ||
        errData?.password?.[0] ||
        'Unable to add teacher. Please check the details.';
      setTeacherError(msg);
    } finally {
      setTeacherSaving(false);
    }
  };

  const updateTeacher = async (e) => {
    e.preventDefault();
    if (editTeacher === null) return;
    setTeacherSaving(true);
    setTeacherError('');
    try {
      const payload = {
        name: teacherName.trim(),
        email: teacherEmail.trim(),
        subjects: teacherSubjects,
      };
      if (teacherPassword.trim()) {
        payload.password = teacherPassword.trim();
      }
      await api.patch(`teachers/${editTeacher}/`, payload);
      const response = await api.get('teachers/');
      setTeachers(response.data);
      setTeacherName('');
      setTeacherEmail('');
      setTeacherPassword('');
      setTeacherSubjects([]);
      setEditTeacher(null);
      setShowTeacherForm(false);
      notify.success('Teacher updated successfully!');
    } catch (error) {
      const errData = error.response?.data;
      const msg =
        errData?.detail ||
        errData?.email?.[0] ||
        'Unable to update teacher. Please check the details.';
      setTeacherError(msg);
    } finally {
      setTeacherSaving(false);
    }
  };

  const deleteTeacher = async (teacher) => {
    const confirmed = await confirm({
      title: 'Delete Teacher',
      message: `Are you sure you want to delete teacher "${teacher.name}"?`,
      subMessage: 'This action cannot be undone.',
      confirmText: 'Delete Teacher',
      cancelText: 'Cancel',
      variant: 'danger',
    });
    if (!confirmed) return;
    setDeletingTeacherId(teacher.id);
    try {
      await api.delete(`teachers/${teacher.id}/`);
      const response = await api.get('teachers/');
      setTeachers(response.data);
      notify.success('Teacher deleted successfully!');
    } catch (error) {
      const msg =
        error.response?.data?.detail ||
        'Unable to delete teacher. They may be linked to existing records.';
      notify.error(msg);
    } finally {
      setDeletingTeacherId(null);
    }
  };

  const addSubject = async (e) => {
    e.preventDefault();
    if (!subjectName.trim()) return;
    try {
      if (editSubject !== null) {
        const response = await api.patch(`subjects/${editSubject}/`, {
          name: subjectName.trim(),
        });
        setSubjects((prev) =>
          prev.map((s) => (s.id === editSubject ? response.data : s))
        );
        setEditSubject(null);
        notify.success('Subject updated successfully!');
      } else {
        const response = await api.post('subjects/', {
          name: subjectName.trim(),
        });
        setSubjects((prev) => [...prev, response.data]);
        notify.success('Subject added successfully!');
      }
      setSubjectName('');
    } catch (error) {
      notify.error('Unable to save subject.');
    }
  };

  // -------------------------------------------------------------------------
  // RENDER MAIN COMPONENT
  // -------------------------------------------------------------------------
  return (
    <div className="alb-layout">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="alb-mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* =====================================================================
          1. LEFT SIDEBAR (Albedo Theme)
          ===================================================================== */}
      <aside
        className={`alb-sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${
          mobileMenuOpen ? 'mobile-open' : ''
        }`}
      >
        {/* Logo & Collapse Button */}
        <div className="alb-sidebar-header">
          {!sidebarCollapsed && (
            <div className="alb-logo-wrap" onClick={() => handleSelectMenu('Home')}>
              <div className="alb-logo-title">
                Tutas <span>LMS</span>
              </div>
              <div className="alb-logo-subtitle">LEARNING MANAGEMENT SYSTEM</div>
            </div>
          )}
          <button
            type="button"
            className="alb-sidebar-toggle alb-desktop-only"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <line x1="9" y1="3" x2="9" y2="21" />
            </svg>
          </button>
          <button
            type="button"
            className="alb-sidebar-toggle alb-mobile-only"
            onClick={() => setMobileMenuOpen(false)}
            title="Close Menu"
            aria-label="Close navigation menu"
          >
            ✕
          </button>
        </div>

        {/* Menu Section */}
        <div className="alb-menu-section-label">
          {sidebarCollapsed ? '•' : 'MENU'}
        </div>

        <ul className="alb-nav-list">
          {/* Home / Overview */}
          <li className="alb-nav-item">
            <button
              type="button"
              className={`alb-nav-btn ${activeMenu === 'Home' ? 'active' : ''}`}
              onClick={() => handleSelectMenu('Home')}
            >
              <span className="alb-nav-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                </svg>
              </span>
              {!sidebarCollapsed && <span className="alb-nav-text">Home</span>}
            </button>
          </li>

          {/* Sessions (HERO ITEM matching reference image) */}
          <li className="alb-nav-item">
            <button
              type="button"
              className={`alb-nav-btn ${activeMenu === 'Sessions' ? 'active' : ''}`}
              onClick={() => handleSelectMenu('Sessions')}
            >
              <span className="alb-nav-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </span>
              {!sidebarCollapsed && (
                <>
                  <span className="alb-nav-text">Sessions</span>
                  <span className="alb-nav-chevron">▾</span>
                </>
              )}
            </button>
          </li>

          {/* Chat */}
          <li className="alb-nav-item">
            <button
              type="button"
              className={`alb-nav-btn ${activeMenu === 'Chat' ? 'active' : ''}`}
              onClick={() => handleSelectMenu('Chat')}
            >
              <span className="alb-nav-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </span>
              {!sidebarCollapsed && (
                <>
                  <span className="alb-nav-text">Chat</span>
                  {totalUnreadChat > 0 && (
                    <span className="alb-nav-badge">{totalUnreadChat}</span>
                  )}
                </>
              )}
            </button>
          </li>

          {/* Users (Students & Teachers) */}
          <li className="alb-nav-item">
            <button
              type="button"
              className={`alb-nav-btn ${activeMenu === 'Users' ? 'active' : ''}`}
              onClick={() => handleSelectMenu('Users')}
            >
              <span className="alb-nav-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </span>
              {!sidebarCollapsed && (
                <>
                  <span className="alb-nav-text">Users</span>
                  <span className="alb-nav-chevron">▾</span>
                </>
              )}
            </button>
          </li>

          {/* Batches / Subjects */}
          <li className="alb-nav-item">
            <button
              type="button"
              className={`alb-nav-btn ${activeMenu === 'Batches' ? 'active' : ''}`}
              onClick={() => handleSelectMenu('Batches')}
            >
              <span className="alb-nav-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 2 7 12 12 22 7 12 2" />
                  <polyline points="2 17 12 22 22 17" />
                  <polyline points="2 12 12 17 22 12" />
                </svg>
              </span>
              {!sidebarCollapsed && <span className="alb-nav-text">Batches</span>}
            </button>
          </li>

          {/* Journals / Attendance */}
          <li className="alb-nav-item">
            <button
              type="button"
              className={`alb-nav-btn ${activeMenu === 'Journals' ? 'active' : ''}`}
              onClick={() => handleSelectMenu('Journals')}
            >
              <span className="alb-nav-icon">
                <span style={{ fontWeight: 800, fontSize: '15px' }}>₹</span>
              </span>
              {!sidebarCollapsed && <span className="alb-nav-text">Journals</span>}
            </button>
          </li>

          {/* WALLET FEATURE (Requirement 3 & 4) */}
          <li className="alb-nav-item">
            <button
              type="button"
              className={`alb-nav-btn ${activeMenu === 'Wallet' ? 'active' : ''}`}
              onClick={() => handleSelectMenu('Wallet')}
            >
              <span className="alb-nav-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                  <line x1="1" y1="10" x2="23" y2="10" />
                </svg>
              </span>
              {!sidebarCollapsed && (
                <>
                  <span className="alb-nav-text">Wallet</span>
                  <span className="alb-nav-wallet-chip">
                    ₹{totalWalletMonetaryValue.toLocaleString('en-IN')}
                  </span>
                </>
              )}
            </button>
          </li>
        </ul>

        {/* Sidebar Footer */}
        <div className="alb-sidebar-footer">
          <button
            type="button"
            className="alb-logout-btn"
            onClick={handleLogout}
            title="Logout"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            {!sidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* =====================================================================
          2. MAIN CONTENT AREA
          ===================================================================== */}
      <main className="alb-main">
        {/* ===================================================================
            TOP BAR HEADER (Back, Title, Search, Request Button, Icons)
            =================================================================== */}
        <header className="alb-topbar">
          <div className="alb-topbar-left">
            <button
              type="button"
              className="alb-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              title="Menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <button
              type="button"
              className="alb-back-btn"
              onClick={() => {
                if (activeMenu !== 'Home') setActiveMenu('Home');
                else navigate(-1);
              }}
              title="Back"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
            <h1 className="alb-page-title">{activeMenu}</h1>
          </div>

          {/* Search Bar */}
          <div className="alb-search-wrap">
            <span className="alb-search-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="text"
              className="alb-search-input"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Top Bar Actions */}
          <div className="alb-topbar-actions">
            <button
              type="button"
              className="alb-request-btn"
              onClick={() => {
                if (students.length > 0) setReqStudentId(String(students[0].id));
                setReqTeacherId('');
                setReqSubjectName('');
                setReqStartDate(new Date().toISOString().slice(0, 10));
                setRequestModalOpen(true);
              }}
            >
              Request
            </button>

            {/* Export tray */}
            <button type="button" className="alb-icon-btn" title="Export sessions">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>

            {/* View Switchers: List & Grid */}
            <button
              type="button"
              className={`alb-icon-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              title="List View"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
            </button>

            <button
              type="button"
              className={`alb-icon-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="Grid View"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
            </button>

            {/* Filter */}
            <button type="button" className="alb-icon-btn" title="Filters">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="21" x2="4" y2="14" />
                <line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" />
                <line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" />
                <line x1="9" y1="8" x2="15" y2="8" />
                <line x1="17" y1="16" x2="23" y2="16" />
              </svg>
            </button>

            {/* Shortcut key */}
            <button type="button" className="alb-icon-btn" title="Command menu">
              ⌘
            </button>

            {/* Notifications */}
            <button type="button" className="alb-icon-btn" title="Notifications">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span className="alb-notif-badge">85</span>
            </button>

            {/* User Avatar */}
            <div
              className="alb-user-avatar"
              onClick={() => handleSelectMenu('Home')}
              title="Admin User"
            >
              A
            </div>
          </div>
        </header>

        {/* ===================================================================
            PAGE VIEW: SESSIONS (Hero Reference View)
            =================================================================== */}
        {activeMenu === 'Sessions' && (
          <>
            {/* Filter Tabs Bar (Active, Action, Low Balance, Upcoming, etc.) */}
            <div className="alb-filter-tabs-bar">
              {['Active', 'Action', 'Low Balance', 'Upcoming', 'Pending', 'Completed', 'Meets'].map(
                (tab) => {
                  const isLowBal = tab === 'Low Balance';
                  return (
                    <button
                      key={tab}
                      type="button"
                      className={`alb-filter-tab ${activeSessionTab === tab ? 'active' : ''} ${isLowBal && tabCounts['Low Balance'] > 0 ? 'low-balance-tab' : ''
                        }`}
                      onClick={() => setActiveSessionTab(tab)}
                    >
                      <span className="alb-tab-circle" />
                      <span>{tab}</span>
                      {tabCounts[tab] !== undefined && (
                        <span className="alb-tab-count">{tabCounts[tab]}</span>
                      )}
                    </button>
                  );
                }
              )}
            </div>

            {/* Sessions Cards Grid / List */}
            {filteredSessions.length === 0 ? (
              <div className="alb-section-card alb-empty-state">
                <div className="alb-empty-icon">📅</div>
                <h3>No sessions found</h3>
                <p>
                  No classes match the filter <strong>{activeSessionTab}</strong>. Click{' '}
                  <strong>Request</strong> to schedule classes.
                </p>
              </div>
            ) : viewMode === 'grid' ? (
              /* 3-Column Grid Matching Reference Image */
              <div className="alb-sessions-grid">
                {filteredSessions.map((session, idx) => (
                  <article className="alb-session-card" key={`${session.classId}-${idx}`}>
                    {/* Header */}
                    <div className="alb-card-header">
                      <span className="alb-card-id">{session.hexId}</span>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        {session.isLowBalance && (
                          <span
                            className="alb-low-bal-chip"
                            title="Student has 1 or fewer remaining sessions in wallet"
                          >
                            ⚠️ Low Bal
                          </span>
                        )}
                        <span
                          className={`alb-status-badge ${session.status === 'completed'
                              ? 'completed'
                              : session.status === 'live'
                                ? 'live'
                                : ''
                            }`}
                        >
                          {session.status === 'scheduled'
                            ? 'Started'
                            : session.status.charAt(0).toUpperCase() + session.status.slice(1)}
                        </span>
                      </div>
                    </div>

                    {/* Student & Teacher Row */}
                    <div className="alb-people-grid">
                      {/* Student */}
                      <div className="alb-person-block">
                        <span className="alb-person-label">STUDENT</span>
                        <div className="alb-person-content">
                          <div className="alb-avatar-circle">
                            {session.studentName.charAt(0).toUpperCase()}
                          </div>
                          <div className="alb-person-info">
                            <h4
                              className="alb-person-name"
                              title={session.studentName}
                              style={{ cursor: session.student ? 'pointer' : 'default' }}
                              onClick={() => {
                                if (session.student) {
                                  navigate(`/student-profile/${session.student.id}`);
                                }
                              }}
                            >
                              {session.studentName}
                            </h4>
                            <span className="alb-person-id">{session.studentCode}</span>
                          </div>
                        </div>
                      </div>

                      {/* Teacher */}
                      <div className="alb-person-block">
                        <span className="alb-person-label">TEACHER</span>
                        <div className="alb-person-content">
                          <div
                            className="alb-avatar-circle"
                            style={{ background: '#fef3c7', color: '#b45309' }}
                          >
                            {session.teacherName.charAt(0).toUpperCase()}
                          </div>
                          <div className="alb-person-info">
                            <h4 className="alb-person-name" title={session.teacherName}>
                              {session.teacherName}
                            </h4>
                            <span className="alb-person-id">{session.teacherCode}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Subject & Schedule Inner Boxes */}
                    <div className="alb-details-box-grid">
                      {/* Subject */}
                      <div className="alb-inner-box">
                        <div className="alb-box-header">
                          <svg className="alb-box-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                          </svg>
                          <span>SUBJECT</span>
                        </div>
                        <h5 className="alb-box-title" title={session.subjectName}>
                          {session.subjectName}
                        </h5>
                        <p className="alb-box-sub">
                          {session.studentClass} STD • CBSE
                        </p>
                      </div>

                      {/* Schedule */}
                      <div className="alb-inner-box">
                        <div className="alb-box-header">
                          <svg className="alb-box-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                          </svg>
                          <span>SCHEDULE</span>
                        </div>
                        <h5 className="alb-box-title" title={formatScheduleDate(session.scheduledDate)}>
                          {formatScheduleDate(session.scheduledDate)}
                        </h5>
                        <p className="alb-box-sub">
                          🕒 {formatTimeRange(session.startTime, session.endTime)}
                        </p>
                      </div>
                    </div>

                    {/* Card Actions: Reschedule & Meet */}
                    <div className="alb-card-actions">
                      <button
                        type="button"
                        className="alb-reschedule-btn"
                        onClick={() => openRescheduleModal(session)}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                        </svg>
                        <span>Reschedule</span>
                      </button>

                      {/* Report button if submitted (Requirement 7) */}
                      {(() => {
                        const rep = classReports.find((r) => String(r.scheduled_class) === String(session.classId));
                        if (rep) {
                          return (
                            <button
                              type="button"
                              className="alb-reschedule-btn"
                              style={{
                                background: '#ecfdf5',
                                borderColor: '#a7f3d0',
                                color: '#059669',
                                flex: 'none',
                                padding: '8px 12px',
                              }}
                              onClick={() => {
                                setSelectedReportForView({
                                  ...rep,
                                  studentName: session.studentName,
                                  teacherName: session.teacherName,
                                  subjectName: session.subjectName,
                                  studentClass: session.studentClass,
                                  scheduledDate: session.scheduledDate,
                                  scheduledTime: `${session.startTime} – ${session.endTime}`,
                                });
                                setShowViewReportModal(true);
                              }}
                              title="View Submitted Class Report"
                            >
                              📄 Report
                            </button>
                          );
                        }
                        return null;
                      })()}

                      {session.meetLink && (
                        <a
                          href={session.meetLink}
                          target="_blank"
                          rel="noreferrer"
                          className="alb-meet-btn"
                          title="Join Google Meet"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <polygon points="23 7 16 12 23 17 23 7" />
                            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                          </svg>
                        </a>
                      )}

                      {session.isLowBalance && session.student && (
                        <button
                          type="button"
                          className="alb-meet-btn"
                          style={{
                            background: '#fef3c7',
                            borderColor: '#fde68a',
                            color: '#b45309',
                          }}
                          onClick={() => openWalletTopUpModal(session.student, session.enrollmentId)}
                          title="Recharge Student Wallet"
                        >
                          💳
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              /* List Table View */
              <div className="alb-sessions-table-card">
                <table className="alb-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Status</th>
                      <th>Student</th>
                      <th>Teacher</th>
                      <th>Subject</th>
                      <th>Schedule Date</th>
                      <th>Time</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSessions.map((session, idx) => (
                      <tr key={`row-${session.classId}-${idx}`}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                          {session.hexId}
                        </td>
                        <td>
                          <span
                            className={`alb-status-badge ${session.status === 'completed' ? 'completed' : ''
                              }`}
                          >
                            {session.status}
                          </span>
                        </td>
                        <td>
                          <strong>{session.studentName}</strong>
                          <div style={{ fontSize: '11px', color: '#8c8299' }}>
                            {session.studentCode}
                          </div>
                        </td>
                        <td>{session.teacherName}</td>
                        <td>
                          <strong>{session.subjectName}</strong>
                        </td>
                        <td>{formatScheduleDate(session.scheduledDate)}</td>
                        <td>{formatTimeRange(session.startTime, session.endTime)}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              className="alb-reschedule-btn"
                              style={{ padding: '5px 10px', fontSize: '12px' }}
                              onClick={() => openRescheduleModal(session)}
                            >
                              Reschedule
                            </button>
                            {/* Report button if submitted (Requirement 7) */}
                      {(() => {
                        const rep = classReports.find((r) => String(r.scheduled_class) === String(session.classId));
                        if (rep) {
                          return (
                            <button
                              type="button"
                              className="alb-reschedule-btn"
                              style={{
                                background: '#ecfdf5',
                                borderColor: '#a7f3d0',
                                color: '#059669',
                                flex: 'none',
                                padding: '8px 12px',
                              }}
                              onClick={() => {
                                setSelectedReportForView({
                                  ...rep,
                                  studentName: session.studentName,
                                  teacherName: session.teacherName,
                                  subjectName: session.subjectName,
                                  studentClass: session.studentClass,
                                  scheduledDate: session.scheduledDate,
                                  scheduledTime: `${session.startTime} – ${session.endTime}`,
                                });
                                setShowViewReportModal(true);
                              }}
                              title="View Submitted Class Report"
                            >
                              📄 Report
                            </button>
                          );
                        }
                        return null;
                      })()}

                      {session.meetLink && (
                              <a
                                href={session.meetLink}
                                target="_blank"
                                rel="noreferrer"
                                className="alb-meet-btn"
                                style={{ width: '28px', height: '28px' }}
                                title="Open Meet"
                              >
                                🎥
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* ===================================================================
            PAGE VIEW: WALLET (Requirement 3 & 4)
            =================================================================== */}
        {activeMenu === 'Wallet' && (
          <div className="alb-wallet-container">
            {/* KPI Metric Cards */}
            <div className="alb-wallet-kpi-grid">
              <div className="alb-wallet-kpi-card">
                <div
                  className="alb-wallet-kpi-icon"
                  style={{ background: '#f5eaf8', color: '#79288a' }}
                >
                  💳
                </div>
                <div className="alb-wallet-kpi-info">
                  <h4>Total Wallet Balance</h4>
                  <h3>₹{totalWalletMonetaryValue.toLocaleString('en-IN')}</h3>
                  <p>{totalRemainingCredits} session credits</p>
                </div>
              </div>

              <div className="alb-wallet-kpi-card">
                <div
                  className="alb-wallet-kpi-icon"
                  style={{ background: '#ecfdf5', color: '#059669' }}
                >
                  🎓
                </div>
                <div className="alb-wallet-kpi-info">
                  <h4>Active Student Wallets</h4>
                  <h3>{students.length}</h3>
                  <p>Registered learners</p>
                </div>
              </div>

              <div className="alb-wallet-kpi-card">
                <div
                  className="alb-wallet-kpi-icon"
                  style={{ background: '#fffbeb', color: '#d97706' }}
                >
                  ⚠️
                </div>
                <div className="alb-wallet-kpi-info">
                  <h4>Low Balance Wallets</h4>
                  <h3>{lowBalanceStudentsCount}</h3>
                  <p>Needs recharge (&le; 1 class)</p>
                </div>
              </div>

              <div className="alb-wallet-kpi-card">
                <div
                  className="alb-wallet-kpi-icon"
                  style={{ background: '#eff6ff', color: '#2563eb' }}
                >
                  📊
                </div>
                <div className="alb-wallet-kpi-info">
                  <h4>Attended / Billed</h4>
                  <h3>{totalAttendedSessions}</h3>
                  <p>Total conducted sessions</p>
                </div>
              </div>
            </div>

            {/* Low Balance Alert Banner */}
            {lowBalanceStudentsCount > 0 && (
              <div className="alb-wallet-alert">
                <div className="alb-wallet-alert-left">
                  <span style={{ fontSize: '20px' }}>⚠️</span>
                  <span>
                    <strong>{lowBalanceStudentsCount} students</strong> have low session balances.
                    Add credits to avoid class disruption.
                  </span>
                </div>
                <button
                  type="button"
                  className="alb-wallet-topup-btn"
                  onClick={() => {
                    const lowSt = students.find((st) =>
                      (st.enrollments || []).some(
                        (en) =>
                          Number(en.sessionCount || en.total_sessions || 0) -
                          Number(en.attendedSessions || 0) <=
                          1
                      )
                    );
                    if (lowSt) openWalletTopUpModal(lowSt);
                  }}
                >
                  + Quick Recharge
                </button>
              </div>
            )}

            {/* Student Wallets Ledger Card */}
            <div className="alb-wallet-card">
              <div className="alb-wallet-card-header">
                <h3>Student Wallet Accounts</h3>
                <span style={{ fontSize: '12px', color: '#8c8299' }}>
                  Standard Rate: ₹{RATE_PER_SESSION}/Session
                </span>
              </div>

              <table className="alb-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Class</th>
                    <th>Enrollments</th>
                    <th>Credits Progress</th>
                    <th>Remaining Balance</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((st) => {
                    const enrollments = st.enrollments || [];
                    const totalCreds = enrollments.reduce(
                      (sum, en) => sum + Number(en.sessionCount || en.total_sessions || 0),
                      0
                    );
                    const attendedCreds = enrollments.reduce(
                      (sum, en) => sum + Number(en.attendedSessions || 0),
                      0
                    );
                    const remaining = Math.max(0, totalCreds - attendedCreds);
                    const percent =
                      totalCreds > 0 ? Math.min(100, Math.round((attendedCreds / totalCreds) * 100)) : 0;
                    const isLow = remaining <= 1;

                    return (
                      <tr key={`st-wal-${st.id}`}>
                        <td>
                          <strong>{st.name}</strong>
                          <div style={{ fontSize: '11px', color: '#8c8299' }}>
                            TUT/STU/{String(st.id).padStart(5, '0')}
                          </div>
                        </td>
                        <td>Class {st.student_class || st.class || '10'}</td>
                        <td>{enrollments.length} subjects</td>
                        <td style={{ minWidth: '140px' }}>
                          <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '3px' }}>
                            {attendedCreds} / {totalCreds} sessions
                          </div>
                          <div className="alb-progress-bar-bg">
                            <div
                              className={`alb-progress-bar-fill ${isLow ? 'danger' : percent > 75 ? 'warning' : ''
                                }`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </td>
                        <td>
                          <strong style={{ color: isLow ? '#dc2626' : '#059669', fontSize: '15px' }}>
                            {remaining} Credits
                          </strong>
                          <div style={{ fontSize: '11px', color: '#8c8299' }}>
                            ₹{(remaining * RATE_PER_SESSION).toLocaleString('en-IN')}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`alb-status-badge ${isLow ? 'live' : 'completed'}`}
                            style={{ fontSize: '11px' }}
                          >
                            {isLow ? 'Low Balance' : 'Healthy'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="alb-reschedule-btn"
                            style={{ padding: '6px 14px', fontSize: '12px' }}
                            onClick={() => openWalletTopUpModal(st)}
                          >
                            + Add Credits
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Wallet Transaction Ledger */}
            {walletLedger.length > 0 && (
              <div className="alb-wallet-card">
                <h3>Recent Wallet Transactions</h3>
                <table className="alb-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Student</th>
                      <th>Credits Added</th>
                      <th>Amount</th>
                      <th>Note</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {walletLedger.map((tx) => (
                      <tr key={tx.id}>
                        <td>{tx.date}</td>
                        <td>
                          <strong>{tx.studentName}</strong>
                        </td>
                        <td>+{tx.creditsAdded} Credits</td>
                        <td>
                          <strong>₹{tx.amount.toLocaleString('en-IN')}</strong>
                        </td>
                        <td>{tx.note}</td>
                        <td>
                          <span className="alb-status-badge completed">{tx.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            PAGE VIEW: HOME (Overview)
            =================================================================== */}
        {activeMenu === 'Home' && (() => {
          const totalClasses = scheduledClasses.length;
          const completedClassesCount = scheduledClasses.filter(
            (c) => c.status?.toLowerCase() === 'completed'
          ).length;
          const completionRate =
            totalClasses > 0
              ? Math.round((completedClassesCount / totalClasses) * 100)
              : 0;

          // Subject distribution from real subjects + normalizedSessions
          const subjectColors = ['#1b365d', '#3b82f6', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6'];
          const subjectBreakdown = subjects.map((sub, idx) => {
            const subSessions = normalizedSessions.filter(
              (s) => String(s.subjectName).toLowerCase() === String(sub.name).toLowerCase()
            );
            const enrolledStudentsCount = students.filter((st) =>
              (st.enrollments || []).some(
                (en) => String(en.subject) === String(sub.id) || String(en.subject?.id) === String(sub.id)
              )
            ).length;
            const completedSub = subSessions.filter((s) => s.status === 'completed').length;
            const activeSub = subSessions.filter((s) => s.status !== 'completed').length;
            return {
              id: sub.id,
              name: sub.name,
              count: subSessions.length,
              enrolledStudentsCount,
              completedSub,
              activeSub,
              color: subjectColors[idx % subjectColors.length],
            };
          });
          const totalSubSessions = subjectBreakdown.reduce((sum, s) => sum + s.count, 0);

          // Bar chart data from real tabCounts
          const barItems = [
            { label: 'Active', value: tabCounts['Active'] || 0, color: '#3b82f6' },
            { label: 'Upcoming', value: tabCounts['Upcoming'] || 0, color: '#8b5cf6' },
            { label: 'Pending', value: tabCounts['Pending'] || 0, color: '#f59e0b' },
            { label: 'Completed', value: tabCounts['Completed'] || 0, color: '#10b981' },
            { label: 'Low Bal', value: tabCounts['Low Balance'] || 0, color: '#f43f5e' },
          ];
          const maxBarVal = Math.max(1, ...barItems.map((b) => b.value));

          const todayFormatted = new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });

          // SVG Donut segments
          const donutRadius = 48;
          const donutCircumference = 2 * Math.PI * donutRadius;
          let cumulativePct = 0;

          // Gauge ring
          const gaugeRadius = 52;
          const gaugeCircumference = 2 * Math.PI * gaugeRadius;
          const gaugeOffset = gaugeCircumference * (1 - completionRate / 100);

          return (
            <div className="tutas-home-wrap">
              {/* Greeting Header */}
              <div className="tutas-home-header">
                <div>
                  <h2>Welcome to Tutas LMS</h2>
                  <p>Here&apos;s your academic and class management overview for today</p>
                </div>
                <div className="tutas-home-header-right">
                  <span className="tutas-date-pill">📅 {todayFormatted}</span>
                  <button
                    type="button"
                    className="alb-request-btn"
                    onClick={() => handleSelectMenu('Sessions')}
                  >
                    View Live Sessions →
                  </button>
                </div>
              </div>

              {/* 5 Pastel Summary KPI Cards */}
              <div className="tutas-kpi-row">
                <div
                  className="tutas-kpi-card pastel-blue"
                  onClick={() => handleSelectMenu('Sessions')}
                >
                  <div className="tutas-kpi-top">
                    <div className="tutas-kpi-icon blue">📅</div>
                    <span className="tutas-kpi-label">Scheduled Classes</span>
                  </div>
                  <div className="tutas-kpi-value">{scheduledClasses.length}</div>
                  <div className="tutas-kpi-sub">Total sessions</div>
                </div>

                <div
                  className="tutas-kpi-card pastel-green"
                  onClick={() => {
                    setActiveSessionTab('Active');
                    handleSelectMenu('Sessions');
                  }}
                >
                  <div className="tutas-kpi-top">
                    <div className="tutas-kpi-icon green">✓</div>
                    <span className="tutas-kpi-label">Active Sessions</span>
                  </div>
                  <div className="tutas-kpi-value">{tabCounts['Active'] || 0}</div>
                  <div className="tutas-kpi-sub">Ready &amp; ongoing</div>
                </div>

                <div
                  className="tutas-kpi-card pastel-rose"
                  onClick={() => {
                    handleSelectMenu('Users');
                    setUsersSubTab('students');
                  }}
                >
                  <div className="tutas-kpi-top">
                    <div className="tutas-kpi-icon rose">🎓</div>
                    <span className="tutas-kpi-label">Total Students</span>
                  </div>
                  <div className="tutas-kpi-value">{students.length}</div>
                  <div className="tutas-kpi-sub">Enrolled learners</div>
                </div>

                <div
                  className="tutas-kpi-card pastel-amber"
                  onClick={() => {
                    handleSelectMenu('Users');
                    setUsersSubTab('teachers');
                  }}
                >
                  <div className="tutas-kpi-top">
                    <div className="tutas-kpi-icon amber">👨‍🏫</div>
                    <span className="tutas-kpi-label">Total Teachers</span>
                  </div>
                  <div className="tutas-kpi-value">{teachers.length}</div>
                  <div className="tutas-kpi-sub">Active instructors</div>
                </div>

                <div
                  className="tutas-kpi-card pastel-lavender"
                  onClick={() => handleSelectMenu('Wallet')}
                >
                  <div className="tutas-kpi-top">
                    <div className="tutas-kpi-icon lavender">💳</div>
                    <span className="tutas-kpi-label">Wallet Pool</span>
                  </div>
                  <div className="tutas-kpi-value">
                    ₹{totalWalletMonetaryValue.toLocaleString('en-IN')}
                  </div>
                  <div className="tutas-kpi-sub">{totalRemainingCredits} credits left</div>
                </div>
              </div>

              {/* Middle Analytics Row */}
              <div className="tutas-analytics-row">
                {/* Panel 1: Classes by Subject Donut */}
                <div className="tutas-panel-card">
                  <div className="tutas-panel-head">
                    <h3>Classes by Subject</h3>
                    <span className="tutas-panel-sub">{subjects.length} subjects</span>
                  </div>

                  {subjectBreakdown.length === 0 ? (
                    <div className="alb-empty-state" style={{ padding: '24px' }}>
                      <p>No subjects added yet.</p>
                    </div>
                  ) : (
                    <div className="tutas-donut-wrap">
                      <svg width="130" height="130" viewBox="0 0 130 130">
                        <circle
                          cx="65"
                          cy="65"
                          r={donutRadius}
                          fill="transparent"
                          stroke="#efeae0"
                          strokeWidth="16"
                        />
                        {totalSubSessions > 0 &&
                          subjectBreakdown.map((item) => {
                            if (item.count === 0) return null;
                            const pct = item.count / totalSubSessions;
                            const dash = pct * donutCircumference;
                            const offset = -cumulativePct * donutCircumference;
                            cumulativePct += pct;
                            return (
                              <circle
                                key={item.id}
                                cx="65"
                                cy="65"
                                r={donutRadius}
                                fill="transparent"
                                stroke={item.color}
                                strokeWidth="16"
                                strokeDasharray={`${dash} ${donutCircumference}`}
                                strokeDashoffset={offset}
                                transform="rotate(-90 65 65)"
                              />
                            );
                          })}
                        <text
                          x="65"
                          y="62"
                          textAnchor="middle"
                          fontSize="18"
                          fontWeight="800"
                          fill="#182230"
                        >
                          {totalSubSessions}
                        </text>
                        <text
                          x="65"
                          y="78"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="600"
                          fill="#667085"
                        >
                          Classes
                        </text>
                      </svg>

                      <div className="tutas-donut-legend">
                        {subjectBreakdown.slice(0, 5).map((item) => {
                          const pct =
                            totalSubSessions > 0
                              ? Math.round((item.count / totalSubSessions) * 100)
                              : 0;
                          return (
                            <div className="tutas-legend-item" key={item.id}>
                              <div className="tutas-legend-left">
                                <span
                                  className="tutas-legend-dot"
                                  style={{ background: item.color }}
                                />
                                <span>{item.name}</span>
                              </div>
                              <strong>{pct}%</strong>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Panel 2: Session Status Overview Bar Chart */}
                <div className="tutas-panel-card">
                  <div className="tutas-panel-head">
                    <h3>Session Status Overview</h3>
                    <span className="tutas-panel-sub">Live breakdown</span>
                  </div>

                  <div className="tutas-bars-wrap">
                    {barItems.map((bar) => {
                      const heightPct = Math.max(8, Math.round((bar.value / maxBarVal) * 100));
                      return (
                        <div className="tutas-bar-col" key={bar.label}>
                          <span className="tutas-bar-value">{bar.value}</span>
                          <div
                            className="tutas-bar-fill"
                            style={{
                              height: `${heightPct}%`,
                              background: bar.color,
                            }}
                          />
                          <span className="tutas-bar-label">{bar.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Panel 3: Quick Status Summary */}
                <div className="tutas-panel-card">
                  <div className="tutas-panel-head">
                    <h3>Session Queue</h3>
                  </div>

                  <div className="tutas-action-list">
                    <div className="tutas-action-row">
                      <span>Upcoming Sessions</span>
                      <strong>{tabCounts['Upcoming'] || 0}</strong>
                    </div>
                    <div className="tutas-action-row">
                      <span>Pending Action</span>
                      <strong>{tabCounts['Pending'] || 0}</strong>
                    </div>
                    <div className="tutas-action-row">
                      <span>Completed Classes</span>
                      <strong>{tabCounts['Completed'] || 0}</strong>
                    </div>
                    <div className="tutas-action-row">
                      <span>Low Balance Alerts</span>
                      <strong>{tabCounts['Low Balance'] || 0}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="alb-request-btn"
                    style={{ width: '100%' }}
                    onClick={() => handleSelectMenu('Sessions')}
                  >
                    View All Sessions
                  </button>
                </div>
              </div>

              {/* Bottom Row: Subject Overview Table + Completion Rate */}
              <div className="tutas-bottom-row">
                <div className="tutas-panel-card">
                  <div className="tutas-panel-head">
                    <h3>Subject &amp; Enrollment Overview</h3>
                    <button
                      type="button"
                      className="alb-btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      onClick={() => handleSelectMenu('Batches')}
                    >
                      Manage Subjects
                    </button>
                  </div>

                  {subjectBreakdown.length === 0 ? (
                    <div className="alb-empty-state" style={{ padding: '24px' }}>
                      <p>No subjects configured yet.</p>
                    </div>
                  ) : (
                    <table className="alb-table">
                      <thead>
                        <tr>
                          <th>Subject</th>
                          <th>Students</th>
                          <th>Total Classes</th>
                          <th>Active</th>
                          <th>Completed</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subjectBreakdown.map((sub) => (
                          <tr key={sub.id}>
                            <td>
                              <strong>{sub.name}</strong>
                            </td>
                            <td>{sub.enrolledStudentsCount}</td>
                            <td>{sub.count}</td>
                            <td>{sub.activeSub}</td>
                            <td>{sub.completedSub}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div className="tutas-panel-card">
                  <div className="tutas-panel-head">
                    <h3>Completion Rate</h3>
                  </div>

                  <div className="tutas-gauge-wrap">
                    <svg width="140" height="140" viewBox="0 0 140 140">
                      <circle
                        cx="70"
                        cy="70"
                        r={gaugeRadius}
                        fill="transparent"
                        stroke="#ebe7de"
                        strokeWidth="14"
                      />
                      <circle
                        cx="70"
                        cy="70"
                        r={gaugeRadius}
                        fill="transparent"
                        stroke="#1b365d"
                        strokeWidth="14"
                        strokeLinecap="round"
                        strokeDasharray={gaugeCircumference}
                        strokeDashoffset={gaugeOffset}
                        transform="rotate(-90 70 70)"
                      />
                      <text
                        x="70"
                        y="68"
                        textAnchor="middle"
                        fontSize="24"
                        fontWeight="800"
                        fill="#182230"
                      >
                        {completionRate}%
                      </text>
                      <text
                        x="70"
                        y="86"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="#667085"
                      >
                        Overall
                      </text>
                    </svg>
                    <p style={{ margin: 0, fontSize: '12.5px', color: '#667085', textAlign: 'center' }}>
                      {completedClassesCount} of {totalClasses} scheduled classes completed
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ===================================================================
            PAGE VIEW: USERS (Students & Teachers Management)
            =================================================================== */}
        {activeMenu === 'Users' && (
          <div className="alb-section-card">
            {/* Segmented Control */}
            <div style={{ display: 'flex', gap: '10px', borderBottom: '1px solid #eee7f5', paddingBottom: '12px' }}>
              <button
                type="button"
                className={`alb-filter-tab ${usersSubTab === 'students' ? 'active' : ''}`}
                onClick={() => setUsersSubTab('students')}
              >
                Students ({students.length})
              </button>
              <button
                type="button"
                className={`alb-filter-tab ${usersSubTab === 'teachers' ? 'active' : ''}`}
                onClick={() => setUsersSubTab('teachers')}
              >
                Teachers ({teachers.length})
              </button>
            </div>

            {/* Students Tab */}
            {usersSubTab === 'students' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0 }}>Registered Students</h3>
                  <button
                    type="button"
                    className="alb-request-btn"
                    onClick={() => {
                      setEditStudent(null);
                      setStudentName('');
                      setStudentClass('');
                      setStudentAge('');
                      setStudentGender('not_specified');
                      setStudentWhatsApp('');
                      setStudentAlternativeMobile('');
                      setStudentAddress('');
                      setStudentEmail('');
                      setStudentPassword('');
                      setStudentFormErrors({});
                      setShowStudentForm(true);
                    }}
                  >
                    + Add Student
                  </button>
                </div>

                <table className="alb-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Class</th>
                      <th>WhatsApp</th>
                      <th>Email</th>
                      <th>Enrollments</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((st) => (
                      <tr key={st.id}>
                        <td>
                          <button
                            type="button"
                            style={{ background: 'none', border: 'none', color: '#79288a', fontWeight: 700, cursor: 'pointer', textAlign: 'left', padding: 0 }}
                            onClick={() => navigate(`/student-profile/${st.id}`)}
                          >
                            {st.name}
                          </button>
                          <div style={{ fontSize: '11px', color: '#8c8299' }}>
                            TUT/STU/{String(st.id).padStart(5, '0')}
                          </div>
                        </td>
                        <td>{st.student_class || st.class || '—'}</td>
                        <td>{st.whatsapp_number || '—'}</td>
                        <td>{st.email || '—'}</td>
                        <td>{(st.enrollments || []).length} Courses</td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              className="alb-reschedule-btn"
                              style={{ padding: '4px 10px', fontSize: '12px' }}
                              onClick={() => handleEditStudent(st)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="alb-reschedule-btn"
                              style={{ padding: '4px 10px', fontSize: '12px', background: '#fee2e2', color: '#b91c1c', borderColor: '#fca5a5' }}
                              onClick={() => handleDeleteStudent(st.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Teachers Tab */}
            {usersSubTab === 'teachers' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ margin: 0 }}>Faculty / Instructors</h3>
                  <button
                    type="button"
                    className="alb-request-btn"
                    onClick={() => {
                      setEditTeacher(null);
                      setTeacherName('');
                      setTeacherEmail('');
                      setTeacherPassword('');
                      setTeacherSubjects([]);
                      setTeacherError('');
                      setShowTeacherForm(true);
                    }}
                  >
                    + Add Teacher
                  </button>
                </div>

                <table className="alb-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Subjects Assigned</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teachers.map((tea) => (
                      <tr key={tea.id}>
                        <td>
                          <strong>{tea.name}</strong>
                          <div style={{ fontSize: '11px', color: '#8c8299' }}>
                            TUT/TEA/{String(tea.id).padStart(5, '0')}
                          </div>
                        </td>
                        <td>{tea.email}</td>
                        <td>{(tea.subjects || []).join(', ') || 'General'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <button
                              type="button"
                              className="alb-reschedule-btn"
                              style={{ padding: '4px 10px', fontSize: '12px' }}
                              onClick={() => {
                                setEditTeacher(tea.id);
                                setTeacherName(tea.name || '');
                                setTeacherEmail(tea.email || '');
                                setTeacherPassword('');
                                setTeacherSubjects(tea.subjects || []);
                                setTeacherError('');
                                setShowTeacherForm(true);
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="alb-btn-danger-sm"
                              disabled={deletingTeacherId === tea.id}
                              onClick={() => deleteTeacher(tea)}
                              style={{
                                padding: '4px 10px',
                                fontSize: '12px',
                                borderRadius: '6px',
                                border: '1px solid #fecaca',
                                background: '#fef2f2',
                                color: '#dc2626',
                                fontWeight: 600,
                                cursor: deletingTeacherId === tea.id ? 'not-allowed' : 'pointer',
                              }}
                            >
                              {deletingTeacherId === tea.id ? 'Deleting...' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            PAGE VIEW: BATCHES / SUBJECTS
            =================================================================== */}
        {activeMenu === 'Batches' && (
          <div className="alb-section-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Course Subjects &amp; Batches</h3>
            </div>

            <form onSubmit={addSubject} style={{ display: 'flex', gap: '10px', maxWidth: '500px' }}>
              <input
                type="text"
                className="alb-search-input"
                style={{ borderRadius: '10px', height: '42px' }}
                placeholder="New subject name (e.g. Chemistry)"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                required
              />
              <button type="submit" className="alb-btn-primary">
                {editSubject !== null ? 'Update' : 'Add Subject'}
              </button>
            </form>

            <table className="alb-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>ID</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((sub) => (
                  <tr key={sub.id}>
                    <td>
                      <strong>{sub.name}</strong>
                    </td>
                    <td>SUB/{String(sub.id).padStart(4, '0')}</td>
                    <td>
                      <button
                        type="button"
                        className="alb-reschedule-btn"
                        style={{ padding: '4px 10px', fontSize: '12px' }}
                        onClick={() => {
                          setEditSubject(sub.id);
                          setSubjectName(sub.name);
                        }}
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ===================================================================
            PAGE VIEW: JOURNALS / SESSION REPORTS (Requirement 7)
            =================================================================== */}
        {activeMenu === 'Journals' && (
          <div className="alb-section-card">
            <h3>Submitted Session Reports</h3>
            <p style={{ color: '#8c8299' }}>
              Teaching summaries and portion coverage reports submitted by teachers.
            </p>

            {classReports.length === 0 ? (
              <p style={{ color: '#64748b', padding: '10px 0' }}>
                No session reports submitted yet. When teachers finish classes and submit reports, they will appear here.
              </p>
            ) : (
              <table className="alb-table" style={{ marginBottom: '24px' }}>
                <thead>
                  <tr>
                    <th>Report ID</th>
                    <th>Class ID</th>
                    <th>Student</th>
                    <th>Teacher</th>
                    <th>Subject</th>
                    <th>Topic Taught</th>
                    <th>Portion Covered</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {classReports.map((report) => (
                    <tr key={report.id}>
                      <td><strong>#{report.id}</strong></td>
                      <td>Class #{report.scheduled_class}</td>
                      <td>
                        <strong>{report.student_name}</strong>
                        <div style={{ fontSize: '11px', color: '#8c8299' }}>{report.student_class ? `Class ${report.student_class}` : ''}</div>
                      </td>
                      <td>{report.teacher_name}</td>
                      <td><strong>{report.subject_name}</strong></td>
                      <td style={{ maxWidth: '180px', overflowWrap: 'break-word' }}>
                        <strong>{report.topic}</strong>
                      </td>
                      <td style={{ maxWidth: '240px', overflowWrap: 'break-word', fontSize: '12px' }}>
                        {report.portion_covered}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="alb-reschedule-btn"
                          style={{ padding: '4px 10px', fontSize: '12px' }}
                          onClick={() => {
                            setSelectedReportForView(report);
                            setShowViewReportModal(true);
                          }}
                        >
                          View Report
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <h3 style={{ marginTop: '20px' }}>Attendance &amp; Class Logs</h3>
            <p style={{ color: '#8c8299' }}>
              Real-time attendance log synchronized with scheduled classes.
            </p>
            <table className="alb-table">
              <thead>
                <tr>
                  <th>Session ID</th>
                  <th>Date</th>
                  <th>Student</th>
                  <th>Teacher</th>
                  <th>Subject</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {normalizedSessions.slice(0, 15).map((item, idx) => (
                  <tr key={`log-${idx}`}>
                    <td>{item.hexId}</td>
                    <td>{formatScheduleDate(item.scheduledDate)}</td>
                    <td>{item.studentName}</td>
                    <td>{item.teacherName}</td>
                    <td>{item.subjectName}</td>
                    <td>
                      <span className="alb-status-badge completed">Recorded</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ===================================================================
            PAGE VIEW: CHAT
            =================================================================== */}
        {activeMenu === 'Chat' && (
          <div className="alb-section-card" style={{ minHeight: '540px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0 }}>Communication Center</h3>
                <p style={{ color: '#8c8299', margin: '4px 0 0', fontSize: '13px' }}>
                  Live messaging with students and educators.
                </p>
              </div>
              <button
                type="button"
                className="alb-btn-secondary"
                style={{ padding: '6px 14px', fontSize: '12px' }}
                onClick={() => {
                  fetchChatContacts();
                  if (selectedChatUser) fetchChatMessages(selectedChatUser.id, false);
                }}
              >
                ↻ Refresh
              </button>
            </div>

            <div className="alb-chat-container">
              {/* Contacts Sidebar */}
              <div className="alb-chat-sidebar">
                <div style={{ padding: '12px', borderBottom: '1px solid #eee7f5' }}>
                  <input
                    type="text"
                    placeholder="Search students or teachers..."
                    value={chatSearch}
                    onChange={(e) => setChatSearch(e.target.value)}
                    className="alb-search-input"
                    style={{ width: '100%', height: '36px', borderRadius: '8px', paddingLeft: '12px', fontSize: '13px', marginBottom: '8px' }}
                  />
                  <div style={{ display: 'flex', gap: '6px' }}>
                    {['all', 'student', 'teacher'].map((roleOpt) => (
                      <button
                        key={roleOpt}
                        type="button"
                        onClick={() => setChatRoleFilter(roleOpt)}
                        style={{
                          flex: 1,
                          padding: '5px 8px',
                          fontSize: '11px',
                          fontWeight: 600,
                          borderRadius: '6px',
                          border: '1px solid',
                          borderColor: chatRoleFilter === roleOpt ? '#79288a' : '#e2d9ec',
                          background: chatRoleFilter === roleOpt ? '#79288a' : '#fff',
                          color: chatRoleFilter === roleOpt ? '#fff' : '#645973',
                          cursor: 'pointer',
                          textTransform: 'capitalize',
                        }}
                      >
                        {roleOpt === 'all' ? 'All' : `${roleOpt}s`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="alb-chat-contacts-list">
                  {chatContacts
                    .filter((c) => {
                      const matchesRole = chatRoleFilter === 'all' || c.role === chatRoleFilter;
                      const q = chatSearch.trim().toLowerCase();
                      const matchesQuery =
                        !q ||
                        (c.name || '').toLowerCase().includes(q) ||
                        (c.email || '').toLowerCase().includes(q);
                      return matchesRole && matchesQuery;
                    })
                    .map((contact) => {
                      const isSelected = selectedChatUser?.id === contact.id;
                      return (
                        <div
                          key={contact.id}
                          className={`alb-chat-contact-item ${isSelected ? 'active' : ''}`}
                          onClick={() => {
                            setSelectedChatUser(contact);
                            fetchChatMessages(contact.id, false);
                          }}
                        >
                          <div className="alb-avatar-circle" style={{ width: '36px', height: '36px', fontSize: '14px' }}>
                            {(contact.name || 'U').charAt(0).toUpperCase()}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <strong style={{ fontSize: '13px', color: '#241b35', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {contact.name}
                              </strong>
                              {contact.unread_count > 0 && (
                                <span className="alb-nav-badge" style={{ marginLeft: '6px' }}>
                                  {contact.unread_count}
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '11px', color: '#8c8299', textTransform: 'capitalize' }}>
                              {contact.role} {contact.extra_info ? `• ${contact.extra_info}` : ''}
                            </div>
                            {contact.last_message && (
                              <div style={{ fontSize: '11px', color: '#645973', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                                {contact.last_message}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  {chatContacts.length === 0 && (
                    <div style={{ padding: '20px', textAlign: 'center', fontSize: '13px', color: '#8c8299' }}>
                      No contacts available.
                    </div>
                  )}
                </div>
              </div>

              {/* Conversation Panel */}
              <div className="alb-chat-main">
                {!selectedChatUser ? (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: '#8c8299', padding: '24px' }}>
                    <div style={{ fontSize: '36px', marginBottom: '10px' }}>💬</div>
                    <h4 style={{ margin: '0 0 6px', color: '#241b35' }}>Select a conversation</h4>
                    <p style={{ margin: 0, fontSize: '13px' }}>Choose a student or teacher from the list to view and send messages.</p>
                  </div>
                ) : (
                  <>
                    {/* Chat Header */}
                    <div className="alb-chat-header">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="alb-avatar-circle">
                          {(selectedChatUser.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <strong style={{ fontSize: '14px', color: '#241b35', display: 'block' }}>
                            {selectedChatUser.name}
                          </strong>
                          <span style={{ fontSize: '11px', color: '#8c8299', textTransform: 'capitalize' }}>
                            {selectedChatUser.role} • {selectedChatUser.email}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Messages List */}
                    <div className="alb-chat-messages">
                      {chatLoading ? (
                        <div style={{ textAlign: 'center', padding: '24px', color: '#8c8299', fontSize: '13px' }}>
                          Loading messages...
                        </div>
                      ) : chatMessages.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '32px', color: '#8c8299', fontSize: '13px' }}>
                          No messages yet. Start the conversation below!
                        </div>
                      ) : (
                        chatMessages.map((msg) => {
                          const isMine =
                            String(msg.sender) === String(currentUser?.id) ||
                            msg.sender_role === 'admin';
                          return (
                            <div
                              key={msg.id}
                              className={`alb-chat-bubble-wrap ${isMine ? 'mine' : 'theirs'}`}
                            >
                              <div className={`alb-chat-bubble ${isMine ? 'mine' : 'theirs'}`}>
                                {!isMine && (
                                  <div className="alb-chat-sender">{msg.sender_name}</div>
                                )}
                                <div className="alb-chat-text">{msg.message}</div>
                                <div className="alb-chat-time">
                                  {msg.created_at
                                    ? new Date(msg.created_at).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : ''}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={chatMessagesEndRef} />
                    </div>

                    {chatError && (
                      <div style={{ padding: '6px 14px', background: '#fef2f2', color: '#dc2626', fontSize: '12px' }}>
                        {chatError}
                      </div>
                    )}

                    {/* Message Input */}
                    <form className="alb-chat-input-bar" onSubmit={handleSendChatMessage}>
                      <input
                        type="text"
                        placeholder={`Message ${selectedChatUser.name}...`}
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        disabled={chatSending}
                      />
                      <button
                        type="submit"
                        className="alb-btn-primary"
                        disabled={chatSending || !chatInput.trim()}
                      >
                        {chatSending ? 'Sending...' : 'Send'}
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* =====================================================================
          3. RESCHEDULE MODAL (Functional with Django API)
          ===================================================================== */}
      {rescheduleModalOpen && selectedSessionForReschedule && (
        <div
          className="alb-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('alb-modal-overlay')) {
              setRescheduleModalOpen(false);
            }
          }}
        >
          <div className="alb-modal-card">
            <div className="alb-modal-header">
              <div>
                <h3 className="alb-modal-title">Reschedule Session</h3>
                <span style={{ fontSize: '12px', color: '#79288a', fontWeight: 600 }}>
                  {selectedSessionForReschedule.hexId} • {selectedSessionForReschedule.studentName}
                </span>
              </div>
              <button
                type="button"
                className="alb-modal-close-btn"
                onClick={() => setRescheduleModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveReschedule}>
              <div className="alb-modal-body">
                <div style={{ background: '#fbf9fd', border: '1px solid #f0e8f6', borderRadius: '10px', padding: '12px' }}>
                  <p style={{ margin: '0 0 4px', fontSize: '12px', color: '#8c8299' }}>
                    SUBJECT &amp; INSTRUCTOR
                  </p>
                  <strong style={{ color: '#1f162b' }}>
                    {selectedSessionForReschedule.subjectName}
                  </strong>{' '}
                  with <span>{selectedSessionForReschedule.teacherName}</span>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    New Scheduled Date *
                  </label>
                  <input
                    type="date"
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      Start Time *
                    </label>
                    <input
                      type="time"
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={newStartTime}
                      onChange={(e) => setNewStartTime(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      End Time *
                    </label>
                    <input
                      type="time"
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={newEndTime}
                      onChange={(e) => setNewEndTime(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Google Meet Link (Optional)
                  </label>
                  <input
                    type="url"
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    placeholder="https://meet.google.com/xxx-xxxx-xxx"
                    value={newMeetLink}
                    onChange={(e) => setNewMeetLink(e.target.value)}
                  />
                </div>
              </div>

              <div className="alb-modal-footer">
                <button
                  type="button"
                  className="alb-btn-secondary"
                  onClick={() => setRescheduleModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="alb-btn-primary"
                  disabled={isSubmittingReschedule}
                >
                  {isSubmittingReschedule ? 'Saving...' : 'Confirm Reschedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          4. REQUEST / SCHEDULE NEW SESSION MODAL
          ===================================================================== */}
      {requestModalOpen && (
        <div
          className="alb-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('alb-modal-overlay')) {
              setRequestModalOpen(false);
            }
          }}
        >
          <div className="alb-modal-card">
            <div className="alb-modal-header">
              <h3 className="alb-modal-title">Schedule New Session (Request)</h3>
              <button
                type="button"
                className="alb-modal-close-btn"
                onClick={() => setRequestModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRequestSession}>
              <div className="alb-modal-body">
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Select Student *
                  </label>
                  <select
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    value={reqStudentId}
                    onChange={(e) => setReqStudentId(e.target.value)}
                    required
                  >
                    <option value="">Choose student</option>
                    {students.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} (Class {st.student_class || st.class || '10'})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      Teacher *
                    </label>
                    <select
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={reqTeacherId}
                      onChange={(e) => {
                        setReqTeacherId(e.target.value);
                        setReqSubjectName('');
                      }}
                      required
                    >
                      <option value="">Choose teacher</option>
                      {teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      Subject *
                    </label>
                    {(() => {
                      const selectedTeacherObj = teachers.find(
                        (t) => String(t.id) === String(reqTeacherId)
                      );
                      const teacherSubjNames = Array.isArray(selectedTeacherObj?.subjects)
                        ? selectedTeacherObj.subjects.map((s) =>
                            String(typeof s === 'object' && s !== null ? s.name : s).toLowerCase()
                          )
                        : [];
                      const filteredReqSubjects = reqTeacherId
                        ? subjects.filter((sub) =>
                            teacherSubjNames.includes(String(sub.name).toLowerCase())
                          )
                        : [];

                      return (
                        <select
                          className="alb-search-input"
                          style={{
                            borderRadius: '8px',
                            height: '42px',
                            paddingLeft: '14px',
                            opacity: !reqTeacherId ? 0.65 : 1,
                            cursor: !reqTeacherId ? 'not-allowed' : 'pointer',
                          }}
                          value={reqSubjectName}
                          onChange={(e) => setReqSubjectName(e.target.value)}
                          disabled={!reqTeacherId}
                          required
                        >
                          <option value="">
                            {!reqTeacherId
                              ? 'Select teacher first'
                              : filteredReqSubjects.length === 0
                              ? 'No subjects assigned'
                              : 'Choose subject'}
                          </option>
                          {filteredReqSubjects.map((sub) => (
                            <option key={sub.id} value={sub.name}>
                              {sub.name}
                            </option>
                          ))}
                        </select>
                      );
                    })()}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      Total Sessions
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={reqSessionCount}
                      onChange={(e) => setReqSessionCount(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      Start Date *
                    </label>
                    <input
                      type="date"
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={reqStartDate}
                      onChange={(e) => setReqStartDate(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      Start Time
                    </label>
                    <input
                      type="time"
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={reqStartTime}
                      onChange={(e) => setReqStartTime(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      End Time
                    </label>
                    <input
                      type="time"
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={reqEndTime}
                      onChange={(e) => setReqEndTime(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Google Meet Link (Optional)
                  </label>
                  <input
                    type="url"
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    placeholder="https://meet.google.com/xxx-xxxx-xxx"
                    value={reqMeetLink}
                    onChange={(e) => setReqMeetLink(e.target.value)}
                  />
                </div>
              </div>

              <div className="alb-modal-footer">
                <button
                  type="button"
                  className="alb-btn-secondary"
                  onClick={() => setRequestModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="alb-btn-primary"
                  disabled={isSubmittingRequest}
                >
                  {isSubmittingRequest ? 'Scheduling...' : 'Save & Request Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          5. WALLET TOP-UP / RECHARGE MODAL (Requirement 3 & 4)
          ===================================================================== */}
      {walletModalOpen && walletSelectedStudent && (
        <div
          className="alb-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('alb-modal-overlay')) {
              setWalletModalOpen(false);
            }
          }}
        >
          <div className="alb-modal-card">
            <div className="alb-modal-header">
              <div>
                <h3 className="alb-modal-title">Student Wallet Recharge</h3>
                <span style={{ fontSize: '12px', color: '#79288a', fontWeight: 600 }}>
                  Credit sessions for {walletSelectedStudent.name}
                </span>
              </div>
              <button
                type="button"
                className="alb-modal-close-btn"
                onClick={() => setWalletModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmWalletCredit}>
              <div className="alb-modal-body">
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Select Subject Enrollment *
                  </label>
                  <select
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    value={walletSelectedEnrollmentId}
                    onChange={(e) => setWalletSelectedEnrollmentId(e.target.value)}
                    required
                  >
                    {(walletSelectedStudent.enrollments || []).map((en) => {
                      const sub = subjects.find(
                        (s) => String(s.id) === String(en.subject?.id || en.subject)
                      );
                      const subName = sub?.name || (typeof en.subject === 'object' ? en.subject.name : 'Subject');
                      const rem =
                        Number(en.sessionCount || en.total_sessions || 0) -
                        Number(en.attendedSessions || 0);
                      return (
                        <option key={en.id || en.enrollmentId} value={en.id || en.enrollmentId}>
                          {subName} ({rem} sessions left)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Session Credits to Add
                  </label>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                    {[4, 8, 12, 16, 24].map((num) => (
                      <button
                        key={num}
                        type="button"
                        className={`alb-filter-tab ${walletAddCredits === num ? 'active' : ''}`}
                        onClick={() => setWalletAddCredits(num)}
                        style={{ padding: '6px 14px' }}
                      >
                        +{num} Classes
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min="1"
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    value={walletAddCredits}
                    onChange={(e) => setWalletAddCredits(Number(e.target.value))}
                    required
                  />
                </div>

                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '10px', padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '13px', color: '#166534' }}>Estimated Amount:</span>
                    <strong style={{ fontSize: '16px', color: '#15803d' }}>
                      ₹{(walletAddCredits * RATE_PER_SESSION).toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div style={{ fontSize: '11px', color: '#16a34a' }}>
                    Calculation: {walletAddCredits} sessions &times; ₹{RATE_PER_SESSION}/session
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Payment Note / Reference
                  </label>
                  <input
                    type="text"
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    placeholder="e.g. GPay / Bank Transfer #94827"
                    value={walletPaymentNote}
                    onChange={(e) => setWalletPaymentNote(e.target.value)}
                  />
                </div>
              </div>

              <div className="alb-modal-footer">
                <button
                  type="button"
                  className="alb-btn-secondary"
                  onClick={() => setWalletModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="alb-btn-primary"
                  disabled={isSubmittingWallet}
                >
                  {isSubmittingWallet ? 'Updating...' : 'Confirm Wallet Credit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          6. ADD / EDIT STUDENT MODAL (Preserved from original code)
          ===================================================================== */}
      {showStudentForm && (
        <div
          className="alb-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('alb-modal-overlay')) {
              setShowStudentForm(false);
            }
          }}
        >
          <div className="alb-modal-card">
            <div className="alb-modal-header">
              <h3 className="alb-modal-title">
                {editStudent !== null ? 'Edit Student Details' : 'Register New Student'}
              </h3>
              <button
                type="button"
                className="alb-modal-close-btn"
                onClick={() => setShowStudentForm(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={addStudent}>
              <div className="alb-modal-body">
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    required
                  />
                  {studentFormErrors.name && (
                    <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>
                      {studentFormErrors.name}
                    </div>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      Class / Grade *
                    </label>
                    <input
                      type="text"
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={studentClass}
                      onChange={(e) => setStudentClass(e.target.value)}
                      required
                    />
                    {studentFormErrors.student_class && (
                      <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>
                        {studentFormErrors.student_class}
                      </div>
                    )}
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      Age *
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={studentAge}
                      onChange={(e) => setStudentAge(e.target.value)}
                      required
                    />
                    {studentFormErrors.age && (
                      <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>
                        {studentFormErrors.age}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Gender
                  </label>
                  <select
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    value={studentGender}
                    onChange={(e) => setStudentGender(e.target.value)}
                  >
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="not_specified">Not Specified</option>
                  </select>
                  {studentFormErrors.gender && (
                    <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>
                      {studentFormErrors.gender}
                    </div>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      maxLength={15}
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={studentWhatsApp}
                      onChange={(e) => setStudentWhatsApp(e.target.value)}
                      required
                    />
                    {studentFormErrors.whatsapp_number && (
                      <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>
                        {studentFormErrors.whatsapp_number}
                      </div>
                    )}
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      Alternative Phone
                    </label>
                    <input
                      type="tel"
                      maxLength={15}
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={studentAlternativeMobile}
                      onChange={(e) => setStudentAlternativeMobile(e.target.value)}
                    />
                    {studentFormErrors.alternative_mobile && (
                      <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>
                        {studentFormErrors.alternative_mobile}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    value={studentEmail}
                    onChange={(e) => setStudentEmail(e.target.value)}
                    required
                  />
                  {studentFormErrors.email && (
                    <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>
                      {studentFormErrors.email}
                    </div>
                  )}
                </div>

                {editStudent === null && (
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                      Password *
                    </label>
                    <input
                      type="password"
                      className="alb-search-input"
                      style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                      value={studentPassword}
                      onChange={(e) => setStudentPassword(e.target.value)}
                      required
                    />
                    {studentFormErrors.password && (
                      <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>
                        {studentFormErrors.password}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Residential Address *
                  </label>
                  <textarea
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '70px', padding: '10px 14px' }}
                    value={studentAddress}
                    onChange={(e) => setStudentAddress(e.target.value)}
                    required
                  />
                  {studentFormErrors.address && (
                    <div style={{ color: '#dc2626', fontSize: '12px', marginTop: '4px' }}>
                      {studentFormErrors.address}
                    </div>
                  )}
                </div>
              </div>

              <div className="alb-modal-footer">
                <button
                  type="button"
                  className="alb-btn-secondary"
                  onClick={() => setShowStudentForm(false)}
                  disabled={isSavingStudent}
                >
                  Cancel
                </button>
                <button type="submit" className="alb-btn-primary" disabled={isSavingStudent}>
                  {isSavingStudent
                    ? 'Saving...'
                    : editStudent !== null
                    ? 'Update Student'
                    : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          7. ADD / EDIT TEACHER MODAL
          ===================================================================== */}
      {showTeacherForm && (
        <div
          className="alb-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('alb-modal-overlay')) {
              setShowTeacherForm(false);
            }
          }}
        >
          <div className="alb-modal-card">
            <div className="alb-modal-header">
              <h3 className="alb-modal-title">
                {editTeacher !== null ? 'Edit Teacher Details' : 'Add New Teacher'}
              </h3>
              <button
                type="button"
                className="alb-modal-close-btn"
                onClick={() => setShowTeacherForm(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={editTeacher !== null ? updateTeacher : addTeacher}>
              <div className="alb-modal-body">
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    value={teacherEmail}
                    onChange={(e) => setTeacherEmail(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                    {editTeacher !== null ? 'New Password (optional)' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    className="alb-search-input"
                    style={{ borderRadius: '8px', height: '42px', paddingLeft: '14px' }}
                    placeholder={editTeacher !== null ? 'Leave blank to keep current password' : 'Enter password'}
                    value={teacherPassword}
                    onChange={(e) => setTeacherPassword(e.target.value)}
                    required={editTeacher === null}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                    Assigned Subjects
                  </label>
                  {subjects.length === 0 ? (
                    <p style={{ fontSize: '12px', color: '#8c8299', margin: 0 }}>
                      No subjects available. Add subjects under Batches first.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {subjects.map((sub) => {
                        const checked = teacherSubjects.includes(sub.name);
                        return (
                          <label
                            key={sub.id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '6px 12px',
                              borderRadius: '8px',
                              border: '1px solid',
                              borderColor: checked ? '#79288a' : '#e2d9ec',
                              background: checked ? '#f8f2fa' : '#fff',
                              color: checked ? '#79288a' : '#475569',
                              fontSize: '13px',
                              fontWeight: checked ? 600 : 500,
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setTeacherSubjects((prev) => [...prev, sub.name]);
                                } else {
                                  setTeacherSubjects((prev) =>
                                    prev.filter((name) => name !== sub.name)
                                  );
                                }
                              }}
                            />
                            {sub.name}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {teacherError && (
                  <div style={{ color: '#dc2626', fontSize: '13px', fontWeight: 600 }}>
                    ⚠️ {teacherError}
                  </div>
                )}
              </div>

              <div className="alb-modal-footer">
                <button
                  type="button"
                  className="alb-btn-secondary"
                  onClick={() => setShowTeacherForm(false)}
                  disabled={teacherSaving}
                >
                  Cancel
                </button>
                <button type="submit" className="alb-btn-primary" disabled={teacherSaving}>
                  {teacherSaving
                    ? 'Saving...'
                    : editTeacher !== null
                    ? 'Update Teacher'
                    : 'Save Teacher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* =====================================================================
          8. VIEW CLASS REPORT MODAL (ADMIN DASHBOARD - Requirement 7)
          ===================================================================== */}
      {showViewReportModal && selectedReportForView && (
        <div
          className="alb-modal-overlay"
          onClick={(e) => {
            if (e.target.classList.contains('alb-modal-overlay')) {
              setShowViewReportModal(false);
            }
          }}
        >
          <div className="alb-modal-card">
            <div className="alb-modal-header">
              <div>
                <h3 className="alb-modal-title">Session Class Report</h3>
                <span style={{ fontSize: '12px', color: '#79288a', fontWeight: 600 }}>
                  Report #{selectedReportForView.id} · Class #{selectedReportForView.scheduled_class}
                </span>
              </div>
              <button
                type="button"
                className="alb-modal-close-btn"
                onClick={() => setShowViewReportModal(false)}
              >
                ✕
              </button>
            </div>

            <div className="alb-modal-body">
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <span style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>Student:</span>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b' }}>
                    {selectedReportForView.studentName || selectedReportForView.student_name}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>Teacher:</span>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b' }}>
                    {selectedReportForView.teacherName || selectedReportForView.teacher_name}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>Subject:</span>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b' }}>
                    {selectedReportForView.subjectName || selectedReportForView.subject_name}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>Class / Grade:</span>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b' }}>
                    {selectedReportForView.studentClass || selectedReportForView.student_class || 'Class 10'}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>Date:</span>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b' }}>
                    {selectedReportForView.scheduledDate || selectedReportForView.scheduled_date}
                  </div>
                </div>

                <div>
                  <span style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>Time:</span>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e293b' }}>
                    {selectedReportForView.scheduledTime || selectedReportForView.scheduled_time}
                  </div>
                </div>
              </div>

              <div style={{ background: '#f8fafc', border: '1px solid #edf2f7', borderRadius: '10px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Topic Taught:
                </span>
                <h4 style={{ margin: 0, fontSize: '15px', color: '#0f172a' }}>
                  {selectedReportForView.topic}
                </h4>
              </div>

              <div style={{ background: '#f8fafc', border: '1px solid #edf2f7', borderRadius: '10px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Portion Covered:
                </span>
                <p style={{ margin: 0, fontSize: '13px', color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  {selectedReportForView.portion_covered}
                </p>
              </div>
            </div>

            <div className="alb-modal-footer">
              <button
                type="button"
                className="alb-btn-secondary"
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

export default AdminDashboard;
