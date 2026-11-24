from django.shortcuts import render
from rest_framework import viewsets
from rest_framework.permissions import BasePermission, IsAdminUser
from .models import ScheduledClass
from .serializers import ScheduledClassSerializer

class IsAdminOrAssignedTeacher(BasePermission):

    def has_permission(self, request, view):
        user = request.user

        if user.is_staff:
            return True

        if hasattr(user, 'teacher_profile'):
            return view.action in ['list', 'retrieve', 'partial_update']

        return False
    
    def has_object_permission(self, request, view, obj):
        user = request.user

        if user.is_staff:
            return True

        if hasattr(user, 'teacher_profile'):
            if obj.enrollment.teacher.user != user:
                return False

            if request.method in ['GET', 'HEAD', 'OPTIONS']:
                return True

            return (
                request.method == 'PATCH' and
                list(request.data.keys()) == ['status']
            )

        return False
        

class ScheduledClassViewSet(viewsets.ModelViewSet):
    queryset = ScheduledClass.objects.all()
    serializer_class = ScheduledClassSerializer
    permission_classes = [IsAdminOrAssignedTeacher]  # Admins and assigned teachers can access this viewset
    def get_queryset(self):
        user = self.request.user

        if user.is_staff:
            return ScheduledClass.objects.all()

        if hasattr(user, 'teacher_profile'):
            return ScheduledClass.objects.filter(
                        enrollment__teacher=user.teacher_profile
                    )

        return ScheduledClass.objects.none()

