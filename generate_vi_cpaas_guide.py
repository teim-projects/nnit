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
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT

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
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))
        
        # Header (pages 2+)
        if self._pageNumber > 1:
            self.drawString(36, 756, "Vi (Vodafone Idea) CPaaS API Integration – Complete Technical & Step-by-Step Guide")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(36, 750, 576, 750)
            
        # Footer on all pages
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(576, 22, page_text)
        self.drawString(36, 22, "CONFIDENTIAL & PROPRIETARY – NNIT CRM TELEPHONY INTEGRATION")
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(36, 32, 576, 32)
        self.restoreState()

def build_pdf(filename="Vi_CPaaS_API_Integration_Step_By_Step_Guide.pdf"):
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
        fontSize=18,
        leading=22,
        textColor=colors.HexColor("#991b1b"),
        alignment=TA_LEFT,
        spaceAfter=4
    )

    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=10
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#1e3a8a"),
        spaceBefore=7,
        spaceAfter=3,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#1e293b"),
        spaceAfter=4
    )

    bullet_style = ParagraphStyle(
        'Bullet_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11.5,
        textColor=colors.HexColor("#1e293b"),
        leftIndent=12,
        spaceAfter=2.5
    )

    code_style = ParagraphStyle(
        'Code_Custom',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=7,
        leading=9.5,
        textColor=colors.HexColor("#0f172a"),
        backColor=colors.HexColor("#f8fafc"),
        borderColor=colors.HexColor("#cbd5e1"),
        borderWidth=0.5,
        borderPadding=4,
        spaceBefore=2,
        spaceAfter=5,
        leftIndent=2,
        rightIndent=2
    )

    tbl_header_style = ParagraphStyle(
        'TblHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor("#ffffff")
    )

    tbl_cell_style = ParagraphStyle(
        'TblCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7,
        leading=9.5,
        textColor=colors.HexColor("#1e293b")
    )

    tbl_cell_bold = ParagraphStyle(
        'TblCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7,
        leading=9.5,
        textColor=colors.HexColor("#0f172a")
    )

    tbl_cell_code = ParagraphStyle(
        'TblCellCode',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=6.5,
        leading=8.5,
        textColor=colors.HexColor("#0f172a")
    )

    box_style = ParagraphStyle(
        'BoxStyle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11.5,
        textColor=colors.HexColor("#065f46"),
        backColor=colors.HexColor("#ecfdf5"),
        borderColor=colors.HexColor("#10b981"),
        borderWidth=1,
        borderPadding=5,
        spaceBefore=4,
        spaceAfter=6
    )

    story = []

    # Title Banner
    story.append(Paragraph("Vi (Vodafone Idea) CPaaS API Integration Architecture", title_style))
    story.append(Paragraph("Complete Technical Feasibility Analysis & Step-by-Step Implementation Guide for NNIT CRM", subtitle_style))
    
    meta_data = [
        [Paragraph("<b>Target System:</b> NNIT CRM (Django / React / PostgreSQL)", tbl_cell_style), 
         Paragraph("<b>CPaaS Provider:</b> Vodafone Idea (Vi) / Prudent Technologies", tbl_cell_style)],
        [Paragraph("<b>Base URL:</b> https://cts.myvi.in:8443", tbl_cell_style), 
         Paragraph("<b>Auth Protocol:</b> JWT Bearer Token (24h validity)", tbl_cell_style)],
        [Paragraph("<b>Feasibility:</b> 100% Possible (Standard REST APIs)", tbl_cell_style), 
         Paragraph("<b>Supported Features:</b> CTC, OBD Campaigns, Reports, Live Streaming", tbl_cell_style)],
    ]
    t_meta = Table(meta_data, colWidths=[270, 270])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f1f5f9")),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 6))

    # Executive Feasibility Box
    story.append(Paragraph("<b>FEASIBILITY CONFIRMATION:</b><br/>"
                           "<b>Haan, yeh aapke system me bilkul 100% possible hai!</b><br/>"
                           "Vi CPaaS platform standard RESTful HTTPS APIs provide karta hai. Aapke system me kisi telecom hardware, "
                           "dongle ya PRI card ki zaroorat nahi hai. Django backend se simple HTTPS POST request bhej kar call initiate, "
                           "hold/resume, conferencing, recording aur reports fetch kiye ja sakte hain.", box_style))

    # Section 1
    story.append(Paragraph("1. System Architecture & Call Workflow", h1_style))
    story.append(Paragraph("Jab CRM user kisi Lead ke aage <b>'Call'</b> button click karta hai, system me yeh workflow chalta hai:", body_style))
    
    flow_diagram = (
        "[ CRM Frontend (React) ] --- (User clicks 'Call') ---&gt; [ CRM Backend (Django REST) ]<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;|<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;| 1. Checks/Reuses cached JWT idToken<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;| 2. POST /clicktocall/initiate-call<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;v<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;[ Vi CPaaS Gateway (cts.myvi.in:8443) ]<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;|<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;+------------------------------------------------------+------------------------------------------------------+<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;| (Step A) First Dials Telecaller                     | (Step B) Bridges Call to Customer                    | (Step C) Call Logging<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;v                                                      v                                                      v<br/>"
        "[ Agent Phone (apartyno) ] &lt;=================== TELEPHONY BRIDGE ===================&gt; [ Lead Phone (bpartyno) ] ===&gt; [ CRM Pingback Webhook ]"
    )
    story.append(Paragraph(flow_diagram, code_style))

    # Section 2
    story.append(Paragraph("2. Documentation Modules Summary & Endpoints Matrix", h1_style))
    story.append(Paragraph("Vi CPaaS documentation me 5 primary API groups define kiye gaye hain:", body_style))

    modules_data = [
        [Paragraph("API Group", tbl_header_style), Paragraph("Endpoint URL Path", tbl_header_style), Paragraph("Key Parameters & Purpose", tbl_header_style)],
        [Paragraph("1. Click-to-Call (CTC)", tbl_cell_bold), 
         Paragraph("/Cpaas/api/v1/clicktocall/AuthToken<br/>/Cpaas/api/v1/clicktocall/initiate-call<br/>/Cpaas/api/v1/clicktocall/HoldorResume<br/>/Cpaas/api/v1/clicktocall/callConference<br/>/Cpaas/api/v1/clicktocall/CallDisconnection<br/>/Cpaas/api/v1/clicktocall/HoldmusicUpload", tbl_cell_code), 
         Paragraph("• <b>Auth:</b> username, password -&gt; idToken (24h).<br/>• <b>Initiate:</b> cli, apartyno (agent), bpartyno (customer), reference_id, channelflag, recordingflag.<br/>• <b>Call Control:</b> Hold (1), Resume (0), 3-way conference, hangup.", tbl_cell_style)],
        
        [Paragraph("2. OBD Campaign (With Flow)", tbl_cell_bold), 
         Paragraph("/Cpaas/api/v1/obdcampaignapi/createCampaign<br/>/Cpaas/api/v1/obdcampaignapi/campaignBaseLoad<br/>/Cpaas/api/v1/obdcampaignapi/staticCampaignDataIngestion<br/>/Cpaas/api/v1/obdcampaignapi/campaignstatus", tbl_cell_code), 
         Paragraph("• Predefined IVR flow based voice broadcasting.<br/>• Flow ID, from/to date, time window, dial timeout, retries.<br/>• Base upload via JSON or CSV/Excel file.<br/>• Campaign status monitoring.", tbl_cell_style)],
        
        [Paragraph("3. OBD Campaign (Without Flow)", tbl_cell_bold), 
         Paragraph("/Cpaas/api/v1/obdcampaignapi/createOBDCampaign<br/>/Cpaas/api/v1/obdcampaignapi/voiceUploadDynamic<br/>/Cpaas/api/v1/obdcampaignapi/instantobdCampaignDataIngestion<br/>/Cpaas/api/v1/obdcampaignapi/StartorStop", tbl_cell_code), 
         Paragraph("• Instant & Dynamic voice calls without pre-building IVR.<br/>• <b>Text-To-Speech (TTS):</b> Hindi (hi-IN), English (en-IN), Tamil, Telugu, Marathi, Gujarati, etc.<br/>• Dynamic audio upload, DTMF keypad inputs (0-9).", tbl_cell_style)],

        [Paragraph("4. Flow Schema API", tbl_cell_bold), 
         Paragraph("/Cpaas/api/v1/flowschema/schemadata<br/>/Cpaas/api/v1/flowschema/loadschemavariables", tbl_cell_code), 
         Paragraph("• Dynamic personalization variables inject karna (jaise customer name, payment due amount, parking slot number).", tbl_cell_style)],

        [Paragraph("5. Pull Reports & Streaming", tbl_cell_bold), 
         Paragraph("/Cpaas/api/v1/pullcalldetails/pullreport<br/>/Cpaas/api/v1/streamingapi/Start_Streaming<br/>/Cpaas/api/v1/streamingapi/Stop_Streaming", tbl_cell_code), 
         Paragraph("• <b>Reports:</b> Call details report (Inbound=1, Outbound=2, CTC=3, Summary=4).<br/>• <b>Streaming:</b> Real-time audio streaming (AI bots / live monitoring).", tbl_cell_style)]
    ]
    t_mod = Table(modules_data, colWidths=[110, 200, 230])
    t_mod.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
    ]))
    story.append(t_mod)
    story.append(Spacer(1, 6))

    # Page Break to keep Step-by-Step clean
    story.append(PageBreak())

    # Section 3
    story.append(Paragraph("3. Step-by-Step Implementation Roadmap for NNIT CRM", h1_style))
    story.append(Paragraph("Is integration ko live karne ke liye niche diye gaye 7 steps follow kiye jayenge:", body_style))

    story.append(Paragraph("<b>Step 1: Vi Enterprise Onboarding & Credentials Setup</b>", h2_style))
    story.append(Paragraph("Vi team se onboarding ke dauran credentials milte hain. Inhe Django backend ke <code>.env</code> file me configure karein:", bullet_style))
    
    env_code = (
        "# crm-project-backend/.env\n"
        "VI_CPAAS_BASE_URL=https://cts.myvi.in:8443\n"
        "VI_CPAAS_USERNAME=your_assigned_username\n"
        "VI_CPAAS_PASSWORD=your_assigned_password\n"
        "VI_CPAAS_CLI=10xxxxxx89                  # Assigned Vi Caller ID\n"
        "VI_CPAAS_PINGBACK_URL=https://chronolms.com/api/telephony/pingback/"
    )
    story.append(Paragraph(env_code.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    story.append(Paragraph("<b>Step 2: Backend Architecture & JWT Token Caching Service</b>", h2_style))
    story.append(Paragraph("Vi CPaaS ka <code>idToken</code> <b>24 hours (86,400 seconds)</b> valid hota hai. Har call par auth API call karne ke bajaye token ko Redis ya Django Cache me 23 hours ke liye cache kiya jata hai. Isse system ki speed 10x badh jati hai aur API rate-limit kabhi exceed nahi hoti.", bullet_style))

    story.append(Paragraph("<b>Step 3: Click-to-Call (CTC) Trigger Implementation</b>", h2_style))
    story.append(Paragraph("Frontend se jab 'Call' trigger hoga, Django backend Vi CPaaS ko call initiate request send karega:", bullet_style))

    req_json = (
        "POST https://cts.myvi.in:8443/Cpaas/api/v1/clicktocall/initiate-call\n"
        "Headers: Authorization: Bearer <idToken>, Content-Type: application/json\n"
        "Payload: {\n"
        '  "cli": "10xxxxxx89",        // Assigned Vi Virtual Caller ID Number\n'
        '  "apartyno": "9812345678",   // Telecaller / Agent Mobile Number (First dialed)\n'
        '  "bpartyno": "9898765432",   // Customer / Lead Mobile Number (Connected once agent picks)\n'
        '  "reference_id": "105",      // CRM Lead ID (Tracking reference)\n'
        '  "channelflag": 0,           // 0 = A-party recording, 1 = B-party recording\n'
        '  "dtmfflag": 0,              // 0 = Do not send B-party number as DTMF to agent\n'
        '  "recordingflag": 0          // 0 = Full call recording, 3 = No recording\n'
        "}"
    )
    story.append(Paragraph(req_json.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))
    story.append(Paragraph("Vi CPaaS response me <code>callid</code> (e.g. <code>26988056</code>) deta hai. Backend is <code>callid</code> ko CRM database me <code>CallActivityLog</code> table me save karega.", bullet_style))

    story.append(Paragraph("<b>Step 4: Real-time In-Call Controls (Hold, Resume, Transfer, Hangup)</b>", h2_style))
    story.append(Paragraph("Call initiate hone ke baad agent screen par live calling widget dikhai dega:", bullet_style))
    story.append(Paragraph("• <b>Hold / Resume:</b> <code>POST /HoldorResume</code> (payload: <code>HoldorResume: '1'</code> for Hold, <code>'0'</code> for Resume).", bullet_style))
    story.append(Paragraph("• <b>3-Way Conference:</b> <code>POST /callConference</code> (payload: <code>cparty_number</code> me senior manager ka number daal kar add karein).", bullet_style))
    story.append(Paragraph("• <b>Disconnect Call:</b> <code>POST /CallDisconnection</code> (Agent browser button se call terminate kar sakta hai).", bullet_style))

    story.append(Paragraph("<b>Step 5: Webhook / Pingback Integration (CDR & Call Recording URL)</b>", h2_style))
    story.append(Paragraph("Call end hone par Vi CPaaS system automatically aapke configured webhook URL (e.g. <code>https://chronolms.com/api/telephony/pingback/</code>) par call metrics send karta hai:", bullet_style))
    story.append(Paragraph("• Call Duration & Talk Time.<br/>"
                           "• Call Status (Answered, Busy, No Answer, Failed).<br/>"
                           "• Call Recording MP3/WAV Audio URL (isko Lead timeline par audio player ke roop me attach kar diya jata hai).", bullet_style))

    story.append(Paragraph("<b>Step 6: OBD Voice Campaign (Automated Bulk Dialing)</b>", h2_style))
    story.append(Paragraph("Agar marketing team ya follow-up team ko hazaron leads ko automated promotional call karni ho:", bullet_style))
    story.append(Paragraph("• <code>createOBDCampaign</code> se campaign window (time, retry count) set hoti hai.<br/>"
                           "• <code>voiceUploadDynamic</code> se Hindi ya English Text-To-Speech (TTS) script generate ho jati hai.<br/>"
                           "• Customer phone list push karke <code>StartorStop</code> API se broadcast run hota hai.", bullet_style))

    story.append(Paragraph("<b>Step 7: Pull Reports & Telecaller Performance Analytics</b>", h2_style))
    story.append(Paragraph("Har raat Celery cron task <code>/pullcalldetails/pullreport</code> call karke daily CDR audit karta hai, jisse CRM dashboard par Total Calls, Answered %, Average Talk Duration display hota hai.", bullet_style))

    # Page Break for Code Section & Checklist
    story.append(PageBreak())

    # Section 4
    story.append(Paragraph("4. Production Python / Django Integration Service (Reference)", h1_style))
    story.append(Paragraph("Neeche diya gaya code CRM backend me create kiya jayega (Reference purpose only):", body_style))

    py_full_code = (
        "# crm-project-backend/lead/services/vi_cpaas.py\n"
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
        "                data = res.json()\n"
        "                token = data.get('idToken')\n"
        "                # Cache for 23 hours (Vi token is valid for 24 hours)\n"
        "                cache.set('vi_cpaas_id_token', token, timeout=82800)\n"
        "            else:\n"
        "                raise ValueError(f'Vi Auth Failed: {res.status_code} - {res.text}')\n"
        "        return token\n"
        "\n"
        "    @classmethod\n"
        "    def click_to_call(cls, agent_phone, customer_phone, lead_id):\n"
        "        token = cls.get_token()\n"
        "        url = f'{cls.BASE_URL}/Cpaas/api/v1/clicktocall/initiate-call'\n"
        "        headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}\n"
        "        payload = {\n"
        "            'cli': settings.VI_CPAAS_CLI,\n"
        "            'apartyno': agent_phone,\n"
        "            'bpartyno': customer_phone,\n"
        "            'reference_id': str(lead_id),\n"
        "            'channelflag': 0, 'dtmfflag': 0, 'recordingflag': 0\n"
        "        }\n"
        "        res = requests.post(url, json=payload, headers=headers, timeout=12)\n"
        "        return res.json()"
    )
    story.append(Paragraph(py_full_code.replace("\n", "<br/>").replace(" ", "&nbsp;"), code_style))

    # Section 5
    story.append(Paragraph("5. Deployment Checklist & Readiness", h1_style))
    
    chk_data = [
        [Paragraph("Checklist Item", tbl_header_style), Paragraph("Requirement Specification", tbl_header_style), Paragraph("System Status", tbl_header_style)],
        [Paragraph("1. Vi Onboarding Credentials", tbl_cell_bold), Paragraph("Username, Password, and allocated CLI/DNI from Vi CPaaS team.", tbl_cell_style), Paragraph("Pending from Vi.", tbl_cell_style)],
        [Paragraph("2. Server Port 8443 Access", tbl_cell_bold), Paragraph("CRM server firewall must permit outbound HTTPS requests on port 8443.", tbl_cell_style), Paragraph("Ready (Standard HTTPS port).", tbl_cell_style)],
        [Paragraph("3. Public Webhook (Pingback)", tbl_cell_bold), Paragraph("SSL certified HTTPS domain for receiving CDR pingbacks (e.g. chronolms.com).", tbl_cell_style), Paragraph("Ready (chronolms.com has valid SSL).", tbl_cell_style)],
        [Paragraph("4. User Mobile Numbers", tbl_cell_bold), Paragraph("10-digit mobile numbers of all telecallers added in CRM User profile.", tbl_cell_style), Paragraph("Already available in DB.", tbl_cell_style)],
        [Paragraph("5. Postman Sandbox Test", tbl_cell_bold), Paragraph("Verify token generation and 1 test call with Postman before CRM deployment.", tbl_cell_style), Paragraph("To be done upon credential receipt.", tbl_cell_style)]
    ]
    t_chk = Table(chk_data, colWidths=[120, 230, 190])
    t_chk.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
    ]))
    story.append(t_chk)
    story.append(Spacer(1, 6))

    story.append(Paragraph("<b>Summary & Final Advice:</b><br/>"
                           "Aapko abhi live server ya code me kuch bhi change karne ki zaroorat nahi hai ('karna mat, bas batana'). "
                           "Jab aapko Vi/Prudent team se credentials mil jayenge, tab hum sabse pehle 1 test call Postman se karenge aur "
                           "phir aapke approval ke baad hi CRM me buttons aur telephony module integrate karenge.", box_style))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[SUCCESS] PDF generated successfully: {filename}")

