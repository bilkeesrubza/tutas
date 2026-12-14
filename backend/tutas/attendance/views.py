from rest_framework import viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import BasePermission, IsAuthenticated
from .models import Attendance
from .serializers import AttendanceSerializer


class IsAdminOrAssignedTeacher(BasePermission):

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return True

        if hasattr(user, 'teacher_profile'):
            return view.action in ['list', 'retrieve', 'create', 'partial_update']

        return False

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return True

        if hasattr(user, 'teacher_profile'):
            if obj.scheduled_class.enrollment.teacher.user_id != user.id:
                return False

            if request.method in ['GET', 'HEAD', 'OPTIONS']:
                return True

            return request.method in ['PATCH', 'POST']

        return False


class AttendanceViewSet(viewsets.ModelViewSet):
    queryset = Attendance.objects.all()
    serializer_class = AttendanceSerializer
    permission_classes = [IsAuthenticated, IsAdminOrAssignedTeacher]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return Attendance.objects.none()

        base_qs = Attendance.objects.select_related(
            'scheduled_class',
            'scheduled_class__enrollment',
            'student__user',
        ).order_by('-marked_at', '-id')

        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return base_qs

        if hasattr(user, 'teacher_profile'):
            return base_qs.filter(
                scheduled_class__enrollment__teacher=user.teacher_profile
            )

        return Attendance.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        if user.is_staff or getattr(user, 'role', '') == 'admin':
            serializer.save()
            return

        scheduled_class = serializer.validated_data['scheduled_class']
        student = serializer.validated_data['student']
        enrollment = scheduled_class.enrollment

        if enrollment.teacher.user_id != user.id:
            raise PermissionDenied(
                'You cannot mark attendance for another teacher class.'
            )

        if enrollment.student_id != student.id:
            raise ValidationError(
                'This student does not belong to this class.'
            )

        serializer.save()
