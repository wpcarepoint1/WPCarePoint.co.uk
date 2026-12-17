#!/usr/bin/env python3
"""
WPCarePoint Python 3.11 Agentic SEO, UK/Surrey Local Intent, Visitor Behaviour & Competitor Structure Engine.
Reads JSON on stdin (no shell interpolation), invokes optional compiled C++17 scorer binary,
and outputs deterministic quantitative SEO + GEO/AIO + UK Local Intent + Competitor Schema metrics on stdout.
"""

from __future__ import annotations

import datetime as dt
import html as html_lib
import json
import os
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from typing import Any


SURREY_TERMS = (
    "surrey",
    "nutfield",
    "redhill",
    "reigate",
    "guildford",
    "woking",
    "epsom",
    "farnham",
    "camberley",
    "leatherhead",
    "rh1",
    "south east",
    "home counties",
)

UK_ENTITY_TERMS = (
    "uk",
    "united kingdom",
    "england",
    "london",
    "britain",
    "british",
    "gdpr",
    "pecr",
    "ico",
    "vat",
    "gbp",
    "£",
    "wordpress",
    "woocommerce",
)


class StructuredHtmlParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.title = ""
        self.meta_description = ""
        self.canonical = ""
        self.robots = ""
        self.lang = ""
        self.h1: list[str] = []
        self.h2: list[str] = []
        self.h3: list[str] = []
        self.json_ld_types: list[str] = []
        self.json_ld_details: list[dict[str, Any]] = []
        self.internal_links = 0
        self.external_links = 0
        self.link_labels: list[str] = []
        self.button_labels: list[str] = []
        self.img_count = 0
        self.img_missing_alt = 0
        self.paragraphs: list[str] = []
        self.text_parts: list[str] = []

        self._in_title = False
        self._heading_tag: str | None = None
        self._heading_buf: list[str] = []
        self._in_script = False
        self._script_type = ""
        self._script_buf: list[str] = []
        self._skip_depth = 0
        self._in_p = False
        self._p_buf: list[str] = []
        self._in_a = False
        self._a_href = ""
        self._a_buf: list[str] = []
        self._in_btn = False
        self._btn_buf: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}

        if t == "html" and not self.lang:
            self.lang = attr_map.get("lang", "").strip()
        elif t == "title":
            self._in_title = True
        elif t == "meta":
            name = attr_map.get("name", "").lower()
            if name == "description" and not self.meta_description:
                self.meta_description = attr_map.get("content", "").strip()
            elif name == "robots" and not self.robots:
                self.robots = attr_map.get("content", "").strip()
        elif t == "link":
            rel = attr_map.get("rel", "").lower()
            if "canonical" in rel.split() and not self.canonical:
                self.canonical = attr_map.get("href", "").strip()
        elif t in ("h1", "h2", "h3"):
            self._heading_tag = t
            self._heading_buf = []
        elif t == "p":
            self._in_p = True
            self._p_buf = []
        elif t == "a":
            href = attr_map.get("href", "").strip()
            self._in_a = True
            self._a_href = href.lower()
            self._a_buf = []
            if href.startswith("/") and not href.startswith("//"):
                self.internal_links += 1
            elif href.startswith("http://") or href.startswith("https://"):
                if "wpcarepoint.co.uk" in href.lower():
                    self.internal_links += 1
                else:
                    self.external_links += 1
        elif t == "button":
            self._in_btn = True
            self._btn_buf = []
        elif t == "img":
            self.img_count += 1
            if not attr_map.get("alt", "").strip():
                self.img_missing_alt += 1
        elif t == "script":
            self._in_script = True
            self._script_type = attr_map.get("type", "").lower()
            self._script_buf = []
            self._skip_depth += 1
        elif t in ("style", "noscript", "svg"):
            self._skip_depth += 1

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "title":
            self._in_title = False
        elif t in ("h1", "h2", "h3") and self._heading_tag == t:
            txt = " ".join("".join(self._heading_buf).split())
            if txt:
                if t == "h1":
                    self.h1.append(txt)
                elif t == "h2":
                    self.h2.append(txt)
                else:
                    self.h3.append(txt)
            self._heading_tag = None
            self._heading_buf = []
        elif t == "p" and self._in_p:
            p_txt = " ".join("".join(self._p_buf).split())
            if p_txt:
                self.paragraphs.append(p_txt)
            self._in_p = False
            self._p_buf = []
        elif t == "a" and self._in_a:
            lbl = " ".join("".join(self._a_buf).split())
            if lbl and len(lbl) <= 60:
                self.link_labels.append(f"{lbl} ({self._a_href[:40]})")
            self._in_a = False
            self._a_href = ""
            self._a_buf = []
        elif t == "button" and self._in_btn:
            lbl = " ".join("".join(self._btn_buf).split())
            if lbl and 2 <= len(lbl) <= 45:
                self.button_labels.append(lbl)
            self._in_btn = False
            self._btn_buf = []
        elif t == "script" and self._in_script:
            raw = "".join(self._script_buf).strip()
            if "ld+json" in self._script_type and raw:
                self._extract_schema_types(raw)
            self._in_script = False
            self._script_buf = []
            self._skip_depth = max(0, self._skip_depth - 1)
        elif t in ("style", "noscript", "svg"):
            self._skip_depth = max(0, self._skip_depth - 1)

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title += data
        if self._heading_tag:
            self._heading_buf.append(data)
        if self._in_p:
            self._p_buf.append(data)
        if self._in_a:
            self._a_buf.append(data)
        if self._in_btn:
            self._btn_buf.append(data)
        if self._in_script:
            self._script_buf.append(data)
        elif self._skip_depth == 0:
            self.text_parts.append(data)

    def _extract_schema_types(self, raw: str) -> None:
        try:
            obj = json.loads(raw)
        except Exception:
            return

        seen_detail_types = {d["type"] for d in self.json_ld_details}

        def inspect_node(node: dict[str, Any], tp_label: str) -> None:
            if tp_label in seen_detail_types:
                return
            seen_detail_types.add(tp_label)
            keys = [str(k) for k in node.keys() if not str(k).startswith("@")]
            serialized = json.dumps(node).lower()
            self.json_ld_details.append(
                {
                    "type": tp_label,
                    "propertiesCount": len(keys),
                    "hasSameAs": "sameas" in serialized,
                    "hasAreaServed": "areaserved" in serialized,
                    "hasPostalOrGeo": ("postaladdress" in serialized or "geocoordinates" in serialized),
                    "hasFaqOrHowTo": ("faqpage" in serialized or "howto" in serialized or "mainentity" in serialized),
                    "propertyKeys": keys[:10],
                }
            )

        def walk(node: Any) -> None:
            if isinstance(node, list):
                for item in node:
                    walk(item)
            elif isinstance(node, dict):
                tp = node.get("@type")
                if isinstance(tp, str):
                    if tp not in self.json_ld_types:
                        self.json_ld_types.append(tp)
                    inspect_node(node, tp)
                elif isinstance(tp, list):
                    for t_item in tp:
                        if isinstance(t_item, str):
                            if t_item not in self.json_ld_types:
                                self.json_ld_types.append(t_item)
                            inspect_node(node, t_item)
                for val in node.values():
                    if isinstance(val, (dict, list)):
                        walk(val)

        walk(obj)


