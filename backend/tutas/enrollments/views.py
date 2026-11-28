from rest_framework import viewsets
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from .models import Enrollment
from .serializers import EnrollmentSerializer


class EnrollmentViewSet(viewsets.ModelViewSet):
    queryset = Enrollment.objects.all()
    serializer_class = EnrollmentSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsAdminUser()]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return Enrollment.objects.none()
        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return Enrollment.objects.all()
        if hasattr(user, 'teacher_profile'):
            return Enrollment.objects.filter(teacher=user.teacher_profile)
        if hasattr(user, 'student_profile'):
            return Enrollment.objects.filter(student=user.student_profile)
        return Enrollment.objects.none()
