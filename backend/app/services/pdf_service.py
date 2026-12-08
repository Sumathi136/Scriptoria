from datetime import datetime, timezone
from io import BytesIO
from typing import Any
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer


def _add_page_number(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.grey)
    canvas.drawRightString(letter[0] - 0.75 * inch, 0.5 * inch, f"Page {doc.page}")
    canvas.drawString(0.75 * inch, 0.5 * inch, "SCRIPTORIA — Film Pre-Production Package")
    canvas.restoreState()


class PDFService:
    """Generates formatted PDF documents for all Scriptoria modules using ReportLab."""

    VALID_TYPES = {
        "story",
        "characters",
        "screenplay",
        "scenes",
        "production",
        "schedule",
        "budget",
    }

    @classmethod
    def generate_pdf(cls, project: Any, doc_type: str) -> bytes:
        if doc_type not in cls.VALID_TYPES:
            raise ValueError(f"Unsupported export type: {doc_type}")

        buffer = BytesIO()
        is_screenplay = doc_type == "screenplay"
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            leftMargin=(1.25 * inch if is_screenplay else 0.75 * inch),
            rightMargin=(1.0 * inch if is_screenplay else 0.75 * inch),
            topMargin=0.85 * inch,
            bottomMargin=0.85 * inch,
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "ScriptoriaTitle",
            parent=styles["Title"],
            fontName="Courier-Bold" if is_screenplay else "Helvetica-Bold",
            fontSize=18,
            spaceAfter=6,
        )
        subtitle_style = ParagraphStyle(
            "ScriptoriaSub",
            parent=styles["Normal"],
            fontName="Courier" if is_screenplay else "Helvetica",
            fontSize=10,
            textColor=colors.HexColor("#52525b"),
            spaceAfter=16,
        )
        h2_style = ParagraphStyle(
            "ScriptoriaH2",
            parent=styles["Heading2"],
            fontName="Courier-Bold" if is_screenplay else "Helvetica-Bold",
            fontSize=12,
            spaceBefore=12,
            spaceAfter=4,
            textColor=colors.HexColor("#b45309"),
        )
        body_style = ParagraphStyle(
            "ScriptoriaBody",
            parent=styles["Normal"],
            fontName="Courier" if is_screenplay else "Helvetica",
            fontSize=11 if is_screenplay else 10,
            leading=14,
            spaceAfter=6,
        )

        doc_titles = {
            "story": "Story Development Bible",
            "characters": "Character Profiles",
            "screenplay": "Screenplay Draft",
            "scenes": "Scene-by-Scene Breakdown",
            "production": "Production Requirements Plan",
            "schedule": "Shooting Schedule (AI Proposal)",
            "budget": "Production Budget Estimate",
        }

        gen_date = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        elements = [
            Paragraph(cls._esc(project.title.upper()), title_style),
            Paragraph(
                f"{doc_titles[doc_type]} • {cls._esc(project.genre)} • Generated {gen_date}",
                subtitle_style,
            ),
        ]

        builder = getattr(cls, f"_build_{doc_type}")
        builder(project, elements, h2_style, body_style)

        doc.build(elements, onFirstPage=_add_page_number, onLaterPages=_add_page_number)
        return buffer.getvalue()

    @staticmethod
    def _esc(text: Any) -> str:
        return (
            str(text or "")
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\n", "<br/>")
        )

    @classmethod
    def _build_story(cls, project, elements, h2, body):
        s = project.story
        if not s:
            elements.append(Paragraph("No story generated yet.", body))
            return
        for label, val in [
            ("Logline", s.logline),
            ("Short Synopsis", s.synopsis),
            ("Detailed Synopsis", s.detailed_synopsis),
            ("Main Conflict", (s.metadata_json or {}).get("mainConflict", "")),
            ("Themes", (s.metadata_json or {}).get("themes", "")),
            ("Suggested Ending", (s.metadata_json or {}).get("suggestedEnding", "")),
        ]:
            if val:
                elements.append(Paragraph(label, h2))
                elements.append(Paragraph(cls._esc(val), body))

    @classmethod
    def _build_characters(cls, project, elements, h2, body):
        if not project.characters:
            elements.append(Paragraph("No characters created yet.", body))
            return
        for c in project.characters:
            elements.append(Paragraph(f"{cls._esc(c.name)} ({cls._esc(c.role)})", h2))
            for label, val in [
                ("Age / Category", f"{c.age} • {c.category}"),
                ("Appearance", c.appearance),
                ("Personality", c.personality),
                ("Motivation", c.motivation),
                ("Relationships", c.relationships),
            ]:
                if val:
                    elements.append(Paragraph(f"<b>{label}:</b> {cls._esc(val)}", body))

    @classmethod
    def _build_screenplay(cls, project, elements, h2, body):
        scenes = project.screenplay.scenes if project.screenplay else []
        if not scenes:
            elements.append(Paragraph("No screenplay scenes drafted yet.", body))
            return
        for sc in scenes:
            elements.append(Paragraph(f"SCENE {sc.scene_number}: {cls._esc(sc.heading)}", h2))
            elements.append(Paragraph(cls._esc(sc.content), body))
            elements.append(Spacer(1, 10))

    @classmethod
    def _build_scenes(cls, project, elements, h2, body):
        scenes = project.screenplay.scenes if project.screenplay else []
        if not scenes:
            elements.append(Paragraph("No scenes available.", body))
            return
        for sc in scenes:
            elements.append(Paragraph(f"SCENE {sc.scene_number:02d} — {cls._esc(sc.heading)}", h2))
            elements.append(Paragraph(f"<b>Description:</b> {cls._esc(sc.description)}", body))
            elements.append(
                Paragraph(
                    f"<b>Cast:</b> {cls._esc(', '.join(sc.characters_json or []))} | "
                    f"<b>Props:</b> {cls._esc(', '.join(sc.props_json or []))} | "
                    f"<b>Est. Duration:</b> {sc.estimated_duration} min",
                    body,
                )
            )

    @classmethod
    def _build_production(cls, project, elements, h2, body):
        p = project.production_plan
        if not p:
            elements.append(Paragraph("No production plan generated yet.", body))
            return
        for label, items in [
            ("Props Requirements", p.props_requirements or []),
            ("Costume Requirements", p.costume_requirements or []),
            ("Equipment Requirements", p.equipment_requirements or []),
            ("Special Requirements", p.special_requirements or []),
        ]:
            elements.append(Paragraph(label, h2))
            for item in items:
                elements.append(Paragraph(f"• {cls._esc(item)}", body))

    @classmethod
    def _build_schedule(cls, project, elements, h2, body):
        elements.append(
            Paragraph("<i>Note: AI-generated proposal requiring production team approval.</i>", body)
        )
        if not project.shooting_schedules:
            elements.append(Paragraph("No shooting schedule generated yet.", body))
            return
        for item in project.shooting_schedules:
            elements.append(Paragraph(f"DAY {item.shooting_day}: {cls._esc(item.location)}", h2))
            elements.append(
                Paragraph(
                    f"<b>Scenes:</b> {cls._esc(', '.join(item.scenes or []))} | "
                    f"<b>Est. Duration:</b> {cls._esc(item.estimated_duration)}",
                    body,
                )
            )

    @classmethod
    def _build_budget(cls, project, elements, h2, body):
        p = project.production_plan
        if not p or not p.budget_items_json:
            elements.append(Paragraph("No budget items generated yet.", body))
            return
        elements.append(
            Paragraph(
                f"<b>Estimated Total:</b> {p.currency} {p.estimated_budget:,.2f} "
                "(Illustrative estimates marked as assumptions)",
                h2,
            )
        )
        for item in p.budget_items_json:
            tag = "Assumption" if item.get("isAssumption") else "User Entry"
            elements.append(
                Paragraph(
                    f"<b>{cls._esc(item.get('category'))}:</b> {cls._esc(item.get('description'))} "
                    f"— {p.currency} {float(item.get('amount', 0)):,.2f} ({tag})",
                    body,
                )
            )
