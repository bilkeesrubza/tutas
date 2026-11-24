from rest_framework.routers import DefaultRouter
from .views import ScheduledClassViewSet

router = DefaultRouter()
router.register('classes', ScheduledClassViewSet)
urlpatterns = router.urls