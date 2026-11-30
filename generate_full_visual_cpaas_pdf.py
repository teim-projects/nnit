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
            self.drawString(36, 756, "Vi CPaaS – Full Visual Flow Diagrams & Simple 'Kaise Karu' Guide")
            self.drawRightString(576, 756, "NNIT CRM Telephony Integration")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(36, 750, 576, 750)
            
        # Footer on all pages
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(576, 20, page_text)
        self.drawString(36, 20, "CONFIDENTIAL – NNIT SMART PARKING & CRM TELEPHONY ARCHITECTURE")
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(36, 30, 576, 30)
        self.restoreState()

def build_visual_pdf(filename="Vi_CPaaS_Full_Visual_Flow_Diagram_And_Guide.pdf"):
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
        fontSize=8,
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
        spaceAfter=3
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
    story.append(Paragraph("Vi CPaaS – Full Visual Flow Diagrams & Simple 'Kaise Karu' Guide", title_style))
    story.append(Paragraph("Complete Visual Architecture, Step-by-Step Execution Plan & Data Lifecycles for NNIT CRM", subtitle_style))

    # Simple Summary Box
    story.append(Paragraph("<b>Saral Shabdon Me Samjhein (Real-Life Analogy):</b><br/>"
                           "Jaise Swiggy/Zomato me delivery boy aur customer ko ek virtual number se connect kiya jata hai, "
                           "theek waise hi Vi CPaaS kaam karta hai. Agent CRM me 'Call' button dabayega --&gt; Pehle agent ke phone par ghanti bajegi --&gt; "
                           "Agent ke phone uthate hi customer ka phone bajega --&gt; Dono baat karenge --&gt; Call kat-te hi "
                           "<b>baatchit ki recording (.mp3)</b> aur <b>call time</b> apne aap CRM me save ho jayega!", box_style))

    # Diagram 1: Real-life Call Bridging Flow
    story.append(Paragraph("DIAGRAM 1: Real-Life Call Bridging Visual Flow (Call Asal Me Kaise Connect Hoti Hai)", h1_style))
    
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

    # Diagram 2: System Components Flow
    story.append(Paragraph("DIAGRAM 2: Complete System Components & Tech Stack Flow", h1_style))
    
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

    # Page Break to Page 2
    story.append(PageBreak())

    # Diagram 3: In-Call Controls & Webhook Lifecycle
    story.append(Paragraph("DIAGRAM 3: In-Call Controls (Hold/Resume, Conference, Hangup) & Webhook Lifecycle", h1_style))
    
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
        "| Payload received: { callid: '26988056', duration: 185, status: 'Answered', recordingurl: 'https://vi.../rec.mp3' }|<br/>"
        "| Action: Django updates CallLog table --&gt; Frontend Lead timeline displays audio player instantly!                 |<br/>"
        "+-------------------------------------------------------------------------------------------------------------------+"
    )
    story.append(Paragraph(d3_text, diag_style))

    # Diagram 4: OBD Bulk Broadcast Flow
    story.append(Paragraph("DIAGRAM 4: OBD Campaign Flow (Automatic 1,000 Customers Ko Hindi Me Voice Call Bhejna)", h1_style))
    
    d4_text = (
        "[ Marketing / Admin ] --&gt; 1. createOBDCampaign (Set date, time window, retries)<br/>"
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
        "Vi CPaaS Outbound Dialing Engine calls 1,000 customers in parallel! If customer presses '1', DTMF is saved in CRM."
    )
    story.append(Paragraph(d4_text, diag_style))
    story.append(Spacer(1, 4))

    # Section: Simple Me Kaise Karu
    story.append(Paragraph("Simple Me Samjhein: Asal Me Mujhe Kya Aur Kaise Karna Hoga? (5 Easy Steps)", h1_style))
    story.append(Paragraph("Jab bhi aap ise shuru karne ke liye ready hon, aapko sirf yeh 5 simple steps follow karne hain:", body_style))

    steps_data = [
        [Paragraph("Kadam (Step)", tbl_header_style), Paragraph("Aapko Kya Karna Hai? (Action)", tbl_header_style), Paragraph("Result (Outcome)", tbl_header_style)],
        
        [Paragraph("<b>Step 1: Vi Se 3 Details Lena</b>", tbl_cell_bold), 
         Paragraph("Vi (Vodafone Idea) onboarding team se email par 3 cheezein maangein:<br/>"
                   "1. <b>Username</b><br/>"
                   "2. <b>Password</b><br/>"
                   "3. <b>CLI Number</b> (Company ka virtual calling number)", tbl_cell_style), 
         Paragraph("Credentials mil jayenge. Inhe safely save karke rakhein.", tbl_cell_style)],

        [Paragraph("<b>Step 2: Postman Se 1 Test Call Karna</b>", tbl_cell_bold), 
         Paragraph("Apne computer par Postman kholein:<br/>"
                   "• <code>/AuthToken</code> chala kar token generate karein.<br/>"
                   "• <code>/initiate-call</code> me apna mobile aur kisi saathi ka mobile daal kar Send dabayein.", tbl_cell_style), 
         Paragraph("Pehle aapke phone par ghanti bajegi, uthate hi saathi ke phone par. Confirm ho gaya ki service chal rahi hai!", tbl_cell_style)],

        [Paragraph("<b>Step 3: CRM Backend Me File Lagana</b>", tbl_cell_bold), 
         Paragraph("Django backend me:<br/>"
                   "• <code>.env</code> me Username, Password aur CLI dalein.<br/>"
                   "• <code>vi_cpaas.py</code> service file lagayein (Page 3 par code ready hai).<br/>"
                   "• Pingback Webhook receiver lagayein.", tbl_cell_style), 
         Paragraph("CRM Backend ab Vi se baat karne ke liye 100% ready hai.", tbl_cell_style)],

        [Paragraph("<b>Step 4: React Screen Par Button Lagana</b>", tbl_cell_bold), 
         Paragraph("Lead Details card me phone number ke samne <b>Green [📞 Call]</b> button lagayein.", tbl_cell_style), 
         Paragraph("Agent click karega toh background me call lag jayegi aur screen par timer chalne lagega.", tbl_cell_style)],

        [Paragraph("<b>Step 5: Recording Sunna & Check Karna</b>", tbl_cell_bold), 
         Paragraph("Call disconnect karein. Lead page refresh karein.", tbl_cell_style), 
         Paragraph("Baatchit kitne minute chali aur <b>Audio Player (Play Button)</b> Lead Timeline par dikhne lagega!", tbl_cell_style)]
    ]
    t_steps = Table(steps_data, colWidths=[110, 260, 170])
    t_steps.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0f172a")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 2.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
    ]))
    story.append(t_steps)

    # Page Break to Page 3
    story.append(PageBreak())

    # Core Code Reference
    story.append(Paragraph("Ready-to-Use Backend Service Code (Django ViCPaaSService)", h1_style))
    story.append(Paragraph("Yeh service class token ko 23 ghante ke liye cache karegi taaki system super-fast chale:", body_style))

    py_simple = (
        "# crm-project-backend/core/services/vi_cpaas.py\n"
        "import requests\n"
        "from django.core.cache import cache\n"
        "from django.conf import settings\n"
        "\n"
        "class ViCPaaSService:\n"
        "    BASE = 'https://cts.myvi.in:8443'\n"
        "\n"
        "    @classmethod\n"
        "    def get_token(cls):\n"
        "        token = cache.get('vi_token')\n"
        "        if not token:\n"
        "            url = f'{cls.BASE}/Cpaas/api/v1/clicktocall/AuthToken'\n"
        "            res = requests.post(url, json={'username': settings.VI_USERNAME, 'password': settings.VI_PASSWORD}, timeout=10)\n"
        "            token = res.json().get('idToken')\n"
        "            cache.set('vi_token', token, timeout=82800) # Cache for 23 hours\n"
        "        return token\n"
        "\n"
        "    @classmethod\n"
        "    def make_call(cls, agent_no, customer_no, lead_id):\n"
        "        token = cls.get_token()\n"
        "        url = f'{cls.BASE}/Cpaas/api/v1/clicktocall/initiate-call'\n"
        "        payload = {\n"
        "            'cli': settings.VI_CLI, 'apartyno': str(agent_no), 'bpartyno': str(customer_no),\n"
        "            'reference_id': str(lead_id), 'channelflag': 0, 'dtmfflag': 0, 'recordingflag': 0\n"
        "        }\n"
        "        res = requests.post(url, json=payload, headers={'Authorization': f'Bearer {token}'}, timeout=12)\n"
        "        return res.json() # Returns callid (e.g. 26988056)"
    )
    story.append(Paragraph(py_simple.replace("\n", "<br/>").replace(" ", "&nbsp;"), diag_style))

    # Webhook code
    story.append(Paragraph("Call Recording Pakadne Wala Webhook Code (Pingback Receiver)", h1_style))
    story.append(Paragraph("Call disconnect hone par Vi platform is endpoint par recording audio URL aur duration bhejta hai:", body_style))
    
    wh_simple = (
        "# crm-project-backend/lead/views_webhook.py\n"
        "from rest_framework.views import APIView\n"
        "from rest_framework.response import Response\n"
        "from .models import CallLog\n"
        "\n"
        "class ViWebhookReceiver(APIView):\n"
        "    authentication_classes = [] # Public webhook from Vi platform\n"
        "    permission_classes = []\n"
        "\n"
        "    def post(self, request):\n"
        "        call_id = request.data.get('callid') or request.data.get('call_id')\n"
        "        duration = request.data.get('duration', 0)\n"
        "        audio_url = request.data.get('recordingurl') or request.data.get('recording_url')\n"
        "        if call_id:\n"
        "            CallLog.objects.filter(vi_call_id=str(call_id)).update(\n"
        "                duration_seconds=int(duration), recording_url=audio_url, status='completed'\n"
        "            )\n"
        "        return Response({'status': 'ok'})"
    )
    story.append(Paragraph(wh_simple.replace("\n", "<br/>").replace(" ", "&nbsp;"), diag_style))

    # React Component Snippet
    story.append(Paragraph("Frontend (React.js) Call Button & Audio Player Snippet", h1_style))
    
    react_simple = (
        "// crm-project-frontend/src/components/LeadCallActions.jsx\n"
        "export const LeadCallActions = ({ lead, onCallStarted }) =&gt; {\n"
        "  const handleCall = async () =&gt; {\n"
        "    const res = await api.post(`/api/telephony/initiate-call/${lead.id}/`);\n"
        "    alert('Call initiated! Pehle aapke phone par ghanti bajegi.');\n"
        "  };\n"
        "  return (\n"
        "    &lt;div className='flex items-center gap-3'&gt;\n"
        "      &lt;button onClick={handleCall} className='bg-green-600 text-white px-3 py-1 rounded'&gt;📞 Call Now&lt;/button&gt;\n"
        "      {lead.latest_recording_url && &lt;audio controls src={lead.latest_recording_url} /&gt;}\n"
        "    &lt;/div&gt;\n"
        "  );\n"
        "};"
    )
    story.append(Paragraph(react_simple.replace("\n", "<br/>").replace(" ", "&nbsp;"), diag_style))
    story.append(Spacer(1, 3))

    story.append(Paragraph("<b>Nishkarsh & Agla Kadam (Final Takeaway):</b><br/>"
                           "Is document me saare Visual Diagrams aur Step-by-Step Execution samjha diya gaya hai. "
                           "Abhi aapko system me kuch bhi execute karne ki zaroorat nahi hai. Jab bhi Vi onboarding team se "
                           "aapko 3 details (Username, Password, CLI) mil jayein, aap mujhe batayiye ga--hum saath milkar "
                           "ise sirf 15-20 minute me live kar denge!", box_style))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"[SUCCESS] Visual Flow PDF generated successfully: {filename}")

