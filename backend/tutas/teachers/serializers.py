from django.db import transaction
from django.db.models import Q
from rest_framework import serializers
from subjects.models import Subject
from .models import Teacher, User


class TeacherSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='user.first_name', max_length=100)
    email = serializers.EmailField(source='user.email')
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    user_id = serializers.IntegerField(source='user.id', read_only=True)
    subjects = serializers.SlugRelatedField(
        many=True,
        slug_field='name',
        queryset=Subject.objects.all(),
        required=False,
    )

    class Meta:
        model = Teacher
        fields = [
            'id',
            'user_id',
            'name',
            'email',
            'password',
            'subjects',
        ]

    def validate_email(self, value):
        email = (value or '').strip().lower()
        qs = User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email))
        if self.instance and self.instance.user_id:
            qs = qs.exclude(id=self.instance.user_id)
        if qs.exists():
            raise serializers.ValidationError(
                'A user with this email address already exists.'
            )
        return email

    def create(self, validated_data):
        user_data = validated_data.pop('user')
        name = user_data['first_name'].strip()
        email = user_data['email'].strip().lower()
        password = (validated_data.pop('password', None) or '').strip()
        if not password:
            raise serializers.ValidationError(
                {'password': 'Password is required when creating a teacher.'}
            )

        subjects = validated_data.pop('subjects', [])

        with transaction.atomic():
            user = User.objects.create_user(
                username=email,
                email=email,
                first_name=name,
                password=password,
                role='teacher',
            )
            teacher = Teacher.objects.create(user=user)
            teacher.subjects.set(subjects)

        return teacher

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        password = (validated_data.pop('password', None) or '').strip()
        subjects = validated_data.pop('subjects', None)

        with transaction.atomic():
            user = instance.user
            user.first_name = user_data.get('first_name', user.first_name)
            if 'email' in user_data:
                user.email = user_data['email'].strip().lower()
                user.username = user.email
            if password:
                user.set_password(password)
            user.save()

            if subjects is not None:
                instance.subjects.set(subjects)

        return instance
