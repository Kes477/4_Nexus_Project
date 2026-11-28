from rest_framework.routers import SimpleRouter

from .views import AlquilerViewSet

router = SimpleRouter()
router.register('', AlquilerViewSet, basename='alquiler')

urlpatterns = router.urls