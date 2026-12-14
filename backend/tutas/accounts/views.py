from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import ChatMessage, User
from .serializers import ChatMessageSerializer, LoginSerializer


VALID_ROLES = {'admin', 'teacher', 'student'}


class LoginView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        serializer = LoginSerializer(data=request.data)

        if serializer.is_valid():

            user = serializer.validated_data['user']

            if not user.role or user.role not in VALID_ROLES:
                return Response(
                    {'detail': 'Your account role is missing or invalid. Please contact an administrator.'},
                    status=status.HTTP_403_FORBIDDEN,
                )

            token, created = Token.objects.get_or_create(
                user=user
            )

            return Response({
                'token': token.key,
                'user_id': user.id,
                'email': user.email,
                'role': user.role
            })

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        request.user.auth_token.delete()

        return Response({
            'message': 'Logged out successfully'
        }, status=status.HTTP_200_OK)


class CurrentUserView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if not user.role or user.role not in VALID_ROLES:
            return Response(
                {'detail': 'Your account role is missing or invalid. Please contact an administrator.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response({
            'user_id': user.id,
            'email': user.email,
            'role': user.role,
            'name': user.get_full_name() or user.first_name or user.username,
        }, status=status.HTTP_200_OK)


class ChatContactsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        contacts = (
            User.objects.exclude(id=request.user.id)
            .filter(role__in=['student', 'teacher', 'admin'])
            .select_related('student_profile', 'teacher_profile')
            .prefetch_related('teacher_profile__subjects')
            .order_by('role', 'first_name', 'username')
        )

        result = []
        for contact in contacts:
            last_msg = (
                ChatMessage.objects.filter(
                    Q(sender=request.user, recipient=contact)
                    | Q(sender=contact, recipient=request.user)
                )
                .order_by('-created_at')
                .first()
            )
            unread_count = ChatMessage.objects.filter(
                sender=contact,
                recipient=request.user,
                is_read=False,
            ).count()

            extra_info = ''
            if contact.role == 'student' and hasattr(contact, 'student_profile'):
                extra_info = f"Class {contact.student_profile.student_class}"
            elif contact.role == 'teacher' and hasattr(contact, 'teacher_profile'):
                subj_names = list(contact.teacher_profile.subjects.values_list('name', flat=True))
                extra_info = ', '.join(subj_names) if subj_names else 'Educator'

            result.append({
                'id': contact.id,
                'name': contact.get_full_name() or contact.first_name or contact.username,
                'email': contact.email,
                'role': contact.role,
                'extra_info': extra_info,
                'unread_count': unread_count,
                'last_message': last_msg.message if last_msg else '',
                'last_message_time': last_msg.created_at if last_msg else None,
            })

        return Response(result, status=status.HTTP_200_OK)


class ChatMessageListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        other_user_id = request.query_params.get('user_id')
        if other_user_id:
            other_user = get_object_or_404(User, id=other_user_id)
            messages = ChatMessage.objects.filter(
                Q(sender=request.user, recipient=other_user)
                | Q(sender=other_user, recipient=request.user)
            ).order_by('created_at')

            # Mark incoming messages as read
            ChatMessage.objects.filter(
                sender=other_user,
                recipient=request.user,
                is_read=False,
            ).update(is_read=True)
        else:
            messages = ChatMessage.objects.filter(
                Q(sender=request.user) | Q(recipient=request.user)
            ).order_by('created_at')

        serializer = ChatMessageSerializer(messages, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        recipient_id = request.data.get('recipient')
        message_text = (request.data.get('message') or '').strip()

        if not recipient_id:
            return Response(
                {'detail': 'Recipient is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not message_text:
            return Response(
                {'detail': 'Message cannot be empty.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        recipient_user = get_object_or_404(User, id=recipient_id)
        chat_msg = ChatMessage.objects.create(
            sender=request.user,
            recipient=recipient_user,
            message=message_text,
        )
        serializer = ChatMessageSerializer(chat_msg)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
