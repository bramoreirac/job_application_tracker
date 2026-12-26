from django.urls import path

from .views import ApplicationListCreateView
from .views import ApplicationDetailView
from .views import ApplicationSummaryView

urlpatterns = [
    path("", ApplicationListCreateView.as_view(), name="application-list-create"),
    path("summary/", ApplicationSummaryView.as_view(), name="application-summary"),
    path("<uuid:pk>/", ApplicationDetailView.as_view(), name="application-detail"),
]