def build_visual_docx(filename="Vi_CPaaS_Full_Visual_Flow_Diagram_And_Guide.docx"):
    doc = docx.Document()
    for s in doc.sections:
        s.top_margin = Inches(0.5)
        s.bottom_margin = Inches(0.5)
        s.left_margin = Inches(0.5)
        s.right_margin = Inches(0.5)

    p_title = doc.add_paragraph()
    r_title = p_title.add_run("Vi CPaaS – Full Visual Flow Diagrams & Simple 'Kaise Karu' Guide")
    r_title.bold = True
    r_title.font.size = Pt(16)
    r_title.font.color.rgb = RGBColor(153, 27, 27)

    doc.add_heading("1. Real-Life Call Flow", level=1)
    doc.add_paragraph(
        "Agent CRM me 'Call' button dabayega -> Pehle agent ke phone par ghanti bajegi -> "
        "Agent ke phone uthate hi customer ka phone bajega -> Dono baat karenge -> "
        "Call kat-te hi baatchit ki recording (.mp3) aur call time apne aap CRM me save ho jayega!"
    )

    doc.add_heading("2. Five Steps: Kaise Karu?", level=1)
    doc.add_paragraph(
        "Step 1: Vi se 3 details lena (Username, Password, CLI Number)\n"
        "Step 2: Postman se 1 test call karke apne mobile par check karna\n"
        "Step 3: CRM backend me .env aur vi_cpaas.py jodna\n"
        "Step 4: React screen par green [Call] button lagana\n"
        "Step 5: Recording sunna aur check karna"
    )

    doc.save(filename)
    print(f"[SUCCESS] Visual Flow DOCX generated successfully: {filename}")

if __name__ == "__main__":
    build_visual_pdf()
    build_visual_docx()