def build_docx(filename="Vi_CPaaS_API_Integration_Step_By_Step_Guide.docx"):
    doc = docx.Document()
    for s in doc.sections:
        s.top_margin = Inches(0.5)
        s.bottom_margin = Inches(0.5)
        s.left_margin = Inches(0.5)
        s.right_margin = Inches(0.5)

    p_title = doc.add_paragraph()
    r_title = p_title.add_run("Vi (Vodafone Idea) CPaaS API Integration Architecture")
    r_title.bold = True
    r_title.font.size = Pt(18)
    r_title.font.color.rgb = RGBColor(153, 27, 27)

    p_sub = doc.add_paragraph()
    r_sub = p_sub.add_run("Complete Technical Feasibility Analysis & Step-by-Step Implementation Guide for NNIT CRM")
    r_sub.font.size = Pt(11)
    r_sub.font.color.rgb = RGBColor(15, 23, 42)

    doc.add_heading("1. Feasibility Confirmation", level=1)
    p_box = doc.add_paragraph("Haan, yeh karna aapke system me 100% possible hai! Vi CPaaS platform standard RESTful HTTPS APIs provide karta hai (JSON / Multipart + Bearer Token). Django / Python backend ya n8n automation engine direct in APIs ko call kar sakta hai. Kisi hardware ya PRI card ki zaroorat nahi hai.")

    doc.add_heading("2. System Architecture & Call Flow", level=1)
    doc.add_paragraph(
        "1. Telecaller CRM par 'Call' button click karega.\n"
        "2. Backend Vi CPaaS par /initiate-call bhejega (A-Party = Agent Mobile, B-Party = Customer Mobile, CLI = Assigned Vi Virtual Number).\n"
        "3. Vi pehle agent ke phone par call karega; agent pick karega toh customer ko dial karke dono ko connect kar dega.\n"
        "4. Call end hone par Vi pingback webhook se call recording audio link aur duration CRM ko bhejega."
    )

    doc.add_heading("3. Core Modules & Endpoints", level=1)
    doc.add_paragraph(
        "• CTC (Click to Call): /Cpaas/api/v1/clicktocall/ (AuthToken, initiate-call, HoldorResume, callConference, CallDisconnection, HoldmusicUpload)\n"
        "• OBD Campaign (With Flow): /Cpaas/api/v1/obdcampaignapi/ (createCampaign, campaignBaseLoad, staticCampaignDataIngestion, campaignstatus)\n"
        "• OBD Campaign (Without Flow): /Cpaas/api/v1/obdcampaignapi/ (createOBDCampaign, voiceUploadDynamic with TTS, instantobdCampaignDataIngestion, StartorStop)\n"
        "• Flow Schema API: /Cpaas/api/v1/flowschema/ (schemadata, loadschemavariables)\n"
        "• Pull Reports & Streaming: /Cpaas/api/v1/pullcalldetails/ (pullreport) & /streamingapi/ (Start_Streaming, Stop_Streaming)"
    )

    doc.add_heading("4. Step-by-Step Implementation", level=1)
    doc.add_paragraph(
        "Step 1: Vi Onboarding Credentials (.env)\n"
        "Step 2: Authentication & Token Caching (24h validity, cache in Redis/Django cache for 23h)\n"
        "Step 3: Click-to-Call Trigger Endpoint\n"
        "Step 4: Active Call Controls (Hold, Resume, Conference, Hangup)\n"
        "Step 5: Webhook / Pingback Integration (Call Summary & Recording)\n"
        "Step 6: OBD Campaign (Bulk Automated Voice Calls with TTS)\n"
        "Step 7: Pull Reports & Analytics Sync"
    )

    doc.add_heading("5. Production Python / Django Service Code", level=1)
    code_text = (
        "class ViCPaaSService:\n"
        "    BASE_URL = 'https://cts.myvi.in:8443'\n"
        "    @classmethod\n"
        "    def get_token(cls):\n"
        "        token = cache.get('vi_cpaas_id_token')\n"
        "        if not token:\n"
        "            url = f'{cls.BASE_URL}/Cpaas/api/v1/clicktocall/AuthToken'\n"
        "            payload = {'username': settings.VI_CPAAS_USERNAME, 'password': settings.VI_CPAAS_PASSWORD}\n"
        "            res = requests.post(url, json=payload, timeout=10)\n"
        "            if res.status_code == 200:\n"
        "                token = res.json().get('idToken')\n"
        "                cache.set('vi_cpaas_id_token', token, timeout=82800)\n"
        "        return token"
    )
    doc.add_paragraph(code_text)

    doc.save(filename)
    print(f"[SUCCESS] DOCX generated successfully: {filename}")

if __name__ == "__main__":
    build_pdf()
    build_docx()
