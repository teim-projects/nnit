from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from lead_management.serializers import CustomerSerializer
from api.serializers import CustomUserDetailsSerializer
from .models import AMCContract, AMCCycle, AMCStatus
from .terms_models import AMCTermsMaster, AMCContractTerms, ensure_default_amc_terms

User = get_user_model()


class AMCCycleSerializer(serializers.ModelSerializer):
    created_by_details = CustomUserDetailsSerializer(source="created_by", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    payment_frequency_display = serializers.CharField(source="get_payment_frequency_display", read_only=True)

    class Meta:
        model = AMCCycle
        fields = "__all__"


class SimpleTechnicianSerializer(serializers.ModelSerializer):
    class Meta:
        from service_management.models import Technician
        model = Technician
        fields = ('id', 'technician_id', 'name', 'phone', 'specialization', 'status')


class SimpleServiceRequestSerializer(serializers.ModelSerializer):
    assigned_technician_details = SimpleTechnicianSerializer(source="assigned_technician", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    service_type_display = serializers.CharField(source="get_service_type_display", read_only=True)

    class Meta:
        from service_management.models import ServiceRequest
        model = ServiceRequest
        fields = (
            'id', 'service_id', 'service_type', 'service_type_display', 'title',
            'product_name', 'description', 'status', 'status_display', 'priority',
            'scheduled_date', 'assigned_technician', 'assigned_technician_details',
            'service_cost', 'resolution_notes'
        )


class AMCContractSerializer(serializers.ModelSerializer):
    customer_details = CustomerSerializer(source="customer", read_only=True, allow_null=True)
    support_coordinator_details = CustomUserDetailsSerializer(
        source="support_coordinator",
        read_only=True,
        allow_null=True
    )
    assigned_technician_details = SimpleTechnicianSerializer(
        source="assigned_technician",
        read_only=True,
        allow_null=True
    )
    linked_service_details = SimpleServiceRequestSerializer(
        source="linked_service",
        read_only=True,
        allow_null=True
    )
    created_by_details = CustomUserDetailsSerializer(
        source="created_by",
        read_only=True,
        allow_null=True
    )
    cycles = AMCCycleSerializer(many=True, read_only=True)
    service_requests = serializers.SerializerMethodField()
    terms = serializers.SerializerMethodField()
    terms_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False,
    )
    amc_type_display = serializers.CharField(source="get_amc_type_display", read_only=True)
    payment_frequency_display = serializers.CharField(source="get_payment_frequency_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    def get_terms(self, obj):
        cache = getattr(obj, '_prefetched_objects_cache', None)
        if cache and 'terms' in cache:
            qs = sorted(cache['terms'], key=lambda t: t.sequence)
        else:
            qs = AMCContractTerms.objects.filter(amc_contract=obj).order_by('sequence')
        return AMCContractTermsSerializer(qs, many=True).data

    def get_service_requests(self, obj):
        """Safely get service requests without N+1 queries when prefetched."""
        try:
            cache = getattr(obj, '_prefetched_objects_cache', None)
            if cache and 'service_requests' in cache:
                service_reqs = cache['service_requests']
            else:
                service_reqs = obj.service_requests.select_related('assigned_technician').all()
            return SimpleServiceRequestSerializer(service_reqs, many=True).data
        except Exception as e:
            print(f"Error serializing service_requests for AMC {obj.id}: {str(e)}")
            return []

    class Meta:
        model = AMCContract
        fields = "__all__"
        read_only_fields = ('id', 'contract_id', 'created_at', 'updated_at')

    def _sync_contract_terms(self, amc, terms_ids):
        if terms_ids is None:
            return
        AMCContractTerms.objects.filter(amc_contract=amc).delete()
        seq = 1
        for term_id in terms_ids:
            try:
                master = AMCTermsMaster.objects.get(pk=term_id, is_active=True)
                AMCContractTerms.objects.create(
                    amc_contract=amc,
                    master_term=master,
                    title=master.title,
                    content=master.content,
                    sequence=seq,
                    is_customized=False,
                )
                seq += 1
            except AMCTermsMaster.DoesNotExist:
                continue

    @transaction.atomic
    def create(self, validated_data):
        try:
            terms_ids = validated_data.pop("terms_ids", None)
            request = self.context.get("request")
            user = request.user if request and request.user.is_authenticated else None
            if user and "created_by" not in validated_data:
                validated_data["created_by"] = user

            start_date = validated_data.get("start_date")
            end_date = validated_data.get("end_date")
            annual_value = validated_data.get("annual_value", 0.00)
            payment_frequency = validated_data.get("payment_frequency", "quarterly")

            amc = AMCContract.objects.create(**validated_data)

            # Attach selected terms, or defaults when terms_ids is omitted
            if terms_ids is not None:
                self._sync_contract_terms(amc, terms_ids)
            else:
                ensure_default_amc_terms()
                default_terms = AMCTermsMaster.objects.filter(
                    is_active=True,
                    is_default=True,
                    amc_type__in=["all", amc.amc_type],
                ).order_by("sequence")
                for idx, master in enumerate(default_terms, start=1):
                    AMCContractTerms.objects.create(
                        amc_contract=amc,
                        master_term=master,
                        title=master.title,
                        content=master.content,
                        sequence=idx,
                        is_customized=False,
                    )

            # Create initial Cycle #1
            if start_date and end_date:
                today = timezone.now().date()
                if start_date > today:
                    st = AMCStatus.SCHEDULED
                elif (end_date - today).days <= 30 and end_date >= today:
                    st = AMCStatus.EXPIRING_SOON
                elif end_date < today:
                    st = AMCStatus.EXPIRED
                else:
                    st = AMCStatus.ACTIVE

                AMCCycle.objects.create(
                    amc_contract=amc,
                    cycle_number=1,
                    start_date=start_date,
                    end_date=end_date,
                    annual_value=annual_value,
                    payment_frequency=payment_frequency,
                    status=st,
                    remarks="Initial Contract Cycle",
                    created_by=user
                )
                try:
                    amc.sync_active_cycle_data()
                except Exception as sync_err:
                    print(f"Warning: Failed to sync cycle data: {str(sync_err)}")

            # Generate scheduled service visits & calculate per_visit_amount
            try:
                amc.generate_schedule()
            except Exception as gen_err:
                print(f"Warning: Failed to generate schedule: {str(gen_err)}")

            return amc
        except Exception as e:
            print(f"❌ Error creating AMC contract: {str(e)}")
            import traceback
            traceback.print_exc()
            raise

    @transaction.atomic
    def update(self, instance, validated_data):
        terms_ids = validated_data.pop("terms_ids", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if terms_ids is not None:
            self._sync_contract_terms(instance, terms_ids)

        # Update active cycle if dates/annual value changed on header
        active_cycle = instance.cycles.filter(status__in=[AMCStatus.ACTIVE, AMCStatus.EXPIRING_SOON, AMCStatus.SCHEDULED]).order_by('-cycle_number').first()
        if active_cycle:
            if "start_date" in validated_data and validated_data["start_date"]:
                active_cycle.start_date = validated_data["start_date"]
            if "end_date" in validated_data and validated_data["end_date"]:
                active_cycle.end_date = validated_data["end_date"]
            if "annual_value" in validated_data:
                active_cycle.annual_value = validated_data["annual_value"]
            if "payment_frequency" in validated_data:
                active_cycle.payment_frequency = validated_data["payment_frequency"]
            active_cycle.save()

        instance.sync_active_cycle_data()
        return instance




# ============================================================================
# NEW SERIALIZERS FOR SERVICE SCHEDULES, VISITS, AND RENEWALS
# ============================================================================

from .models import AMCServiceSchedule, AMCServiceVisit, AMCRenewal


class AMCServiceScheduleSerializer(serializers.ModelSerializer):
    """Serializer for AMC Service Schedule (planned dates)"""
    amc_contract_id = serializers.CharField(source='amc_contract.contract_id', read_only=True)
    customer_name = serializers.CharField(source='amc_contract.customer.name', read_only=True)
    approved_by_name = serializers.CharField(source='approved_by.get_full_name', read_only=True)
    
    class Meta:
        model = AMCServiceSchedule
        fields = '__all__'
        read_only_fields = ('id', 'created_at', 'reminder_sent_at', 'completed_at', 'approved_at')


class AMCServiceVisitSerializer(serializers.ModelSerializer):
    """Serializer for AMC Service Visit (actual visits with technician allocation)"""
    amc_contract_id = serializers.CharField(source='amc_contract.contract_id', read_only=True)
    customer_name = serializers.CharField(source='amc_contract.customer.name', read_only=True)
    customer_details = CustomerSerializer(source='amc_contract.customer', read_only=True)
    
    product_name = serializers.CharField(source='product.name', read_only=True)
    technician_details = SimpleTechnicianSerializer(source='technicians', many=True, read_only=True)
    
    crm_service_details = SimpleServiceRequestSerializer(source='crm_service', read_only=True)
    allocation_status_display = serializers.CharField(source='get_allocation_status_display', read_only=True)
    
    class Meta:
        model = AMCServiceVisit
        fields = '__all__'
        read_only_fields = ('id', 'created_at', 'updated_at', 'crm_service_created_at')
    
    def validate(self, data):
        """Validate that service date is not in the past (unless rescheduling)"""
        service_date = data.get('service_date')
        if service_date and service_date < timezone.now().date():
            if not self.instance:  # Creating new visit
                raise serializers.ValidationError({
                    'service_date': 'Service date cannot be in the past'
                })
        return data


class AMCRenewalSerializer(serializers.ModelSerializer):
    """Serializer for AMC Renewal requests"""
    amc_contract_id = serializers.CharField(source='amc_contract.contract_id', read_only=True)
    customer_name = serializers.CharField(source='amc_contract.customer.name', read_only=True)
    customer_details = CustomerSerializer(source='amc_contract.customer', read_only=True)
    
    admin_action_by_name = serializers.CharField(source='admin_action_by.get_full_name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    new_cycle_details = AMCCycleSerializer(source='new_cycle', read_only=True)
    
    class Meta:
        model = AMCRenewal
        fields = '__all__'
        read_only_fields = ('id', 'created_at', 'updated_at', 'customer_requested_at', 'admin_action_at')


# ============================================================================
# DASHBOARD SERIALIZERS
# ============================================================================

class AMCDashboardStatsSerializer(serializers.Serializer):
    """Serializer for dashboard statistics"""
    total_contracts = serializers.IntegerField()
    active_contracts = serializers.IntegerField()
    expiring_soon = serializers.IntegerField()
    expired_contracts = serializers.IntegerField()
    renewal_requests_pending = serializers.IntegerField()
    upcoming_visits_count = serializers.IntegerField()
    visits_today = serializers.IntegerField()
    visits_this_week = serializers.IntegerField()


class CalendarEventSerializer(serializers.Serializer):
    """Serializer for calendar events"""
    title = serializers.CharField()
    start = serializers.DateField()
    end = serializers.DateField(required=False, allow_null=True)
    backgroundColor = serializers.CharField()
    borderColor = serializers.CharField()
    extendedProps = serializers.DictField()


class AMCTermsMasterSerializer(serializers.ModelSerializer):
    class Meta:
        model = AMCTermsMaster
        fields = "__all__"
        read_only_fields = ("created_at", "updated_at", "created_by")

    def create(self, validated_data):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            validated_data["created_by"] = request.user
        return super().create(validated_data)


class AMCContractTermsSerializer(serializers.ModelSerializer):
    master_term_title = serializers.CharField(source="master_term.title", read_only=True)

    class Meta:
        model = AMCContractTerms
        fields = "__all__"
        read_only_fields = ("created_at", "updated_at")


class AMCContractTermsBulkCreateSerializer(serializers.Serializer):
    amc_contract = serializers.IntegerField()
    terms = serializers.ListField(
        child=serializers.DictField(),
        help_text="List of {master_term: id, sequence: int}",
    )

    def create(self, validated_data):
        amc_id = validated_data["amc_contract"]
        terms_data = validated_data["terms"]

        AMCContractTerms.objects.filter(amc_contract_id=amc_id).delete()

        created_terms = []
        for idx, term_data in enumerate(terms_data, start=1):
            master_term_id = term_data.get("master_term")
            sequence = term_data.get("sequence") or idx
            if master_term_id:
                master_term = AMCTermsMaster.objects.get(pk=master_term_id)
                ct = AMCContractTerms.objects.create(
                    amc_contract_id=amc_id,
                    master_term=master_term,
                    title=master_term.title,
                    content=master_term.content,
                    sequence=sequence,
                    is_customized=False,
                )
                created_terms.append(ct)

        return created_terms
