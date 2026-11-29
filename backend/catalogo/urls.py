from rest_framework.routers import DefaultRouter
from .views import (
    CategoriaViewSet, ProductoViewSet, ReseniaViewSet,
    ProductoAdminViewSet, CategoriaAdminViewSet
)

router = DefaultRouter()
router.register('categorias', CategoriaViewSet, basename='categoria')
router.register('productos', ProductoViewSet, basename='producto')
router.register('resenias', ReseniaViewSet, basename='resenia')
router.register('admin/categorias', CategoriaAdminViewSet, basename='admin-categoria')
router.register('admin/productos', ProductoAdminViewSet, basename='admin-producto')

urlpatterns = router.urls