from rest_framework import viewsets
from rest_framework.permissions import BasePermission
from .models import Attendance
from .serializers import AttendanceSerializer


class IsAdminOrAssignedTeacher(BasePermission):

    def has_permission(self, request, view):
        user = request.user

        if user.is_staff:
            return True

        if hasattr(user, 'teacher_profile'):
            return view.action in ['list', 'retrieve', 'create', 'partial_update']

        return False

    def has_object_permission(self, request, view, obj):
        user = request.user

        if user.is_staff:
            return True

        if hasattr(user, 'teacher_profile'):
            if obj.scheduled_class.enrollment.teacher.user != user:
                return False

            if request.method in ['GET', 'HEAD', 'OPTIONS']:
                return True

            return request.method in ['PATCH', 'POST']

        return False


class AttendanceViewSet(viewsets.ModelViewSet):
    queryset = Attendance.objects.all()
    serializer_class = AttendanceSerializer
    permission_classes = [IsAdminOrAssignedTeacher]

    def get_queryset(self):
        user = self.request.user

        if user.is_staff:
            return Attendance.objects.all()

        if hasattr(user, 'teacher_profile'):
            return Attendance.objects.filter(
                scheduled_class__enrollment__teacher=user.teacher_profile
            )
    def perform_create(self, serializer):
        user = self.request.user

        if user.is_staff:
            serializer.save()
            return

        scheduled_class = serializer.validated_data['scheduled_class']
        student = serializer.validated_data['student']

        enrollment = scheduled_class.enrollment

        if enrollment.teacher.user != user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied(
                'You cannot mark attendance for another teacher class.'
            )

        if enrollment.student != student:
            from rest_framework.exceptions import ValidationError
            raise ValidationError(
                'This student does not belong to this class.'
            )

        serializer.save()
        return Attendance.objects.none()