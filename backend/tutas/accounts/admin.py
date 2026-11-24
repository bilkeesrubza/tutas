from django.contrib import admin
from .models import User
from django.contrib.auth.admin import UserAdmin

class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ('LMS Role', {'fields': ('role',)}),

    )
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('LMS Role', {'fields': ('role',)}),
    )
admin.site.register(User, CustomUserAdmin)
