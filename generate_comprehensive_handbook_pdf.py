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
            self.drawString(36, 756, "Vi CPaaS Telephony – Complete Step-by-Step Integration & Execution Handbook")
            self.drawRightString(576, 756, "NNIT CRM Integration")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(36, 750, 576, 750)
            
        # Footer on all pages
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(576, 20, page_text)
        self.drawString(36, 20, "CONFIDENTIAL – NNIT SMART PARKING & CRM TELEPHONY HANDBOOK")
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(36, 30, 576, 30)
        self.restoreState()

def build_handbook_pdf(filename="Vi_CPaaS_Telephony_Complete_Execution_Handbook.pdf"):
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
        fontSize=16,
        leading=20,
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
        spaceAfter=6
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13.5,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=7,
        spaceAfter=3,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#1e3a8a"),
        spaceBefore=5,
        spaceAfter=2,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.8,
        leading=11,
        textColor=colors.HexColor("#1e293b"),
        spaceAfter=3
    )

    bullet_style = ParagraphStyle(
        'Bullet_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=10.5,
        textColor=colors.HexColor("#1e293b"),
        leftIndent=10,
        spaceAfter=2
    )

    diag_style = ParagraphStyle(
        'Diag_Custom',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=6.2,
        leading=8.2,
        textColor=colors.HexColor("#0f172a"),
        backColor=colors.HexColor("#f8fafc"),
        borderColor=colors.HexColor("#94a3b8"),
        borderWidth=0.5,
        borderPadding=3.5,
        spaceBefore=2,
        spaceAfter=4,
        leftIndent=2,
        rightIndent=2
    )

    code_style = ParagraphStyle(
        'Code_Custom',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=6.4,
        leading=8.4,
        textColor=colors.HexColor("#0f172a"),
        backColor=colors.HexColor("#f1f5f9"),
        borderColor=colors.HexColor("#cbd5e1"),
        borderWidth=0.5,
        borderPadding=3.5,
        spaceBefore=2,
        spaceAfter=4,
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
        borderPadding=4.5,
        spaceBefore=3,
        spaceAfter=5
    )

    story = []

    # Title Banner
    story.append(Paragraph("Vi CPaaS Telephony – Complete Step-by-Step Integration & Execution Handbook", title_style))
    story.append(Paragraph("In-depth Architectural Walkthrough, Step-by-Step 'Kaise Kare' Explanations, Code Blueprints & Testing Guide", subtitle_style))

    # Meta Table
    meta_data = [
        [Paragraph("<b>Target System:</b> NNIT CRM (Django 5 / React / PostgreSQL)", tbl_cell_style), 
         Paragraph("<b>Provider:</b> Vodafone Idea (Vi) / Prudent Technologies", tbl_cell_style)],
        [Paragraph("<b>Base URL:</b> https://cts.myvi.in:8443", tbl_cell_style), 
         Paragraph("<b>Auth Standard:</b> JWT Bearer Token (24h validity)", tbl_cell_style)],
        [Paragraph("<b>Execution Mode:</b> 100% Cloud REST APIs (No Telecom Hardware Needed)", tbl_cell_style), 
         Paragraph("<b>Key Modules:</b> CTC (Click to Call), Call Controls, Webhook CDR, OBD (TTS)", tbl_cell_style)],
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
    story.append(Spacer(1, 4))

    # Chapter 1: Real-life Concept
    story.append(Paragraph("Chapter 1: Asal Me Yeh Kya Hai Aur Kaise Kaam Karta Hai? (Concept & Analogy)", h1_style))
    story.append(Paragraph("<b>Real-Life Example (Swiggy / Zomato Call Masking Analogy):</b><br/>"
                           "Jaise aap Swiggy ya Zomato me delivery boy ko call karte hain, toh delivery boy ko aapka personal mobile number nahi dikhta, "
                           "aur na hi aapko uska personal number dikhta hai. Beech me Swiggy ka ek cloud number dono ko jodd deta hai.<br/>"
                           "Theek isi tarah <b>Vi CPaaS</b> aapke CRM ke liye kaam karega:<br/>"
                           "1. Telecaller CRM screen par lead ke phone number ke aage <b>[Call Now]</b> button dabata hai.<br/>"
                           "2. Pehle <b>telecaller ke khud ke mobile par call aayegi</b>.<br/>"
                           "3. Telecaller jaise hi call uthayega, Vi platform turant <b>customer ke mobile par ghanti bajayega</b>.<br/>"
                           "4. Customer phone uthayega aur dono aapas me baat karenge. Customer ki screen par aapki company ka official Vi number dikhega.<br/>"
                           "5. Call khatam hote hi, <b>baatchit ki audio recording (.mp3)</b> aur <b>call kitne minute chali</b>, yeh dono apne aap CRM lead timeline par save ho jayenge!", box_style))

    # Chapter 2: Visual Flow Diagrams
    story.append(Paragraph("Chapter 2: Visual Flow Diagrams (Architecture & Call Lifecycle)", h1_style))
    story.append(Paragraph("<b>DIAGRAM 1: Real-Life Call Bridging Flow (Kadam-dar-Kadam Kaise Call Milti Hai)</b>", h2_style))
    
    d1_text = (
        "+------------------------------------------------------------------------------------------------------------------+<br/>"
        "| STEP 1: CRM SCREEN               STEP 2: BACKEND SERVER            STEP 3: VI CLOUD GATEWAY                      |<br/>"
        "| [ Telecaller / Agent ]           [ Django REST API ]               [ cts.myvi.in:8443 ]                          |<br/>"
        "|        |                                  |                                  |                                   |<br/>"
        "|        | 1. Clicks [Call Now]             |                                  |                                   |<br/>"
        "|        +---------------------------------&gt;|                                  |                                   |<br/>"
        "|                                           | 2. Reuses Cached JWT Token       |                                   |<br/>"
        "|                                           | 3. POST /clicktocall/initiate-call                                   |<br/>"
        "|                                           +---------------------------------&gt;|                                   |<br/>"
        "|                                                                              |                                   |<br/>"
        "|                                           &lt;-- Returns callid: 26988056 ----+                                   |<br/>"
        "|                                           | (Saved in DB: CallLog)           |                                   |<br/>"
        "|                                                                              |                                   |<br/>"
        "| STEP 4: FIRST LEG (AGENT)                                                    |                                   |<br/>"
        "| [ Agent Mobile Phone ] &lt;================ Dials Agent First (apartyno) ========+                                   |<br/>"
        "|        | (Agent answers phone)                                               |                                   |<br/>"
        "|        +============================== Agent Answered Signal ===============&gt;|                                   |<br/>"
        "|                                                                              |                                   |<br/>"
        "| STEP 5: SECOND LEG (CUSTOMER)                                                 |                                   |<br/>"
        "| [ Customer Phone ]     &lt;================ Dials Customer (bpartyno) =========+                                   |<br/>"
        "|        | (Customer picks up)                                                 |                                   |<br/>"
        "|        v                                                                     v                                   |<br/>"
        "| [ AGENT PHONE ] &lt;===================== SECURE VOICE BRIDGE =====================&gt; [ CUSTOMER PHONE ]              |<br/>"
        "|                                                                              |                                   |<br/>"
        "| STEP 6: CALL ENDS & RECORDING                                                |                                   |<br/>"
        "| [ Django Pingback Webhook ] &lt;========= Sends Call Duration & Recording MP3 ===+                                   |<br/>"
        "|        | (Attached to Lead Timeline automatically)                                                               |<br/>"
        "+------------------------------------------------------------------------------------------------------------------+"
    )
    story.append(Paragraph(d1_text, diag_style))

    # Page Break to Page 2
    story.append(PageBreak())

    story.append(Paragraph("<b>DIAGRAM 2: Complete System Components & Tech Stack Flow</b>", h2_style))
    
    d2_text = (
        "  +----------------------+          +----------------------+          +-------------------------+<br/>"
        "  |  CRM FRONTEND (UI)   |          |  CRM BACKEND SERVER  |          |   REDIS MEMORY CACHE    |<br/>"
        "  |  React.js / Vite     |          |  Django 5 / Python   |          |   (Token Cache: 23 hrs) |<br/>"
        "  |  - Lead Details Card |          |  - Lead Call Views   |          |                         |<br/>"
        "  |  - [Call Now] Button |---------&gt;|  - ViCPaaSService    |---------&gt;|  Get/Set JWT idToken    |<br/>"
        "  |  - Active Timer Bar  |&lt;---------|  - Webhook Receiver  |&lt;---------|  (Prevents rate-limits) |<br/>"
        "  |  - Audio MP3 Player  |          |  - CallLog Database  |          +-------------------------+<br/>"
        "  +----------------------+          +----------------------+                       |<br/>"
        "                                               |                                   |<br/>"
        "                                               | HTTPS REST API (JSON)             |<br/>"
        "                                               v                                   |<br/>"
        "                            +-------------------------------------+                |<br/>"
        "                            |      VI CPaaS CLOUD PLATFORM        |&lt;---------------+<br/>"
        "                            |      https://cts.myvi.in:8443       |<br/>"
        "                            |      - JWT Authentication Service   |<br/>"
        "                            |      - Call Switching & Bridging    |<br/>"
        "                            |      - Telephony Voice Recording    |<br/>"
        "                            +-------------------------------------+<br/>"
        "                                      |                 |<br/>"
        "               +----------------------+                 +----------------------+<br/>"
        "               v                                                                v<br/>"
        "    [ Telecom PSTN Network ]                                         [ Telecom PSTN Network ]<br/>"
        "    Dials Agent (A-Party)                                            Dials Customer (B-Party)"
    )
    story.append(Paragraph(d2_text, diag_style))

    story.append(Paragraph("<b>DIAGRAM 3: In-Call Controls (Hold, Resume, Hangup) & Webhook Lifecycle</b>", h2_style))
    
    d3_text = (
        "+-------------------------------------------------------------------------------------------------------------------+<br/>"
        "| DURING LIVE CALL:                                                                                                 |<br/>"
        "| 1. AGENT CLICKS [HOLD]       --&gt; POST /HoldorResume (HoldorResume: '1')   --&gt; Customer hears hold music           |<br/>"
        "| 2. AGENT CLICKS [RESUME]     --&gt; POST /HoldorResume (HoldorResume: '0')   --&gt; Conversation resumes                |<br/>"
        "| 3. AGENT ADDS SUPERVISOR    --&gt; POST /callConference (cparty: 98xxxxxx)  --&gt; 3-Way Conference connected          |<br/>"
        "| 4. AGENT CLICKS [HANGUP]     --&gt; POST /CallDisconnection (call_id: xxxx)  --&gt; Call cuts immediately               |<br/>"
        "|                                                                                                                   |<br/>"
        "| AFTER CALL DISCONNECT (AUTOMATIC PINGBACK EVENT):                                                                 |<br/>"
        "| Vi CPaaS Platform --(POST Webhook)--&gt; https://chronolms.com/api/telephony/pingback/                             |<br/>"
        "| Payload: { callid: '26988056', duration: 185, status: 'Answered', recordingurl: 'https://vi.../rec.mp3' }        |<br/>"
        "| Action: Django updates CallLog table --&gt; Frontend Lead timeline displays audio player instantly!                 |<br/>"
        "+-------------------------------------------------------------------------------------------------------------------+"
    )
    story.append(Paragraph(d3_text, diag_style))

    story.append(Paragraph("<b>DIAGRAM 4: OBD Bulk Broadcast Flow (Automatic 1,000 Customers Ko Call Karna)</b>", h2_style))
    
    d4_text = (
        "[ Admin / Marketing ] --&gt; 1. createOBDCampaign (Set date, time window, retries)<br/>"
        "                             |<br/>"
        "                             v<br/>"
        "                      2. voiceUploadDynamic (Write Text: 'Namaste Chrono Smart Parking me swagat hai', lang: 'hi-IN')<br/>"
        "                             |<br/>"
        "                             v<br/>"
        "                      3. instantobdCampaignDataIngestion (Upload 1,000 Phone Numbers JSON)<br/>"
        "                             |<br/>"
        "                             v<br/>"
        "                      4. StartorStop API (status: 'S')<br/>"
        "                             |<br/>"
        "                             v<br/>"
        "Vi Outbound Engine calls 1,000 customers in parallel! If customer presses '1', DTMF input is captured into CRM."
    )
    story.append(Paragraph(d4_text, diag_style))

    # Page Break to Page 3
    story.append(PageBreak())

    # Chapter 3: Kaise Kare - Detailed Walkthrough
    story.append(Paragraph("Chapter 3: 'Kaise Kare' – Step-by-Step Practical Execution Guide", h1_style))
    story.append(Paragraph("Jab bhi aap ise execute karne baithenge, aapko line se niche diye gaye 5 steps follow karne hain:", body_style))

    story.append(Paragraph("<b>STEP 1: Vi Enterprise Team Se Onboarding & Credentials Lena</b>", h2_style))
    story.append(Paragraph("Vi (Vodafone Idea) sales/support team se contract sign hone ke baad aapko 3 main cheezein maangni hain:<br/>"
                           "• <b>Username & Password:</b> Yeh aapke account ki authentication identity hai.<br/>"
                           "• <b>CLI / DNI Number:</b> Yeh Vi ka virtual calling number hai jo customer ko screen par dikhega.<br/>"
                           "• <b>Webhook Registration:</b> Vi team ko apna URL dein (jaise: <code>https://chronolms.com/api/telephony/pingback/</code>) taaki call khatam hote hi recording audio URL aapke server par aa sake.", bullet_style))

    story.append(Paragraph("<b>STEP 2: Postman Me 1 Test Call Karke Verify Karna (Zero Code Test)</b>", h2_style))
    story.append(Paragraph("Kahi bhi code likhne se pehle Postman se test karna chahiye taaki pata chal jaye ki Vi ki service active hai ya nahi:<br/>"
                           "1. <b>Auth Token Test:</b> <code>POST https://cts.myvi.in:8443/Cpaas/api/v1/clicktocall/AuthToken</code><br/>"
                           "&nbsp;&nbsp;&nbsp;&nbsp;Body: <code>{\"username\": \"xxxx\", \"password\": \"yyyy\"}</code> --&gt; 200 OK aayega aur <code>idToken</code> mil jayega.<br/>"
                           "2. <b>Initiate Call Test:</b> <code>POST https://cts.myvi.in:8443/Cpaas/api/v1/clicktocall/initiate-call</code><br/>"
                           "&nbsp;&nbsp;&nbsp;&nbsp;Header: <code>Authorization: Bearer &lt;idToken&gt;</code><br/>"
                           "&nbsp;&nbsp;&nbsp;&nbsp;Body: <code>{\"cli\": \"10xxxxxx89\", \"apartyno\": \"Aapka_Number\", \"bpartyno\": \"Saathi_Ka_Number\", \"reference_id\": \"1\", \"channelflag\": 0, \"dtmfflag\": 0, \"recordingflag\": 0}</code><br/>"
                           "3. <b>Result:</b> Jaise hi Send dabayenge, pehle aapke mobile par ghanti bajegi, phone uthate hi saathi ke mobile par ghanti bajegi! Dono ki baat shuru ho jayegi. Isse confirm ho gaya ki Vi account 100% active hai.", bullet_style))

    story.append(Paragraph("<b>STEP 3: CRM Backend (.env & Database Model) Setup</b>", h2_style))
    story.append(Paragraph("Django backend ki <code>.env</code> file me credentials save karein:", bullet_style))
    
    env_sample = (
        "# crm-project-backend/.env\n"
        "VI_CPAAS_BASE_URL=https://cts.myvi.in:8443\n"
        "VI_CPAAS_USERNAME=your_username\n"
        "VI_CPAAS_PASSWORD=your_password\n"
        "VI_CPAAS_CLI=10xxxxxx89"
    )
    story.append(Paragraph(env_sample.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("Call ka pura data (durations, recording link, status) save karne ke liye <code>CallLog</code> model banayein:", bullet_style))
    
    model_sample = (
        "# crm-project-backend/lead/models.py\n"
        "from django.db import models\n"
        "from django.contrib.auth import get_user_model\n"
        "User = get_user_model()\n"
        "\n"
        "class CallLog(models.Model):\n"
        "    lead = models.ForeignKey('lead.Lead', on_delete=models.CASCADE, related_name='calls')\n"
        "    agent = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)\n"
        "    vi_call_id = models.CharField(max_length=50, unique=True, null=True, blank=True)\n"
        "    agent_phone = models.CharField(max_length=15)\n"
        "    customer_phone = models.CharField(max_length=15)\n"
        "    status = models.CharField(max_length=30, default='initiated')\n"
        "    duration_seconds = models.PositiveIntegerField(default=0)\n"
        "    recording_url = models.URLField(max_length=500, null=True, blank=True)\n"
        "    created_at = models.DateTimeField(auto_now_add=True)"
    )
    story.append(Paragraph(model_sample.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    # Page Break to Page 4
    story.append(PageBreak())

    story.append(Paragraph("<b>STEP 4: ViCPaaSService Master Python Class (Django Backend)</b>", h2_style))
    story.append(Paragraph("Yeh class Vi ke sath communication sambhalti hai. Isme <b>Token Caching (23 Hours)</b> shamil hai, jisse system har call par naya token mangne me time waste nahi karta aur 10x tezi se call lagti hai:", bullet_style))

    srv_full = (
        "# crm-project-backend/core/services/vi_cpaas.py\n"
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
        "                # Cache for 23 hours (token expires in 24 hours)\n"
        "                cache.set('vi_cpaas_id_token', token, timeout=82800)\n"
        "            else:\n"
        "                raise ValueError(f'Vi Auth Error: {res.status_code} - {res.text}')\n"
        "        return token\n"
        "\n"
        "    @classmethod\n"
        "    def initiate_call(cls, agent_number, customer_number, lead_id):\n"
        "        token = cls.get_token()\n"
        "        url = f'{cls.BASE_URL}/Cpaas/api/v1/clicktocall/initiate-call'\n"
        "        headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}\n"
        "        payload = {\n"
        "            'cli': settings.VI_CPAAS_CLI,\n"
        "            'apartyno': str(agent_number), 'bpartyno': str(customer_number),\n"
        "            'reference_id': str(lead_id), 'channelflag': 0, 'dtmfflag': 0, 'recordingflag': 0\n"
        "        }\n"
        "        return requests.post(url, json=payload, headers=headers, timeout=12).json()\n"
        "\n"
        "    @classmethod\n"
        "    def hold_or_resume(cls, call_id, hold_flag): # '1' = Hold, '0' = Resume\n"
        "        token = cls.get_token()\n"
        "        url = f'{cls.BASE_URL}/Cpaas/api/v1/clicktocall/HoldorResume'\n"
        "        headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}\n"
        "        return requests.post(url, json={'cli': settings.VI_CPAAS_CLI, 'call_id': str(call_id), 'HoldorResume': str(hold_flag)}, headers=headers, timeout=10).json()\n"
        "\n"
        "    @classmethod\n"
        "    def disconnect_call(cls, call_id):\n"
        "        token = cls.get_token()\n"
        "        url = f'{cls.BASE_URL}/Cpaas/api/v1/clicktocall/CallDisconnection'\n"
        "        headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}\n"
        "        return requests.post(url, json={'cli': settings.VI_CPAAS_CLI, 'call_id': int(call_id)}, headers=headers, timeout=10).json()"
    )
    story.append(Paragraph(srv_full.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>STEP 5: Webhook / Pingback Handler (Auto Recording & Duration Capture)</b>", h2_style))
    story.append(Paragraph("Jab call disconnect hoti hai, Vi platform is webhook par POST request bhejta hai. Yeh view use pakad kar database me audio link save karta hai:", bullet_style))

    wh_full = (
        "# crm-project-backend/lead/views_webhook.py\n"
        "from rest_framework.views import APIView\n"
        "from rest_framework.response import Response\n"
        "from .models import CallLog\n"
        "\n"
        "class ViPingbackReceiverView(APIView):\n"
        "    authentication_classes = [] # Public webhook from Vi\n"
        "    permission_classes = []\n"
        "\n"
        "    def post(self, request):\n"
        "        data = request.data\n"
        "        call_id = data.get('callid') or data.get('call_id')\n"
        "        duration = data.get('duration', 0)\n"
        "        rec_url = data.get('recordingurl') or data.get('recording_url')\n"
        "        if call_id:\n"
        "            CallLog.objects.filter(vi_call_id=str(call_id)).update(\n"
        "                duration_seconds=int(duration), recording_url=rec_url, status='completed'\n"
        "            )\n"
        "        return Response({'status': 'acknowledged'})"
    )
    story.append(Paragraph(wh_full.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    # Page Break to Page 5
    story.append(PageBreak())

    story.append(Paragraph("<b>STEP 6: React Frontend (Call Button, Live Bar & Audio Player)</b>", h2_style))
    story.append(Paragraph("React UI me telecaller ke liye 3 components jodenge:<br/>"
                           "1. <b>[Call Lead] Button:</b> Click karte hi <code>/api/telephony/initiate-call/{id}/</code> call hoga.<br/>"
                           "2. <b>Live Calling Bar:</b> Screen ke bottom par calling timer (01:45) aur <code>[Hold / Resume]</code>, <code>[Hangup]</code> buttons dikhenge.<br/>"
                           "3. <b>Audio Player:</b> Lead timeline par audio recording sunne ke liye player lag jayega:", bullet_style))

    react_code = (
        "// crm-project-frontend/src/components/LeadTelephonyWidget.jsx\n"
        "import React, { useState } from 'react';\n"
        "import api from '../services/api';\n"
        "\n"
        "export const LeadTelephonyWidget = ({ lead }) =&gt; {\n"
        "  const [calling, setCalling] = useState(false);\n"
        "  const handleCall = async () =&gt; {\n"
        "    setCalling(true);\n"
        "    try {\n"
        "      await api.post(`/api/telephony/initiate-call/${lead.id}/`);\n"
        "      alert('Call initiated! Pehle aapka mobile bajega, uthate hi customer connect hoga.');\n"
        "    } finally { setCalling(false); }\n"
        "  };\n"
        "  return (\n"
        "    &lt;div className='flex items-center gap-3 my-2'&gt;\n"
        "      &lt;button onClick={handleCall} disabled={calling} className='bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded font-semibold text-xs flex items-center gap-1'&gt;\n"
        "        📞 {calling ? 'Dialing...' : 'Call Lead'}\n"
        "      &lt;/button&gt;\n"
        "      {lead.latest_recording_url && (\n"
        "        &lt;audio controls src={lead.latest_recording_url} className='h-8'&gt;Your browser does not support audio.&lt;/audio&gt;\n"
        "      )}\n"
        "    &lt;/div&gt;\n"
        "  );\n"
        "};"
    )
    story.append(Paragraph(react_code.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    # Chapter 4: Troubleshooting & Checklist
    story.append(Paragraph("Chapter 4: Error Codes, Troubleshooting & Production Go-Live Checklist", h1_style))
    
    chk_rows = [
        [Paragraph("Code / Step", tbl_header_style), Paragraph("Meaning / Action Needed", tbl_header_style), Paragraph("How to Solve", tbl_header_style)],
        [Paragraph("<b>200 Success</b>", tbl_cell_bold), Paragraph("Request successfully processed by Vi CPaaS platform.", tbl_cell_style), Paragraph("Save <code>callid</code> to database.", tbl_cell_style)],
        [Paragraph("<b>401 Unauthorized</b>", tbl_cell_bold), Paragraph("Invalid username, password, or Bearer token expired.", tbl_cell_style), Paragraph("Clear cache and regenerate token via <code>/AuthToken</code>.", tbl_cell_style)],
        [Paragraph("<b>403 / 406 Token Expiry</b>", tbl_cell_bold), Paragraph("Token expired after 24 hours.", tbl_cell_style), Paragraph("<code>ViCPaaSService.get_token()</code> will auto-refresh automatically.", tbl_cell_style)],
        [Paragraph("<b>409 Invalid Language</b>", tbl_cell_bold), Paragraph("Language code in OBD voiceUpload is invalid.", tbl_cell_style), Paragraph("Use standard codes: <code>hi-IN</code> (Hindi), <code>en-IN</code> (English), <code>mr-IN</code> (Marathi).", tbl_cell_style)],
        [Paragraph("<b>Port 8443 Timeout</b>", tbl_cell_bold), Paragraph("Server firewall blocking outbound HTTPS to port 8443.", tbl_cell_style), Paragraph("Open outbound TCP port 8443 on your server firewall.", tbl_cell_style)]
    ]
    t_chk = Table(chk_rows, colWidths=[90, 240, 210])
    t_chk.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
    ]))
    story.append(t_chk)
    story.append(Spacer(1, 4))

    # Final Box
    story.append(Paragraph("<b>Final Advice & Agla Kadam (Next Steps):</b><br/>"
                           "Is handbook me pura architecture, visual diagrams, step-by-step 'kaise kare' explanations aur ready-to-use "
                           "Django/React code shamil hai. Abhi aapko live server me kuch bhi execute karne ki zaroorat nahi hai. "
                           "Jab bhi Vi team se aapko credentials (Username, Password, CLI) mil jayein, aap bas batayein--hum saath "
                           "milkar Step 2 (Postman 1-minute test) se shuru karke 15-20 minute me CRM me telephony live kar denge!", box_style))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[SUCCESS] Comprehensive Handbook PDF generated successfully: {filename}")

def build_handbook_docx(filename="Vi_CPaaS_Telephony_Complete_Execution_Handbook.docx"):
    doc = docx.Document()
    for s in doc.sections:
        s.top_margin = Inches(0.5)
        s.bottom_margin = Inches(0.5)
        s.left_margin = Inches(0.5)
        s.right_margin = Inches(0.5)

    p_title = doc.add_paragraph()
    r_title = p_title.add_run("Vi CPaaS Telephony – Complete Step-by-Step Integration & Execution Handbook")
    r_title.bold = True
    r_title.font.size = Pt(16)
    r_title.font.color.rgb = RGBColor(153, 27, 27)

    doc.add_heading("Chapter 1: Asal Me Yeh Kya Hai Aur Kaise Kaam Karta Hai?", level=1)
    doc.add_paragraph(
        "Jaise Swiggy/Zomato me delivery boy aur customer ko ek virtual number se connect kiya jata hai, "
        "theek waise hi Vi CPaaS kaam karta hai. Agent CRM me 'Call' button dabayega -> Pehle agent ke phone par ghanti bajegi -> "
        "Agent ke phone uthate hi customer ka phone bajega -> Dono baat karenge -> Call kat-te hi baatchit ki recording (.mp3) "
        "aur call time apne aap CRM me save ho jayega!"
    )

    doc.add_heading("Chapter 2: 'Kaise Kare' – 5 Steps Execution Guide", level=1)
    doc.add_paragraph(
        "Step 1: Vi se 3 details lena (Username, Password, CLI Virtual Number)\n"
        "Step 2: Postman se 1 test call karke apne mobile par verify karna\n"
        "Step 3: CRM backend me .env aur CallLog database model banana\n"
        "Step 4: ViCPaaSService Python class aur Webhook receiver lagana\n"
        "Step 5: React screen par green [Call Lead] button lagana aur recording check karna"
    )

    doc.save(filename)
    print(f"[SUCCESS] Comprehensive Handbook DOCX generated successfully: {filename}")

if __name__ == "__main__":
    build_handbook_pdf()
    build_handbook_docx()
