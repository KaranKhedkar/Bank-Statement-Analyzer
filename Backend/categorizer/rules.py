import re

# --- Indian Merchant & Category Rules ---
CATEGORY_RULES = {
    "Food & Dining": [
        "swiggy", "zomato", "dominos", "domino", "mcdonalds", "mcdonald",
        "kfc", "pizza hut", "pizzahut", "subway", "burger king", "burgerking",
        "dunkin", "starbucks", "cafe coffee day", "ccd", "barbeque nation",
        "behrouz", "faasos", "box8", "freshmenu", "eatsure", "eatclub",
        "restaurant", "dhaba", "food", "dining", "bakery",
        "cafe", "canteen", "mess", "tiffin", "biryani", "pizza", "burger",
        "chai", "tea stall", "eatery", "sweets", "mithai",
    ],
    "Shopping": [
        "amazon", "flipkart", "myntra", "ajio", "nykaa", "meesho",
        "snapdeal", "shopclues", "tatacliq", "reliance digital", "croma",
        "vijay sales", "decathlon", "ikea", "h&m", "zara", "westside",
        "shoppers stop", "lifestyle", "pantaloons", "max fashion",
        "firstcry", "lenskart", "pepperfry", "urban ladder",
        "retail", "shopping", "store", "mart", "bazaar", "mall",
        "cloth", "garment", "footwear", "blue dar",
    ],
    "Transport": [
        "uber", "ola", "rapido", "meru", "fasttag", "fastag",
        "irctc", "indian railway", "railway", "indigo", "spicejet",
        "air india", "vistara", "goair", "akasa", "makemytrip",
        "goibibo", "cleartrip", "yatra", "redbus", "abhibus",
        "metro", "dmrc", "bmtc", "best bus", "ksrtc", "msrtc", "pune met", "fuel",
        "petrol", "diesel", "hp petrol", "iocl", "bpcl", "indian oil",
        "shell", "nayara", "parking", "toll", "highway",
    ],
    "Health & Medical": [
        "apollo", "fortis", "max hospital", "medanta", "aiims",
        "pharmacy", "medical", "hospital", "clinic", "doctor",
        "diagnostic", "pathology lab", "diagnostic lab", "pathology", "practo", "1mg", "netmeds",
        "pharmeasy", "medlife", "healthkart", "thyrocare", "dr lal",
        "medibuddy", "aster hospital", "aster dm", "manipal", "narayana", "care hospital",
        "medicine", "health", "wellness", "chemist", "drugstore",
    ],
    "Utilities": [
        "electricity", "electric", "power", "bescom", "msedcl", "tata power",
        "adani electricity", "bses", "tneb", "water", "bwssb", "municipal",
        "gas", "mahanagar gas", "indraprastha gas", "gujarat gas",
        "broadband", "internet", "act fibernet",
        "hathway", "you broadband", "wifi", "connection",
    ],
    "Telecom": [
        "jio rech", "bsnl rec", "airtel recharge", "jio recharge", "vodafone", "vi recharge",
        "bsnl recharge", "mobile recharge", "prepaid", "postpaid",
        "recharge", "topup", "data pack", "talktime",
    ],
    "Entertainment": [
        "netflix", "amazon prime", "hotstar", "disney", "zee5",
        "sonyliv", "voot", "jiocinema", "mxplayer", "altbalaji",
        "spotify", "gaana", "wynk", "jiosaavn", "apple music",
        "youtube premium", "bookmyshow", "pvr", "inox", "carnival",
        "cinepolis", "gaming", "steam", "playstation", "xbox",
        "dream11", "story tv", "valve co", "mpl", "fantasy", "ludo", "game",
    ],
    "Finance & Investment": [
        "neft*citi", "fastspring", "mutual fund", "sip", "zerodha", "groww", "upstox", "kuvera",
        "paytm money", "icicidirect", "hdfc securities", "kotak securities",
        "angel broking", "motilal", "edelweiss", "nippon", "sbi mutual",
        "lic", "life insurance", "term insurance", "health insurance",
        "premium", "policy", "insurance", "pmsby", "pmjjby", "nps", "ppf", 
        "fd", "fixed deposit", "rd", "recurring", "emi", "loan", "mortgage", 
        "bajaj finance", "hdfc credila", "creditbee", "money tap", "navi",
        "interest credit", "interest pd", "int.pd", "int pd",
    ],
    "Education": [
        "vjti", "school", "college", "university", "institute", "fees",
        "tuition", "coaching", "byju", "unacademy", "vedantu",
        "coursera", "udemy", "skillshare", "simplilearn", "upgrad",
        "edureka", "whitehat", "toppr", "doubtnut", "meritnation",
        "exam", "admission", "scholarship", "sb collect", "state bank collect",
    ],
    "Rent & Housing": [
        "rent", "rental", "lease", "nobroker", "magicbricks",
        "99acres", "housing.com", "nestaway", "stanza living",
        "oyo rooms", "maintenance", "society", "apartment",
        "housing", "property", "pg ", "paying guest",
    ],
    "Groceries": [
        "bigbasket", "grofers", "blinkit", "zepto", "swiggy instamart",
        "dunzo", "jiomart", "dmart", "reliance fresh", "reliance smart",
        "more supermarket", "spencer", "nature basket", "lulu",
        "supermarket", "grocery", "vegetables", "fruits", "kirana",
        "provisions", "ration", "milk", "dairy", "amul",
    ],
    "Travel & Hotel": [
        "oyo", "fabhotels", "treebo", "zostel", "airbnb",
        "taj hotel", "marriott", "hyatt", "hilton", "oberoi",
        "itc hotel", "leela", "radisson", "holiday inn",
        "hotel", "makemytrip hotel", "goibibo hotel", "hotel booking",
        "resort", "homestay", "lodging", "accommodation",
    ],
    "Transfers": [
        "neft", "rtgs", "imps",
        "transfer to", "transfer from",
        "self transfer", "own account",
        "trf to", "trf from", "fund transfer",
    ],
    "Government & Taxes": [
        "income tax", "gst", "tds", "challan", "nsdl", "tin-nsdl",
        "government", "govt", "municipal tax", "property tax",
        "passport", "rto", "driving license", "aadhaar", "pan card",
        "post office", "india post",
    ],
    "P2P Transfers": [
        "p2p", "peer to peer", "person to person", "sent to contact", "received from contact",
    ],
    "Others": [
        "bharatpe", "vyapar", "paytmqr", "phonepemer", "getepay",
        "playstore", "googlepay@", "interest credit", "int.pd", "int pd",
        "sbisb", "pfms", "annual maintenance", "sms charges", "paytm.s1se",
    ],
}