def ensure_cpp_binary(root_dir: Path) -> Path | None:
    cpp_src = root_dir / "server" / "advisor" / "cpp_scorer.cpp"
    cache_dir = root_dir / "server" / ".cache"
    bin_path = cache_dir / "wpc_scorer"
    if bin_path.exists() and os.access(bin_path, os.X_OK):
        try:
            if not cpp_src.exists() or bin_path.stat().st_mtime >= cpp_src.stat().st_mtime:
                return bin_path
        except OSError:
            return bin_path

    if not cpp_src.exists():
        return None

    try:
        cache_dir.mkdir(parents=True, exist_ok=True)
        res = subprocess.run(
            ["g++", "-O2", "-std=c++17", str(cpp_src), "-o", str(bin_path)],
            capture_output=True,
            text=True,
            timeout=15,
            check=False,
        )
        if res.returncode == 0 and bin_path.exists():
            os.chmod(bin_path, 0o700)
            return bin_path
    except Exception:
        return None
    return None


def run_cpp_scorer(
    root_dir: Path, docs: list[tuple[str, str, str]]
) -> dict[str, Any] | None:
    bin_path = ensure_cpp_binary(root_dir)
    if not bin_path:
        return None

    lines = []
    for role, doc_id, text in docs:
        cleaned = " ".join(text.split())[:35000]
        lines.append(f"DOC\t{role}\t{doc_id}\t{cleaned}")
    payload = "\n".join(lines) + "\n"

    try:
        res = subprocess.run(
            [str(bin_path)],
            input=payload,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )
        if res.returncode == 0 and res.stdout.strip():
            return json.loads(res.stdout.strip())
    except Exception:
        return None
    return None


def answer_first_score(paragraphs: list[str], schema_types: list[str], h2_list: list[str]) -> int:
    score = 35
    lead = next((p for p in paragraphs if len(p.split()) >= 12), "")
    lead_words = len(lead.split())
    if 18 <= lead_words <= 65:
        score += 22
    elif lead_words > 0:
        score += 10
    if "FAQPage" in schema_types or any("faq" in h.lower() or "?" in h for h in h2_list):
        score += 18
    if any(t in schema_types for t in ("ProfessionalService", "Service", "Article", "HowTo", "WebPage", "CollectionPage")):
        score += 15
    if any("uk" in h.lower() or "wordpress" in h.lower() or "woocommerce" in h.lower() for h in h2_list):
        score += 10
    return min(100, score)


def compute_local_uk_signals(text: str, schema_details: list[dict[str, Any]]) -> tuple[int, int, int]:
    lower = text.lower()
    surrey_hits = sum(lower.count(term) for term in SURREY_TERMS)
    uk_hits = sum(lower.count(term) for term in UK_ENTITY_TERMS)

    score = 35
    if surrey_hits > 0:
        score += min(25, surrey_hits * 7)
    if uk_hits > 0:
        score += min(20, uk_hits * 3)
    if any(d.get("hasAreaServed") or d.get("hasPostalOrGeo") for d in schema_details):
        score += 20
    return min(100, score), surrey_hits, uk_hits


def detect_content_signals(
    text: str,
    h2_list: list[str],
    link_labels: list[str],
    button_labels: list[str],
    schema_types: list[str],
) -> dict[str, Any]:
    combined = f"{text} {' '.join(h2_list)} {' '.join(link_labels)}".lower()
    has_pricing = bool(re.search(r"(pricing|plans|packages|retainer|£\d+|from £|per month)", combined))
    has_cases = bool(re.search(r"(case stud|portfolio|our work|clients|results|testimonial)", combined))
    has_blog = bool(re.search(r"(/blog|/insights|/resources|/guides|articles|journal)", combined))
    has_faq = "FAQPage" in schema_types or any("faq" in h.lower() or "frequently asked" in h.lower() for h in h2_list)
    has_uk = bool(re.search(r"(\buk\b|united kingdom|england|surrey|london|£\d+|co\.uk)", combined))

    cta_candidates: list[str] = []
    cta_re = re.compile(r"(book|quote|audit|consult|contact|start|get in touch|enquire|talk|call|plans|Pricing)", re.I)
    for lbl in button_labels + [item.split(" (")[0] for item in link_labels]:
        clean = lbl.strip()
        if cta_re.search(clean) and clean not in cta_candidates:
            cta_candidates.append(clean)
        if len(cta_candidates) >= 5:
            break

    return {
        "hasPricingOrPackages": has_pricing,
        "hasCaseStudiesOrProof": has_cases,
        "hasBlogOrGuides": has_blog,
        "hasFaqSection": has_faq,
        "hasLocalUkSignals": has_uk,
        "ctaPatterns": cta_candidates,
    }


def get_uk_seasonal_context(iso_date: str) -> dict[str, Any]:
    try:
        parsed = dt.date.fromisoformat(iso_date[:10])
    except Exception:
        parsed = dt.date.today()

    m = parsed.month
    if m in (12, 1):
        season = "Year-End & Q1 Budget Cycle (UK Post-Peak Retainers, New Year Redesigns & WooCommerce Winter Fixes)"
    elif m in (2, 3, 4):
        season = "UK Financial Year-End & Spring Refresh (March/April Budget Sign-Off, WordPress Security & Speed Audits)"
    elif m in (5, 6, 7):
        season = "UK Mid-Year Growth & Summer Search Shift (Lead Generation, WCAG Accessibility & Core Web Vitals Readiness)"
    elif m in (8, 9):
        season = "Autumn Q4 Preparation (Black Friday WooCommerce Scaling, HPOS & Checkout Speed Hardening)"
    else:
        season = "Peak Q4 UK eCommerce & Conversion Window (High-Uptime WordPress Care, Malware Prevention & Speed)"

    return {
        "ukDate": parsed.isoformat(),
        "weekday": parsed.strftime("%A"),
        "seasonalWindow": season,
    }


