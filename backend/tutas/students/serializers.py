from django.db import transaction
from django.db.models import Q
from rest_framework import serializers
from .models import Student, User


class StudentSerializer(serializers.ModelSerializer):
    name = serializers.CharField(max_length=100, source='user.first_name')
    email = serializers.EmailField(source='user.email')
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    gender = serializers.ChoiceField(
        choices=Student.GENDER_CHOICES,
        required=False,
        default='not_specified',
    )

    class Meta:
        model = Student
        fields = [
            'id',
            'name',
            'email',
            'password',
            'student_class',
            'age',
            'gender',
            'whatsapp_number',
            'alternative_mobile',
            'address',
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

    def validate_whatsapp_number(self, value):
        cleaned = (value or '').strip()
        if not cleaned:
            raise serializers.ValidationError('WhatsApp number is required.')
        if len(cleaned) > 15:
            raise serializers.ValidationError(
                'WhatsApp number cannot exceed 15 characters.'
            )
        return cleaned

    def validate_alternative_mobile(self, value):
        cleaned = (value or '').strip()
        if len(cleaned) > 15:
            raise serializers.ValidationError(
                'Alternative phone cannot exceed 15 characters.'
            )
        return cleaned

    def validate(self, attrs):
        if self.instance is None:
            password = (attrs.get('password') or '').strip()
            if not password:
                raise serializers.ValidationError(
                    {'password': 'Password is required when creating a student.'}
                )
        return attrs

    def create(self, validated_data):
        user_data = validated_data.pop('user')
        name = user_data['first_name'].strip()
        email = user_data['email'].strip().lower()
        password = validated_data.pop('password')

        if not validated_data.get('gender'):
            validated_data['gender'] = 'not_specified'

        with transaction.atomic():
            user = User.objects.create_user(
                username=email,
                email=email,
                first_name=name,
                password=password,
                role='student',
            )

            student = Student.objects.create(
                user=user,
                **validated_data,
            )

        return student

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', {})
        password = (validated_data.pop('password', '') or '').strip()

        with transaction.atomic():
            user = instance.user
            user.first_name = user_data.get('first_name', user.first_name)
            if 'email' in user_data:
                user.email = user_data['email'].strip().lower()
                user.username = user.email
            if password:
                user.set_password(password)
            user.save()

            for field, value in validated_data.items():
                setattr(instance, field, value)

            instance.save()

        return instance
