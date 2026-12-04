#!/usr/bin/env python3
"""
Builds the free downloads on the marketing site:

  public/downloads/sample-report-card.pdf          sample GES-style terminal report (made-up pupil)
  public/downloads/sample-report-card-preview.png  preview image for the download card (needs pdftoppm)
  public/downloads/student-import-template.xlsx    Excel template schools fill in before onboarding

Usage (from the frontend folder):

  python3 -m pip install reportlab openpyxl
  python3 scripts/downloads/generate_downloads.py --brand "KenteEdu" [--fonts path/to/inter-ttf]

--fonts: a folder with Inter-Regular.ttf, Inter-SemiBold.ttf, Inter-Bold.ttf and
Inter-ExtraBold.ttf (TrueType). Without it the PDF uses Helvetica.

After running, update the file sizes in src/config/downloads.ts (the script prints them).
Re-run whenever the product name, grading scale or template columns change.
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from datetime import date
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "downloads"

# Brand colours (mirror src/styles/tokens.css).
BRAND = colors.HexColor("#123b2a")
ACCENT = colors.HexColor("#e3a72f")
INK = colors.HexColor("#1e1d19")
MUTED = colors.HexColor("#5c5747")
LINE = colors.HexColor("#ece2c8")
SURFACE = colors.HexColor("#fbf6ea")
SURFACE_MUTED = colors.HexColor("#f3ecda")
KENTE = [("#e3a72f", 22), ("#1e6b43", 8), ("#e3a72f", 16), ("#b23a2e", 6), ("#111111", 4)]

# ── Report card data (made up) ────────────────────────────────────────────────

SCHOOL = {
    "name": "NORTHBRIDGE ACADEMY",
    "crest": "NA",
    "address": "East Legon, Accra  ·  P.O. Box 0000  ·  024 000 0000",
    "motto": "Knowledge and service",
}

PUPIL = [
    ("Name", "Efua Owusu"),
    ("Class", "JHS 2A"),
    ("Admission no.", "NBA/2023/0412"),
    ("Gender", "Female"),
    ("Number on roll", "38"),
    ("Position in class", "3rd"),
    ("Attendance", "61 out of 63 days"),
    ("Next term begins", "Tue 6 Jan 2027"),
]

# Subject, class score (out of 30), exam score (out of 70), position in subject.
SUBJECTS = [
    ("English Language", 24, 54, "9th"),
    ("Mathematics", 26, 58, "4th"),
    ("Science", 27, 61, "2nd"),
    ("Social Studies", 26, 60, "3rd"),
    ("Religious & Moral Education", 28, 63, "1st"),
    ("Ghanaian Language (Twi)", 25, 57, "5th"),
    ("French", 23, 52, "11th"),
    ("Career Technology", 27, 61, "2nd"),
    ("Creative Arts & Design", 28, 62, "1st"),
    ("Computing", 26, 60, "4th"),
]

# TODO(confirm): each school sets its own scale. This follows the current nine-point BECE scale.
GRADES = [
    (90, 1, "Highest"),
    (80, 2, "Higher"),
    (70, 3, "High"),
    (60, 4, "High average"),
    (55, 5, "Average"),
    (50, 6, "Low average"),
    (40, 7, "Low"),
    (35, 8, "Lower"),
    (0, 9, "Lowest"),
]


def grade_for(total: int) -> tuple[int, str]:
    for minimum, grade, remark in GRADES:
        if total >= minimum:
            return grade, remark
    return 9, "Lowest"


# ── Fonts ─────────────────────────────────────────────────────────────────────


def register_fonts(font_dir: Path | None) -> dict[str, str]:
    names = {"regular": "Helvetica", "semibold": "Helvetica-Bold", "bold": "Helvetica-Bold",
             "extrabold": "Helvetica-Bold"}
    if not font_dir:
        return names
    files = {"regular": "Inter-Regular.ttf", "semibold": "Inter-SemiBold.ttf",
             "bold": "Inter-Bold.ttf", "extrabold": "Inter-ExtraBold.ttf"}
    for key, file in files.items():
        path = font_dir / file
        if not path.exists():
            print(f"warning: {path} not found, using Helvetica", file=sys.stderr)
            return {"regular": "Helvetica", "semibold": "Helvetica-Bold", "bold": "Helvetica-Bold",
                    "extrabold": "Helvetica-Bold"}
        pdfmetrics.registerFont(TTFont(f"Inter-{key}", str(path)))
        names[key] = f"Inter-{key}"
    return names


# ── Report card PDF ───────────────────────────────────────────────────────────


def kente_stripe(c: canvas.Canvas, x: float, y: float, width: float, height: float) -> None:
    position = 0.0
    while position < width:
        for hex_colour, size in KENTE:
            segment = min(size * 0.6, width - position)
            if segment <= 0:
                break
            c.setFillColor(colors.HexColor(hex_colour))
            c.rect(x + position, y, segment, height, stroke=0, fill=1)
            position += segment


def build_report_card(path: Path, fonts: dict[str, str], brand: str) -> None:
    width, height = A4
    margin = 16 * mm
    inner = width - 2 * margin
    c = canvas.Canvas(str(path), pagesize=A4)
    c.setTitle("Sample terminal report — Northbridge Academy (made-up pupil)")
    c.setAuthor(brand)
    c.setSubject("Sample GES-style terminal report generated by " + brand)

    # Header band
    top = height - margin
    band_h = 30 * mm
    c.setFillColor(BRAND)
    c.roundRect(margin, top - band_h, inner, band_h, 4 * mm, stroke=0, fill=1)
    c.setFillColor(ACCENT)
    c.circle(margin + 16 * mm, top - band_h / 2, 10 * mm, stroke=0, fill=1)
    c.setFillColor(INK)
    c.setFont(fonts["extrabold"], 15)
    c.drawCentredString(margin + 16 * mm, top - band_h / 2 - 5, SCHOOL["crest"])
    c.setFillColor(colors.white)
    c.setFont(fonts["extrabold"], 17)
    c.drawString(margin + 31 * mm, top - 12 * mm, SCHOOL["name"])
    c.setFont(fonts["regular"], 8.5)
    c.setFillColor(colors.HexColor("#e3dac2"))
    c.drawString(margin + 31 * mm, top - 17.5 * mm, SCHOOL["address"])
    c.drawString(margin + 31 * mm, top - 22.5 * mm, f"Motto: {SCHOOL['motto']}")
    kente_stripe(c, margin, top - band_h - 3 * mm, inner, 1.6 * mm)

    # Title
    y = top - band_h - 12 * mm
    c.setFillColor(INK)
    c.setFont(fonts["extrabold"], 12.5)
    c.drawCentredString(width / 2, y, "TERMINAL REPORT")
    c.setFont(fonts["regular"], 9)
    c.setFillColor(MUTED)
    c.drawCentredString(width / 2, y - 5 * mm, "First term  ·  2026/2027 academic year")

    # Pupil details: two columns of label/value pairs
    y -= 13 * mm
    box_h = 4 * 6.2 * mm + 4 * mm
    c.setFillColor(SURFACE)
    c.setStrokeColor(LINE)
    c.roundRect(margin, y - box_h, inner, box_h, 3 * mm, stroke=1, fill=1)
    col_w = inner / 2
    for index, (label, value) in enumerate(PUPIL):
        column, row = divmod(index, 4)
        x = margin + 5 * mm + column * col_w
        row_y = y - 6.5 * mm - row * 6.2 * mm
        c.setFont(fonts["regular"], 8.5)
        c.setFillColor(MUTED)
        c.drawString(x, row_y, label)
        c.setFont(fonts["semibold"], 9.5)
        c.setFillColor(INK)
        c.drawString(x + 32 * mm, row_y, value)

    # Results table
    y -= box_h + 8 * mm
    columns = [("Subject", 62), ("Class score\n(30)", 21), ("Exam score\n(70)", 21),
               ("Total\n(100)", 17), ("Grade", 14), ("Position", 17), ("Remark", 26)]
    scale = inner / (sum(w for _, w in columns) * mm)
    widths = [w * mm * scale for _, w in columns]
    header_h = 10 * mm
    row_h = 6.3 * mm

    c.setFillColor(BRAND)
    c.rect(margin, y - header_h, inner, header_h, stroke=0, fill=1)
    c.setFillColor(colors.white)
    x = margin
    for (title, _), col_width in zip(columns, widths):
        lines = title.split("\n")
        c.setFont(fonts["bold"], 8)
        for line_index, line in enumerate(lines):
            line_y = y - (4.2 if len(lines) == 1 else 3.8 + line_index * 3.3) * mm - (1.4 * mm if len(lines) == 1 else 0)
            if title == "Subject":
                c.drawString(x + 3 * mm, line_y, line)
            else:
                c.drawCentredString(x + col_width / 2, line_y, line)
        x += col_width

    y -= header_h
    total_sum = 0
    for index, (subject, class_score, exam_score, position) in enumerate(SUBJECTS):
        total = class_score + exam_score
        total_sum += total
        grade, remark = grade_for(total)
        if index % 2 == 1:
            c.setFillColor(SURFACE)
            c.rect(margin, y - row_h, inner, row_h, stroke=0, fill=1)
        values = [subject, str(class_score), str(exam_score), str(total), str(grade), position, remark]
        x = margin
        for column_index, (value, col_width) in enumerate(zip(values, widths)):
            c.setFillColor(INK)
            c.setFont(fonts["bold"] if column_index in (3, 4) else fonts["regular"], 8.8)
            baseline = y - row_h / 2 - 1.1 * mm
            if column_index == 0:
                c.drawString(x + 3 * mm, baseline, value)
            else:
                c.drawCentredString(x + col_width / 2, baseline, value)
            x += col_width
        y -= row_h
    c.setStrokeColor(LINE)
    c.setLineWidth(0.6)
    c.line(margin, y, margin + inner, y)

    # Totals
    average = total_sum / len(SUBJECTS)
    y -= 7 * mm
    c.setFont(fonts["bold"], 9.5)
    c.setFillColor(INK)
    c.drawString(margin + 3 * mm, y, f"Total score: {total_sum} / {len(SUBJECTS) * 100}")
    c.drawCentredString(width / 2, y, f"Average: {average:.1f}")
    c.drawRightString(margin + inner - 3 * mm, y, "Position in class: 3rd of 38")

    # Conduct and remarks
    y -= 8 * mm
    remarks = [
        ("Conduct", "Respectful and helpful"),
        ("Attitude", "Hardworking and punctual"),
        ("Interest", "Reading and debating"),
        ("Class teacher’s remarks", "Efua is focused and helps her classmates. Keep practising French vocabulary."),
        ("Head teacher’s remarks", "A very good term. Well done, Efua."),
    ]
    for label, value in remarks:
        c.setFont(fonts["semibold"], 8.8)
        c.setFillColor(MUTED)
        c.drawString(margin + 3 * mm, y, label)
        c.setFont(fonts["regular"], 9)
        c.setFillColor(INK)
        c.drawString(margin + 46 * mm, y, value)
        y -= 5.6 * mm

    # Fees box and signatures
    y -= 3 * mm
    fees_w = 70 * mm
    c.setFillColor(SURFACE_MUTED)
    c.roundRect(margin, y - 17 * mm, fees_w, 17 * mm, 3 * mm, stroke=0, fill=1)
    c.setFillColor(MUTED)
    c.setFont(fonts["semibold"], 8)
    c.drawString(margin + 4 * mm, y - 5.5 * mm, "FEES FOR NEXT TERM")
    c.setFillColor(INK)
    c.setFont(fonts["regular"], 9)
    c.drawString(margin + 4 * mm, y - 10.5 * mm, "Next term:")
    c.drawString(margin + 4 * mm, y - 14.8 * mm, "Balance owing:")
    c.setFont(fonts["bold"], 9)
    c.drawRightString(margin + fees_w - 4 * mm, y - 10.5 * mm, "GH₵ 1,850.00")
    c.drawRightString(margin + fees_w - 4 * mm, y - 14.8 * mm, "GH₵ 250.00")

    signature_x = margin + fees_w + 10 * mm
    signature_w = (inner - fees_w - 10 * mm) / 2 - 4 * mm
    for index, (name, role) in enumerate([("Mr K. Appiah", "Class teacher"), ("Mrs A. Mensah", "Head teacher")]):
        x = signature_x + index * (signature_w + 8 * mm)
        c.setStrokeColor(MUTED)
        c.setLineWidth(0.5)
        c.line(x, y - 11 * mm, x + signature_w, y - 11 * mm)
        c.setFont(fonts["semibold"], 8.8)
        c.setFillColor(INK)
        c.drawString(x, y - 15 * mm, name)
        c.setFont(fonts["regular"], 8)
        c.setFillColor(MUTED)
        c.drawString(x, y - 18.5 * mm, role)

    # Grading key
    y -= 25 * mm
    c.setFont(fonts["semibold"], 8)
    c.setFillColor(MUTED)
    c.drawString(margin, y, "GRADING KEY")
    key_y = y - 5 * mm
    key_w = inner / 5
    for index, (minimum, grade, remark) in enumerate(GRADES):
        upper = 100 if index == 0 else GRADES[index - 1][0] - 1
        column, row = index % 5, index // 5
        c.setFont(fonts["regular"], 7.8)
        c.setFillColor(INK)
        c.drawString(margin + column * key_w, key_y - row * 4.5 * mm,
                     f"{minimum}–{upper}:  {grade}  {remark}")
    c.setFont(fonts["regular"], 7.8)
    c.setFillColor(MUTED)
    c.drawString(margin, key_y - 2 * 4.5 * mm - 1 * mm,
                 "Total = class score (30%) + exam score (70%). Positions are worked out across the class.")

    # Footer
    kente_stripe(c, margin, margin + 5.5 * mm, inner, 1.2 * mm)
    c.setFont(fonts["regular"], 7.5)
    c.setFillColor(MUTED)
    c.drawString(margin, margin + 2 * mm,
                 f"Sample report with made-up details, produced by {brand}. Each school’s crest, subjects and grading scale appear on its own reports.")

    # Watermark, drawn last so it shows over the table shading
    c.saveState()
    c.setFillColor(colors.Color(0.07, 0.23, 0.16, alpha=0.07))
    c.setFont(fonts["extrabold"], 120)
    c.translate(width / 2, height / 2 - 40)
    c.rotate(35)
    c.drawCentredString(0, 0, "SAMPLE")
    c.restoreState()
    c.showPage()
    c.save()


def render_preview(pdf: Path, png: Path) -> bool:
    if not shutil.which("pdftoppm"):
        print("note: pdftoppm not found, skipping the preview image", file=sys.stderr)
        return False
    stem = png.with_suffix("")
    subprocess.run(["pdftoppm", "-png", "-r", "60", "-singlefile", str(pdf), str(stem)], check=True)
    return True


# ── Student import template (Excel) ───────────────────────────────────────────

CLASSES = ["Creche", "Nursery 1", "Nursery 2", "KG 1", "KG 2", "P1", "P2", "P3", "P4", "P5", "P6",
           "JHS 1", "JHS 2", "JHS 3", "SHS 1", "SHS 2", "SHS 3"]
GENDERS = ["Female", "Male"]
RELATIONSHIPS = ["Mother", "Father", "Guardian", "Grandparent", "Aunt", "Uncle", "Sibling", "Other"]

# (header, width, required, kind) — kind: text | date | phone | list:<name>
COLUMNS = [
    ("Admission number", 20, True, "text"),
    ("First name", 16, True, "text"),
    ("Other names", 16, False, "text"),
    ("Surname", 16, True, "text"),
    ("Gender", 10, True, "list:Gender"),
    ("Date of birth", 14, True, "date"),
    ("Class", 12, True, "list:Class"),
    ("Date admitted", 14, False, "date"),
    ("Guardian 1 name", 22, True, "text"),
    ("Guardian 1 relationship", 16, True, "list:Relationship"),
    ("Guardian 1 phone", 16, True, "phone"),
    ("Guardian 1 email", 26, False, "text"),
    ("Guardian 2 name", 22, False, "text"),
    ("Guardian 2 phone", 16, False, "phone"),
    ("Home town / area", 18, False, "text"),
    ("Medical notes", 28, False, "text"),
]

EXAMPLES = [
    ["NBA/2023/0412", "Efua", "Adjoa", "Owusu", "Female", date(2013, 3, 14), "JHS 2", date(2023, 9, 11),
     "Grace Owusu", "Mother", "024 000 0001", "grace.owusu@example.com", "Kwesi Owusu", "020 000 0002",
     "East Legon", ""],
    ["NBA/2024/0077", "Kwame", "", "Asante", "Male", date(2016, 7, 2), "P4", date(2024, 1, 8),
     "Yaw Asante", "Father", "055 000 0003", "", "", "", "Madina", "Asthma — has an inhaler"],
    ["NBA/2025/0150", "Akosua", "Serwaa", "Darko", "Female", date(2020, 11, 20), "KG 2", date(2025, 9, 8),
     "Ama Darko", "Grandparent", "027 000 0004", "", "", "", "Adenta", ""],
]

BRAND_FILL = PatternFill("solid", fgColor="123B2A")
MUTED_FILL = PatternFill("solid", fgColor="F3ECDA")
THIN = Side(style="thin", color="ECE2C8")


def build_template(path: Path, brand: str) -> None:
    wb = Workbook()

    # Read me
    readme = wb.active
    readme.title = "Read me"
    readme.sheet_view.showGridLines = False
    readme.column_dimensions["A"].width = 3
    readme.column_dimensions["B"].width = 100
    lines = [
        ("Student import template", Font(bold=True, size=16, color="123B2A")),
        (f"For schools joining {brand}. Fill this in and send it to your onboarding contact — we import it for you.", Font(size=11)),
        ("", None),
        ("How to fill it in", Font(bold=True, size=12)),
        ("1.  Use the Students sheet. One row per pupil. Don't change the column headings.", None),
        ("2.  Columns marked * are required. Leave the others empty if you don't have them yet.", None),
        ("3.  Choose Gender, Class and Relationship from the drop-down lists.", None),
        ("4.  Dates as DD/MM/YYYY, for example 14/03/2013.", None),
        ("5.  Phone numbers as 024 123 4567. Brothers and sisters can share the same guardian phone — we link them as one family.", None),
        ("6.  Medical notes are only visible to staff your school chooses.", None),
        ("7.  The Example sheet shows three filled-in rows. You can leave it as it is — we skip it when importing.", None),
        ("", None),
        ("Have records in another format?", Font(bold=True, size=12)),
        ("Send us what you have — an Excel export from another system, or even a typed class list. Our team will sort it out.", None),
        ("", None),
        ("Your data", Font(bold=True, size=12)),
        ("Send this file only to your onboarding contact. It contains children's personal data — please don't share it in group chats.", None),
    ]
    for row, (text, font) in enumerate(lines, start=2):
        cell = readme.cell(row=row, column=2, value=text)
        cell.alignment = Alignment(wrap_text=True, vertical="top")
        if font:
            cell.font = font
    readme.row_dimensions[3].height = 30

    # Hidden lists for drop-downs
    lists = wb.create_sheet("Lists")
    for column, (title, values) in enumerate([("Gender", GENDERS), ("Class", CLASSES),
                                               ("Relationship", RELATIONSHIPS)], start=1):
        lists.cell(row=1, column=column, value=title).font = Font(bold=True)
        for row, value in enumerate(values, start=2):
            lists.cell(row=row, column=column, value=value)
    list_ranges = {
        "Gender": f"Lists!$A$2:$A${len(GENDERS) + 1}",
        "Class": f"Lists!$B$2:$B${len(CLASSES) + 1}",
        "Relationship": f"Lists!$C$2:$C${len(RELATIONSHIPS) + 1}",
    }
    lists.sheet_state = "hidden"

    def setup_sheet(ws, rows: int) -> None:
        ws.freeze_panes = "A2"
        for index, (header, width, required, kind) in enumerate(COLUMNS, start=1):
            letter = get_column_letter(index)
            ws.column_dimensions[letter].width = width
            cell = ws.cell(row=1, column=index, value=f"{header} *" if required else header)
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = BRAND_FILL
            cell.alignment = Alignment(vertical="center", wrap_text=True)
            cell.border = Border(bottom=THIN)
            body = f"{letter}2:{letter}{rows + 1}"
            if kind == "date":
                for row in range(2, rows + 2):
                    ws.cell(row=row, column=index).number_format = "DD/MM/YYYY"
                validation = DataValidation(type="date", operator="between",
                                            formula1="DATE(1990,1,1)", formula2="DATE(2035,12,31)",
                                            allow_blank=True, showErrorMessage=True,
                                            errorTitle="Date", error="Enter a date as DD/MM/YYYY.")
                validation.add(body)
                ws.add_data_validation(validation)
            elif kind == "phone":
                for row in range(2, rows + 2):
                    ws.cell(row=row, column=index).number_format = "@"  # keep the leading 0
            elif kind.startswith("list:"):
                name = kind.split(":", 1)[1]
                validation = DataValidation(type="list", formula1=list_ranges[name], allow_blank=True,
                                            showErrorMessage=True, errorTitle=name,
                                            error=f"Choose a {name.lower()} from the list.")
                validation.add(body)
                ws.add_data_validation(validation)
        ws.row_dimensions[1].height = 32
        ws.auto_filter.ref = f"A1:{get_column_letter(len(COLUMNS))}1"

    students = wb.create_sheet("Students", 1)
    setup_sheet(students, rows=1000)

    example = wb.create_sheet("Example")
    setup_sheet(example, rows=len(EXAMPLES))
    for row_index, values in enumerate(EXAMPLES, start=2):
        for column_index, value in enumerate(values, start=1):
            cell = example.cell(row=row_index, column=column_index, value=value or None)
            cell.fill = MUTED_FILL
    example.sheet_properties.tabColor = "E3A72F"

    # Tab order: Read me, Students, Example, then the hidden Lists sheet.
    wb.move_sheet("Lists", offset=len(wb.sheetnames) - 1 - wb.sheetnames.index("Lists"))
    wb.active = wb.sheetnames.index("Students")

    wb.properties.title = "Student import template"
    wb.properties.creator = brand
    wb.save(path)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--brand", default="KenteEdu", help="Product name printed in the files")
    parser.add_argument("--fonts", type=Path, help="Folder with Inter-*.ttf (TrueType)")
    args = parser.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    fonts = register_fonts(args.fonts)

    pdf = OUT / "sample-report-card.pdf"
    build_report_card(pdf, fonts, args.brand)
    render_preview(pdf, OUT / "sample-report-card-preview.png")
    xlsx = OUT / "student-import-template.xlsx"
    build_template(xlsx, args.brand)

    for file in sorted(OUT.iterdir()):
        print(f"{file.relative_to(ROOT)}  {file.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
