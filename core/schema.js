/* WSK Toolbox — data schema (single source of truth).
   Used by the app (core/store.js, core/apps.js) and by tools/build_template.py.
   Everything after "window.WSK_SCHEMA = " must stay valid JSON.

   Column = [name, type, required (0/1), references "Table.Column", description, [aliases]]
   Types: text, int, number, date (YYYY-MM-DD), time (HH:MM), datetime (YYYY-MM-DD HH:MM[:SS]), yesno
   The WAREHOUSE sheets keep exactly the names and column order of the WSK master workbook,
   because WSK reads them by column order. */
window.WSK_SCHEMA = {
  "version": 2,
  "instructions": [
    "WSK Toolbox - master workbook",
    "Loaded once at sign-in. Every module (WSK, Sector check, rep2, Warehouse finder, Budget) gets its data from here, and what you do in a module is saved back here.",
    "One sheet = one table. Sheets link to each other through ID columns (see _Schema, column References).",
    "Sheets are recognised by NAME. Unknown sheets and unknown columns are kept and saved back unchanged.",
    "WSK sheets (Settings, Clients, Racks, MasterData, Stock, Inbound, Orders, Outbound) are read by WSK by column order: keep the order.",
    "Tasks: Sector check (Origin SECTOR), rep2 (COMMS) and imported weekly logs (LOG) in one table.",
    "AppData: module data without its own sheet (Budget, rep2 settings, votes), stored as text. Do not edit it by hand.",
    "Data stays on the device. Save the Excel regularly: it is the backup."
  ],
  "tables": [
    { "name": "Settings", "modules": ["core", "warehouse"], "key": "Setting",
      "desc": "Settings for WSK and the toolbox: one row per setting.",
      "aliases": ["Postavke"],
      "cols": [
        ["Setting", "text", 1, "", "Setting name", ["Key"]],
        ["Value", "text", 0, "", "Setting value"],
        ["Description", "text", 0, "", "What the setting does"]
      ] },
    { "name": "Users", "modules": ["core"], "key": "UserID", "prefix": "USR",
      "desc": "Everyone who signs in or appears in the data. A new name at sign-in is added here.",
      "aliases": ["Korisnici"],
      "cols": [
        ["UserID", "text", 1, "", "Unique user ID"],
        ["Name", "text", 1, "", "Name used at sign-in or in a module"],
        ["Role", "text", 0, "", "REACH / PICKER / ANALYST / ADMIN"],
        ["PickerNo", "text", 0, "", "Picker or employee number, if any"],
        ["Active", "yesno", 0, "", "YES / NO"],
        ["CreatedAt", "datetime", 0, "", "When the user was added"]
      ] },
    { "name": "AppData", "modules": ["core"],
      "desc": "Module data without its own sheet (stored as text, in parts). Do not edit by hand.",
      "cols": [
        ["App", "text", 1, "", "budget / rep2 / g4 / route / heat"],
        ["Key", "text", 1, "", "What is stored"],
        ["Part", "int", 1, "", "Part number (long values are split)"],
        ["Value", "text", 0, "", "Stored value"]
      ] },

    { "name": "Clients", "modules": ["warehouse"], "key": "Client ID",
      "desc": "WSK: clients and the racks they use.", "aliases": ["Klijenti"],
      "cols": [
        ["Client ID", "text", 1, "", "Client ID (C01…)"], ["Name", "text", 1, "", "Client name"], ["Sales share", "number", 0, "", "Share of sales (0–1)"],
        ["Racks", "text", 0, "", "Racks used by the client, e.g. ABCDEF"], ["Number of racks", "int", 0, "", "Number of racks"], ["Default carrier", "text", 0, "", "Default carrier"]
      ] },
    { "name": "Racks", "modules": ["warehouse"], "key": "Rack",
      "desc": "WSK: per rack the client and the physical height.", "aliases": ["Rackovi"],
      "cols": [
        ["Rack", "text", 1, "", "Rack letter"], ["Client ID", "text", 0, "Clients.Client ID", "Client"], ["Client", "text", 0, "", "Client name"],
        ["Height (levels)", "int", 0, "", "Levels above the floor"], ["Locations", "int", 0, "", "Number of locations"]
      ] },
    { "name": "MasterData", "modules": ["warehouse"], "key": "Product code",
      "desc": "WSK: products.", "aliases": ["Master data", "Products", "Proizvodi"],
      "cols": [
        ["Product code", "text", 1, "", "Product code"], ["Description", "text", 1, "", "Product name"], ["Client ID", "text", 0, "Clients.Client ID", "Owner"],
        ["Pcs/box", "int", 0, "", "Pieces per box"], ["Boxes/pallet", "int", 0, "", "Boxes per pallet"], ["Pcs/pallet", "int", 0, "", "Pieces per pallet"],
        ["Weight kg/pc", "number", 0, "", "Weight per piece"], ["Sales (pcs/90 days)", "int", 0, "", "Sales in 90 days"], ["Price €/pc", "number", 0, "", "Price per piece"],
        ["Pallet type", "text", 0, "", "EU / BLOCK"]
      ] },
    { "name": "Stock", "modules": ["warehouse"], "key": "Pallet ID",
      "desc": "WSK: what is on each location.", "aliases": ["Zalihe", "Inventory", "Inventar"],
      "cols": [
        ["Location", "text", 1, "", "Location, e.g. A013D"], ["Product code", "text", 1, "MasterData.Product code", "Product"], ["Pallet ID", "text", 0, "", "Pallet"],
        ["Quantity", "int", 0, "", "Pieces"], ["Status", "text", 0, "", "empty / reserved / blocked"], ["Pallet type", "text", 0, "", "EU / BLOCK"],
        ["Reserved for", "text", 0, "", "Order"], ["Received", "date", 0, "", "Received date (FIFO)"]
      ] },
    { "name": "Inbound", "modules": ["warehouse"],
      "desc": "WSK: announced deliveries.", "aliases": ["Ulaz"],
      "cols": [
        ["Purchase order", "text", 1, "", "Purchase order"], ["Client ID", "text", 0, "Clients.Client ID", "Client"], ["Date", "date", 0, "", "Date"],
        ["ETA", "time", 0, "", "Expected arrival"], ["Dock", "text", 0, "", "Dock"], ["Product code", "text", 0, "MasterData.Product code", "Product"],
        ["Quantity (pcs)", "int", 0, "", "Pieces"], ["Note", "text", 0, "", "Free text"]
      ] },
    { "name": "Orders", "modules": ["warehouse"],
      "desc": "WSK: order lines to pick.", "aliases": ["Narudzbe", "Narudžbe"],
      "cols": [
        ["Order", "text", 1, "", "Order number"], ["Line", "int", 0, "", "Line"], ["Client ID", "text", 0, "Clients.Client ID", "Client"],
        ["Date", "date", 0, "", "Date"], ["Priority", "text", 0, "", "Normal / Urgent"], ["Product code", "text", 1, "MasterData.Product code", "Product"],
        ["Quantity (pcs)", "int", 0, "", "Pieces"], ["Carrier", "text", 0, "", "Carrier"]
      ] },
    { "name": "Outbound", "modules": ["warehouse"],
      "desc": "WSK: loading — carrier, truck, dock, orders, pallets.", "aliases": ["Izlaz"],
      "cols": [
        ["Carrier", "text", 1, "", "Carrier"], ["Truck", "text", 0, "", "Truck"], ["Date", "date", 0, "", "Date"], ["Loading", "time", 0, "", "Loading time"],
        ["Dock", "text", 0, "", "Dock"], ["Order", "text", 0, "", "Order"], ["Client ID", "text", 0, "Clients.Client ID", "Client"], ["Pallets", "int", 0, "", "Pallets"]
      ] },
    { "name": "LocationFormat", "modules": ["warehouse"], "key": "Segment",
      "desc": "How a location code is built (rep2 barcode: D14-001-11 → D1400111, D14-001-A1 → D14001A1).",
      "cols": [
        ["Segment", "text", 1, "", "RACK / POSITION / HIGH / LOCATION"], ["Order", "int", 1, "", "Order in the code"],
        ["Mask", "text", 1, "", "9 = digit, A = letter, | = or"], ["Values", "text", 0, "", "Allowed values"], ["Description", "text", 0, "", "Meaning"]
      ] },
    { "name": "Zones", "modules": ["warehouse"], "key": "ZoneID",
      "desc": "Picking / bulk, recognised from the location code.",
      "cols": [
        ["ZoneID", "text", 1, "", "Zone ID"], ["Name", "text", 1, "", "Zone name"], ["Rule", "text", 1, "", "SEGMENT:MASK, e.g. HIGH:9"], ["Description", "text", 0, "", "Description"]
      ] },

    { "name": "Tasks", "modules": ["training", "comms"], "key": "TaskID", "prefix": "TSK",
      "desc": "Every task: Sector check (SECTOR), rep2 (COMMS) and imported weekly logs (LOG).",
      "aliases": ["Zadaci"],
      "cols": [
        ["TaskID", "text", 1, "", "Unique task ID"],
        ["ShiftDay", "date", 0, "", "Shift day (a shift that starts at 16:00 keeps its date after midnight)"],
        ["Week", "text", 0, "", "Week, e.g. 2026-W49 (or the sheet name of an old weekly log)"],
        ["Day", "text", 0, "", "Weekday, e.g. Friday"],
        ["Origin", "text", 0, "", "SECTOR / COMMS / LOG"],
        ["RackID", "text", 0, "", "Sector, e.g. D14"],
        ["LocationID", "text", 0, "", "Location (empty when only the sector is known)"],
        ["Type", "text", 0, "", "REPL"],
        ["Source", "text", 0, "", "System / Picker (who asked for it)"],
        ["PickerNo", "text", 0, "", "Picker name or number"],
        ["RequestedBy", "text", 0, "Users.UserID", "User who posted the task (rep2)"],
        ["UserID", "text", 0, "Users.UserID", "Who did the task"],
        ["Status", "text", 0, "", "WAITING / PROGRESS / DONE / PARTIAL / NOTDONE / FULL (FULL = location was already full)"],
        ["Bulk", "text", 0, "", "Training: bulk sector and block, e.g. D14-2 (optional)"],
        ["Picking", "text", 0, "", "Training: picking sector and block, e.g. D09-0 (optional)"],
        ["Colli", "int", 0, "", "Training: boxes put on the location (optional)"],
        ["SysFit", "text", 0, "", "Training: yes / no / empty — does the number in the system fit what really fits on the location"],
        ["Safety", "text", 0, "", "Training: yes / no / empty — safety done"],
        ["Full", "text", 0, "", "Training: yes / empty — the whole pallet went to the picking location, so the task ended at picking (not back at bulk). Not the same as Status FULL"],
        ["Qty", "int", 0, "", "Pieces the picker needs"],
        ["Posted", "datetime", 0, "", "When the task was posted"],
        ["Start", "datetime", 0, "", "Work started"],
        ["End", "datetime", 0, "", "Work finished"],
        ["Resets", "int", 0, "", "How often the task went back to waiting"],
        ["Note", "text", 0, "", "Free text"]
      ] },
    { "name": "TaskLog", "modules": ["comms"], "key": "LogID", "prefix": "LOG",
      "desc": "Steps of tasks: posted, accepted, reset, finished.",
      "cols": [
        ["LogID", "text", 1, "", "Unique log ID"], ["TaskID", "text", 1, "Tasks.TaskID", "Task"], ["Event", "text", 1, "", "POST / ACCEPT / RESET / DONE"],
        ["UserID", "text", 0, "Users.UserID", "Who did it"], ["At", "datetime", 1, "", "When"], ["Note", "text", 0, "", "Free text"]
      ] },
    { "name": "Notes", "modules": ["comms"], "key": "NoteID", "prefix": "NOT",
      "desc": "rep2 notes about a location.", "aliases": ["Biljeske", "Bilješke", "Poruke"],
      "cols": [
        ["NoteID", "text", 1, "", "Unique note ID"], ["LocationID", "text", 0, "", "Location"], ["UserID", "text", 0, "Users.UserID", "Author"],
        ["Text", "text", 1, "", "Message"], ["CreatedAt", "datetime", 0, "", "When"]
      ] },

    { "name": "Warehouses", "modules": ["whf"], "key": "WarehouseID",
      "desc": "Warehouse finder: warehouses and companies added by users (the starting list is in the app).", "aliases": ["Skladista", "Skladišta", "Magazijnen"],
      "cols": [
        ["WarehouseID", "text", 1, "", "ID (u… = added in the app)"], ["Name", "text", 1, "", "Name"], ["Company", "text", 0, "", "Company"],
        ["Place", "text", 1, "", "Place / city"], ["Address", "text", 0, "", "Address"], ["Category", "text", 0, "", "food / retail / ecom / 3pl / tech"],
        ["Lat", "number", 0, "", "Latitude"], ["Lng", "number", 0, "", "Longitude"], ["GooglePlaceID", "text", 0, "", "Google place ID"],
        ["AddedBy", "text", 0, "", "User name"], ["CreatedAt", "datetime", 0, "", "When"]
      ] },
    { "name": "WhTracker", "modules": ["whf"], "key": "TrackID",
      "desc": "Warehouse finder: job applications per user (status, favourite, own rating, note).", "aliases": ["Prijave", "Sollicitaties", "Applications"],
      "cols": [
        ["TrackID", "text", 1, "", "UserID:WarehouseID"], ["WarehouseID", "text", 1, "", "w01… from the list or u… (Warehouses)"], ["Name", "text", 0, "", "Warehouse"],
        ["Place", "text", 0, "", "Place"], ["UserID", "text", 0, "Users.UserID", "User"],
        ["Status", "text", 0, "", "want / applied / interview / offer / rejected"], ["Favorite", "text", 0, "", "yes / empty"],
        ["Rating", "int", 0, "", "1–5"], ["Note", "text", 0, "", "Pay, shifts, agency, contact"], ["AppliedAt", "date", 0, "", "Application sent"],
        ["UpdatedAt", "datetime", 0, "", "Last change"]
      ] }
  ]
};
