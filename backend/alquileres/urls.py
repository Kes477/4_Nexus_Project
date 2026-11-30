from rest_framework.routers import SimpleRouter

from .views import AlquilerViewSet

from .admin_views import AlquilerAdminViewSet

router = SimpleRouter()
router.register('admin/alquileres', AlquilerAdminViewSet, basename='admin-alquiler')
router.register('', AlquilerViewSet, basename='alquiler')

urlpatterns = router.urls
