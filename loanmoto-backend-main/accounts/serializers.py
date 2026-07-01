from rest_framework import serializers
from accounts.models import User, UserCredential

class UserCredentialSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = UserCredential
        fields = ['id', 'type', 'file_url', 'uploaded_at']

    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get('request')
            return request.build_absolute_uri(obj.file.url) if request else obj.file.url
        return None

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ['username', 'password', 'email', 'phone_number', 'role']

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            password=validated_data['password'],
            email=validated_data.get('email')
        )
        user.phone_number = validated_data.get('phone_number')
        user.role = validated_data.get('role', 'MEMBER')
        user.save()
        return user

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("Username already exists.")
        return value

class UserSerializer(serializers.ModelSerializer):
    credentials = UserCredentialSerializer(source='usercredential_set', many=True, read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'phone_number', 'created_at', 'verification_status', 'credit_score', 'credit_rating', 'is_active', 'last_login', 'terms_accepted_at', 'terms_version', 'credentials']

    def validate_username(self, value):
        user = self.instance
        if User.objects.filter(username=value).exclude(pk=user.pk).exists():
            raise serializers.ValidationError('Username already exists.')
        return value


class AdminUserSerializer(serializers.ModelSerializer):
    credentials = UserCredentialSerializer(source='usercredential_set', many=True, read_only=True)
    password = serializers.CharField(write_only=True, min_length=8, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'password',
            'email',
            'role',
            'phone_number',
            'created_at',
            'verification_status',
            'credit_score',
            'credit_rating',
            'is_active',
            'last_login',
            'terms_accepted_at',
            'terms_version',
            'credentials',
        ]
        read_only_fields = ['id', 'created_at', 'credit_score', 'credit_rating', 'last_login', 'terms_accepted_at', 'terms_version', 'credentials']

    def validate_username(self, value):
        users = User.objects.filter(username=value)
        if self.instance:
            users = users.exclude(pk=self.instance.pk)
        if users.exists():
            raise serializers.ValidationError('Username already exists.')
        return value

    def validate_password(self, value):
        if value == '':
            return None
        return value

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        user = User(**validated_data)
        user.set_password(password or User.objects.make_random_password())
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for field, value in validated_data.items():
            setattr(instance, field, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance
