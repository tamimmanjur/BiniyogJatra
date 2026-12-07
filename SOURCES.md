# Sources and their status
Extraction rules in sources.json were written without being able to open the bank sites from the build environment, so **none are tested on live pages yet** (`"tested": false`). The first GitHub run is the real test. A failing rule is harmless: the site keeps the last figure and shows "needs check".

Rules exist for: DBBL FDR (3 and 12 months), IPDC FDR 12m, BRAC FDR 12m, Southeast FDR 12m, Islami Bank 12m, inflation. All other figures (other tenors, DPS, bonds, sukuk, mutual funds, Sanchayapatra) are in rates.json and are updated by hand or by adding rules.

Known data doubts (marked "needs check" on the site): IPDC FDR tiers unclear; Islami Bank has a newer 01.12.2026 table not yet read; IDLC SIP minimum conflicts (3,000 official vs 5,000 third-party); Southeast Bank bands follow the current sheet, which differs from your earlier notes.

## Added banks (7 Dec 2026)
FDR: Prime Bank, Eastern Bank, Mutual Trust Bank, Bank Asia, Dhaka Bank, One Bank. DPS: Prime Bank, Bank Asia. All were read from the banks' own rate sheets or pages, but the rates are NOT yet read automatically; update them by hand in rates.json or add rules to sources.json.
- Dhaka Bank: the sheet found is dated 7 Apr 2026 (marked needs-check).
- One Bank: effective date placement unclear (marked needs-check).
- Not added (unverified or undated): City Bank, Pubali Bank, Jamuna Bank, EBL and MTB DPS (product eligibility unclear), One Bank DPS (purpose products, unusually high rates).
- DPS rates for Prime and Bank Asia: the sheets do not say nominal or effective; treated as nominal. No minimum instalment is stated.

## Tax and duty used (FY2026-27)
- 10% of profit on bank deposits and DPS (15% without a TIN; not modelled, mentioned on the page). Sanchayapatra, bonds, sukuk: 10%. Sources disagree for Sanchayapatra (5% up to Tk 5 lakh vs 10%); the lower-return 10% is used.
- Excise duty on the highest bank balance each year, in rates.json settings.excise: free up to Tk 4 lakh, then 150, 500, 3,000, 5,000, 10,000, 20,000, 50,000 by slab. Applied to FDR, Islamic deposits and DPS only. Confirm with NBR.
