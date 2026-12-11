#!/usr/bin/env python3
"""Builds templates/WSK_master.xlsx from core/schema.js.

WSK sheets (Settings, Clients, Racks, MasterData, Stock, Inbound, Orders, Outbound) are copied
from tools/data/WSK_master_workbook.xlsx (the WSK demo), in the same column order.
Run from the repo folder:  python3 tools/build_template.py      (needs: openpyxl)
"""
import json
import re
import sys
from datetime import date, datetime, time
from pathlib import Path

import openpyxl
from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
SRC = (ROOT / "core" / "schema.js").read_text(encoding="utf-8")
SCHEMA = json.loads(re.search(r"window\.WSK_SCHEMA\s*=\s*(\{.*\})\s*;\s*$", SRC, re.S).group(1))
OUT = ROOT / "templates" / "WSK_master.xlsx"
WSK_BOOK = ROOT / "tools" / "data" / "WSK_master_workbook.xlsx"
WSK_SHEETS = ["Settings", "Clients", "Racks", "MasterData", "Stock", "Inbound", "Orders", "Outbound"]

HEAD_FILL = PatternFill("solid", fgColor="0F4D22")
HEAD_FONT = Font(bold=True, color="E6FFEC")
FORMATS = {"date": "yyyy-mm-dd", "time": "hh:mm", "datetime": "yyyy-mm-dd hh:mm"}


def d(s):
    return datetime.strptime(s, "%Y-%m-%d").date()


def dt(s):
    return datetime.strptime(s, "%Y-%m-%d %H:%M")


def wsk_rows():
    """WSK demo sheets: values (formulas already calculated), header row left out."""
    wb = openpyxl.load_workbook(WSK_BOOK, data_only=True, read_only=True)
    out = {}
    for name in WSK_SHEETS:
        rows = [list(r) for r in wb[name].iter_rows(values_only=True)]
        out[name] = [r for r in rows[1:] if any(v is not None for v in r)]
    return out


TOOLBOX_SETTINGS = [
    ["LocationDisplay", "{RACK}-{POSITION}-{HIGH}{LOCATION}", "Toolbox: how a location is written in rep2, e.g. D14-001-11 / D14-001-A1"],
    ["LocationBarcode", "{RACK}{POSITION}{HIGH}{LOCATION}", "Toolbox: what the rep2 barcode holds, e.g. D1400111 / D14001A1"],
    ["WarnRowsPerSheet", "50000", "Toolbox: the data panel warns when a sheet passes this many rows"],
    ["LaptopAddress", None, "Toolbox: laptop at home, e.g. http://192.168.1.50:8080 (laptop phase)"],
    ["TrainingTarget", 125, "Training (Sector check): target tasks per shift"],
    ["RouteSectionM", 2.7, "Forklift routes: length of one section along the aisle, in metres"],
    ["RouteAislePitchM", 5.4, "Forklift routes: distance between the middles of two neighbouring aisles, in metres"],
    ["RouteCorridorM", 2.0, "Forklift routes: from the last section to the middle of the front / back corridor, in metres"],
    ["TrainingHours", 7, "Training (Sector check): hours of work on these tasks per shift (+ 60 min breaks)"],
    ["TrainingColliTarget", 10, "Training (Sector check): target colli (boxes) per location"],
]