def extract_upi_merchant(description: str) -> str:
    """
    Extracts the counterparty merchant or person entity from an Indian bank UPI narration.
    Handles SBI, HDFC, ICICI formats:
      - WDL TFR UPI/DR/<ref>/<MerchantOrPerson>/<Bank>/<VPA>/<Remarks>
      - DEP TFR UPI/CR/<ref>/<MerchantOrPerson>/<Bank>/<VPA>/<Remarks>
      - UPI/<ref>/<Entity>/...
    """
    if not description:
        return ""
    desc_lower = description.lower().replace("\n", " ")

    # Pattern 1: Explicit UPI/DR or UPI/CR followed by ref number and entity
    m = re.search(r'upi[/-](?:dr|cr)[/-]\d*[/-]?([^/\-]+)', desc_lower)
    if m:
        entity = m.group(1).strip()
        # Clean common garbage bank codes/words
        skip = {'upi', 'dr', 'cr', 'wdl', 'dep', 'tfr', 'neft', 'imps', 'rtgs',
                'sbi', 'hdfc', 'icici', 'axis', 'kotak', 'yesb', 'mahb', 'bkid'}
        if entity and entity not in skip and len(entity) > 1:
            return entity

    # Pattern 2: Apps like PhonePe, GPay, Paytm
    m2 = re.search(r'(?:phonepe|gpay|paytm|bhim)[/-]([^/\-]+)', desc_lower)
    if m2:
        entity = m2.group(1).strip()
        if entity and len(entity) > 1:
            return entity

    # Pattern 3: Fallback split
    if 'upi/' in desc_lower or 'upi-' in desc_lower:
        parts = re.split(r'[/\-]', desc_lower)
        skip = {'upi', 'dr', 'cr', 'neft', 'imps', 'rtgs', 'sbi', 'hdfc', 
                'icici', 'axis', 'kotak', 'ybl', 'oksbi', 'okaxis', 'okicici',
                'okhdfcbank', 'paytm', 'ibl', 'gpay', 'phonepe', 'wdl', 'dep', 'tfr', 'inb'}
        for part in parts:
            part = part.strip()
            if part and not part.isdigit() and part not in skip and len(part) > 2:
                return part

    return desc_lower

