from django.db import migrations
from django.db.models import Q


def populate_missing_roles(apps, schema_editor):
    """
    Safely assign missing roles to existing users based only on verified
    database relationships (Teacher profile, Student profile, or staff/superuser flags).
    Never guesses roles for unrelated accounts.
    """
    User = apps.get_model('accounts', 'User')
    Teacher = apps.get_model('teachers', 'Teacher')
    Student = apps.get_model('students', 'Student')

    teacher_user_ids = set(Teacher.objects.values_list('user_id', flat=True))
    student_user_ids = set(Student.objects.values_list('user_id', flat=True))

    users_without_role = User.objects.filter(Q(role__isnull=True) | Q(role=''))

    for user in users_without_role:
        if user.id in teacher_user_ids:
            user.role = 'teacher'
            user.save(update_fields=['role'])
        elif user.id in student_user_ids:
            user.role = 'student'
            user.save(update_fields=['role'])
        elif user.is_superuser or user.is_staff:
            user.role = 'admin'
            user.save(update_fields=['role'])


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0002_chatmessage'),
        ('teachers', '0001_initial'),
        ('students', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(populate_missing_roles, migrations.RunPython.noop),
    ]