def demo():
    data = wsk_rows()
    data["Settings"] = data["Settings"] + TOOLBOX_SETTINGS
    data.update({
        "Users": [["USR-001", "Demo", "REACH", None, "YES", dt("2026-12-01 08:00")]],
        "LocationFormat": [
            ["RACK", 1, "D99", "D09-D21, D51-D54, D60", "Rack / sector"],
            ["POSITION", 2, "999", "000-056", "Position along the rack"],
            ["HIGH", 3, "9|A", "1-5 | A-D", "Digit = rack level (picking). Letter = floor for the pallet (bulk, reach truck)"],
            ["LOCATION", 4, "9", "1-9", "Place on that level or floor"],
        ],
        "Zones": [
            ["ZON-PICK", "Picking", "HIGH:9", "HIGH is a digit, e.g. D14-001-11"],
            ["ZON-BULK", "Bulk", "HIGH:A", "HIGH is a letter, e.g. D14-001-A1"],
        ],
        "Tasks": [
            dict(TaskID="TSK-001", ShiftDay=d("2026-12-04"), Week="2026-W49", Day="Friday", Origin="SECTOR", RackID="D14", Type="REPL", Source="System", UserID="USR-001", Status="DONE", Start=dt("2026-12-04 16:12"), End=dt("2026-12-04 16:16")),
            dict(TaskID="TSK-002", ShiftDay=d("2026-12-04"), Week="2026-W49", Day="Friday", Origin="SECTOR", RackID="D15", Type="REPL", Source="Picker", UserID="USR-001", Status="PARTIAL", Start=dt("2026-12-04 16:20"), End=dt("2026-12-04 16:25")),
            dict(TaskID="TSK-003", ShiftDay=d("2026-12-04"), Week="2026-W49", Day="Friday", Origin="SECTOR", RackID="D20", Type="REPL", Source="System", UserID="USR-001", Status="NOTDONE", Start=dt("2026-12-04 16:31"), End=dt("2026-12-04 16:32")),
            dict(TaskID="TSK-004", Week="week1", Day="Friday", Origin="LOG", RackID="D14", LocationID="D14-003-11", Type="REPL", Source="Picker", PickerNo="Picker1", Status="FULL", Qty=12),
        ],
    })
    return data


def head(ws, names, notes=None):
    ws.append(names)
    for i, n in enumerate(names, 1):
        c = ws.cell(row=1, column=i)
        c.fill, c.font = HEAD_FILL, HEAD_FONT
        if notes and notes.get(n):
            c.comment = Comment(notes[n], "WSK")
    ws.freeze_panes = "A2"


def widths(ws, ncols, minw=8, maxw=42):
    for i in range(1, ncols + 1):
        w = minw
        for row in ws.iter_rows(min_col=i, max_col=i, max_row=min(ws.max_row, 300)):
            v = row[0].value
            if v is not None:
                w = max(w, len(str(v)) + 2)
        ws.column_dimensions[get_column_letter(i)].width = min(w, maxw)


def main(out=OUT, data=None):
    data = data if data is not None else demo()
    wb = Workbook()
    ws = wb.active
    ws.title = "Instructions"
    for i, line in enumerate(SCHEMA["instructions"]):
        ws.append([line])
        if i == 0:
            ws.cell(row=1, column=1).font = Font(bold=True, size=14)
    ws.append([])
    ws.append(["Sheet", "Content", "Modules"])
    for c in ws[ws.max_row]:
        c.fill, c.font = HEAD_FILL, HEAD_FONT
    for t in SCHEMA["tables"]:
        ws.append([t["name"], t["desc"], ", ".join(t["modules"])])
    ws.column_dimensions["A"].width = 16
    ws.column_dimensions["B"].width = 110
    ws.column_dimensions["C"].width = 20

    sc = wb.create_sheet("_Schema")
    head(sc, ["Table", "Column", "Type", "Required", "References", "Description", "Modules"])
    for t in SCHEMA["tables"]:
        for c in t["cols"]:
            sc.append([t["name"], c[0], c[1], "YES" if c[2] else None, c[3] or None, c[4], ", ".join(t["modules"])])
    sc.auto_filter.ref = sc.dimensions
    widths(sc, 7, maxw=70)

    for t in SCHEMA["tables"]:
        ws = wb.create_sheet(t["name"])
        cols = [c[0] for c in t["cols"]]
        types = [c[1] for c in t["cols"]]
        notes = {c[0]: c[4] + (("  →  " + c[3]) if c[3] else "") for c in t["cols"]}
        head(ws, cols, notes)
        for r in data.get(t["name"], []):
            r = [r.get(c) for c in cols] if isinstance(r, dict) else (list(r) + [None] * len(cols))[:len(cols)]
            ws.append(r)
        for i, ty in enumerate(types, 1):
            if ty in FORMATS:
                for row in ws.iter_rows(min_row=2, min_col=i, max_col=i):
                    v = row[0].value
                    if isinstance(v, datetime) and ty == "datetime" and v.second:
                        row[0].number_format = "yyyy-mm-dd hh:mm:ss"
                    else:
                        row[0].number_format = FORMATS[ty]
        ws.auto_filter.ref = "A1:%s%d" % (get_column_letter(len(cols)), max(ws.max_row, 1))
        widths(ws, len(cols))

    out.parent.mkdir(parents=True, exist_ok=True)
    wb.save(out)
    print("saved", out, "sheets:", len(wb.sheetnames))


if __name__ == "__main__":
    sys.exit(main())