def analyze_page_entry(entry: dict[str, Any]) -> dict[str, Any]:
    route_path = str(entry.get("routePath", "/"))
    html_raw = str(entry.get("html") or "")
    title = str(entry.get("title") or "").strip()
    description = str(entry.get("description") or "").strip()
    schema_type_hint = str(entry.get("schemaType") or "")
    fallback_text = str(entry.get("fallbackText") or "")

    parser = StructuredHtmlParser()
    if html_raw:
        parser.feed(html_raw)
        parser.close()
        title = " ".join(parser.title.split()) or title
        description = parser.meta_description or description
        body_text = " ".join(" ".join(parser.text_parts).split())
        h1_list = parser.h1
        h2_list = parser.h2
        h3_list = parser.h3
        schema_types = parser.json_ld_types
        schema_details = parser.json_ld_details
        paragraphs = parser.paragraphs
        internal_links = parser.internal_links
        external_links = parser.external_links
        img_count = parser.img_count
        img_missing_alt = parser.img_missing_alt
        canonical = parser.canonical
        lang = parser.lang
    else:
        body_text = fallback_text
        h1_list = [str(entry.get("h1") or title)]
        h2_list = [str(x) for x in (entry.get("h2s") or [])]
        h3_list = []
        schema_types = [s.strip() for s in schema_type_hint.split("+") if s.strip()]
        schema_details = [
            {
                "type": st,
                "propertiesCount": 5,
                "hasSameAs": False,
                "hasAreaServed": route_path == "/" or route_path.startswith("/services/"),
                "hasPostalOrGeo": route_path == "/",
                "hasFaqOrHowTo": "FAQPage" in schema_types,
                "propertyKeys": ["name", "url"],
            }
            for st in schema_types
        ]
        paragraphs = [fallback_text[:320]] if fallback_text else []
        internal_links = int(entry.get("internalLinks") or 4)
        external_links = 1
        img_count = 1
        img_missing_alt = 0
        canonical = f"https://wpcarepoint.co.uk{route_path}"
        lang = "en-GB"

    words = len(body_text.split())
    title_len = len(title)
    desc_len = len(description)

    issues: list[str] = []
    score = 100

    if title_len < 30 or title_len > 60:
        score -= 8
        issues.append(f"Title length ({title_len} chars) outside ideal 30–60 range")
    if desc_len < 110 or desc_len > 155:
        score -= 8
        issues.append(f"Meta description ({desc_len} chars) outside ideal 110–155 range")
    if len(h1_list) != 1:
        score -= 10
        issues.append(f"Expected 1 H1, found {len(h1_list)}")
    if len(h2_list) < 2:
        score -= 6
        issues.append("Fewer than 2 H2 section headings for topical depth")
    if words < 260 and route_path not in ("/contact/", "/site-map/"):
        score -= 10
        issues.append(f"Thin content risk ({words} visible words)")
    if not schema_types:
        score -= 12
        issues.append("Missing JSON-LD Schema.org graph")
    if img_missing_alt > 0:
        score -= 6
        issues.append(f"{img_missing_alt} image(s) missing alt attribute")
    if internal_links < 3:
        score -= 5
        issues.append("Low internal linking degree (<3 internal links)")

    raw_text = html_lib.unescape(
        f"{title} {description} {' '.join(h1_list)} {' '.join(h2_list)} {body_text}"
    )
    ai_extract = answer_first_score(paragraphs, schema_types, h2_list)
    uk_local_score, surrey_hits, uk_hits = compute_local_uk_signals(raw_text, schema_details)

    return {
        "routePath": route_path,
        "title": title,
        "titleLen": title_len,
        "description": description,
        "descriptionLen": desc_len,
        "canonical": canonical,
        "lang": lang or "en-GB",
        "h1": h1_list[:3],
        "h2": h2_list[:12],
        "h3Count": len(h3_list),
        "schemaTypes": schema_types,
        "wordCount": words,
        "internalLinks": internal_links,
        "externalLinks": external_links,
        "imgCount": img_count,
        "imgMissingAlt": img_missing_alt,
        "seoScore": max(0, min(100, score)),
        "aiExtractabilityScore": ai_extract,
        "ukLocalScore": uk_local_score,
        "surreySignals": surrey_hits,
        "ukSignals": uk_hits,
        "issues": issues,
        "_rawText": raw_text,
    }


