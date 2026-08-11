from io import BytesIO

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

_HEADER_FILL = "DDEEFF"


def build_workbook(title: str, headers: list[str], rows: list[list]) -> BytesIO:
    """Create an .xlsx workbook with a styled header row.

    Returns the workbook serialized into an in-memory BytesIO buffer ready for
    streaming as a download. The first row is frozen and column widths are
    auto-sized (capped at 60 characters).
    """
    wb = Workbook()
    ws = wb.active
    ws.title = (title or "Sheet")[:31]
    ws.append(headers)

    header_font = Font(bold=True)
    header_fill = PatternFill(start_color=_HEADER_FILL, end_color=_HEADER_FILL, fill_type="solid")
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center")

    for row in rows:
        ws.append(row)

    ws.freeze_panes = "A2"
    for col_idx in range(1, len(headers) + 1):
        max_len = len(headers[col_idx - 1])
        for row in ws.iter_rows(min_col=col_idx, max_col=col_idx, min_row=2, max_row=ws.max_row):
            for cell in row:
                if cell.value is not None:
                    max_len = max(max_len, len(str(cell.value)))
        ws.column_dimensions[get_column_letter(col_idx)].width = min(max_len + 2, 60)

    buffer = BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    return buffer
