// Rule-based FAQ chatbot — no backend, no API key, no external requests.
// Answers are matched by keyword against a fixed knowledge base built only
// from facts already published elsewhere on this site (see the FAQ section
// and footer) or supplied by the bank. It never claims to be a human agent
// and never asks for or stores account numbers, passwords, or other
// sensitive info.
//
// ORDERING MATTERS. rbtChatbotFindAnswer keeps the FIRST entry that reaches
// the top score, so specific entries must come before general ones — the
// Pensioner's Loan entry has to be seen before the catch-all "loan" entry, or
// "pensioners loan requirements" would get the generic loan answer.

const RBT_CHATBOT_KB = [
  {
    keywords: ["introduction", "intro", "welcome video", "bank video"],
    answer: "We have a separate introduction page with highlights of our savings, loans, everyday services, and branch network. Use Skip intro there to go straight to the homepage.",
    link: { href: "landing.html", label: "See the introduction" },
  },
  /* ── Deposit products ─────────────────────────────────────────────────── */
  {
    keywords: [
      "deposit requirement",
      "savings requirement",
      "open an account",
      "open account",
      "requirements for savings",
      "requirements to open",
      "initial deposit",
      "minimum deposit",
      "bda",
      "basic deposit account",
    ],
    answer:
      "To open a Regular Savings or Basic Deposit Account (BDA), bring:\n" +
      "• Two (2) 1×1 ID pictures\n" +
      "• Two (2) valid IDs (photocopy) with specimen signature\n" +
      "• TIN / GSIS / SSS No.\n\n" +
      "Initial deposit: ₱500 for Regular Savings, ₱100 for the Basic Deposit Account (BDA). Deposits are insured by the PDIC up to ₱1 Million per depositor.",
    link: { href: "products-services.html#deposit-products", label: "See Deposit Products" },
  },
  {
    keywords: ["time deposit", "regular savings", "saving", "deposit"],
    answer:
      "We offer these deposit products:\n" +
      "• Regular Savings — safe, convenient savings for everyday needs (₱500 initial deposit)\n" +
      "• Basic Deposit Account (BDA) — a low-minimum starter account (₱100 initial deposit)\n" +
      "• Time Deposit — higher returns for longer-term savings\n\n" +
      "All are insured by the PDIC up to ₱1 Million per depositor. To open one, bring two 1×1 ID pictures, two valid IDs (photocopy) with specimen signature, and your TIN/GSIS/SSS No. to a branch.",
    link: { href: "products-services.html#deposit-products", label: "See Deposit Products" },
  },

  /* ── Individual loan products (before the catch-all "loan" entry) ─────── */
  {
    keywords: ["sblaf", "standard business loan", "business loan application form", "business loan form", "circular 1156"],
    answer:
      "The SBLAF (Standard Business Loan Application Form) is the Bangko Sentral ng Pilipinas' standard form for business loans of MSMEs and start-ups, under BSP Circular No. 1156. We use it for new, additional, renewal and restructured business loans.\n\n" +
      "There are two versions:\n" +
      "• Annex A-1 — individuals and sole proprietorships\n" +
      "• Annex A-2 — cooperatives, partnerships and corporations (including one-person corporations)\n\n" +
      "It comes with a checklist of supporting documents. Bring only the ones that apply to you: a valid ID, proof of business registration (DTI/SEC/CDA/BIR, Barangay and Mayor's Permit), income and business documents, and collateral documents if the loan is secured. Download the form from our Loan Products page, or get a printed copy at any branch.",
    link: { href: "loan-products.html#sblaf", label: "See the SBLAF" },
  },
  {
    keywords: ["smile", "entrepreneur loan", "medium industry", "sme commercial", "sme loan requirement"],
    answer:
      "SMILE (Small and Medium Industry Loans to Entrepreneur) is our SME/Commercial Loan — for businesses with capital up to ₱15 million, as a Regular Loan or a revolving Credit Line, sized to your capacity to pay and your collateral's appraised value.\n\n" +
      "Loan terms & rates:\n" +
      "• Loan term — up to 1 year (Credit Line) or up to 3 years (Regular Loan)\n" +
      "• Interest — 12%–24% diminishing per annum\n" +
      "• Collateral — land titles, a vehicle/equipment 5 years old or newer, or an assignment of deposits\n\n" +
      "Eligibility: Filipino citizen and resident of the community for at least 1 year, 23–65 years old, in business for at least 2 years, good moral character and health, no pending court cases.\n\n" +
      "Requirements: Pre-Application Form with 1×1 ID picture, 2 valid IDs (borrower), 1 valid ID (co-maker), Business/Mayor's Permit, DTI Permit, Cedula, 3-year audited financial statements, ITR, 6 months of bank statements, passbook or Time Deposit Certificate, and birth certificate (new clients).",
    link: { href: "loan-products.html#sme-commercial-loan", label: "See SME / Commercial Loan" },
  },
  {
    keywords: ["pensioner", "pension loan", "senior citizen loan", "retiree loan", "gsis", "pvao"],
    answer:
      "The Pensioners' Loan is for pensioners of GSIS, SSS, PVAO and others who regularly receive a pension.\n\n" +
      "Requirements:\n" +
      "• Pre-Application Form with attached ID picture\n" +
      "• Proof of Pension (SSS Voucher/Bank Statement/Passbook)\n" +
      "• 1 valid ID — Borrower\n" +
      "• Cedula (CTC)\n" +
      "• Medical Certificate — for clients above 60 years old\n" +
      "• Barangay Clearance\n" +
      "• ATM Card (photocopy, with Cashier's acknowledgement)",
    link: { href: "loan-products.html#pensioners-loan", label: "See Pensioner's Loan" },
  },
  {
    keywords: ["salary loan", "payroll loan", "employee loan"],
    answer:
      "The Salary Loan is fast, convenient financing for regular employees, processed with minimal hassle.\n\n" +
      "Requirements:\n" +
      "• Pre-Application Form with attached ID picture\n" +
      "• Borrower's latest payroll\n" +
      "• 2 valid government IDs — Borrower(s)\n" +
      "• 1 valid government ID — per Co-maker\n" +
      "• Service Record\n" +
      "• Income Tax Return or W2\n" +
      "• Cedula (CTC)\n" +
      "• Appointment/Oath of Office\n" +
      "• MOA (separate file)",
    link: { href: "loan-products.html#salary-loan", label: "See Salary Loan" },
  },
  {
    keywords: ["agricultural loan", "agri loan", "farmer loan", "farming loan", "livestock", "poultry", "aquaculture", "agfp"],
    answer:
      "The Agricultural Loan finances farming, aquaculture, animal raising, and agribusiness, to help improve production and generate income. It comes in two forms:\n\n" +
      "• Regular Agricultural Loan — for farming activities needing considerable financing, with flexible terms; requires acceptable collateral (real estate or chattel)\n" +
      "• Agricultural Loan Covered by AGFP — for small farmers with a farmed area of not more than 5 hectares, covered under the Agricultural Guarantee Fund Pool; loan amount up to ₱300,000",
    link: { href: "loan-products.html#agricultural-loan", label: "See Agricultural Loan" },
  },
  {
    keywords: ["microfinance", "micro finance", "micro loan", "ksk"],
    answer:
      "Our Microfinance Loan (KSK) offers small loans for micro-entrepreneurs, payable in weekly, semi-monthly or monthly instalments.\n\n" +
      "Requirements:\n" +
      "• Client Profile Index with picture\n" +
      "• Loan Utilization Check Report (for ₱20,000 & above loans)\n" +
      "• Background Investigation (BI) Form\n" +
      "• Poverty Scorecard\n" +
      "• Barangay Clearance (latest & original)\n" +
      "• Cedula (CTC), latest\n" +
      "• Separate Passbook (20% hold-out for ₱20,000 loans)\n" +
      "• REM/Chattel fully registered\n" +
      "• PDC (if required)\n" +
      "• KSK Loan Proposal/Project Proposal",
    link: { href: "loan-products.html#microfinance-loan", label: "See Microfinance Loan" },
  },
  {
    keywords: ["sme loan", "commercial loan", "business loan", "small business", "working capital"],
    answer:
      "For business financing we offer SMILE (Small and Medium Industry Loans to Entrepreneur), our SME/Commercial Loan for businesses with capital up to ₱15 million, and our Microfinance Loan for smaller, micro-entrepreneur needs. Ask me about either one for its requirements.",
    link: { href: "loan-products.html", label: "See Loan Products" },
  },
  {
    keywords: ["mri", "loan insurance", "fees and charges", "truth in lending", "disclosure statement", "interest rate"],
    answer:
      "All loans are subject to other fees and charges as provided by the Truth in Lending Act, and these are set out in the disclosure statement you receive. All loans are also insured under MRI (Mortgage Redemption Insurance).",
    link: { href: "loan-products.html", label: "See Loan Products" },
  },
  {
    keywords: ["common requirement", "other common requirements"],
    answer:
      "Most of our loans list \"other common requirements\" on top of the documents specific to that product. The exact checklist depends on the loan and your circumstances, so the branch handling your application will give it to you in full. Please contact or visit a branch and our staff will walk you through it.",
    link: { href: "contact.html", label: "Contact a Branch" },
  },

  {
    // Before the catch-all "loan" entry, or "apply for a loan online" gets the
    // general loan list. "qr" alone, not "qr code": half of a two-word keyword
    // is enough to match, so "swift code" and "zip code" used to land here.
    keywords: ["apply online", "loan online", "qr", "goodloan", "loan origination", "online application"],
    answer:
      "You can start a loan application anytime online through our digital loan origination partner (goodloan.com.ph) — you'll still need to visit a branch afterward to complete the requirements and release the loan.",
    link: { href: "index.html#apply-online", label: "Apply for a Loan Online" },
  },

  /* ── General loan / requirements catch-alls ───────────────────────────── */
  {
    keywords: [
      "loan requirement",
      "requirements for loan",
      "requirements for applying",
      "requirements to apply",
      "what are the requirements",
      "requirement",
      "requirements",
      "documents needed",
      "what do i need",
    ],
    answer:
      "Requirements depend on which product you want.\n\n" +
      "• Deposit accounts — two 1×1 ID pictures, two valid IDs with specimen signature, TIN/GSIS/SSS No.\n" +
      "• Special services (remittance, e-wallet, POS) — 2 valid IDs and a transaction form from the office\n" +
      "• Loans — each product has its own list\n\n" +
      "Tell me which one you're interested in and I'll give you the full list: SME/Commercial (SMILE), Agricultural, Microfinance, Pensioner's, or Salary loan.",
    link: { href: "loan-products.html", label: "Loan Products" },
  },
  {
    keywords: ["loan", "borrow", "utang", "hulam"],
    answer:
      "We offer flexible terms and rates, fast processing and approval, and personalised service. Our loan products are:\n" +
      "• SME / Commercial Loan (SMILE) — businesses with capital up to ₱15 million\n" +
      "• Agricultural Loan — farming, aquaculture, animal raising, agribusiness (Regular or AGFP-covered)\n" +
      "• Microfinance Loan (KSK) — weekly/semi-monthly/monthly instalments for micro-entrepreneurs\n" +
      "• Pensioner's Loan — for GSIS, SSS, PVAO and other pensioners\n" +
      "• Salary Loan — for regular employees\n\n" +
      "Ask me about any one of these for its requirements.",
    link: { href: "loan-products.html", label: "See Loan Products" },
  },

  /* ── Special services ─────────────────────────────────────────────────── */
  {
    keywords: ["petnet", "western union", "cebuana", "lhuillier", "dragon pay", "dragonpay", "coins.ph"],
    answer:
      "We're an outlet for PETNET/Western Union, Cebuana Lhuillier remittances and other services, Dragon Pay (cash out), and Coins (cash in).\n\n" +
      "Requirements:\n" +
      "• 2 valid ID cards\n" +
      "• Transaction form, available at the office",
    link: { href: "products-services.html#remittance", label: "See Remittance" },
  },
  {
    keywords: ["gcash", "g-cash", "maya", "paymaya", "e-wallet", "ewallet", "cash in", "cash out"],
    answer:
      "You can cash in and cash out for G-Cash and PayMaya at our branches. We also handle Dragon Pay (cash out) and Coins (cash in).\n\n" +
      "Requirements:\n" +
      "• 2 valid ID cards\n" +
      "• Transaction form, available at the office",
    link: { href: "products-services.html#digital-services", label: "See Digital Services" },
  },
  {
    // "special" on its own, because the two-word "special service" scores
    // only 0.5 against the plural "special services" — \bservice\b won't
    // match inside "services" — and the general products entry then wins.
    keywords: ["special", "special service", "money transfer", "remit", "send money", "receive money", "transfer", "padala"],
    answer:
      "Our special services cover money transfer, e-wallet cash in/cash out, and remittances:\n" +
      "• PETNET/Western Union\n" +
      "• Point of Sale (POS)\n" +
      "• G-Cash — cash in and cash out\n" +
      "• Cebuana Lhuillier remittances and other services\n" +
      "• PayMaya — cash in and cash out\n" +
      "• Dragon Pay — cash out\n" +
      "• Coins — cash in\n\n" +
      "Requirements: 2 valid ID cards and a transaction form, available at the office.",
    link: { href: "products-services.html#remittance", label: "See Remittance" },
  },
  {
    keywords: ["moresco"],
    answer:
      "MORESCO II bill payments can be made at our Main Office (Talisayan) and Salay Branch only.",
    link: { href: "products-services.html#other-services", label: "See Other Services" },
  },
  {
    keywords: ["pos", "point of sale", "bills payment", "pay bills", "bayad"],
    answer:
      "Through our POS services you can pay bills, cash in, cash out, and more at our branches. MORESCO II bills specifically are accepted at the Main Office (Talisayan) and Salay Branch.\n\n" +
      "Requirements: 2 valid ID cards and a transaction form, available at the office.",
    link: { href: "products-services.html#other-services", label: "See Other Services" },
  },
  {
    keywords: ["other service", "insurance", "mba", "micro-insurance"],
    answer:
      "Other services include bill payment (e.g. MORESCO II), loan origination, POS, and micro-insurance through the RBT-MBA. Ask a branch staff member for details.",
    link: { href: "products-services.html#other-services", label: "See Other Services" },
  },
  {
    keywords: ["product", "service", "what do you offer", "offer"],
    answer:
      "We offer:\n" +
      "• Deposits — Regular Savings, Basic Deposit Account (BDA), and Time Deposit\n" +
      "• Loans — SME/Commercial (SMILE), Agricultural, Microfinance, Pensioner's, and Salary\n" +
      "• Special services — PETNET/Western Union, POS, G-Cash, Cebuana Lhuillier, PayMaya, Dragon Pay, Coins\n\n" +
      "Ask me about any of them and I'll give you the requirements.",
    link: { href: "products-services.html", label: "Products & Services" },
  },

  /* ── Careers (before "hours" — bare "open" in "what jobs are open" would
       otherwise tie with "job" and the earlier-indexed hours entry would
       win) ──────────────────────────────────────────────────────────────── */
  {
    keywords: ["career", "job", "hiring", "work for", "employ", "vacancy", "position", "resume", "applicant"],
    answer:
      "We currently have 3 open positions: Account Officer, Accounting Clerk, and Auditor.\n\n" +
      "To apply, submit:\n" +
      "• Application letter\n" +
      "• Comprehensive resume with recent 2×2 ID photo\n" +
      "• Transcript of records\n\n" +
      "Send these to our HR Department in Talisayan. Only shortlisted applicants will be contacted.",
    link: { href: "careers.html#apply", label: "See Careers" },
  },

  /* ── Branches, hours, contact ─────────────────────────────────────────── */
  {
    keywords: ["butuan blu", "butuan office", "butuan relocation", "new butuan", "new office", "relocation", "relocated", "blessing", "thanksgiving"],
    answer:
      "Our Butuan BLU moved to a bigger, more spacious office in Butuan City. Its thanksgiving and blessing were held on October 19, 2026. The address is PS Arcade, Deofavente Bldg., Jose Rosales Ave., Butuan City.",
    link: { href: "event-highlights.html#butuan-blu-office-relocation-and-blessing", label: "See Event Highlights" },
  },
  {
    // Above the hours entry on purpose: "open" is a substring of "opening",
    // so "kibawe branch opening" would otherwise be answered with our
    // banking hours. Bare "opening" is deliberately not a keyword here —
    // that would steal "opening hours" back the other way.
    keywords: ["surigao blu", "surigao opening", "surigao branch opening", "kibawe", "claveria", "branch lite", "blu", "new branch", "branch opening"],
    answer:
      "Our recent BLU openings:\n" +
      "• BLU Surigao — opened 25 September 2026\n" +
      "• BLU Kibawe — opened 19 January 2025, along Sayre Highway, Poblacion, West Kibawe, Bukidnon\n" +
      "• BLU Claveria — opened 3 October 2025, in Poblacion, Claveria, Misamis Oriental, offering salary loans, SME loans, agricultural loans, and savings deposits",
    link: { href: "event-highlights.html", label: "See Event Highlights" },
  },
  {
    // whole:true — "close" would otherwise match inside "foreclosed", and
    // "time" inside "timeline".
    whole: true,
    keywords: ["hour", "hours", "open", "opening", "close", "closed", "closing", "time", "schedule", "weekend", "weekends"],
    answer:
      "Our branches are open 9:00 AM to 3:00 PM, Monday through Friday. We're closed on weekends and public holidays.",
  },
  {
    keywords: ["branch", "location", "near", "where", "address", "surigao", "butuan", "iligan", "kibawe", "gingoog", "camiguin"],
    answer:
      "We have 13 branches, plus our Main Office in Talisayan: Jasaan, Salay, CDO, and Maramag branches, and BLUs in Gingoog, Camiguin, Butuan, Manolo Fortich, Claveria, CDO, Iligan, Kibawe, and Surigao. Visit our Contact page for the full directory, addresses, and map.",
    link: { href: "contact.html#branches", label: "View Branches" },
  },
  {
    whole: true,
    keywords: ["complaint", "complain", "consumer assistance", "dispute", "unauthorized transaction", "report transaction", "bsp complaint", "escalate"],
    answer:
      "Please contact RBT Bank first so your concern can be documented and reviewed. Call (088) 557-5115 or 0917-895-1326, email headoffice@rbtbank.com, or visit the branch where your account is maintained. Never include your PIN, OTP, password, card number, or full account number. If you have already raised the concern with RBT Bank and remain dissatisfied, you may contact BSP Consumer Assistance: (02) 5306-2584, consumeraffairs@bsp.gov.ph, or BSP Online Buddy on Messenger (m.me/BangkoSentralngPilipinas).",
    link: { href: "contact.html#consumer-assistance", label: "Consumer Assistance" },
  },
  {
    keywords: ["contact", "phone", "email", "reach", "call", "number"],
    answer:
      "You can reach us by telephone at (088) 557-5115, by mobile at 0917-633-8097 (Head Office) or 0968-716-7468 (BDA), or by email at headoffice@rbtbank.com. Our Head Office is on Rizal Street, Poblacion, Talisayan, Misamis Oriental.",
    link: { href: "contact.html", label: "Contact Us" },
  },
  {
    keywords: ["safe", "secure", "insur", "pdic", "trust", "regulat", "bsp"],
    answer:
      "Yes. RBT Bank Inc. is regulated by the Bangko Sentral ng Pilipinas, and all deposits are insured by the PDIC up to ₱1,000,000 per depositor.",
  },
  {
    whole: true,
    keywords: ["scam", "fraud", "phishing", "otp", "pin", "password", "fake text", "fake agent", "suspicious", "spoof", "promo", "freebie", "fake link"],
    answer:
      "Beware of fake promos and freebies sent by text or email — that's a common scam tactic. RBT Bank will never ask for your personal information, OTP, PIN, or password to claim a prize or freebie. Don't click suspicious links, and don't share these details with anyone claiming to be from RBT Bank — it's a scam. Pause, verify anything unusual by calling your branch directly, and report suspicious activity to your nearest RBT Bank branch.",
    link: { href: "contact.html#consumer-assistance", label: "Report a Concern" },
  },
  {
    keywords: ["online banking", "mobile banking", "internet banking", "online bank", "mobile bank", "internet bank", "banking app", "mobile app", "balance", "atm"],
    answer:
      "This website is not an online or mobile banking facility: it cannot access accounts, transfer funds, or authenticate transactions. Loan applications can start through RBT Bank's external digital partner, but deposits, withdrawals, and loan releases are handled through RBT Bank branches.",
  },

  /* ── Events ───────────────────────────────────────────────────────────── */
  {
    keywords: ["timeline", "travel", "trip", "japan", "singapore", "korea", "vietnam", "hong kong", "macau", "bohol", "cebu", "dapitan", "incentive"],
    answer:
      "Our timeline of events records the trips the Bank has provided for its officers and employees:\n" +
      "• 2015 — Singapore\n" +
      "• 2017 — Hong Kong and Macau\n" +
      "• 2019 — South Korea\n" +
      "• 2023 — Japan, and Bohol\n" +
      "• 2024 — Da Nang, Vietnam\n" +
      "• 2025 — Account Officers' trip to Cebu, and the staff trip to Dapitan\n\n" +
      "You can browse the photo album for each year on our Events page.",
    link: { href: "events.html#timeline", label: "See Timeline of Events" },
  },
  {
    keywords: ["mangrove", "environment", "planting", "coastal"],
    answer:
      "RBT Bank supports mangrove planting in the coastal areas of Guiwanon and Tagbocboc, Talisayan. Mangroves act as natural barriers against storm surges, prevent coastal erosion, and provide habitat for marine life — and the activity raises environmental awareness among our employees and the community.",
    link: { href: "event-highlights.html#caring-for-the-environment-mangrove-planting", label: "See Event Highlights" },
  },
  {
    keywords: ["medical", "dental", "clinic", "health", "medical mission"],
    answer:
      "Our Free Medical and Dental Clinic is one of the Bank's flagship CSR programmes. In partnership with Gingoog Sanitarium and Hospital and 4K MBA, we bring a medical team directly to the community for free check-ups, consultations, and essential medicines.",
    link: { href: "event-highlights.html#bringing-health-and-hope-to-communities", label: "See Event Highlights" },
  },
  {
    keywords: ["award", "awards", "diamond award", "great", "g.r.e.a.t", "rbap", "winner", "awardee", "recognition", "recognized"],
    answer:
      "RBT Bank, Inc. (A Rural Bank) was recognized as a Diamond Category awardee at the 2026 G.R.E.A.T. Rural Bank Awards of the Rural Bankers Association of the Philippines (RBAP), held on November 18–19, 2026 at Conrad Manila, under the leadership of Mr. Cesar G. Magallanes. The award recognizes exemplary growth, financial resilience, excellence in governance and operations, financial inclusion, and commitment to people and institutional sustainability.",
    link: { href: "event-highlights.html#diamond-award-at-the-2026-g-r-e-a-t-rural-bank-awards", label: "See Event Highlights" },
  },
  {
    keywords: ["anniversary", "60th", "golden year", "diamond"],
    answer:
      "RBT Bank celebrated its 60th (diamond) anniversary on 12 March 2026, with a series of activities commemorating the Bank's founding and strengthening its Corporate Social Responsibility programme.",
    link: { href: "event-highlights.html#rbt-bank-60-in-the-service-to-the-community", label: "See Event Highlights" },
  },
  {
    keywords: ["event", "csr", "activity", "community", "highlight"],
    answer:
      "Our Event Highlights cover our Diamond Award at the 2026 G.R.E.A.T. Rural Bank Awards, the blessing of our new Butuan BLU office, the 60th anniversary celebration, mangrove planting in Talisayan, the free Medical and Dental Clinic, and the BLU openings in Surigao, Kibawe, and Claveria. The Events page also has a timeline of albums from our overseas and local trips since 2015.",
    link: { href: "events.html", label: "See Events" },
  },

  /* ── About the bank ───────────────────────────────────────────────────── */
  {
    keywords: ["about", "history", "since", "1966", "founded", "old"],
    answer:
      "RBT Bank Inc. (formerly Rural Bank of Talisayan) was established on March 10, 1966 by Col. Alejandro G. Beltran Sr. with the Beltran, Alcid, and Seriña families. Today we're 60 years strong, with 13 branches across Northern Mindanao and Caraga.",
    link: { href: "about.html", label: "About RBT Bank" },
  },
  {
    keywords: ["mission", "vision", "goal", "purpose"],
    answer:
      "Our vision: A strong and leading bank that creates a difference by adding value to its stakeholders and the communities. Our mission: RBT BANK is committed to provide excellent services to its clients, giving a fair return to its investors, enhancing the quality and welfare of its employees and a partner in the socio-economic development of the community towards a brighter future.",
    link: { href: "about.html", label: "About RBT Bank" },
  },
  {
    keywords: ["core value", "values"],
    answer:
      "Our 10 core values: God fearing, Excellence, Accountability, Commitment, Integrity, Thrift, Professionalism, Teamwork, Creativity, and Responsiveness.",
    link: { href: "about.html", label: "About RBT Bank" },
  },
  {
    keywords: ["board of director", "chairman", "president", "ceo", "leadership", "who owns", "founder"],
    answer:
      "RBT Bank was founded by Col. Alejandro G. Beltran Sr. Our current Chairman is Christopher C. Beltran, and our President/CEO is Cesar G. Magallanes.",
    link: { href: "about.html", label: "About RBT Bank" },
  },

  /* ── Properties, legal ─────────────────────────────────────────────────── */
  {
    keywords: ["property", "properties", "foreclosed", "real estate", "lot for sale", "acquired asset", "house for sale"],
    answer:
      "We have acquired properties for sale — agricultural, agri-residential, and residential lots in Misamis Oriental and Bukidnon, currently ranging from ₱80,000 to ₱4,000,000. Availability and prices should be confirmed with RBT Bank before making a decision.",
    link: { href: "properties.html", label: "See Properties for Sale" },
  },
  {
    keywords: ["privacy", "data protection", "personal data", "dpo"],
    answer:
      "Our Privacy Policy explains how we collect, use, and protect your personal data. RBT Bank is also DPO/DPS registered with the National Privacy Commission.",
    link: { href: "privacy-policy.html", label: "Read Privacy Policy" },
  },
  {
    keywords: ["terms", "conditions", "legal"],
    answer: "You can read the full terms governing use of this website on our Terms & Conditions page.",
    link: { href: "terms-conditions.html", label: "Read Terms & Conditions" },
  },
  {
    keywords: ["sitemap", "site map", "all pages"],
    answer: "Our sitemap lists every page on this website in one place.",
    link: { href: "sitemap.html", label: "View Sitemap" },
  },
  {
    keywords: ["facebook", "social media", "follow"],
    answer:
      "You can follow RBT BANK INC., A Rural Bank on Facebook for the latest news and announcements.",
    link: { href: "contact.html", label: "Contact Us" },
  },

  /* ── Conversational (last: their keywords are short and match loosely) ── */
  {
    // whole:true — "hi" would otherwise match inside "this", "which", "hiring".
    whole: true,
    keywords: ["hello", "hi", "hey", "kumusta", "good morning", "good afternoon"],
    answer: "Hello! How can I help you with RBT Bank today?",
  },
  {
    whole: true,
    keywords: ["thank", "thanks", "salamat"],
    answer: "You're welcome! Let me know if there's anything else I can help with.",
  },
  {
    whole: true,
    keywords: ["bye", "goodbye", "paalam"],
    answer: "Thanks for visiting RBT Bank! Have a great day.",
  },
];