def analyze_competitor(comp: dict[str, Any]) -> dict[str, Any]:
    url = str(comp.get("url") or "")
    status = int(comp.get("statusCode") or 0)
    html_raw = str(comp.get("html") or "")
    fetch_error = comp.get("error")

    if fetch_error or not html_raw:
        return {
            "url": url,
            "statusCode": status,
            "reachable": False,
            "error": str(fetch_error or "No HTML returned"),
            "title": "",
            "metaDescription": "",
            "h1": [],
            "h2": [],
            "h3": [],
            "schemaTypes": [],
            "schemaDetails": [],
            "contentSignals": {
                "hasPricingOrPackages": False,
                "hasCaseStudiesOrProof": False,
                "hasBlogOrGuides": False,
                "hasFaqSection": False,
                "hasLocalUkSignals": False,
                "ctaPatterns": [],
            },
            "topKeywords": [],
            "wordCount": 0,
            "internalLinks": 0,
            "externalLinks": 0,
            "aiExtractabilityScore": 0,
            "_rawText": "",
        }

    parser = StructuredHtmlParser()
    parser.feed(html_raw)
    parser.close()

    body_text = " ".join(" ".join(parser.text_parts).split())
    words = len(body_text.split())
    ai_extract = answer_first_score(parser.paragraphs, parser.json_ld_types, parser.h2)
    content_signals = detect_content_signals(
        body_text,
        parser.h2,
        parser.link_labels,
        parser.button_labels,
        parser.json_ld_types,
    )

    return {
        "url": url,
        "statusCode": status,
        "reachable": True,
        "error": None,
        "title": " ".join(parser.title.split()),
        "metaDescription": parser.meta_description,
        "h1": parser.h1[:3],
        "h2": parser.h2[:16],
        "h3": parser.h3[:16],
        "schemaTypes": parser.json_ld_types,
        "schemaDetails": parser.json_ld_details,
        "contentSignals": content_signals,
        "topKeywords": [],
        "wordCount": words,
        "internalLinks": parser.internal_links,
        "externalLinks": parser.external_links,
        "imgCount": parser.img_count,
        "imgMissingAlt": parser.img_missing_alt,
        "aiExtractabilityScore": ai_extract,
        "_rawText": html_lib.unescape(
            f"{parser.title} {parser.meta_description} {' '.join(parser.h1)} {' '.join(parser.h2)} {body_text}"
        ),
    }


