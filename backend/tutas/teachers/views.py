from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from .models import Teacher
from .serializers import TeacherSerializer


class TeacherViewSet(viewsets.ModelViewSet):
    queryset = Teacher.objects.all()
    serializer_class = TeacherSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsAdminUser()]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return Teacher.objects.none()
        base_qs = (
            Teacher.objects.select_related('user')
            .prefetch_related('subjects')
            .order_by('-id')
        )
        if user.is_staff or getattr(user, 'role', '') == 'admin':
            return base_qs
        if hasattr(user, 'teacher_profile'):
            return base_qs.filter(user=user)
        if hasattr(user, 'student_profile'):
            return base_qs.filter(
                enrollments__student=user.student_profile
            ).distinct()
        return Teacher.objects.none()

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()

        # Prevent accidental deletion if the teacher is linked to enrollments
        if instance.enrollments.exists():
            return Response(
                {
                    'detail': (
                        'Cannot delete this teacher because they have existing student enrollments. '
                        'Please reassign or remove their enrollments first.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            user = instance.user
            instance.delete()
            if user:
                user.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)
