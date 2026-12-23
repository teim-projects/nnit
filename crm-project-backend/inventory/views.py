from decimal import Decimal
from django.db import transaction
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import (
    Category, SubCategory, Brand, UnitOfMeasure, Warehouse,
    InventoryProduct, WarehouseStock, Vendor,
    PurchaseOrder, GoodsReceiptNote, MaterialRequisition,
    MaterialTransferNote, DeliveryChallan, MaterialReturn,
    StockAdjustment, BillOfMaterials, BOMComponent, PriceRevision
)
from .serializers import (
    CategorySerializer, SubCategorySerializer, BrandSerializer, UnitOfMeasureSerializer,
    WarehouseSerializer, WarehouseStockSerializer, InventoryProductSerializer,
    VendorSerializer, PurchaseOrderSerializer, GoodsReceiptNoteSerializer,
    MaterialRequisitionSerializer, MaterialTransferNoteSerializer,
    DeliveryChallanSerializer, MaterialReturnSerializer, StockAdjustmentSerializer,
    BillOfMaterialsSerializer, PriceRevisionSerializer,
    _adjust_warehouse_stock, _resolve_warehouse
)
from .schema_guard import ensure_inventory_schema


class BaseInventoryViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def initial(self, request, *args, **kwargs):
        ensure_inventory_schema()
        return super().initial(request, *args, **kwargs)


class CategoryViewSet(BaseInventoryViewSet):
    queryset = Category.objects.all().order_by('name')
    serializer_class = CategorySerializer
    search_fields = ['name', 'code']


class SubCategoryViewSet(BaseInventoryViewSet):
    queryset = SubCategory.objects.all().select_related('category').order_by('name')
    serializer_class = SubCategorySerializer
    filterset_fields = ['category']


class BrandViewSet(BaseInventoryViewSet):
    queryset = Brand.objects.all().order_by('name')
    serializer_class = BrandSerializer


class UnitOfMeasureViewSet(BaseInventoryViewSet):
    queryset = UnitOfMeasure.objects.all().order_by('name')
    serializer_class = UnitOfMeasureSerializer


class WarehouseViewSet(BaseInventoryViewSet):
    queryset = Warehouse.objects.all().order_by('-is_primary', 'name')
    serializer_class = WarehouseSerializer


class InventoryProductViewSet(BaseInventoryViewSet):
    queryset = InventoryProduct.objects.all().select_related(
        'category', 'sub_category', 'brand', 'uom'
    ).prefetch_related('warehouse_stocks__warehouse', 'price_revisions').order_by('-id')
    serializer_class = InventoryProductSerializer
    search_fields = ['sku', 'name', 'barcode']
    filterset_fields = ['item_type', 'category', 'brand', 'is_active']


