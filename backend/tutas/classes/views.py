from django.db import transaction
from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import BasePermission, IsAuthenticated
from .models import ScheduledClass, ClassReport
from .serializers import ScheduledClassSerializer, ClassReportSerializer


class IsAdminOrAssignedTeacher(BasePermission):

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return True

        if hasattr(user, 'teacher_profile'):
            return view.action in ['list', 'retrieve', 'partial_update']

        if hasattr(user, 'student_profile'):
            return view.action in ['list', 'retrieve']

        return False

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return True

        if hasattr(user, 'teacher_profile'):
            if obj.enrollment.teacher.user_id != user.id:
                return False

            if request.method in ['GET', 'HEAD', 'OPTIONS']:
                return True

            return (
                request.method == 'PATCH' and
                list(request.data.keys()) == ['status']
            )

        if hasattr(user, 'student_profile'):
            return (
                request.method in ['GET', 'HEAD', 'OPTIONS']
                and obj.enrollment.student.user_id == user.id
            )

        return False


class IsAdminOrAssignedTeacherForReport(BasePermission):
    """Enforce strict authentication and role authorization on ClassReport endpoints."""

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return True

        if hasattr(user, 'teacher_profile'):
            return view.action in ['list', 'retrieve', 'create']

        if hasattr(user, 'student_profile'):
            return view.action in ['list', 'retrieve']

        return False

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return True

        if hasattr(user, 'teacher_profile'):
            return (
                request.method in ['GET', 'HEAD', 'OPTIONS']
                and obj.teacher.user_id == user.id
            )

        if hasattr(user, 'student_profile'):
            return (
                request.method in ['GET', 'HEAD', 'OPTIONS']
                and obj.student.user_id == user.id
            )

        return False


class ScheduledClassViewSet(viewsets.ModelViewSet):
    queryset = ScheduledClass.objects.all()
    serializer_class = ScheduledClassSerializer
    permission_classes = [IsAuthenticated, IsAdminOrAssignedTeacher]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return ScheduledClass.objects.none()

        base_qs = ScheduledClass.objects.select_related(
            'enrollment',
            'enrollment__student__user',
            'enrollment__teacher__user',
            'enrollment__subject',
            'report',
            'report__student__user',
            'report__teacher__user',
            'report__subject',
            'report__scheduled_class',
        ).order_by('-scheduled_date', '-start_time', '-id')

        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return base_qs

        if hasattr(user, 'teacher_profile'):
            return base_qs.filter(enrollment__teacher=user.teacher_profile)

        if hasattr(user, 'student_profile'):
            return base_qs.filter(enrollment__student=user.student_profile)

        return ScheduledClass.objects.none()


class ClassReportViewSet(viewsets.ModelViewSet):
    queryset = ClassReport.objects.all()
    serializer_class = ClassReportSerializer
    permission_classes = [IsAuthenticated, IsAdminOrAssignedTeacherForReport]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return ClassReport.objects.none()

        queryset = ClassReport.objects.select_related(
            'scheduled_class',
            'student__user',
            'teacher__user',
            'subject',
        ).order_by('-submitted_at', '-id')

        class_id = self.request.query_params.get('scheduled_class')
        student_id = self.request.query_params.get('student')
        teacher_id = self.request.query_params.get('teacher')

        if class_id:
            queryset = queryset.filter(scheduled_class_id=class_id)
        if student_id:
            queryset = queryset.filter(student_id=student_id)
        if teacher_id:
            queryset = queryset.filter(teacher_id=teacher_id)

        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return queryset
        if hasattr(user, 'teacher_profile'):
            return queryset.filter(teacher=user.teacher_profile)
        if hasattr(user, 'student_profile'):
            return queryset.filter(student=user.student_profile)

        return ClassReport.objects.none()

    def perform_create(self, serializer):
        scheduled_class = serializer.validated_data.get('scheduled_class')
        if not scheduled_class:
            raise ValidationError({'scheduled_class': 'Scheduled class is required.'})

        topic = serializer.validated_data.get('topic', '').strip()
        portion_covered = serializer.validated_data.get('portion_covered', '').strip()

        if not topic:
            raise ValidationError({'topic': 'Topic is required.'})
        if not portion_covered:
            raise ValidationError({'portion_covered': 'Portion covered is required.'})

        with transaction.atomic():
            locked_class = (
                ScheduledClass.objects.select_for_update()
                .select_related('enrollment', 'enrollment__teacher', 'enrollment__student', 'enrollment__subject')
                .get(pk=scheduled_class.pk)
            )

            user = self.request.user
            if not (user.is_staff or getattr(user, 'role', '') == 'admin'):
                if not hasattr(user, 'teacher_profile') or locked_class.enrollment.teacher_id != user.teacher_profile.id:
                    raise PermissionDenied('You can only submit reports for your own assigned classes.')

            if ClassReport.objects.filter(scheduled_class=locked_class).exists():
                raise ValidationError({'detail': 'A report has already been submitted for this session.'})

            enrollment = locked_class.enrollment
            report = serializer.save(
                scheduled_class=locked_class,
                student=enrollment.student,
                teacher=enrollment.teacher,
                subject=enrollment.subject,
                topic=topic,
                portion_covered=portion_covered,
            )

            locked_class.status = 'completed'
            locked_class.save(update_fields=['status'])

        return report
