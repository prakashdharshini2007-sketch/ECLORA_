from django.contrib import admin
from django.urls import path
from core.views import EntryList
from core.orbit import orbit
from core.geo import reverse
from core.state import state
from core import live
urlpatterns=[path("api/article/<int:pk>/",live.article),path("api/news/",live.news),path("api/neo/",live.neo),path("api/comets/",live.comets),path("api/horizons/<str:body>/",live.horizons),path("api/state/<uuid:token>/",state),path("api/reverse/",reverse),path("api/orbit/",orbit),path("admin/",admin.site.urls),path("api/entries/",EntryList.as_view())]
