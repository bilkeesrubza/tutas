from django.db import models



class Enrollment(models.Model):
    student = models.ForeignKey('students.Student', on_delete=models.CASCADE, related_name='enrollments')
    subject = models.ForeignKey('subjects.Subject', on_delete=models.CASCADE, related_name='enrollments')
    teacher = models.ForeignKey('teachers.Teacher', on_delete=models.CASCADE, related_name='enrollments')
    total_sessions = models.PositiveIntegerField()
    enrolled_on = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True, db_index=True)

    def __str__(self):
        return f"{self.student} enrolled in {self.subject}"