const RBT_CHATBOT_FALLBACK = {
  answer:
    "I don't have an answer for that yet. For anything account-specific, please visit a branch near you or reach us through our Contact page — our staff will be happy to help.",
  link: { href: "contact.html", label: "Contact Us" },
};

// Scores one keyword against the user's input. Single-word keywords are an
// exact substring check (unchanged from before). Multi-word keywords (e.g.
// "agricultural loan") now give partial credit for however many of their
// words appear anywhere in the input, not just as one exact phrase — so
// "loan for agriculture" or "agri business loan" still match "agricultural
// loan" reasonably well instead of requiring that exact wording. This is
// still plain keyword scoring, not real language understanding, but it's
// far more forgiving of rephrasing than a strict substring match.
function rbtChatbotEscape(word) {
  return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function rbtChatbotKeywordScore(input, keyword, whole) {
  const words = keyword.split(/\s+/);
  if (words.length === 1) {
    // `whole` entries require a standalone word. Without it "hi" matches
    // inside "this"/"which"/"hiring" and hijacks unrelated questions —
    // everything else still uses a substring so stems like "insur" keep
    // catching "insurance" and "insured".
    return whole
      ? new RegExp(`\\b${rbtChatbotEscape(keyword)}\\b`).test(input)
        ? 1
        : 0
      : input.includes(keyword)
        ? 1
        : 0;
  }
  const escaped = words.map(rbtChatbotEscape);
  const matched = escaped.filter((w) => new RegExp(`\\b${w}\\b`).test(input)).length;
  return matched / words.length;
}

// A minimum confidence floor — without it, a single weak partial-word match
// on an unrelated question could still "win" just for having the highest
// (if only) non-zero score, giving a confidently wrong answer instead of
// admitting it doesn't know.
const RBT_CHATBOT_MIN_CONFIDENCE = 0.5;

function rbtChatbotFindAnswer(rawInput) {
  const input = rawInput.toLowerCase();
  let best = null;
  let bestScore = 0;

  RBT_CHATBOT_KB.forEach((entry) => {
    const score = entry.keywords.reduce(
      (max, kw) => Math.max(max, rbtChatbotKeywordScore(input, kw, entry.whole)),
      0
    );
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  });

  return bestScore >= RBT_CHATBOT_MIN_CONFIDENCE ? best : RBT_CHATBOT_FALLBACK;
}

function initChatbot() {
  const root = document.querySelector("[data-chatbot]");
  if (!root) return;

  const toggle = root.querySelector("[data-chatbot-toggle]");
  const panel = root.querySelector("[data-chatbot-panel]");
  const closeBtn = root.querySelector("[data-chatbot-close]");
  const messages = root.querySelector("[data-chatbot-messages]");
  const form = root.querySelector("[data-chatbot-form]");
  const input = root.querySelector("[data-chatbot-input]");
  const chips = root.querySelectorAll("[data-chatbot-chip]");

  function scrollToEnd() {
    messages.scrollTop = messages.scrollHeight;
  }

  function addMessage(text, role, link) {
    const bubble = document.createElement("div");
    bubble.className = `chatbot__message chatbot__message--${role}`;

    const p = document.createElement("p");
    p.textContent = text;
    bubble.appendChild(p);

    if (link) {
      const a = document.createElement("a");
      a.href = link.href;
      a.className = "chatbot__message-link";
      a.textContent = link.label + " →";
      bubble.appendChild(a);
    }

    messages.appendChild(bubble);
    scrollToEnd();
  }

  function respondTo(text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    addMessage(trimmed, "user");
    input.value = "";

    const { answer, link } = rbtChatbotFindAnswer(trimmed);

    // Small delay reads as "thinking" rather than an instant canned reply.
    window.setTimeout(() => {
      addMessage(answer, "bot", link);
    }, 350);
  }

  function setOpen(isOpen) {
    panel.setAttribute("data-open", String(isOpen));
    toggle.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      input.focus();
      scrollToEnd();
    }
  }

  toggle.addEventListener("click", () => {
    setOpen(panel.getAttribute("data-open") !== "true");
  });

  closeBtn.addEventListener("click", () => setOpen(false));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && panel.getAttribute("data-open") === "true") {
      setOpen(false);
      toggle.focus();
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    respondTo(input.value);
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => respondTo(chip.textContent));
  });
}

document.addEventListener("DOMContentLoaded", initChatbot);