class WarehouseStockViewSet(BaseInventoryViewSet):
    queryset = WarehouseStock.objects.all().select_related('product', 'product__category', 'warehouse')
    serializer_class = WarehouseStockSerializer
    filterset_fields = ['product', 'warehouse']

    @action(detail=False, methods=['post'], url_path='adjust')
    @transaction.atomic
    def adjust(self, request):
        sku = request.data.get('sku')
        product_id = request.data.get('product')
        prod = (
            InventoryProduct.objects.filter(pk=product_id).first()
            if product_id
            else InventoryProduct.objects.filter(sku=sku).first()
        )
        if not prod:
            return Response({'detail': 'Product not found'}, status=status.HTTP_404_NOT_FOUND)

        sent_delta = Decimal(str(request.data.get('sentDelta') or 0))
        req_wh = request.data.get('warehouseId') or request.data.get('warehouse')
        if req_wh:
            wh = _resolve_warehouse(req_wh)
        elif sent_delta > 0:
            stocked = (
                WarehouseStock.objects
                .filter(product=prod, on_hand_quantity__gt=0)
                .select_related('warehouse')
                .order_by('-on_hand_quantity')
                .first()
            )
            wh = stocked.warehouse if stocked else _resolve_warehouse()
        else:
            wh = _resolve_warehouse()

        if not wh:
            return Response({'detail': 'No warehouse available'}, status=status.HTTP_400_BAD_REQUEST)

        if sent_delta > 0:
            existing = WarehouseStock.objects.filter(product=prod, warehouse=wh).first()
            available_in_wh = existing.on_hand_quantity if existing else Decimal('0.00')
            if available_in_wh < sent_delta:
                other = (
                    WarehouseStock.objects
                    .filter(product=prod, on_hand_quantity__gt=0)
                    .exclude(warehouse=wh)
                    .select_related('warehouse')
                    .order_by('-on_hand_quantity')
                    .first()
                )
                if other and (not existing or (existing.opening_quantity == 0 and existing.receipt_quantity == 0)):
                    return Response(
                        {
                            'detail': (
                                f'No stock in {wh.name} (Available: {available_in_wh}). '
                                f'Available in {other.warehouse.name}: {other.on_hand_quantity}. '
                                f'Please select {other.warehouse.name}.'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

        stock = _adjust_warehouse_stock(
            prod,
            wh,
            set_opening=request.data.get('opening'),
            receipt_delta=request.data.get('receiptDelta') or 0,
            sent_delta=sent_delta,
        )

        return Response(WarehouseStockSerializer(stock).data)


class VendorViewSet(BaseInventoryViewSet):
    queryset = Vendor.objects.all().order_by('-created_at', 'name')
    serializer_class = VendorSerializer
    search_fields = ['name', 'code', 'gstin', 'contact_person']


class PurchaseOrderViewSet(BaseInventoryViewSet):
    queryset = PurchaseOrder.objects.all().select_related('vendor', 'warehouse').prefetch_related('items__product').order_by('-created_at')
    serializer_class = PurchaseOrderSerializer
    filterset_fields = ['status', 'vendor', 'warehouse']

    @action(detail=True, methods=['get'], url_path='pdf')
    def pdf(self, request, pk=None):
        """Generate Purchase Order PDF for inline preview or file download."""
        from .utils.po_pdf_generator import generate_po_pdf

        po = self.get_object()
        try:
            pdf_bytes = generate_po_pdf(po, base_url=request.build_absolute_uri('/'))
        except Exception as exc:
            return Response(
                {'detail': f'Failed to generate PO PDF: {exc}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        is_download = str(request.query_params.get('download', '')).lower() in ('1', 'true', 'yes')
        disposition = 'attachment' if is_download else 'inline'
        safe_po_no = (po.po_number or f'PO-{po.id}').replace('/', '-').replace('\\', '-')
        filename = f'{safe_po_no}.pdf'

        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = f'{disposition}; filename="{filename}"'
        return response


class GoodsReceiptNoteViewSet(BaseInventoryViewSet):
    queryset = GoodsReceiptNote.objects.all().select_related('po', 'vendor', 'warehouse').prefetch_related('items__product').order_by('-created_at')
    serializer_class = GoodsReceiptNoteSerializer


class MaterialRequisitionViewSet(BaseInventoryViewSet):
    queryset = MaterialRequisition.objects.all().select_related('warehouse').prefetch_related('items__product').order_by('-created_at')
    serializer_class = MaterialRequisitionSerializer
    filterset_fields = ['status', 'priority']


class MaterialTransferNoteViewSet(BaseInventoryViewSet):
    queryset = MaterialTransferNote.objects.all().select_related('source_warehouse', 'destination_warehouse').prefetch_related('items__product').order_by('-created_at')
    serializer_class = MaterialTransferNoteSerializer


class DeliveryChallanViewSet(BaseInventoryViewSet):
    queryset = DeliveryChallan.objects.all().select_related('dispatch_warehouse').prefetch_related('items__product').order_by('-created_at')
    serializer_class = DeliveryChallanSerializer


class MaterialReturnViewSet(BaseInventoryViewSet):
    queryset = MaterialReturn.objects.all().select_related('receiving_warehouse').prefetch_related('items__product').order_by('-created_at')
    serializer_class = MaterialReturnSerializer


class StockAdjustmentViewSet(BaseInventoryViewSet):
    queryset = StockAdjustment.objects.all().select_related('warehouse').prefetch_related('items__product').order_by('-created_at')
    serializer_class = StockAdjustmentSerializer


class BillOfMaterialsViewSet(BaseInventoryViewSet):
    queryset = BillOfMaterials.objects.all().select_related('finished_product').prefetch_related('components__component_product', 'components__uom').order_by('-created_at')
    serializer_class = BillOfMaterialsSerializer

    @action(detail=True, methods=['post'], url_path='check-availability')
    def check_availability(self, request, pk=None):
        bom = self.get_object()
        units_to_produce = float(request.data.get('units', 1))
        warehouse_id = request.data.get('warehouse_id', None)

        report = []
        has_shortage = False

        for comp in bom.components.all():
            required_qty = float(comp.required_quantity) * units_to_produce
            available_qty = 0.0
            if comp.component_product:
                stocks = WarehouseStock.objects.filter(product=comp.component_product)
                if warehouse_id:
                    stocks = stocks.filter(warehouse_id=warehouse_id)
                available_qty = sum([float(s.available_quantity) for s in stocks])

            shortage_qty = max(0.0, required_qty - available_qty)
            if shortage_qty > 0:
                has_shortage = True

            report.append({
                'component_id': comp.component_product.id if comp.component_product else None,
                'component_sku': comp.component_sku or (comp.component_product.sku if comp.component_product else ''),
                'component_name': comp.component_name or (comp.component_product.name if comp.component_product else ''),
                'uom': comp.uom_code or (comp.uom.code if comp.uom else 'PCS'),
                'required_qty': required_qty,
                'available_qty': available_qty,
                'shortage_qty': shortage_qty,
                'status': 'shortage' if shortage_qty > 0 else 'available'
            })

        return Response({
            'bom_id': bom.id,
            'bom_name': bom.name,
            'finished_product': bom.finished_product_name or (bom.finished_product.name if bom.finished_product else ''),
            'units_requested': units_to_produce,
            'can_produce': not has_shortage,
            'components': report
        })

    @action(detail=True, methods=['post'], url_path='restore-version')
    @transaction.atomic
    def restore_version(self, request, pk=None):
        bom = self.get_object()
        version_id = request.data.get('version_id')
        versions = list(bom.versions_json or [])
        target = next((v for v in versions if str(v.get('id')) == str(version_id)), None)
        if not target:
            return Response({'detail': 'Version not found'}, status=status.HTTP_404_NOT_FOUND)

        next_num = len(versions) + 1
        new_ver = f"V{next_num}"
        for v in versions:
            v['is_active'] = False

        comps = target.get('components') or []
        bom.components.all().delete()
        for c in comps:
            prod = InventoryProduct.objects.filter(sku=c.get('sku')).first()
            BOMComponent.objects.create(
                bom=bom,
                component_product=prod,
                component_sku=c.get('sku', ''),
                component_name=c.get('name', ''),
                required_quantity=Decimal(str(c.get('qty') or 1)),
                uom_code=c.get('uom', 'PCS'),
                unit_cost=Decimal(str(c.get('unitCost') or 0)),
            )

        lab_cost = float(target.get('laborCost') or 0)
        mat_cost = float(target.get('materialCost') or 0)
        new_entry = {
            'id': int(timezone.now().timestamp() * 1000),
            'versionNo': new_ver,
            'is_active': True,
            'createdAt': timezone.now().date().isoformat(),
            'changedBy': 'Engineering Team',
            'changeReason': f"Restored previous recipe from revision {target.get('versionNo')}",
            'laborCost': lab_cost,
            'materialCost': mat_cost,
            'totalCost': float(target.get('totalCost') or (mat_cost + lab_cost)),
            'componentsCount': len(comps),
            'components': comps,
        }
        bom.version = new_ver
        bom.labor_cost = Decimal(str(lab_cost))
        bom.versions_json = [new_entry] + versions
        bom.save()
        return Response(BillOfMaterialsSerializer(bom).data)


class PriceRevisionViewSet(BaseInventoryViewSet):
    queryset = PriceRevision.objects.all().select_related('product').order_by('rev_no', 'id')
    serializer_class = PriceRevisionSerializer

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        sku = request.data.get('sku')
        prod = InventoryProduct.objects.filter(sku=sku).first()
        if not prod:
            return Response({'detail': 'Product not found'}, status=status.HTTP_404_NOT_FOUND)

        new_price = Decimal(str(request.data.get('newPrice') or request.data.get('new_price') or 0))
        existing = list(prod.price_revisions.order_by('rev_no', 'id'))
        if existing:
            old_price = existing[-1].new_price
            rev_no = len(existing) + 1
        else:
            old_price = prod.cost_price
            # Seed baseline Rev 1 first if none exist yet
            PriceRevision.objects.create(
                product=prod,
                rev_no=1,
                date='2026-01-01',
                old_price=old_price,
                new_price=old_price,
                change_amount=Decimal('0.00'),
                change_percent=Decimal('0.00'),
                reason='Initial baseline catalogue rate',
                changed_by='Procurement Team',
                approved_by='Director Ops',
                ref_doc='BASE-01',
            )
            rev_no = 2

        change_amount = new_price - old_price
        change_percent = (change_amount / old_price * Decimal('100')) if old_price > 0 else Decimal('0.00')
        rev = PriceRevision.objects.create(
            product=prod,
            rev_no=rev_no,
            date=request.data.get('date') or timezone.now().date(),
            old_price=old_price,
            new_price=new_price,
            change_amount=round(change_amount, 2),
            change_percent=round(change_percent, 2),
            reason=request.data.get('reason') or 'Market price review',
            changed_by=request.data.get('changedBy') or 'Procurement Manager',
            approved_by=request.data.get('approvedBy') or 'Director Operations',
            ref_doc=request.data.get('refDoc') or f"REV-{rev_no:02d}",
        )
        prod.cost_price = new_price
        prod.save(update_fields=['cost_price'])
        return Response(PriceRevisionSerializer(rev).data, status=status.HTTP_201_CREATED)
