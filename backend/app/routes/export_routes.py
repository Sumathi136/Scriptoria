from io import BytesIO
from flask import Blueprint, jsonify, send_file
from ..services.pdf_service import PDFService
from ..utils.auth import get_owned_project_or_404, login_required

export_bp = Blueprint("export", __name__, url_prefix="/api/projects")


@export_bp.get("/<int:project_id>/export/<string:doc_type>")
@login_required
def export_project_pdf(project_id, doc_type):
    project, err = get_owned_project_or_404(project_id)
    if err:
        return err

    if doc_type not in PDFService.VALID_TYPES:
        return jsonify({"error": f"Invalid export type '{doc_type}'."}), 400

    pdf_bytes = PDFService.generate_pdf(project, doc_type)
    safe_title = "".join(c if c.isalnum() or c in "-_" else "_" for c in project.title).strip("_")
    filename = f"{safe_title or 'scriptoria'}_{doc_type}.pdf"

    return send_file(
        BytesIO(pdf_bytes),
        mimetype="application/pdf",
        as_attachment=True,
        download_name=filename,
    )
