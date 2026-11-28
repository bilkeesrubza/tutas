from rest_framework import viewsets
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from .models import Student
from .serializers import StudentSerializer


class StudentViewSet(viewsets.ModelViewSet):
    queryset = Student.objects.all()
    serializer_class = StudentSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsAdminUser()]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return Student.objects.none()
        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return Student.objects.all()
        if hasattr(user, 'student_profile'):
            return Student.objects.filter(user=user)
        if hasattr(user, 'teacher_profile'):
            return Student.objects.filter(
                enrollments__teacher=user.teacher_profile
            ).distinct()
        return Student.objects.none()
