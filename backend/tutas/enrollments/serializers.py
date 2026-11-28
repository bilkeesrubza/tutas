from rest_framework import serializers
from .models import Enrollment


class EnrollmentSerializer(serializers.ModelSerializer):
    completed_sessions_count = serializers.SerializerMethodField()

    class Meta:
        model = Enrollment
        fields = '__all__'

    def get_completed_sessions_count(self, obj):
        """Count scheduled classes with status='completed' for this enrollment."""
        return obj.scheduled_classes.filter(status='completed').count()
