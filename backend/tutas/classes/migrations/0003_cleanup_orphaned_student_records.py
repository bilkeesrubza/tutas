from django.db import migrations


def cleanup_orphaned_student_records(apps, schema_editor):
    """
    Safely delete only orphaned Enrollment and ScheduledClass records whose
    student no longer exists in students_student. Never modifies or deletes
    records belonging to existing students, teachers, or subjects.
    """
    Student = apps.get_model('students', 'Student')
    Enrollment = apps.get_model('enrollments', 'Enrollment')
    ScheduledClass = apps.get_model('classes', 'ScheduledClass')

    valid_student_ids = set(Student.objects.values_list('id', flat=True))
    orphaned_enrollments = Enrollment.objects.exclude(student_id__in=valid_student_ids)
    orphaned_enrollment_ids = set(orphaned_enrollments.values_list('id', flat=True))
    valid_enrollment_ids = set(
        Enrollment.objects.filter(student_id__in=valid_student_ids).values_list('id', flat=True)
    )

    # Delete classes whose enrollment is missing or belongs to a deleted student
    ScheduledClass.objects.filter(enrollment_id__in=orphaned_enrollment_ids).delete()
    ScheduledClass.objects.exclude(enrollment_id__in=valid_enrollment_ids).delete()

    # Delete orphaned enrollments belonging to deleted students
    orphaned_enrollments.delete()


class Migration(migrations.Migration):

    dependencies = [
        ('classes', '0002_classreport'),
        ('enrollments', '0001_initial'),
        ('students', '0002_student_gender'),
    ]

    operations = [
        migrations.RunPython(cleanup_orphaned_student_records, migrations.RunPython.noop),
    ]
