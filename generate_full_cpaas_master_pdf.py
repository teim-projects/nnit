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
            self.drawString(36, 756, "Vi (Vodafone Idea) CPaaS – Full End-to-End Integration Master Blueprint")
            self.drawRightString(576, 756, "NNIT CRM Telephony")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(36, 750, 576, 750)
            
        # Footer on all pages
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(576, 22, page_text)
        self.drawString(36, 22, "CONFIDENTIAL & PROPRIETARY – TELEPHONY INTEGRATION SPECIFICATION")
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(36, 32, 576, 32)
        self.restoreState()

def build_master_pdf(filename="Vi_CPaaS_Full_End_To_End_Integration_Master_Guide.pdf"):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=46,
        bottomMargin=46
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=17,
        leading=21,
        textColor=colors.HexColor("#991b1b"),
        alignment=TA_LEFT,
        spaceAfter=3
    )

    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=7
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=8,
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
        fontSize=8,
        leading=11.5,
        textColor=colors.HexColor("#1e293b"),
        spaceAfter=3.5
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

    code_style = ParagraphStyle(
        'Code_Custom',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=6.5,
        leading=8.5,
        textColor=colors.HexColor("#0f172a"),
        backColor=colors.HexColor("#f8fafc"),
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

    tbl_cell_code = ParagraphStyle(
        'TblCellCode',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=6.2,
        leading=8,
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
    story.append(Paragraph("Vi (Vodafone Idea) CPaaS – Full End-to-End Integration Guide", title_style))
    story.append(Paragraph("Complete Technical Blueprint: Architecture, Database Models, Backend Service, Frontend UI, Webhook & OBD", subtitle_style))
    
    meta_data = [
        [Paragraph("<b>Target System:</b> NNIT CRM (Django / React / PostgreSQL)", tbl_cell_style), 
         Paragraph("<b>Provider:</b> Vodafone Idea (Vi) / Prudent Technologies", tbl_cell_style)],
        [Paragraph("<b>Base URL:</b> https://cts.myvi.in:8443", tbl_cell_style), 
         Paragraph("<b>Auth Method:</b> JWT Bearer Token (24h validity)", tbl_cell_style)],
        [Paragraph("<b>Feasibility:</b> 100% Possible (Standard HTTPS REST)", tbl_cell_style), 
         Paragraph("<b>Scope:</b> CTC, Call Controls, Webhook CDR, OBD, TTS, Reports", tbl_cell_style)],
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

    # Executive Feasibility Box
    story.append(Paragraph("<b>FEASIBILITY & INTEGRATION CONFIRMATION:</b><br/>"
                           "<b>Yeh karna aapke system me 100% possible hai!</b> Vi CPaaS standard REST APIs provide karta hai. "
                           "Aapke server me kisi PRI line, GSM SIM box ya telephony hardware ki zaroorat nahi hai. "
                           "Sirf HTTPS calls se Agent aur Customer ka call connect, recording, hold/resume aur reports handle hoti hain.", box_style))

    # Section 1: Architecture
    story.append(Paragraph("1. System Architecture & Call Flow Diagram", h1_style))
    
    flow_text = (
        "[ Telecaller (React Frontend) ]<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;|<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;| 1. Clicks 'Call Now' on Lead (POST /api/telephony/initiate-call/{lead_id}/)<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;v<br/>"
        "[ Django Backend (ViCPaaSService) ]<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;|<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;| 2. Fetch/Reuse cached JWT Token (cached 23h in Redis)<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;| 3. POST https://cts.myvi.in:8443/Cpaas/api/v1/clicktocall/initiate-call<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;v<br/>"
        "[ Vi CPaaS Cloud Platform ]<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;|<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;+-----------------------------+-----------------------------+-----------------------------+<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;| (A) Dials Agent First       | (B) Bridges Customer Phone  | (C) In-Call Controls        | (D) Post-Call Pingback<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;v                             v                             v                             v<br/>"
        "[ Agent Phone (apartyno) ] &lt;=== CONNECTED VOICE BRIDGE ===&gt; [ Lead Phone (bpartyno) ]&nbsp;&nbsp;&nbsp;&nbsp;[ Hold/Resume, Hangup ]&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;[ Webhook: Duration & MP3 ]"
    )
    story.append(Paragraph(flow_text, code_style))

    # Section 2: Summary of All Documented APIs
    story.append(Paragraph("2. Documentation APIs Breakdown & Endpoints Reference", h1_style))
    
    api_table_data = [
        [Paragraph("Category", tbl_header_style), Paragraph("Endpoint Path & Method", tbl_header_style), Paragraph("Key Parameters & Function", tbl_header_style)],
        [Paragraph("<b>CTC Auth</b>", tbl_cell_bold), 
         Paragraph("POST /Cpaas/api/v1/clicktocall/AuthToken", tbl_cell_code), 
         Paragraph("Payload: <code>username, password</code>. Returns <code>idToken</code> (valid for 24h / 86400s).", tbl_cell_style)],
        
        [Paragraph("<b>CTC Initiate</b>", tbl_cell_bold), 
         Paragraph("POST /Cpaas/api/v1/clicktocall/initiate-call", tbl_cell_code), 
         Paragraph("Payload: <code>cli, apartyno, bpartyno, reference_id, channelflag, recordingflag</code>. Dials agent first, then bridges customer. Returns <code>callid</code>.", tbl_cell_style)],

        [Paragraph("<b>CTC In-Call</b>", tbl_cell_bold), 
         Paragraph("POST /Cpaas/api/v1/clicktocall/HoldorResume<br/>POST /Cpaas/api/v1/clicktocall/callConference<br/>POST /Cpaas/api/v1/clicktocall/CallDisconnection", tbl_cell_code), 
         Paragraph("• <b>Hold/Resume:</b> <code>HoldorResume: '1'</code> (Hold) / <code>'0'</code> (Resume).<br/>• <b>Conference:</b> <code>cparty_number</code> (adds 3rd party to live call).<br/>• <b>Disconnect:</b> Terminates the call via API.", tbl_cell_style)],

        [Paragraph("<b>OBD Campaign (With Flow)</b>", tbl_cell_bold), 
         Paragraph("POST /Cpaas/api/v1/obdcampaignapi/createCampaign<br/>POST /Cpaas/api/v1/obdcampaignapi/campaignBaseLoad<br/>POST /Cpaas/api/v1/obdcampaignapi/campaignstatus", tbl_cell_code), 
         Paragraph("Automated IVR campaigns with predefined flowid, date range, call window, and retries. Upload contact base via file or JSON.", tbl_cell_style)],

        [Paragraph("<b>OBD Campaign (Dynamic / TTS)</b>", tbl_cell_bold), 
         Paragraph("POST /Cpaas/api/v1/obdcampaignapi/createOBDCampaign<br/>POST /Cpaas/api/v1/obdcampaignapi/voiceUploadDynamic<br/>POST /Cpaas/api/v1/obdcampaignapi/instantobdCampaignDataIngestion", tbl_cell_code), 
         Paragraph("Instant/Dynamic bulk voice broadcast. Supports <b>Text-to-Speech (TTS)</b> in Indian languages (Hindi: <code>hi-IN</code>, English: <code>en-IN</code>, Marathi: <code>mr-IN</code>, Tamil, Telugu, Gujarati, etc.).", tbl_cell_style)],

        [Paragraph("<b>Pull Reports & Streaming</b>", tbl_cell_bold), 
         Paragraph("POST /Cpaas/api/v1/pullcalldetails/pullreport<br/>POST /Cpaas/api/v1/streamingapi/Start_Streaming", tbl_cell_code), 
         Paragraph("• <b>Reports:</b> Pulls CDR by date range (1: Inbound, 2: Outbound, 3: CTC).<br/>• <b>Streaming:</b> Live audio websocket stream for AI voice agents / supervisor monitoring.", tbl_cell_style)],
    ]
    t_api = Table(api_table_data, colWidths=[95, 215, 230])
    t_api.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
    ]))
    story.append(t_api)
    story.append(Spacer(1, 6))

    # Section 3: Phase by Phase Master Guide
    story.append(Paragraph("3. Full End-to-End Implementation Blueprint (Phase 1 to Phase 8)", h1_style))

    story.append(Paragraph("<b>Phase 1: Environment Variables & Firewall Settings</b>", h2_style))
    story.append(Paragraph("Vi team se mile credentials ko Django backend ke <code>.env</code> file me configure karein:", bullet_style))
    
    env_str = (
        "# crm-project-backend/.env\n"
        "VI_CPAAS_BASE_URL=https://cts.myvi.in:8443\n"
        "VI_CPAAS_USERNAME=your_assigned_username\n"
        "VI_CPAAS_PASSWORD=your_assigned_password\n"
        "VI_CPAAS_CLI=10xxxxxx89                  # Allocated Virtual Calling Number\n"
        "VI_CPAAS_PINGBACK_URL=https://chronolms.com/api/telephony/pingback/"
    )
    story.append(Paragraph(env_str.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>Phase 2: Database Schema (CallLog Model)</b>", h2_style))
    story.append(Paragraph("CRM me call tracking aur audio recording save karne ke liye Django model banayein:", bullet_style))

    model_code = (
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
        "    status = models.CharField(max_length=30, default='initiated') # initiated, answered, completed\n"
        "    duration_seconds = models.PositiveIntegerField(default=0)\n"
        "    recording_url = models.URLField(max_length=500, null=True, blank=True)\n"
        "    created_at = models.DateTimeField(auto_now_add=True)"
    )
    story.append(Paragraph(model_code.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>Phase 3: Vi CPaaS Master Service Class (Python)</b>", h2_style))
    story.append(Paragraph("Yeh class Vi APIs se direct communicate karegi aur token ko 23 ghante ke liye cache karegi:", bullet_style))

    srv_code = (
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
        "                cache.set('vi_cpaas_id_token', token, timeout=82800) # Cache 23 hours\n"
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
    story.append(Paragraph(srv_code.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>Phase 4: Django REST Framework Views (Frontend API)</b>", h2_style))
    story.append(Paragraph("React Frontend se call trigger aur control karne ke liye views banayein:", bullet_style))

    view_code = (
        "# crm-project-backend/lead/views_telephony.py\n"
        "from rest_framework.views import APIView\n"
        "from rest_framework.response import Response\n"
        "from rest_framework.permissions import IsAuthenticated\n"
        "from .models import Lead, CallLog\n"
        "from core.services.vi_cpaas import ViCPaaSService\n"
        "\n"
        "class InitiateCallView(APIView):\n"
        "    permission_classes = [IsAuthenticated]\n"
        "    def post(self, request, lead_id):\n"
        "        lead = Lead.objects.get(id=lead_id)\n"
        "        agent_phone = getattr(request.user, 'phone_number', None)\n"
        "        if not agent_phone:\n"
        "            return Response({'error': 'Agent profile missing phone number'}, status=400)\n"
        "        resp = ViCPaaSService.initiate_call(agent_phone, lead.phone, lead.id)\n"
        "        call_id = resp.get('message', {}).get('callid')\n"
        "        call_log = CallLog.objects.create(\n"
        "            lead=lead, agent=request.user, vi_call_id=str(call_id),\n"
        "            agent_phone=agent_phone, customer_phone=lead.phone, status='initiated'\n"
        "        )\n"
        "        return Response({'success': True, 'call_id': call_id, 'log_id': call_log.id})"
    )
    story.append(Paragraph(view_code.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>Phase 5: Webhook / Pingback Handler (Auto Recording & CDR Sync)</b>", h2_style))
    story.append(Paragraph("Vi CPaaS call khatam hone par aapke Webhook URL par JSON bhejta hai. Yeh view use catch karke database me audio URL save karega:", bullet_style))

    webhook_code = (
        "# crm-project-backend/lead/views_webhook.py\n"
        "from rest_framework.views import APIView\n"
        "from rest_framework.response import Response\n"
        "from .models import CallLog\n"
        "\n"
        "class ViPingbackReceiverView(APIView):\n"
        "    authentication_classes = [] # Public endpoint for Vi platform\n"
        "    permission_classes = []\n"
        "\n"
        "    def post(self, request):\n"
        "        data = request.data\n"
        "        call_id = data.get('callid') or data.get('call_id')\n"
        "        duration = data.get('duration', 0)\n"
        "        rec_url = data.get('recordingurl') or data.get('recording_url')\n"
        "        if call_id:\n"
        "            try:\n"
        "                log = CallLog.objects.get(vi_call_id=str(call_id))\n"
        "                log.duration_seconds = int(duration)\n"
        "                log.recording_url = rec_url\n"
        "                log.status = 'completed'\n"
        "                log.save()\n"
        "            except CallLog.DoesNotExist:\n"
        "                pass\n"
        "        return Response({'status': 'acknowledged'})"
    )
    story.append(Paragraph(webhook_code.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>Phase 6: Frontend (React UI) Flow & Components</b>", h2_style))
    story.append(Paragraph("• <b>1. 'Call Lead' Button:</b> Lead card par click hote hi <code>/api/telephony/initiate-call/{id}/</code> call hota hai.<br/>"
                           "• <b>2. Active Call Floating Bar:</b> Screen ke neeche live timer (00:45) aur <code>[Hold]</code>, <code>[End Call]</code> button dikhte hain.<br/>"
                           "• <b>3. Audio Player:</b> Lead timeline par <code>&lt;audio controls src={call.recording_url} /&gt;</code> lag jata hai jisse conversation suni ja sake.", bullet_style))

    story.append(Paragraph("<b>Phase 7: OBD Campaigns (Automated Voice Broadcast with TTS)</b>", h2_style))
    story.append(Paragraph("Agar marketing ya billing follow-up ke liye 1,000 logo ko ek sath call karni ho:<br/>"
                           "1. <code>createOBDCampaign</code> call karke campaign timing aur retries set karein.<br/>"
                           "2. <code>voiceUploadDynamic</code> me <b>Text-to-Speech (TTS)</b> script dalein (jaise: <i>'Aapka Chrono Parking AMC renewal due hai'</i>) aur <code>lang_1 = 'hi-IN'</code> (Hindi) set karein.<br/>"
                           "3. <code>instantobdCampaignDataIngestion</code> se phone numbers push karke <code>StartorStop</code> (status: 'S') se broadcast run karein.", bullet_style))

    story.append(Paragraph("<b>Phase 8: Step-by-Step Testing & Go-Live Checklist</b>", h2_style))
    
    chk_rows = [
        [Paragraph("Step", tbl_header_style), Paragraph("Action Item", tbl_header_style), Paragraph("Success Criteria", tbl_header_style)],
        [Paragraph("1. Postman Auth", tbl_cell_bold), Paragraph("POST /clicktocall/AuthToken with credentials", tbl_cell_style), Paragraph("200 OK with idToken received", tbl_cell_style)],
        [Paragraph("2. 1-to-1 Test Call", tbl_cell_bold), Paragraph("POST /clicktocall/initiate-call with personal mobile numbers", tbl_cell_style), Paragraph("Agent phone rings -> Picked -> Customer phone rings & bridged", tbl_cell_style)],
        [Paragraph("3. Webhook Pingback", tbl_cell_bold), Paragraph("Check server logs when call disconnects", tbl_cell_style), Paragraph("Vi sends duration and MP3 URL to chronolms.com webhook", tbl_cell_style)],
        [Paragraph("4. CRM UI Button", tbl_cell_bold), Paragraph("Agent clicks 'Call' inside React CRM interface", tbl_cell_style), Paragraph("End-to-end call connects and recording appears in Lead Timeline", tbl_cell_style)]
    ]
    t_chk2 = Table(chk_rows, colWidths=[80, 260, 200])
    t_chk2.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
    ]))
    story.append(t_chk2)
    story.append(Spacer(1, 4))

    story.append(Paragraph("<b>Summary & Final Handover:</b><br/>"
                           "Aapka pura integration blueprint, database model, backend service aur React workflow tayar hai. "
                           "Jab bhi Vi team se aapko credentials mil jayein, hum upar diye gaye checklist ke anusaar 15-20 minute me ise live kar denge.", box_style))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[SUCCESS] Master PDF generated successfully: {filename}")

def build_master_docx(filename="Vi_CPaaS_Full_End_To_End_Integration_Master_Guide.docx"):
    doc = docx.Document()
    for s in doc.sections:
        s.top_margin = Inches(0.5)
        s.bottom_margin = Inches(0.5)
        s.left_margin = Inches(0.5)
        s.right_margin = Inches(0.5)

    p_title = doc.add_paragraph()
    r_title = p_title.add_run("Vi (Vodafone Idea) CPaaS – Full End-to-End Integration Master Guide")
    r_title.bold = True
    r_title.font.size = Pt(17)
    r_title.font.color.rgb = RGBColor(153, 27, 27)

    p_sub = doc.add_paragraph()
    r_sub = p_sub.add_run("Complete Technical Blueprint: Architecture, Database Models, Backend Service, Frontend UI, Webhook & OBD")
    r_sub.font.size = Pt(10)
    r_sub.font.color.rgb = RGBColor(15, 23, 42)

    doc.add_heading("1. Feasibility Confirmation", level=1)
    doc.add_paragraph("Yeh karna aapke system me 100% possible hai! Vi CPaaS standard REST APIs provide karta hai. Aapke server me kisi PRI line, GSM SIM box ya telephony hardware ki zaroorat nahi hai. Sirf HTTPS calls se Agent aur Customer ka call connect, recording, hold/resume aur reports handle hoti hain.")

    doc.add_heading("2. System Architecture & Call Flow", level=1)
    doc.add_paragraph(
        "1. Telecaller Frontend (React) par 'Call Lead' click karega.\n"
        "2. Backend (Django) cached JWT token use karke Vi CPaaS ko /initiate-call bhejega.\n"
        "3. Vi pehle agent ke phone par call karega; agent pick karega toh customer ko dial karke dono ko voice bridge se jod dega.\n"
        "4. Call khatam hone par Vi Pingback Webhook se duration aur call recording MP3 link CRM ko bhejega."
    )

    doc.add_heading("3. Full Phase-by-Phase Integration Blueprint", level=1)
    doc.add_paragraph(
        "Phase 1: Environment Variables & Firewall Settings\n"
        "Phase 2: Database Schema (CallLog Model)\n"
        "Phase 3: Vi CPaaS Master Service Class (Python)\n"
        "Phase 4: Django REST Framework Views (Frontend API)\n"
        "Phase 5: Webhook / Pingback Handler (Auto Recording & CDR Sync)\n"
        "Phase 6: Frontend (React UI) Flow & Components\n"
        "Phase 7: OBD Campaigns (Automated Voice Broadcast with TTS)\n"
        "Phase 8: Step-by-Step Testing & Go-Live Checklist"
    )

    doc.save(filename)
    print(f"[SUCCESS] Master DOCX generated successfully: {filename}")

if __name__ == "__main__":
    build_master_pdf()
    build_master_docx()
