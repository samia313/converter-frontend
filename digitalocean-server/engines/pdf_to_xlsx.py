#!/usr/bin/env python3
"""Extract detectable PDF tables into an XLSX workbook using PyMuPDF."""
import os
import re
import sys
import zipfile

import fitz
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

MAX_PAGES = 100
MAX_TABLES = 200


def clean_cell(value):
    if value is None:
        return ""
    return re.sub(r"\\s+", " ", str(value)).strip()


def unique_sheet_name(title, used):
    base = re.sub(r"[\\\\/*?:\\[\\]]", "_", title).strip("' ") or "Table"
    base = base[:31]
    candidate = base
    counter = 2
    while candidate in used:
        suffix = f"_{counter}"
        candidate = base[: 31 - len(suffix)] + suffix
        counter += 1
    used.add(candidate)
    return candidate


def convert(input_path, output_path):
    if not os.path.isfile(input_path) or os.path.getsize(input_path) == 0:
        raise ValueError("Input PDF is missing or empty")

    document = fitz.open(input_path)
    try:
        if document.is_encrypted:
            raise ValueError("Password-protected PDFs are not supported by PDF to Excel")
        if len(document) > MAX_PAGES:
            raise ValueError(f"PDF exceeds the {MAX_PAGES}-page extraction limit")

        workbook = Workbook()
        workbook.remove(workbook.active)
        used_names = set()
        extracted = 0

        for page_number, page in enumerate(document, start=1):
            try:
                finder = page.find_tables()
            except Exception as exc:
                raise RuntimeError(f"Could not analyze page {page_number}: {exc}") from exc

            for table_number, table in enumerate(finder.tables, start=1):
                rows = table.extract()
                normalized = [[clean_cell(cell) for cell in row] for row in rows]
                normalized = [row for row in normalized if any(cell for cell in row)]
                if not normalized:
                    continue
                extracted += 1
                if extracted > MAX_TABLES:
                    raise ValueError(f"PDF exceeds the {MAX_TABLES}-table extraction limit")

                sheet = workbook.create_sheet(unique_sheet_name(f"Page {page_number} Table {table_number}", used_names))
                width = max(len(row) for row in normalized)
                for row in normalized:
                    sheet.append(row + [""] * (width - len(row)))
                for cell in sheet[1]:
                    cell.font = Font(bold=True, color="FFFFFF")
                    cell.fill = PatternFill("solid", fgColor="24476B")
                sheet.freeze_panes = "A2"
                sheet.auto_filter.ref = sheet.dimensions
                for column in range(1, width + 1):
                    values = [len(str(sheet.cell(row, column).value or "")) for row in range(1, sheet.max_row + 1)]
                    sheet.column_dimensions[get_column_letter(column)].width = min(max(max(values, default=10) + 2, 10), 48)

        if extracted == 0:
            raise ValueError("No extractable tables were found. Scanned PDFs may need OCR before conversion.")

        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        workbook.save(output_path)
    finally:
        document.close()

    if not os.path.isfile(output_path) or os.path.getsize(output_path) == 0 or not zipfile.is_zipfile(output_path):
        raise RuntimeError("Excel workbook output is invalid")

    check = load_workbook(output_path, read_only=True, data_only=True)
    try:
        if not check.sheetnames:
            raise RuntimeError("Excel workbook contains no worksheets")
        row_count = sum(sheet.max_row for sheet in check.worksheets)
        print(f"Extracted {extracted} table(s) into {len(check.sheetnames)} worksheet(s), {row_count} row(s)")
    finally:
        check.close()


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: pdf_to_xlsx.py input.pdf output.xlsx", file=sys.stderr)
        sys.exit(2)
    try:
        convert(sys.argv[1], sys.argv[2])
    except Exception as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
