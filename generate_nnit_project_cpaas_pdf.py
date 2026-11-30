import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT, TA_JUSTIFY
from reportlab.pdfgen import canvas
import docx
from docx.shared import Inches, Pt, RGBColor

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(num_pages)
            super().showPage()
        super().save()

    def draw_page_number(self, page_count):
        self.saveState()
        self.setFont("Helvetica-Bold", 7.5)
        self.setFillColor(colors.HexColor("#64748b"))
        
        # Header on page 2+
        if self._pageNumber > 1:
            self.drawString(36, 756, "NNIT CRM – Vi CPaaS Telephony Integration: Project Implementation Guide")
            self.drawRightString(576, 756, "crm-project-backend & frontend")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(36, 750, 576, 750)
            
        # Footer on all pages
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(576, 20, page_text)
        self.drawString(36, 20, "CONFIDENTIAL – NNIT SMART PARKING & CRM TELEPHONY INTEGRATION GUIDE")
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(36, 30, 576, 30)
        self.restoreState()

def build_pdf(filename="NNIT_CRM_Vi_CPaaS_Project_Implementation_Guide.pdf"):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=44,
        bottomMargin=44
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=19,
        textColor=colors.HexColor("#991b1b"),
        alignment=TA_LEFT,
        spaceAfter=3
    )

    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=5
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=6,
        spaceAfter=2,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=8.2,
        leading=11,
        textColor=colors.HexColor("#1e3a8a"),
        spaceBefore=4,
        spaceAfter=2,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=10.5,
        textColor=colors.HexColor("#1e293b"),
        spaceAfter=2.5
    )

    bullet_style = ParagraphStyle(
        'Bullet_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.3,
        leading=10,
        textColor=colors.HexColor("#1e293b"),
        leftIndent=10,
        spaceAfter=2
    )

    code_style = ParagraphStyle(
        'Code_Custom',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=6.2,
        leading=8.2,
        textColor=colors.HexColor("#0f172a"),
        backColor=colors.HexColor("#f8fafc"),
        borderColor=colors.HexColor("#cbd5e1"),
        borderWidth=0.5,
        borderPadding=3,
        spaceBefore=1.5,
        spaceAfter=3.5,
        leftIndent=2,
        rightIndent=2
    )

    tbl_header_style = ParagraphStyle(
        'TblHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7,
        leading=9,
        textColor=colors.HexColor("#ffffff")
    )

    tbl_cell_style = ParagraphStyle(
        'TblCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=6.8,
        leading=9,
        textColor=colors.HexColor("#1e293b")
    )

    tbl_cell_bold = ParagraphStyle(
        'TblCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=6.8,
        leading=9,
        textColor=colors.HexColor("#0f172a")
    )

    box_style = ParagraphStyle(
        'BoxStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=10.5,
        textColor=colors.HexColor("#065f46"),
        backColor=colors.HexColor("#ecfdf5"),
        borderColor=colors.HexColor("#10b981"),
        borderWidth=1,
        borderPadding=4,
        spaceBefore=3,
        spaceAfter=4
    )

    story = []

    # Title Banner
    story.append(Paragraph("NNIT CRM – Vi CPaaS Telephony Integration: Project Implementation Guide", title_style))
    story.append(Paragraph("Aapke Project (crm-project-backend & frontend) Me Exact Files, Models & Code Kaise Lagega", subtitle_style))

    # Meta Table
    meta_data = [
        [Paragraph("<b>Target Backend:</b> crm-project-backend (Django 5 / lead_management)", tbl_cell_style), 
         Paragraph("<b>Target Frontend:</b> crm-project-frontend (React / LeadDetails.jsx)", tbl_cell_style)],
        [Paragraph("<b>Lead Model:</b> lead_management.lead_management & Customer", tbl_cell_style), 
         Paragraph("<b>CPaaS Gateway:</b> https://cts.myvi.in:8443 (Vi Cloud)", tbl_cell_style)],
        [Paragraph("<b>Scope:</b> Sirf aapke project ki exact files aur steps (No extra theory)", tbl_cell_style), 
         Paragraph("<b>Status:</b> Ready-to-copy production blueprint", tbl_cell_style)],
    ]
    t_meta = Table(meta_data, colWidths=[270, 270])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f1f5f9")),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 3))

    # Summary Box
    story.append(Paragraph("<b>Aapke Project Me Yeh Kaise Kaam Karega:</b><br/>"
                           "Aapke CRM me <code>lead_management</code> app me har lead ka ek <code>customer.contact_number</code> hota hai. "
                           "Jab telecaller <code>LeadDetails.jsx</code> me <b>[Call Lead]</b> button dabayega:<br/>"
                           "1. Backend Vi CPaaS ko call bhejega: Agent ka number = <code>request.user.phone_number</code>, Customer = <code>lead.customer.contact_number</code>.<br/>"
                           "2. Pehle telecaller ka phone bajega, uthate hi customer ka phone bajega aur baat connect ho jayegi.<br/>"
                           "3. Call kat-te hi Vi Webhook se recording link aayega jo <code>LeadCallLog</code> table me save hokar screen par Audio Player ban jayega!", box_style))

    # Master File Modification Matrix
    story.append(Paragraph("1. Files Modification Checklist (Aapke Project Ki Kaunsi File Me Kya Badlega)", h1_style))
    
    file_matrix = [
        [Paragraph("Component", tbl_header_style), Paragraph("Exact File Path in Your Repo", tbl_header_style), Paragraph("Kya Karna Hai? (Action)", tbl_header_style)],
        [Paragraph("<b>1. Environment</b>", tbl_cell_bold), Paragraph("crm-project-backend/.env", tbl_cell_style), Paragraph("4 line k credentials add karna (Username, Password, CLI, URL).", tbl_cell_style)],
        [Paragraph("<b>2. Database Model</b>", tbl_cell_bold), Paragraph("crm-project-backend/lead_management/models.py", tbl_cell_style), Paragraph("<code>LeadCallLog</code> table jodna jo <code>lead_management</code> se linked hai.", tbl_cell_style)],
        [Paragraph("<b>3. DB Migration</b>", tbl_cell_bold), Paragraph("Terminal (manage.py)", tbl_cell_style), Paragraph("<code>python manage.py makemigrations && python manage.py migrate</code> chalana.", tbl_cell_style)],
        [Paragraph("<b>4. Vi Service Class</b>", tbl_cell_bold), Paragraph("crm-project-backend/lead_management/services/vi_cpaas.py", tbl_cell_style), Paragraph("Nayi service file banana jo Token cache aur Call initiate karegi.", tbl_cell_style)],
        [Paragraph("<b>5. Django Views</b>", tbl_cell_bold), Paragraph("crm-project-backend/lead_management/views_telephony.py", tbl_cell_style), Paragraph("Call Initiate View aur Webhook Receiver View banana.", tbl_cell_style)],
        [Paragraph("<b>6. URL Routes</b>", tbl_cell_bold), Paragraph("crm-project-backend/lead_management/urls.py", tbl_cell_style), Paragraph("Call initiate aur Pingback webhook ke routes jodna.", tbl_cell_style)],
        [Paragraph("<b>7. React Frontend</b>", tbl_cell_bold), Paragraph("crm-project-frontend/src/components/lead/LeadDetails.jsx", tbl_cell_style), Paragraph("Green <b>[📞 Call Lead]</b> button aur Audio Player UI lagana.", tbl_cell_style)]
    ]
    t_mat = Table(file_matrix, colWidths=[90, 250, 200])
    t_mat.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
    ]))
    story.append(t_mat)
    story.append(Spacer(1, 4))

    # Step by step file by file code
    story.append(Paragraph("2. Step-by-Step Code Implementation (File by File)", h1_style))

    story.append(Paragraph("<b>STEP 1: crm-project-backend/.env Me Credentials Add Karein</b>", h2_style))
    story.append(Paragraph("Apne backend ke <code>.env</code> file ke aakhri me yeh 4 variables daalein:", bullet_style))
    
    code_env = (
        "# crm-project-backend/.env\n"
        "VI_CPAAS_BASE_URL=https://cts.myvi.in:8443\n"
        "VI_CPAAS_USERNAME=your_username_from_vi\n"
        "VI_CPAAS_PASSWORD=your_password_from_vi\n"
        "VI_CPAAS_CLI=10xxxxxx89                 # Vi assigned virtual calling number"
    )
    story.append(Paragraph(code_env.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>STEP 2: crm-project-backend/lead_management/models.py Me LeadCallLog Model Jodein</b>", h2_style))
    story.append(Paragraph("Aapke project me model ka naam <code>lead_management</code> hai. Uske neeche yeh CallLog model add karein:", bullet_style))

    code_model = (
        "# crm-project-backend/lead_management/models.py (end of file me add karein)\n"
        "\n"
        "class LeadCallLog(models.Model):\n"
        "    lead = models.ForeignKey(lead_management, on_delete=models.CASCADE, related_name='call_logs')\n"
        "    agent = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)\n"
        "    vi_call_id = models.CharField(max_length=50, unique=True, null=True, blank=True)\n"
        "    agent_phone = models.CharField(max_length=20)\n"
        "    customer_phone = models.CharField(max_length=20)\n"
        "    status = models.CharField(max_length=30, default='initiated') # initiated, answered, completed, failed\n"
        "    duration_seconds = models.PositiveIntegerField(default=0)\n"
        "    recording_url = models.URLField(max_length=500, null=True, blank=True)\n"
        "    created_at = models.DateTimeField(auto_now_add=True)\n"
        "\n"
        "    class Meta:\n"
        "        ordering = ['-created_at']\n"
        "\n"
        "    def __str__(self):\n"
        "        return f'Call {self.vi_call_id} - Lead #{self.lead_id}'"
    )
    story.append(Paragraph(code_model.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>STEP 3: Database Migration Chalayein</b>", h2_style))
    story.append(Paragraph("Terminal me ye command chalayein taaki database me table ban jaye:", bullet_style))
    
    code_mig = (
        "cd crm-project-backend\n"
        "python manage.py makemigrations lead_management\n"
        "python manage.py migrate"
    )
    story.append(Paragraph(code_mig.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    # Page Break to Page 2
    story.append(PageBreak())

    story.append(Paragraph("<b>STEP 4: crm-project-backend/lead_management/services/vi_cpaas.py File Banayein</b>", h2_style))
    story.append(Paragraph("Naya folder <code>services</code> banayein aur uske andar <code>vi_cpaas.py</code> banakar yeh code rakhein:", bullet_style))

    code_srv = (
        "# crm-project-backend/lead_management/services/vi_cpaas.py\n"
        "import requests\n"
        "from django.core.cache import cache\n"
        "from django.conf import settings\n"
        "\n"
        "class ViCPaaSService:\n"
        "    BASE_URL = getattr(settings, 'VI_CPAAS_BASE_URL', 'https://cts.myvi.in:8443')\n"
        "\n"
        "    @classmethod\n"
        "    def get_token(cls):\n"
        "        token = cache.get('vi_cpaas_id_token')\n"
        "        if not token:\n"
        "            url = f'{cls.BASE_URL}/Cpaas/api/v1/clicktocall/AuthToken'\n"
        "            payload = {'username': settings.VI_CPAAS_USERNAME, 'password': settings.VI_CPAAS_PASSWORD}\n"
        "            res = requests.post(url, json=payload, timeout=10)\n"
        "            if res.status_code == 200:\n"
        "                token = res.json().get('idToken')\n"
        "                cache.set('vi_cpaas_id_token', token, timeout=82800) # 23 hours cache\n"
        "            else:\n"
        "                raise ValueError(f'Vi Auth Error: {res.status_code} - {res.text}')\n"
        "        return token\n"
        "\n"
        "    @classmethod\n"
        "    def initiate_lead_call(cls, agent_number, customer_number, lead_id):\n"
        "        token = cls.get_token()\n"
        "        url = f'{cls.BASE_URL}/Cpaas/api/v1/clicktocall/initiate-call'\n"
        "        headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}\n"
        "        payload = {\n"
        "            'cli': settings.VI_CPAAS_CLI,\n"
        "            'apartyno': str(agent_number),\n"
        "            'bpartyno': str(customer_number),\n"
        "            'reference_id': str(lead_id),\n"
        "            'channelflag': 0, 'dtmfflag': 0, 'recordingflag': 0\n"
        "        }\n"
        "        return requests.post(url, json=payload, headers=headers, timeout=12).json()"
    )
    story.append(Paragraph(code_srv.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>STEP 5: crm-project-backend/lead_management/views_telephony.py Banayein</b>", h2_style))
    story.append(Paragraph("Yeh file React frontend se call request legi aur Vi se aane wale Webhook recording ko pakdegi:", bullet_style))

    code_views = (
        "# crm-project-backend/lead_management/views_telephony.py\n"
        "from rest_framework.views import APIView\n"
        "from rest_framework.response import Response\n"
        "from rest_framework.permissions import IsAuthenticated\n"
        "from .models import lead_management, LeadCallLog\n"
        "from .services.vi_cpaas import ViCPaaSService\n"
        "\n"
        "class InitiateLeadCallView(APIView):\n"
        "    permission_classes = [IsAuthenticated]\n"
        "\n"
        "    def post(self, request, lead_id):\n"
        "        try:\n"
        "            lead = lead_management.objects.select_related('customer').get(id=lead_id)\n"
        "        except lead_management.DoesNotExist:\n"
        "            return Response({'error': 'Lead not found'}, status=404)\n"
        "\n"
        "        agent_phone = getattr(request.user, 'phone_number', None) or request.data.get('agent_phone')\n"
        "        customer_phone = lead.contact_person_number or lead.customer.contact_number\n"
        "\n"
        "        if not agent_phone or not customer_phone:\n"
        "            return Response({'error': 'Agent or Customer phone number missing'}, status=400)\n"
        "\n"
        "        resp = ViCPaaSService.initiate_lead_call(agent_phone, customer_phone, lead.id)\n"
        "        call_id = resp.get('message', {}).get('callid')\n"
        "\n"
        "        call_log = LeadCallLog.objects.create(\n"
        "            lead=lead, agent=request.user, vi_call_id=str(call_id),\n"
        "            agent_phone=agent_phone, customer_phone=customer_phone, status='initiated'\n"
        "        )\n"
        "        return Response({'success': True, 'call_id': call_id, 'log_id': call_log.id})\n"
        "\n"
        "class ViPingbackReceiverView(APIView):\n"
        "    authentication_classes = [] # Public Webhook from Vi Gateway\n"
        "    permission_classes = []\n"
        "\n"
        "    def post(self, request):\n"
        "        call_id = request.data.get('callid') or request.data.get('call_id')\n"
        "        duration = request.data.get('duration', 0)\n"
        "        rec_url = request.data.get('recordingurl') or request.data.get('recording_url')\n"
        "        if call_id:\n"
        "            LeadCallLog.objects.filter(vi_call_id=str(call_id)).update(\n"
        "                duration_seconds=int(duration), recording_url=rec_url, status='completed'\n"
        "            )\n"
        "        return Response({'status': 'acknowledged'})"
    )
    story.append(Paragraph(code_views.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Spacer(1, 4))

    story.append(Paragraph("<b>STEP 6: crm-project-backend/lead_management/urls.py Me Routes Jodein</b>", h2_style))
    story.append(Paragraph("Aapke <code>lead_management/urls.py</code> me in 2 naye endpoints ko add karein:", bullet_style))

    code_urls = (
        "# crm-project-backend/lead_management/urls.py\n"
        "from .views_telephony import InitiateLeadCallView, ViPingbackReceiverView\n"
        "\n"
        "urlpatterns += [\n"
        "    path('lead/<int:lead_id>/call/', InitiateLeadCallView.as_view(), name='initiate-lead-call'),\n"
        "    path('telephony/webhook/', ViPingbackReceiverView.as_view(), name='vi-pingback-webhook'),\n"
        "]"
    )
    story.append(Paragraph(code_urls.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>STEP 7: crm-project-frontend/src/components/lead/LeadDetails.jsx Me UI Button Lagayein</b>", h2_style))
    story.append(Paragraph("Lead Details page me contact number ke pass green <b>[📞 Call Lead]</b> button aur Audio Player laga dein:", bullet_style))

    code_frontend = (
        "// crm-project-frontend/src/components/lead/LeadDetails.jsx\n"
        "// Contact number ke bagal me yeh button render karein:\n"
        "const handleCallLead = async () => {\n"
        "  try {\n"
        "    const token = localStorage.getItem('access_token');\n"
        "    await axios.post(`/lead/lead/${lead.id}/call/`, {}, { headers: { Authorization: `Bearer ${token}` } });\n"
        "    alert('Call Mil Rahi Hai! Pehle aapke phone par ghanti aayegi, pick karte hi customer connect hoga.');\n"
        "  } catch (err) {\n"
        "    alert('Call initiate failed: ' + (err.response?.data?.error || err.message));\n"
        "  }\n"
        "};\n"
        "\n"
        "// JSX me Button aur Audio Player:\n"
        "<div className=\"flex items-center gap-3\">\n"
        "  <button onClick={handleCallLead} className=\"bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded font-bold text-xs\">\n"
        "    📞 Call Lead\n"
        "  </button>\n"
        "  {lead.latest_recording_url && (\n"
        "    <audio controls src={lead.latest_recording_url} className=\"h-8\" />\n"
        "  )}\n"
        "</div>"
    )
    story.append(Paragraph(code_frontend.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))
    story.append(Spacer(1, 4))

    # Summary Final Box
    story.append(Paragraph("<b>Final Summary (Sirf Itna Hi Karna Hai):</b><br/>"
                           "Aapko koi extra setup ya theoretical cheez nahi karni hai. Bas upar diye gaye 7 steps me apni files ko "
                           "update karna hai. Abhi live server par kuch mat badaliye. Jab Vi se 3 credentials (Username, Password, CLI) "
                           "aa jayenge, tab hum 15 minute me ye 7 steps chala kar aapke project me telephony live kar denge!", box_style))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[SUCCESS] Project Implementation Guide PDF generated successfully: {filename}")

def build_docx(filename="NNIT_CRM_Vi_CPaaS_Project_Implementation_Guide.docx"):
    doc = docx.Document()
    for s in doc.sections:
        s.top_margin = Inches(0.5)
        s.bottom_margin = Inches(0.5)
        s.left_margin = Inches(0.5)
        s.right_margin = Inches(0.5)

    p_title = doc.add_paragraph()
    r_title = p_title.add_run("NNIT CRM – Vi CPaaS Telephony Integration: Project Implementation Guide")
    r_title.bold = True
    r_title.font.size = Pt(16)
    r_title.font.color.rgb = RGBColor(153, 27, 27)

    doc.add_heading("1. Target Project Context", level=1)
    doc.add_paragraph(
        "Backend: crm-project-backend (Django 5, lead_management app, lead_management & Customer models)\n"
        "Frontend: crm-project-frontend (React / LeadDetails.jsx)\n"
        "Sirf aapke project ki exact files aur steps (baki sab removed)."
    )

    doc.add_heading("2. File-by-File Step-by-Step Implementation", level=1)
    doc.add_paragraph(
        "Step 1: crm-project-backend/.env (Add 4 credentials)\n"
        "Step 2: crm-project-backend/lead_management/models.py (Add LeadCallLog model)\n"
        "Step 3: Terminal (python manage.py makemigrations && python manage.py migrate)\n"
        "Step 4: crm-project-backend/lead_management/services/vi_cpaas.py (Create ViCPaaSService)\n"
        "Step 5: crm-project-backend/lead_management/views_telephony.py (Create InitiateLeadCallView & Webhook)\n"
        "Step 6: crm-project-backend/lead_management/urls.py (Register routes)\n"
        "Step 7: crm-project-frontend/src/components/lead/LeadDetails.jsx (Add green Call button & audio player)"
    )

    doc.save(filename)
    print(f"[SUCCESS] Project Implementation Guide DOCX generated successfully: {filename}")

if __name__ == "__main__":
    build_pdf()
    build_docx()
