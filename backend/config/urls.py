"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import include, path
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path("api/gestion/", include("usuarios.admin_urls")),
    path('admin/', admin.site.urls),
    path('api/auth/', include('usuarios.urls')),
    path('api/catalogo/', include('catalogo.urls')),
    path('api/inventario/', include('inventario.urls')),
    path('api/pilotos/', include('pilotos.urls')),
    path('api/reparaciones/', include('reparaciones.urls')),
    path('api/ubicaciones/', include('ubicaciones.urls')),
    path('api/ventas/', include('ventas.urls')),
    path('api/mensajeria/', include('mensajeria.urls')),
    path('api/suscripciones/', include('suscripciones.urls')),
    path('api-auth/', include('rest_framework.urls')),
    path('api/alquileres/', include('alquileres.urls')),
    path('api/reportes/', include('reportes.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)