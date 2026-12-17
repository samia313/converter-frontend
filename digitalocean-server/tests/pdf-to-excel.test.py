import os
import subprocess
import sys
import tempfile
import unittest
import zipfile

from openpyxl import load_workbook
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Spacer, Table, TableStyle

ENGINE = os.path.join(os.path.dirname(__file__), "..", "engines", "pdf_to_xlsx.py")


def make_pdf(path, with_tables=True):
    doc = SimpleDocTemplate(path, pagesize=A4)
    if with_tables:
        sales = [
            ["Invoice", "Date", "Customer", "Amount (USD)", "Paid"],
            ["INV-1001", "2026-10-01", "Alpha Traders", "1,250.50", "Yes"],
            ["INV-1002", "2026-10-05", "Beta Stores", "980.00", "No"],
            ["INV-1003", "2026-10-11", "Gamma & Sons", "2,100.75", "Yes"],
            ["INV-1004", "2026-10-19", "Delta Market", "75.25", "Yes"],
        ]
        inventory = [
            ["SKU", "Product", "Qty", "Unit Price"],
            ["P-01", "A4 Paper (500 sheets)", "120", "4.99"],
            ["P-02", "Blue Pens (box of 10)", "45", "2.50"],
            ["P-03", "Stapler", "18", "7.25"],
        ]
        style = TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.7, colors.black),
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#24476B")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ])
        doc.build([Table(sales, repeatRows=1, style=style), Spacer(1, 24), Table(inventory, repeatRows=1, style=style)])
    else:
        doc.build([])


class PdfToExcelTests(unittest.TestCase):
    def test_extracts_multiple_tables_and_preserves_cells(self):
        with tempfile.TemporaryDirectory(prefix="pdfilio-xlsx-test-") as temp:
            source = os.path.join(temp, "sample.pdf")
            output = os.path.join(temp, "sample.xlsx")
            make_pdf(source)
            subprocess.run([sys.executable, ENGINE, source, output], check=True, capture_output=True, text=True)
            self.assertTrue(zipfile.is_zipfile(output))
            workbook = load_workbook(output, data_only=True)
            try:
                self.assertEqual(len(workbook.sheetnames), 2)
                sales = workbook[workbook.sheetnames[0]]
                inventory = workbook[workbook.sheetnames[1]]
                self.assertEqual(sales["A1"].value, "Invoice")
                self.assertEqual(sales["C3"].value, "Beta Stores")
                self.assertEqual(sales["D4"].value, "2,100.75")
                self.assertEqual(inventory["B2"].value, "A4 Paper (500 sheets)")
                self.assertEqual(inventory["D4"].value, "7.25")
            finally:
                workbook.close()

    def test_returns_clear_error_when_no_tables_exist(self):
        with tempfile.TemporaryDirectory(prefix="pdfilio-xlsx-empty-") as temp:
            source = os.path.join(temp, "plain.pdf")
            output = os.path.join(temp, "plain.xlsx")
            make_pdf(source, with_tables=False)
            result = subprocess.run([sys.executable, ENGINE, source, output], capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("No extractable tables", result.stderr)
            self.assertFalse(os.path.exists(output))


if __name__ == "__main__":
    unittest.main(verbosity=2)
