from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()


class AMCTermsMaster(models.Model):
    """
    Master Terms & Conditions that can be reused across AMC contracts.
    """
    AMC_TERM_SCOPE_CHOICES = [
        ("all", "All AMC Types"),
        ("non_comprehensive", "Non-Comprehensive"),
        ("comprehensive", "Comprehensive"),
        ("warranty", "Warranty"),
    ]

    title = models.CharField(max_length=255, help_text="Term title/heading")
    content = models.TextField(help_text="Full term description/content")
    sequence = models.IntegerField(default=1, help_text="Display order")
    amc_type = models.CharField(
        max_length=30,
        choices=AMC_TERM_SCOPE_CHOICES,
        default="all",
        help_text="Applicable AMC type",
    )
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(
        default=True,
        help_text="Automatically included in new AMC contracts",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_amc_terms",
    )

    class Meta:
        ordering = ["sequence", "title"]
        verbose_name = "AMC Terms & Conditions Master"
        verbose_name_plural = "AMC Terms & Conditions Masters"

    def __str__(self):
        return f"{self.sequence}. {self.title}"


class AMCContractTerms(models.Model):
    """
    Terms & Conditions attached to a specific AMC contract.
    Can be customized per contract.
    """
    amc_contract = models.ForeignKey(
        "AMCContract",
        on_delete=models.CASCADE,
        related_name="terms",
    )
    master_term = models.ForeignKey(
        AMCTermsMaster,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        help_text="Reference to master term if not customized",
    )
    title = models.CharField(max_length=255)
    content = models.TextField()
    sequence = models.IntegerField(default=1)
    is_customized = models.BooleanField(
        default=False,
        help_text="True if this term was modified from the master",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["sequence"]
        verbose_name = "AMC Contract Terms & Conditions"
        verbose_name_plural = "AMC Contract Terms & Conditions"
        unique_together = ["amc_contract", "sequence"]

    def __str__(self):
        return f"{self.amc_contract.contract_id or self.amc_contract_id} - {self.sequence}. {self.title}"

    def save(self, *args, **kwargs):
        if self.master_term and not self.is_customized:
            self.title = self.master_term.title
            self.content = self.master_term.content
            if not self.sequence or self.sequence == 1:
                self.sequence = self.master_term.sequence
        super().save(*args, **kwargs)


DEFAULT_AMC_TERMS = [
    {
        "sequence": 1,
        "title": "TERMS AND CONDITIONS",
        "amc_type": "all",
        "is_default": True,
        "content": (
            "a) PERIOD OF AGREEMENT\n"
            "Twelve (12) months from {{START_DATE}} To {{END_DATE}}, to be continued thereafter until terminated by either party as set out in Clause VI (a)\n\n"
            "b) CONSIDERATION\n"
            "The Maintenance service will be provided in consideration of a service charge of Rs. {{TOTAL_COST}}/- ({{AMOUNT_IN_WORDS}}) per annum, plus taxes as applicable, payable in advance. The service charges will be revised suitably annually for inflation.\n"
            "Interest @15% per annum will be applicable for delay in payment.\n"
            "CUSTOMER shall not have the right to set off against sums due under this agreement any sums, which may be or which the CUSTOMER may believe to be, due to CUSTOMER from NNIT."
        ),
    },
    {
        "sequence": 2,
        "title": "RESPONSIBILITIES OF NNIT",
        "amc_type": "all",
        "is_default": True,
        "content": (
            "a) Maintaining the EQUIPMENT in efficient, reliable and safe operating condition to the best ability of NNIT.\n\n"
            "b) Necessary periodic examination, and adjustment and repairing (Charges for the spares if required extra).\n\n"
            "c) Necessary repairs or replacement of parts, except those specified under \"EXCLUSIONS\". The decision on the requirement of such repairs or replacement will be taken by NNIT. Upon any part being replaced the old part will be the property of NNIT and NNIT will have the right to remove the same.\n\n"
            "d) ATTENDING TO BREAKDOWN SERVICE CALLS\n"
            "Whereas the other responsibility of NNIT under this agreement as set out above will be discharged during the normal working days and hours of NNIT, and as per NNIT's plan for the same, breakdown calls will be attended beyond the same also, at the earliest possible."
        ),
    },
    {
        "sequence": 3,
        "title": "OBLIGATIONS OF CUSTOMER",
        "amc_type": "all",
        "is_default": True,
        "content": (
            "a) Allowing the employees or contractors of NNIT free and unhindered access to EQUIPMENT and the passages in the parking area.\n\n"
            "b) To ensure that the employees or contractors of NNIT are not subjected to any hazards during the performance of their work at the site (NNIT will have the right to suspend service if in its opinion its employees or contractors are subjected to hazardous working conditions at the site).\n\n"
            "c) Not to direct or permit the repair, alteration or replacement of, or any interference with, EQUIPMENT or any part thereof, by any person or agency other than the employees or contractors of NNIT without the prior consent of NNIT.\n\n"
            "d) Promptly reporting the instance and details of any unsatisfactory operation, or irregular performance, malfunctioning or dangerous condition of EQUIPMENT to NNIT.\n\n"
            "e) Providing adequate lighting and any ventilation and/or moisture control required in the judgments of NNIT in the parking area, in particular the pits in which EQUIPMENT is housed for satisfactory operation of EQUIPMENT as well as to provide conducive working conditions to employees or contractors of NNIT.\n\n"
            "f) CUSTOMER shall, at all time, indemnify NNIT and its employees, directors and officials against any Civil and Criminal liability arising out of any claim, demand, complaint, suit or criminal prosecution alleging manufacturing defect in EQUIPMENT or otherwise. Customer shall take all necessary steps to instruct the users of EQUIPMENT about all safety aspects and keep NNIT and its employees, directors and officials indemnified against any such eventuality. Further, in the event any such complaint or prosecution is initialized against NNIT or any of its employees, directors and officials, CUSTOMER shall at CUSTOMER'S own cost take all necessary steps to defend and protect them from any harm or liability."
        ),
    },
    {
        "sequence": 4,
        "title": "EXCLUSIONS FROM RESPONSIBILITIES OF NNIT",
        "amc_type": "all",
        "is_default": True,
        "content": (
            "a) Repairs or replacements of lighting EQUIPMENT or parts thereof, wiring external to the EQUIPMENT and any other equipment or utilities installed by CUSTOMER in the parking area.\n\n"
            "b) Repairs or replacement or any other work necessitated in the opinion of NNIT due to negligence or misuse or any other cause beyond the control of NNIT except normal wear and tear (cost of such repairs or replacements or other work will be payable by CUSTOMER to NNIT).\n\n"
            "c) Safety tests other than those deemed necessary by NNIT for the maintenance of EQUIPMENT whether or not recommended or directed by insurance company or by other government authorities.\n\n"
            "d) Installation of new attachments or structural or other alterations.\n\n"
            "e) Possession or management of any part of EQUIPMENT, which remains the exclusive responsibility of CUSTOMER.\n\n"
            "f) Liability for any loss, damage or delay due to any cause beyond its reasonable control including, but not limited to, lack of shipping space, embargoes, acts of Government, strikes, lockout, rain, water, fire, explosion, theft, floods, riots, civil commotion, war, malicious mischief or acts of God.\n\n"
            "g) Should damage occur to NNIT's tools or work on the premises from any cause beyond its reasonable control, CUSTOMER shall compensate NNIT for the same."
        ),
    },
    {
        "sequence": 5,
        "title": "CONTRACT TERMINATION",
        "amc_type": "all",
        "is_default": True,
        "content": (
            "a) NNIT'S RIGHT OF TERMINATION\n"
            "NNIT shall be entitled to terminate this agreement by giving 60 days' notice or in any of the following events and its responsibility hereunder shall cease forthwith:\n"
            "i) Where the local and beneficial ownership of the building has changed.\n"
            "ii) Where, in NNIT's opinion, EQUIPMENT is or has been subjected to unreasonable use.\n"
            "iii) Where NNIT is prevented from performing any obligation under this Agreement by any cause outside its control.\n"
            "iv) Where, in NNIT's opinion, there is a material change in the original intent of the usage of EQUIPMENT or in the function or character of the building.\n"
            "v) Where, without NNIT's consent, any work upon EQUIPMENT within the scope of this Agreement is undertaken by anyone other than NNIT's employees or authorized representatives.\n"
            "vi) Where CUSTOMER refuses or fails to carry out repair or replacement of parts specified under Clause V (a & b), within a reasonable period of time after written notice from NNIT that such repair or replacement is necessary.\n"
            "vii) Failure of CUSTOMER to pay any money due under this agreement within thirty (30) days of it becoming due.\n\n"
            "b) CUSTOMER shall be entitled to terminate this agreement by giving NNIT sixty (60) days' notice or in either of the following events and NNIT's responsibilities and entitlements under this Agreement shall cease forthwith:\n"
            "i) Where building is vacated.\n"
            "ii) Where CUSTOMER furnishes proof that there has been a change in the legal and beneficial ownership of the building."
        ),
    },
    {
        "sequence": 6,
        "title": "MISCELLANEOUS",
        "amc_type": "all",
        "is_default": True,
        "content": (
            "a) This contract sets out the entire agreement between NNIT and CUSTOMER as to the maintenance and repair of EQUIPMENT and supersedes and cancels any and all contracts, agreements, understandings and commitments made by NNIT and CUSTOMER with respect to the same subject matter.\n\n"
            "b) NNIT shall have the right to suspend service under this agreement including all breakdown call services, until all outstanding payments have been made and NNIT is assured that subsequent payments will be made as they fall due.\n\n"
            "c) The contract shall be deemed to be completed at Pune and only courts of PUNE shall have jurisdiction in the event of any dispute whatsoever.\n\n"
            "d) All prior representation or agreements not incorporated herein shall be suspended."
        ),
    },
]


def ensure_default_amc_terms():
    """Populate default AMC master terms once if none exist."""
    if AMCTermsMaster.objects.exists():
        return
    for item in DEFAULT_AMC_TERMS:
        AMCTermsMaster.objects.create(
            title=item["title"],
            content=item["content"],
            sequence=item["sequence"],
            amc_type=item["amc_type"],
            is_active=True,
            is_default=item["is_default"],
        )
