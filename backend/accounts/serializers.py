
from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Profile
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError



class RegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    role = serializers.ChoiceField(
        choices=Profile.ROLE_CHOICES,
        read_only=True
    )

    department = serializers.CharField(
        required=False,
        allow_blank=True
    )

    phone = serializers.CharField(
        required=False,
        allow_blank=True
    )


    email = serializers.EmailField(required=True)


    class Meta:
        model = User
        fields = [
            'username',
            'email',
            'password',
            'first_name',
            'last_name',
            'role',
            'department',
            'phone',
        ]

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "This email is already registered."
            )
        return value

    def create(self, validated_data):
        role = validated_data.pop('role', 'EMPLOYEE')
        department = validated_data.pop('department', '')
        phone = validated_data.pop('phone', '')

        password = validated_data.pop('password')

        user = User.objects.create_user(
            password=password,
            **validated_data
        )

        Profile.objects.create(
            user=user,
            role=role,
            department=department,
            phone=phone
        )

        return user
class ProfileSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source='user.username',
        read_only=True
    )

    email = serializers.EmailField(
        source='user.email',
        read_only=True
    )

    first_name = serializers.CharField(
        source='user.first_name',
        read_only=True
    )

    last_name = serializers.CharField(
        source='user.last_name',
        read_only=True
    )

    class Meta:
        model = Profile
        fields = [
            'username',
            'email',
            'first_name',
            'last_name',
            'role',
            'department',
            'phone',
        ]
class ProfileUpdateSerializer(serializers.Serializer):

    first_name = serializers.CharField(required=False, allow_blank=True)
    last_name = serializers.CharField(required=False, allow_blank=True)
    department = serializers.CharField(required=False, allow_blank=True)
    phone = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=15
    )

    def update(self, instance, validated_data):

        user = instance.user

        user.first_name = validated_data.pop(
            'first_name', user.first_name
        )
        user.last_name = validated_data.pop(
            'last_name', user.last_name
        )

        user.save()

        for key, value in validated_data.items():
            setattr(instance, key, value)

        instance.save()

        return instance


class ChangePasswordSerializer(serializers.Serializer):

    current_password = serializers.CharField(write_only=True)

    new_password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    confirm_password = serializers.CharField(write_only=True)

    def validate(self, data):

        user = self.context['request'].user

        if not user.check_password(data['current_password']):
            raise serializers.ValidationError({
                'current_password': 'Current password is incorrect.'
            })

        if data['new_password'] != data['confirm_password']:
            raise serializers.ValidationError({
                'confirm_password': 'New passwords do not match.'
            })

        if data['current_password'] == data['new_password']:
            raise serializers.ValidationError({
                'new_password': 'New password must be different.'
            })

        return data

    def save(self, **kwargs):

        user = self.context['request'].user

        user.set_password(self.validated_data['new_password'])
        user.save()

        return user

class LogoutSerializer(serializers.Serializer):

    refresh = serializers.CharField(write_only=True)

    def validate(self, attrs):
        try:
            token = RefreshToken(attrs['refresh'])

        except TokenError:
            raise serializers.ValidationError({
                'refresh': 'Invalid or expired refresh token.'
            })

        user = self.context['request'].user

        if str(token.get('user_id')) != str(user.pk):
            raise serializers.ValidationError({
                'refresh': 'This token does not belong to this user.'
            })

        self.token = token

        return attrs

    def save(self, **kwargs):
        self.token.blacklist()
