
from rest_framework import generics, serializers
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from .serializers import LogoutSerializer

from drf_spectacular.utils import extend_schema, inline_serializer

from .serializers import (
    RegisterSerializer,
    ProfileSerializer,
    ProfileUpdateSerializer,
    ChangePasswordSerializer,
)


class RegisterView(generics.CreateAPIView):

    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class ProfileView(APIView):

    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses=ProfileSerializer
    )
    def get(self, request):

        profile = request.user.profile

        serializer = ProfileSerializer(profile)

        return Response(serializer.data)


class ProfileUpdateView(APIView):

    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=ProfileUpdateSerializer,
        responses=ProfileSerializer
    )
    def patch(self, request):

        profile = request.user.profile

        serializer = ProfileUpdateSerializer(
            profile,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)

        serializer.save()

        return Response(ProfileSerializer(profile).data)


class ChangePasswordView(APIView):

    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=ChangePasswordSerializer,
        responses={
            200: inline_serializer(
                name='ChangePasswordResponse',
                fields={
                    'message': serializers.CharField()
                }
            )
        }
    )
    def post(self, request):

        serializer = ChangePasswordSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        serializer.save()

        return Response({
            'message': 'Password changed successfully.'
        })

class LogoutView(APIView):

    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=LogoutSerializer,
        responses={
            200: inline_serializer(
                name='LogoutResponse',
                fields={
                    'message': serializers.CharField()
                }
            )
        }
    )
    def post(self, request):

        serializer = LogoutSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            'message': 'Successfully logged out.'
        })
