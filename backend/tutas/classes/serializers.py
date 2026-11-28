from rest_framework import serializers
from .models import ScheduledClass, ClassReport

class ClassReportSerializer(serializers.ModelSerializer):
    student_name = serializers.SerializerMethodField()
    teacher_name = serializers.SerializerMethodField()
    subject_name = serializers.SerializerMethodField()
    student_class = serializers.SerializerMethodField()
    scheduled_date = serializers.SerializerMethodField()
    scheduled_time = serializers.SerializerMethodField()

    class Meta:
        model = ClassReport
        fields = [
            'id',
            'scheduled_class',
            'student',
            'teacher',
            'subject',
            'topic',
            'portion_covered',
            'submitted_at',
            'student_name',
            'teacher_name',
            'subject_name',
            'student_class',
            'scheduled_date',
            'scheduled_time',
        ]
        read_only_fields = ['student', 'teacher', 'subject', 'submitted_at']

    def get_student_name(self, obj):
        if obj.student and obj.student.user:
            return obj.student.user.get_full_name() or obj.student.user.username
        return 'Student'

    def get_teacher_name(self, obj):
        if obj.teacher and obj.teacher.user:
            return obj.teacher.user.get_full_name() or obj.teacher.user.username
        return 'Teacher'

    def get_subject_name(self, obj):
        return obj.subject.name if obj.subject else 'Subject'

    def get_student_class(self, obj):
        return obj.student.student_class if obj.student else ''

    def get_scheduled_date(self, obj):
        return obj.scheduled_class.scheduled_date if obj.scheduled_class else None

    def get_scheduled_time(self, obj):
        if obj.scheduled_class:
            return f"{obj.scheduled_class.start_time} - {obj.scheduled_class.end_time}"
        return ''

    def validate(self, attrs):
        topic = attrs.get('topic', '').strip()
        portion_covered = attrs.get('portion_covered', '').strip()
        if not topic:
            raise serializers.ValidationError({"topic": "Topic taught is required."})
        if not portion_covered:
            raise serializers.ValidationError({"portion_covered": "Portion covered details are required."})
        return attrs


class ScheduledClassSerializer(serializers.ModelSerializer):
    report = ClassReportSerializer(read_only=True)

    class Meta:
        model = ScheduledClass
        fields = '__all__'