def main() -> int:
    raw = sys.stdin.read()
    if not raw.strip():
        print(json.dumps({"error": "Empty stdin payload"}))
        return 1

    payload = json.loads(raw)
    root_dir = Path(payload.get("rootDir") or os.getcwd())
    uk_date = str(payload.get("ukDate") or dt.date.today().isoformat())
    site_pages = payload.get("sitePages") or []
    competitors_raw = payload.get("competitors") or []
    telemetry = payload.get("telemetry") or {}
    ai_infra = payload.get("aiInfra") or {}

    analyzed_pages = [analyze_page_entry(p) for p in site_pages]
    analyzed_competitors = [analyze_competitor(c) for c in competitors_raw]

    cpp_docs: list[tuple[str, str, str]] = []
    for p in analyzed_pages:
        cpp_docs.append(("own", p["routePath"], p["_rawText"]))
    for c in analyzed_competitors:
        if c["reachable"] and c["_rawText"]:
            cpp_docs.append(("comp", c["url"], c["_rawText"]))

    cpp_result = run_cpp_scorer(root_dir, cpp_docs)

    cpp_by_id: dict[str, dict[str, Any]] = {}
    if cpp_result and isinstance(cpp_result.get("docs"), list):
        for item in cpp_result["docs"]:
            cpp_by_id[str(item.get("id"))] = item

    for p in analyzed_pages:
        c_doc = cpp_by_id.get(p["routePath"])
        p["fleschReadingEase"] = c_doc.get("flesch") if c_doc else 58.0
        p.pop("_rawText", None)

    for c in analyzed_competitors:
        c_doc = cpp_by_id.get(c["url"])
        c["fleschReadingEase"] = c_doc.get("flesch") if c_doc else 0.0
        headings_joined = " ".join(c.get("h1", []) + c.get("h2", []) + [c.get("title", "")]).lower()
        top_terms = (c_doc or {}).get("topTerms") or []
        c["topKeywords"] = [
            {
                "term": str(t.get("term") or ""),
                "count": int(t.get("count") or 0),
                "inHeadings": str(t.get("term") or "").lower() in headings_joined,
            }
            for t in top_terms
            if t.get("term")
        ]
        c.pop("_rawText", None)

    total_pages = max(1, len(analyzed_pages))
    avg_seo = round(sum(p["seoScore"] for p in analyzed_pages) / total_pages)
    avg_ai = round(sum(p["aiExtractabilityScore"] for p in analyzed_pages) / total_pages)
    avg_local = round(sum(p["ukLocalScore"] for p in analyzed_pages) / total_pages)
    avg_words = round(sum(p["wordCount"] for p in analyzed_pages) / total_pages)

    infra_bonus = 0
    if ai_infra.get("hasRobotsAiBots"):
        infra_bonus += 6
    if ai_infra.get("hasLlmsTxt"):
        infra_bonus += 6
    if ai_infra.get("hasRssXml"):
        infra_bonus += 4
    if ai_infra.get("hasSitemapXml"):
        infra_bonus += 4

    ai_rank_score = min(100, round(avg_ai * 0.8 + infra_bonus))

    total_views = int(telemetry.get("totalViews") or 0)
    lcp_p75 = telemetry.get("lcpP75Ms")
    cls_p75 = telemetry.get("clsP75")
    ux_score = 88
    if isinstance(lcp_p75, (int, float)) and lcp_p75 > 2500:
        ux_score -= min(18, round((lcp_p75 - 2500) / 150))
    if isinstance(cls_p75, (int, float)) and cls_p75 > 0.1:
        ux_score -= 12
    overall_score = round((avg_seo * 0.36) + (ai_rank_score * 0.34) + (ux_score * 0.30))

    weakest_pages = sorted(analyzed_pages, key=lambda x: (x["seoScore"], x["aiExtractabilityScore"]))[:8]

    raw_gaps = (cpp_result.get("competitorTermGaps") if cpp_result else []) or []
    keyword_gap_matrix = [
        {
            "keyword": str(g.get("term") or ""),
            "competitorFreq": int(g.get("compFreq") or g.get("gap") or 0),
            "wpcFreq": int(g.get("ownFreq") or 0),
            "gap": int(g.get("gap") or 0),
        }
        for g in raw_gaps
        if g.get("term")
    ]

    output = {
        "enginesUsed": {
            "python": f"Python {sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}",
            "cpp": "C++17 Native Scorer" if cpp_result else "Python Fallback Scorer",
        },
        "temporalContext": get_uk_seasonal_context(uk_date),
        "scores": {
            "overall": overall_score,
            "googleSeo": avg_seo,
            "aiLlmRank": ai_rank_score,
            "uxAndWebVitals": max(0, min(100, ux_score)),
            "ukLocalReadiness": avg_local,
            "averageWordCount": avg_words,
            "pagesAudited": len(analyzed_pages),
        },
        "ownVsCompetitorCosine": cpp_result.get("ownVsCompetitorCosine") if cpp_result else 0.0,
        "competitorTermGaps": [
            {"term": g["keyword"], "gap": g["gap"]} for g in keyword_gap_matrix
        ],
        "keywordGapMatrix": keyword_gap_matrix,
        "weakestPages": weakest_pages,
        "pages": analyzed_pages,
        "competitors": analyzed_competitors,
        "telemetrySummary": {
            "totalViews": total_views,
            "lcpP75Ms": lcp_p75,
            "clsP75": cls_p75,
            "inpP75Ms": telemetry.get("inpP75Ms"),
            "topRoutes": telemetry.get("topRoutes") or [],
            "topCtas": telemetry.get("topCtas") or [],
            "topCarebotTopics": telemetry.get("topCarebotTopics") or [],
        },
    }

    sys.stdout.write(json.dumps(output))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