def rule_based_categorize(txn) -> str:
    """
    Deterministic rule-based categorization for a transaction.
    Accepts either a transaction dict or a description string.
    Supports the 17-category taxonomy with strict precision.
    """
    if isinstance(txn, dict):
        desc = txn.get('description', '') or ''
        raw = txn.get('raw_description', '') or desc
        ttype = txn.get('type', 'debit')
    else:
        desc = str(txn)
        raw = desc
        ttype = 'debit'

    desc_lower = (desc + " " + raw).lower()
    raw_lower = raw.lower()
    merchant = extract_upi_merchant(raw if raw else desc)

    # 1. Check specific merchant categories FIRST (skip generic transfers/others/local merchants)
    skip_cats = {"Transfers", "P2P Transfers", "Others", "Local Merchants", "Uncategorized"}
    for category, keywords in CATEGORY_RULES.items():
        if category in skip_cats:
            continue
        for keyword in keywords:
            if keyword in desc_lower or (merchant and keyword in merchant):
                return category

    # 2. Check Others (Aggregators & Administrative bank charges)
    for keyword in CATEGORY_RULES.get("Others", []):
        if keyword in raw_lower or keyword in desc_lower:
            return "Others"

    # 3. Check Local Merchants (Opaque merchant QR terminals: YESB/BKID Q-codes, Paytm/GPay numeric terminals)
    if re.search(r'/[Qq]\d{8,}[/@]', raw) or re.search(r'/paytm-\d+/', raw) or re.search(r'/gpay-\d+/', raw):
        return "Local Merchants"

    # 4. Check P2P Transfers (10-digit phone number VPAs or explicit P2P keywords)
    if re.search(r'/[6-9]\d{9}[/@]', raw):
        return "P2P Transfers"
    for keyword in CATEGORY_RULES.get("P2P Transfers", []):
        if keyword in desc_lower:
            return "P2P Transfers"

    # 5. Check Institutional Transfers (NEFT, RTGS, IMPS, self transfer)
    for keyword in CATEGORY_RULES.get("Transfers", []):
        if keyword in desc_lower:
            return "Transfers"

    return None

def categorize_transactions(transactions: list) -> list:
    """
    Layer 1: Deterministic Rule-Based Categorization.
    Marks matched transactions with source='rule' and confidence=1.0.
    Unmatched transactions are flagged with needs_ai=True for subsequent layers.
    """
    matched = 0
    unmatched = 0

    for txn in transactions:
        category = rule_based_categorize(txn)
        if category:
            txn['category'] = category
            txn['categorization_source'] = 'rule'
            txn['confidence'] = 1.0
            txn.pop('needs_ai', None)
            matched += 1
        else:
            txn['category'] = 'Uncategorized'
            txn['categorization_source'] = None
            txn['confidence'] = None
            txn['needs_ai'] = True
            unmatched += 1

    print(f"[RULES] Layer 1 Matched: {matched} | Unmatched: {unmatched}")
    return transactions
