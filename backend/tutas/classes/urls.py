from rest_framework.routers import DefaultRouter
from .views import ScheduledClassViewSet, ClassReportViewSet

router = DefaultRouter()
router.register('classes', ScheduledClassViewSet)
router.register('reports', ClassReportViewSet)
urlpatterns = router.urls
