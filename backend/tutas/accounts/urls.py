from django.urls import path
from .views import LoginView, LogoutView, CurrentUserView, ChatMessageListCreateView, ChatContactsView

urlpatterns = [
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('me/', CurrentUserView.as_view(), name='current-user'),
    path('messages/', ChatMessageListCreateView.as_view(), name='chat-messages'),
    path('chat-contacts/', ChatContactsView.as_view(), name='chat-contacts'),
]