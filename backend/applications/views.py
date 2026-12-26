from rest_framework import generics, serializers
from .models import Application, Status
from .serializers import ApplicationSerializer
from django.db.models import Q, Count
from rest_framework.pagination import PageNumberPagination
from rest_framework.views import APIView
from rest_framework.response import Response


class ApplicationPagination(PageNumberPagination):
    page_size = 20


class ApplicationListCreateView(generics.ListCreateAPIView):
    serializer_class = ApplicationSerializer
    pagination_class = ApplicationPagination

    def get_queryset(self):
        # Return only applications owned by the current user.

        queryset = Application.objects.filter(owner=self.request.user)
        status = self.request.query_params.get("status")
        search = self.request.query_params.get("search")

        if status is not None:
            if status not in Status.values:
                raise serializers.ValidationError({"status": "Choose a valid status."})
            queryset = queryset.filter(status=status)

        if search:
            queryset = queryset.filter(
                Q(company__icontains=search) | Q(role__icontains=search)
            )

        return queryset

    def perform_create(self, serializer):

        serializer.save(owner=self.request.user)


class ApplicationDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ApplicationSerializer

    def get_queryset(self):

        return Application.objects.filter(owner=self.request.user)


class ApplicationSummaryView(APIView):
    def get(self, request):
        queryset = Application.objects.filter(owner=request.user)
        counts = queryset.values("status").annotate(count=Count("id"))

        summary = {status: 0 for status in Status.values}

        for row in counts:
            summary[row["status"]] = row["count"]

        summary["total"] = sum(summary.values())

        return Response(summary)
