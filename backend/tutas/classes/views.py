from django.shortcuts import render
from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import BasePermission, IsAuthenticated, AllowAny
from rest_framework.exceptions import ValidationError
from .models import ScheduledClass, ClassReport
from .serializers import ScheduledClassSerializer, ClassReportSerializer

class IsAdminOrAssignedTeacher(BasePermission):

    def has_permission(self, request, view):
        user = request.user

        if not user or not user.is_authenticated:
            return request.method in ['GET', 'HEAD', 'OPTIONS']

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
            return request.method in ['GET', 'HEAD', 'OPTIONS']

        if user.is_staff or getattr(user, 'role', '') == 'admin':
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

        if hasattr(user, 'student_profile'):
            return request.method in ['GET', 'HEAD', 'OPTIONS'] and obj.enrollment.student.user == user

        return False
        

class ScheduledClassViewSet(viewsets.ModelViewSet):
    queryset = ScheduledClass.objects.all()
    serializer_class = ScheduledClassSerializer
    permission_classes = [IsAdminOrAssignedTeacher]

    def get_queryset(self):
        user = self.request.user

        if not user or not user.is_authenticated or user.is_staff or getattr(user, 'role', '') == 'admin':
            return ScheduledClass.objects.all()

        if hasattr(user, 'teacher_profile'):
            return ScheduledClass.objects.filter(
                enrollment__teacher=user.teacher_profile
            )

        if hasattr(user, 'student_profile'):
            return ScheduledClass.objects.filter(
                enrollment__student=user.student_profile
            )

        return ScheduledClass.objects.all()


class ClassReportViewSet(viewsets.ModelViewSet):
    queryset = ClassReport.objects.all()
    serializer_class = ClassReportSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = ClassReport.objects.all()
        user = self.request.user

        # Support query params
        class_id = self.request.query_params.get('scheduled_class')
        student_id = self.request.query_params.get('student')
        teacher_id = self.request.query_params.get('teacher')

        if class_id:
            queryset = queryset.filter(scheduled_class_id=class_id)
        if student_id:
            queryset = queryset.filter(student_id=student_id)
        if teacher_id:
            queryset = queryset.filter(teacher_id=teacher_id)

        if user and user.is_authenticated:
            if user.is_staff or getattr(user, 'role', '') == 'admin':
                return queryset
            if hasattr(user, 'teacher_profile'):
                return queryset.filter(teacher=user.teacher_profile)
            if hasattr(user, 'student_profile'):
                return queryset.filter(student=user.student_profile)

        return queryset

    def perform_create(self, serializer):
        scheduled_class = serializer.validated_data.get('scheduled_class')
        if not scheduled_class:
            raise ValidationError({'scheduled_class': 'Scheduled class is required.'})

        # Prevent duplicate submissions
        if ClassReport.objects.filter(scheduled_class=scheduled_class).exists():
            raise ValidationError({'detail': 'A report has already been submitted for this session.'})

        # Validate topic and portion_covered
        topic = serializer.validated_data.get('topic', '').strip()
        portion_covered = serializer.validated_data.get('portion_covered', '').strip()

        if not topic:
            raise ValidationError({'topic': 'Topic is required.'})
        if not portion_covered:
            raise ValidationError({'portion_covered': 'Portion covered is required.'})

        enrollment = scheduled_class.enrollment

        # Save report permanently with correct relations
        report = serializer.save(
            student=enrollment.student,
            teacher=enrollment.teacher,
            subject=enrollment.subject,
            topic=topic,
            portion_covered=portion_covered
        )

        # Update session status to completed only after report is saved
        scheduled_class.status = 'completed'
        scheduled_class.save(update_fields=['status'])

        return report
