from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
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
        base_qs = Student.objects.select_related('user').order_by('-id')
        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return base_qs
        if hasattr(user, 'student_profile'):
            return base_qs.filter(user=user)
        if hasattr(user, 'teacher_profile'):
            return base_qs.filter(
                enrollments__teacher=user.teacher_profile
            ).distinct()
        return Student.objects.none()

    def destroy(self, request, *args, **kwargs):
        """
        Delete a student and all directly related student-specific records
        (enrollments, scheduled classes, class reports, attendance, and the
        student's User account) without affecting shared teachers or subjects.
        """
        instance = self.get_object()
        with transaction.atomic():
            user = instance.user
            instance.delete()
            if user:
                user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
