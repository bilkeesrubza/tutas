from rest_framework import serializers
from .models import Enrollment


class EnrollmentSerializer(serializers.ModelSerializer):
    completed_sessions_count = serializers.SerializerMethodField()

    class Meta:
        model = Enrollment
        fields = '__all__'

    def get_completed_sessions_count(self, obj):
        """Return pre-annotated completed count when available, else query cleanly."""
        annotated = getattr(obj, 'completed_count_annotated', None)
        if annotated is not None:
            return annotated
        return obj.scheduled_classes.filter(status='completed').count()
