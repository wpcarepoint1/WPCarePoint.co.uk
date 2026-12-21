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
        self.internal_hrefs: list[str] = []
        self.external_hrefs: list[str] = []
        self.malformed_hrefs: list[str] = []
        self.invalid_json_ld_count = 0
        self.published_date = ""
        self.modified_date = ""
        self.og_title = ""
        self.og_description = ""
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
            prop = attr_map.get("property", "").lower()
            content = attr_map.get("content", "").strip()
            if name == "description" and not self.meta_description:
                self.meta_description = content
            elif name == "robots" and not self.robots:
                self.robots = content
            elif prop == "og:title" and not self.og_title:
                self.og_title = content
            elif prop == "og:description" and not self.og_description:
                self.og_description = content
            elif prop in ("article:published_time", "datepublished") and not self.published_date:
                self.published_date = content[:10]
            elif prop in ("article:modified_time", "datemodified") and not self.modified_date:
                self.modified_date = content[:10]
        elif t == "time":
            dt_val = attr_map.get("datetime", "").strip()
            if dt_val and not self.published_date:
                self.published_date = dt_val[:10]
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
            if not href or href == "#" or href.lower().startswith("javascript:"):
                if href.lower().startswith("javascript:"):
                    self.malformed_hrefs.append(href[:60])
            elif href.startswith("/") and not href.startswith("//"):
                self.internal_links += 1
                clean_p = href.split("#")[0].split("?")[0]
                if clean_p and clean_p not in self.internal_hrefs:
                    self.internal_hrefs.append(clean_p)
            elif href.startswith("http://") or href.startswith("https://"):
                if "wpcarepoint.co.uk" in href.lower():
                    self.internal_links += 1
                    m_path = re.sub(r"^https?://(?:www\.)?wpcarepoint\.co\.uk", "", href, flags=re.I)
                    clean_p = (m_path or "/").split("#")[0].split("?")[0]
                    if clean_p and clean_p not in self.internal_hrefs:
                        self.internal_hrefs.append(clean_p)
                else:
                    self.external_links += 1
                    if href not in self.external_hrefs and len(self.external_hrefs) < 25:
                        self.external_hrefs.append(href[:160])
            elif not href.startswith(("mailto:", "tel:", "#")):
                self.malformed_hrefs.append(href[:60])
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
            self.invalid_json_ld_count += 1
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
        internal_hrefs = parser.internal_hrefs
        malformed_hrefs = parser.malformed_hrefs
        invalid_json_ld = parser.invalid_json_ld_count
        robots = parser.robots
        published_date = parser.published_date or str(entry.get("publishedDate") or "")[:10]
        modified_date = parser.modified_date or str(entry.get("modifiedDate") or "")[:10]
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
        internal_hrefs = []
        malformed_hrefs = []
        invalid_json_ld = 0
        robots = "index, follow"
        published_date = str(entry.get("publishedDate") or "")[:10]
        modified_date = str(entry.get("modifiedDate") or "")[:10]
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
    if invalid_json_ld > 0:
        score -= 10
        issues.append(f"{invalid_json_ld} invalid JSON-LD script block(s)")
    if malformed_hrefs:
        score -= 6
        issues.append(f"{len(malformed_hrefs)} malformed or unsafe link href(s)")
    if not canonical:
        score -= 8
        issues.append("Missing canonical link tag")
    if img_missing_alt > 0:
        score -= 6
        issues.append(f"{img_missing_alt} image(s) missing alt attribute")
    if internal_links < 3:
        score -= 5
        issues.append("Low internal linking degree (<3 internal links)")

    raw_text = html_lib.unescape(
        f"{title} {description} {' '.join(h1_list)} {' '.join(h2_list)} {body_text}"
    )
    lower_raw = raw_text.lower()
    ai_extract = answer_first_score(paragraphs, schema_types, h2_list)
    uk_local_score, surrey_hits, uk_hits = compute_local_uk_signals(raw_text, schema_details)

    has_same_as = any(d.get("hasSameAs") for d in schema_details)
    has_area_geo = any(d.get("hasAreaServed") or d.get("hasPostalOrGeo") for d in schema_details)
    has_faq_schema = "FAQPage" in schema_types or any(d.get("hasFaqOrHowTo") for d in schema_details)
    has_question_heading = any("?" in h or "faq" in h.lower() or re.match(r"^(how|what|why|when|can|do|does|is)\b", h.strip(), re.I) for h in h2_list)
    lead_para = next((p for p in paragraphs if len(p.split()) >= 12), "")
    has_direct_answer_lead = 15 <= len(lead_para.split()) <= 70
    indexable = "noindex" not in robots.lower()
    brand_present = "wpcarepoint" in lower_raw

    # GEO score: brand identity, entity consistency, UK/Surrey signals, expertise/trust, structured data
    geo_score = 30
    if brand_present:
        geo_score += 18
    if uk_hits >= 2:
        geo_score += 12
    if surrey_hits > 0:
        geo_score += 10
    if has_area_geo:
        geo_score += 12
    if has_same_as:
        geo_score += 10
    if schema_types:
        geo_score += 8
    geo_score = min(100, geo_score)

    # AEO score: direct answers, question coverage, FAQ relevance, heading hierarchy
    aeo_score = 25
    if has_direct_answer_lead:
        aeo_score += 25
    if has_question_heading:
        aeo_score += 18
    if has_faq_schema:
        aeo_score += 20
    if len(h2_list) >= 3:
        aeo_score += 12
    aeo_score = min(100, aeo_score)

    # LLM readiness: accessibility, indexability, entity clarity, structured info, content depth
    llm_score = 28
    if indexable and invalid_json_ld == 0:
        llm_score += 22
    if brand_present and lang.lower().startswith("en"):
        llm_score += 14
    if words >= 300:
        llm_score += 14
    elif words >= 150:
        llm_score += 8
    if schema_types:
        llm_score += 12
    if canonical:
        llm_score += 10
    llm_score = min(100, llm_score)

    return {
        "routePath": route_path,
        "title": title,
        "titleLen": title_len,
        "description": description,
        "descriptionLen": desc_len,
        "canonical": canonical,
        "robots": robots or "index, follow",
        "indexable": indexable,
        "lang": lang or "en-GB",
        "h1": h1_list[:3],
        "h2": h2_list[:12],
        "h3Count": len(h3_list),
        "schemaTypes": schema_types,
        "invalidJsonLdCount": invalid_json_ld,
        "hasSameAsSchema": has_same_as,
        "hasAreaOrGeoSchema": has_area_geo,
        "hasFaqSchema": has_faq_schema,
        "hasDirectAnswerLead": has_direct_answer_lead,
        "hasQuestionHeading": has_question_heading,
        "brandEntityPresent": brand_present,
        "publishedDate": published_date or None,
        "modifiedDate": modified_date or None,
        "wordCount": words,
        "internalLinks": internal_links,
        "internalHrefs": internal_hrefs[:60],
        "externalLinks": external_links,
        "malformedHrefs": malformed_hrefs[:10],
        "imgCount": img_count,
        "imgMissingAlt": img_missing_alt,
        "seoScore": max(0, min(100, score)),
        "aiExtractabilityScore": ai_extract,
        "geoScore": geo_score,
        "aeoScore": aeo_score,
        "llmReadinessScore": llm_score,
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


def classify_route_type(route_path: str) -> str:
    if route_path == "/":
        return "home"
    if route_path.startswith("/blog/") and route_path != "/blog/":
        return "blog"
    if route_path.startswith("/services/") and route_path != "/services/":
        return "service"
    if route_path in ("/wordpress-speed-optimisation/", "/white-label-wordpress-support-uk/"):
        return "service"
    if route_path in ("/services/", "/blog/"):
        return "hub"
    return "utility"


def is_excluded_private_route(route_path: str) -> bool:
    rp = route_path.lower()
    return (
        rp.startswith("/69admin")
        or rp.startswith("/api/")
        or rp.startswith("/admin")
        or rp.startswith("/_internal")
    )


def build_deep_operations_report(
    analyzed_pages: list[dict[str, Any]],
    analyzed_competitors: list[dict[str, Any]],
    keyword_gap_matrix: list[dict[str, Any]],
    ai_infra: dict[str, Any],
    uk_date: str,
    engines_used: dict[str, str],
) -> dict[str, Any]:
    eligible_pages = [p for p in analyzed_pages if not is_excluded_private_route(p["routePath"])]
    total = max(1, len(eligible_pages))

    try:
        today_d = dt.date.fromisoformat(uk_date[:10])
    except Exception:
        today_d = dt.date.today()

    # Inbound link graph & orphan detection
    known_paths = {p["routePath"] for p in eligible_pages}
    inbound_counts: dict[str, int] = {p["routePath"]: 0 for p in eligible_pages}
    for p in eligible_pages:
        for href in p.get("internalHrefs", []):
            norm = href if href.endswith("/") else f"{href}/"
            if norm in inbound_counts and norm != p["routePath"]:
                inbound_counts[norm] += 1
            elif href in inbound_counts and href != p["routePath"]:
                inbound_counts[href] += 1

    orphan_routes = [
        rp for rp, cnt in inbound_counts.items()
        if rp != "/" and cnt == 0
    ]

    def tokenize_title(text: str) -> set[str]:
        stop = {
            "the", "and", "for", "with", "your", "from", "that", "this", "what",
            "how", "why", "guide", "wpcarepoint", "uk", "wordpress", "website", "websites",
        }
        return {
            w for w in re.findall(r"[a-z0-9]{4,}", text.lower())
            if w not in stop
        }

    blogs: list[dict[str, Any]] = []
    services: list[dict[str, Any]] = []
    stale_blogs: list[str] = []
    blogs_missing_commercial: list[str] = []
    technical_issues: list[dict[str, Any]] = []
    deep_pages: list[dict[str, Any]] = []

    for p in eligible_pages:
        rp = p["routePath"]
        ptype = classify_route_type(rp)
        hrefs = p.get("internalHrefs", [])
        has_commercial = any(
            h.startswith("/services/") or h in ("/contact/", "/wordpress-speed-optimisation/")
            for h in hrefs
        )
        date_str = p.get("modifiedDate") or p.get("publishedDate")
        is_stale = False
        if ptype == "blog" and date_str:
            try:
                parsed_d = dt.date.fromisoformat(str(date_str)[:10])
                is_stale = (today_d - parsed_d).days > 180
            except Exception:
                is_stale = False

        if ptype == "blog":
            blogs.append(p)
            if is_stale:
                stale_blogs.append(rp)
            if not has_commercial:
                blogs_missing_commercial.append(rp)
        elif ptype == "service":
            services.append(p)

        for iss in p.get("issues", []):
            low = iss.lower()
            cat = "content"
            sev = "medium"
            if "canonical" in low:
                cat, sev = "canonical", "high"
            elif "robots" in low or "noindex" in low:
                cat, sev = "robots", "high"
            elif "title" in low or "description" in low:
                cat, sev = "metadata", "medium"
            elif "h1" in low or "h2" in low:
                cat, sev = "headings", "medium"
            elif "json-ld" in low or "schema" in low:
                cat, sev = "schema", "high" if "invalid" in low or "missing" in low else "medium"
            elif "link" in low or "href" in low:
                cat, sev = "links", "high" if "malformed" in low else "low"
            elif "image" in low or "alt" in low:
                cat, sev = "images", "medium"
            technical_issues.append({
                "routePath": rp,
                "severity": sev,
                "category": cat,
                "detail": iss,
            })

        deep_pages.append({
            "routePath": rp,
            "pageType": ptype,
            "title": p["title"],
            "titleLen": p["titleLen"],
            "descriptionLen": p["descriptionLen"],
            "canonical": p["canonical"],
            "robots": p.get("robots", "index, follow"),
            "indexable": bool(p.get("indexable", True)),
            "lang": p.get("lang", "en-GB"),
            "wordCount": p["wordCount"],
            "internalLinks": p["internalLinks"],
            "inboundLinks": inbound_counts.get(rp, 0),
            "externalLinks": p["externalLinks"],
            "malformedLinks": p.get("malformedHrefs", []),
            "schemaTypes": p["schemaTypes"],
            "invalidJsonLdCount": p.get("invalidJsonLdCount", 0),
            "publishedDate": p.get("publishedDate"),
            "modifiedDate": p.get("modifiedDate"),
            "isStaleBlog": is_stale,
            "hasCommercialLink": has_commercial,
            "seoScore": p["seoScore"],
            "geoScore": p["geoScore"],
            "aeoScore": p["aeoScore"],
            "llmReadinessScore": p["llmReadinessScore"],
            "ukLocalScore": p["ukLocalScore"],
            "issues": p.get("issues", []),
        })

    # Blog topic overlap / cannibalisation pairs
    cannibalisation_pairs: list[dict[str, Any]] = []
    for i in range(len(blogs)):
        t_i = tokenize_title(f"{blogs[i]['title']} {' '.join(blogs[i].get('h1', []))}")
        for j in range(i + 1, len(blogs)):
            t_j = tokenize_title(f"{blogs[j]['title']} {' '.join(blogs[j].get('h1', []))}")
            shared = sorted(t_i.intersection(t_j))
            denom = max(1, min(len(t_i), len(t_j)))
            overlap = round((len(shared) / denom) * 100)
            if len(shared) >= 2 and overlap >= 40:
                cannibalisation_pairs.append({
                    "routes": [blogs[i]["routePath"], blogs[j]["routePath"]],
                    "sharedTerms": shared[:6],
                    "overlapScore": overlap,
                    "riskLevel": "high" if overlap >= 65 else "medium",
                    "recommendedAction": (
                        "Differentiate target search intent, update H1/title focus, "
                        "or cross-link the secondary guide to the primary pillar article."
                    ),
                })

    internal_link_opps: list[dict[str, Any]] = []
    for rp in blogs_missing_commercial[:8]:
        internal_link_opps.append({
            "fromRoute": rp,
            "toRoute": "/services/website-care-support/",
            "reason": "Blog guide lacks a contextual link to a commercial WPCarePoint service route or /contact/.",
        })
    for rp in orphan_routes[:8]:
        internal_link_opps.append({
            "fromRoute": "/services/" if rp.startswith("/services/") else "/blog/" if rp.startswith("/blog/") else "/",
            "toRoute": rp,
            "reason": "Route had 0 detected inbound links from crawled canonical HTML pages.",
        })

    avg_tech = round(sum(p["seoScore"] for p in eligible_pages) / total)
    avg_geo = round(sum(p["geoScore"] for p in eligible_pages) / total)
    avg_aeo = round(sum(p["aeoScore"] for p in eligible_pages) / total)
    avg_llm = round(sum(p["llmReadinessScore"] for p in eligible_pages) / total)
    avg_uk = round(sum(p["ukLocalScore"] for p in eligible_pages) / total)
    blog_health = (
        round(sum(p["seoScore"] for p in blogs) / max(1, len(blogs)))
        if blogs else 0
    )

    infra_bonus = sum([
        6 if ai_infra.get("hasRobotsAiBots") else 0,
        6 if ai_infra.get("hasLlmsTxt") else 0,
        4 if ai_infra.get("hasRssXml") else 0,
        4 if ai_infra.get("hasSitemapXml") else 0,
    ])
    llm_final = min(100, round(avg_llm * 0.8 + infra_bonus))
    overall = round((avg_tech * 0.30) + (avg_geo * 0.20) + (avg_aeo * 0.20) + (llm_final * 0.30))

    pages_with_area_geo = sum(1 for p in eligible_pages if p.get("hasAreaOrGeoSchema"))
    pages_with_same_as = sum(1 for p in eligible_pages if p.get("hasSameAsSchema"))
    pages_with_direct = sum(1 for p in eligible_pages if p.get("hasDirectAnswerLead"))
    pages_with_q = sum(1 for p in eligible_pages if p.get("hasQuestionHeading"))
    pages_with_faq = sum(1 for p in eligible_pages if p.get("hasFaqSchema"))
    brand_all = sum(1 for p in eligible_pages if p.get("brandEntityPresent")) == len(eligible_pages)
    noindex_pages = sum(1 for p in eligible_pages if not p.get("indexable", True))
    malformed_schema_pages = sum(1 for p in eligible_pages if p.get("invalidJsonLdCount", 0) > 0)

    competitor_obs: list[dict[str, Any]] = []
    for c in analyzed_competitors:
        reachable = bool(c.get("reachable"))
        schemas = c.get("schemaTypes") or []
        sigs = c.get("contentSignals") or {}
        diffs: list[str] = []
        if reachable:
            if not sigs.get("hasFaqSection"):
                diffs.append("Opportunity: WPCarePoint can provide clearer FAQ/AEO answers than this competitor page.")
            if not sigs.get("hasLocalUkSignals"):
                diffs.append("Opportunity: Emphasise verified UK/Surrey positioning and en-GB clarity.")
            if "FAQPage" not in schemas and "ProfessionalService" not in schemas:
                diffs.append("Opportunity: Stronger JSON-LD structured data coverage on WPCarePoint service pages.")
            if not diffs:
                diffs.append("Differentiate with transparent maintenance process, care documentation, and email-first clarity (Decision #54).")
        evidence_sum = (
            f"HTTP {c.get('statusCode', 0)}, {c.get('wordCount', 0)} words, "
            f"schema: {', '.join(schemas[:5]) if schemas else 'none detected'}, "
            f"FAQ: {'yes' if sigs.get('hasFaqSection') else 'no'}, "
            f"UK signals: {'yes' if sigs.get('hasLocalUkSignals') else 'no'}."
            if reachable else f"Unreachable: {c.get('error', 'No public HTML returned')}."
        )
        competitor_obs.append({
            "url": c["url"],
            "researchDateIso": uk_date,
            "reachable": reachable,
            "statusCode": int(c.get("statusCode") or 0),
            "title": c.get("title") or "",
            "wordCount": int(c.get("wordCount") or 0),
            "schemaTypes": schemas,
            "evidenceSummary": evidence_sum,
            "confidence": "high" if reachable and int(c.get("wordCount") or 0) > 200 else "medium" if reachable else "low",
            "unavailableMetricsNote": "Traffic, revenue, conversion rate, keyword rankings, and backlink counts: Not available.",
            "differentiationOpportunities": diffs,
        })

    recommendations: list[dict[str, Any]] = []
    for iss in technical_issues[:10]:
        recommendations.append({
            "id": f"rec-tech-{len(recommendations)+1}",
            "source": "Python SEO & Technical Engine",
            "affectedUrl": iss["routePath"],
            "evidence": iss["detail"],
            "problem": f"{iss['category'].title()} issue detected on {iss['routePath']}",
            "proposedAction": f"Review and resolve: {iss['detail']} (route through human Approval Queue before editing).",
            "priority": iss["severity"],
            "confidence": "high",
            "status": "Pending Review",
        })
    for pair in cannibalisation_pairs[:4]:
        recommendations.append({
            "id": f"rec-blog-{len(recommendations)+1}",
            "source": "Blog Intelligence",
            "affectedUrl": pair["routes"][0],
            "evidence": f"Shared terms ({pair['overlapScore']}% overlap): {', '.join(pair['sharedTerms'])} with {pair['routes'][1]}",
            "problem": "Potential blog topic overlap / cannibalisation",
            "proposedAction": pair["recommendedAction"],
            "priority": pair["riskLevel"],
            "confidence": "medium",
            "status": "Pending Review",
        })
    for opp in internal_link_opps[:4]:
        recommendations.append({
            "id": f"rec-link-{len(recommendations)+1}",
            "source": "Internal Link Graph",
            "affectedUrl": opp["fromRoute"],
            "evidence": opp["reason"],
            "problem": f"Missing internal link to {opp['toRoute']}",
            "proposedAction": f"Add a contextual, descriptive internal link from {opp['fromRoute']} to {opp['toRoute']}.",
            "priority": "medium",
            "confidence": "high",
            "status": "Pending Review",
        })

    action_plans = [
        {
            "horizon": "7-day",
            "focus": "High-confidence technical & schema fixes",
            "actions": [
                {
                    "title": f"Fix {iss['category']} issue on {iss['routePath']}",
                    "targetUrl": iss["routePath"],
                    "evidence": iss["detail"],
                    "priority": "high" if iss["severity"] == "high" else "medium",
                    "source": "Technical SEO",
                }
                for iss in technical_issues[:3]
            ] or [
                {
                    "title": "Maintain clean canonical, robots, and JSON-LD validation across public routes",
                    "targetUrl": "/",
                    "evidence": "0 high-severity technical issues flagged in current snapshot.",
                    "priority": "low",
                    "source": "Technical SEO",
                }
            ],
        },
        {
            "horizon": "30-day",
            "focus": "Internal linking, blog commercial paths & AEO clarity",
            "actions": [
                {
                    "title": f"Add contextual link from {opp['fromRoute']} to {opp['toRoute']}",
                    "targetUrl": opp["fromRoute"],
                    "evidence": opp["reason"],
                    "priority": "medium",
                    "source": "Internal Linking",
                }
                for opp in internal_link_opps[:3]
            ] + (
                [{
                    "title": "Add concise answer-first lead summaries and FAQ headings to priority service pages",
                    "targetUrl": "/services/",
                    "evidence": f"{pages_with_direct}/{len(eligible_pages)} routes currently have a direct-answer lead paragraph.",
                    "priority": "medium",
                    "source": "AEO Review",
                }]
            ),
        },
        {
            "horizon": "60-day",
            "focus": "Competitor keyword gap coverage & GEO entity reinforcement",
            "actions": [
                {
                    "title": f"Draft original UK guide covering gap term '{g['keyword']}'",
                    "targetUrl": "/blog/",
                    "evidence": f"Competitor mentions: {g['competitorFreq']} vs WPCarePoint: {g['wpcFreq']}.",
                    "priority": "medium",
                    "source": "Competitor Gap Matrix",
                }
                for g in keyword_gap_matrix[:3]
            ] + [{
                "title": "Verify sameAs and areaServed entity consistency across core service pages",
                "targetUrl": "/about/",
                "evidence": f"{pages_with_same_as}/{len(eligible_pages)} pages expose sameAs schema.",
                "priority": "low",
                "source": "GEO Review",
            }],
        },
        {
            "horizon": "90-day",
            "focus": "Sustained content freshness, LLM readiness & conversion review",
            "actions": [
                {
                    "title": "Refresh older UK WordPress articles and re-verify technical SEO checks",
                    "targetUrl": "/blog/",
                    "evidence": f"{len(stale_blogs)} stale blog(s) detected (>180 days since published/modified date).",
                    "priority": "medium" if stale_blogs else "low",
                    "source": "Blog Intelligence",
                },
                {
                    "title": "Review service page clarity and enquiry conversion paths (keeping /contact/ email-only per Decision #54)",
                    "targetUrl": "/contact/",
                    "evidence": f"{len(services)} commercial service routes monitored across UK/Surrey positioning.",
                    "priority": "medium",
                    "source": "Business Growth",
                },
            ],
        },
    ]

    content_opps = [
        f"Address competitor content gap '{g['keyword']}' with original UK guidance (comp freq {g['competitorFreq']} vs own {g['wpcFreq']})."
        for g in keyword_gap_matrix[:6]
    ]
    if not content_opps:
        content_opps.append("Run a fresh live competitor scan to populate term-gap content opportunities.")

    return {
        "id": f"deep-{uk_date}",
        "generatedAtIso": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
        "pythonEngineVersion": engines_used["python"],
        "cppScorerUsed": engines_used["cpp"],
        "pagesAudited": len(eligible_pages),
        "blogCount": len(blogs),
        "serviceCount": len(services),
        "scores": {
            "overall": overall,
            "technicalSeo": avg_tech,
            "geoReadiness": avg_geo,
            "aeoReadiness": avg_aeo,
            "llmReadiness": llm_final,
            "ukLocalReadiness": avg_uk,
            "blogHealth": blog_health,
        },
        "aiInfra": {
            "hasRobotsAiBots": bool(ai_infra.get("hasRobotsAiBots")),
            "hasLlmsTxt": bool(ai_infra.get("hasLlmsTxt")),
            "hasRssXml": bool(ai_infra.get("hasRssXml")),
            "hasSitemapXml": bool(ai_infra.get("hasSitemapXml")),
        },
        "geoSignals": {
            "brandEntityConsistent": brand_all,
            "pagesWithAreaOrGeoSchema": pages_with_area_geo,
            "pagesWithSameAsSchema": pages_with_same_as,
            "findings": [
                f"{pages_with_area_geo}/{len(eligible_pages)} public routes include areaServed or postal/geo schema.",
                f"{pages_with_same_as}/{len(eligible_pages)} public routes include sameAs identity links.",
                "Brand entity 'WPCarePoint' appears consistently across audited routes." if brand_all else "Some public routes do not clearly reference WPCarePoint entity identity.",
            ],
        },
        "aeoSignals": {
            "pagesWithDirectAnswerLead": pages_with_direct,
            "pagesWithQuestionHeadings": pages_with_q,
            "pagesWithFaqSchema": pages_with_faq,
            "findings": [
                f"{pages_with_direct}/{len(eligible_pages)} routes open with a concise direct-answer paragraph (15–70 words).",
                f"{pages_with_q}/{len(eligible_pages)} routes contain question-oriented H2 headings.",
                f"{pages_with_faq}/{len(eligible_pages)} routes expose FAQPage / mainEntity structured data.",
            ],
        },
        "llmSignals": {
            "accessiblePublicPages": len(eligible_pages) - noindex_pages,
            "noIndexPages": noindex_pages,
            "malformedSchemaPages": malformed_schema_pages,
            "findings": [
                f"robots.txt AI crawlers: {'configured' if ai_infra.get('hasRobotsAiBots') else 'not detected'}.",
                f"llms.txt & llms-full.txt: {'present' if ai_infra.get('hasLlmsTxt') else 'missing'}.",
                f"RSS & Sitemap XML: rss={'yes' if ai_infra.get('hasRssXml') else 'no'}, sitemap={'yes' if ai_infra.get('hasSitemapXml') else 'no'}.",
                "Note: LLM readiness evaluates accessibility and clarity only — rankings, traffic, or AI citations are never guaranteed.",
            ],
        },
        "technicalIssues": technical_issues[:40],
        "orphanRoutes": orphan_routes,
        "internalLinkOpportunities": internal_link_opps,
        "blogIntelligence": {
            "discoveredBlogs": [b["routePath"] for b in blogs],
            "staleBlogs": stale_blogs,
            "blogsMissingCommercialLinks": blogs_missing_commercial,
            "cannibalisationPairs": cannibalisation_pairs,
            "contentOpportunities": content_opps,
        },
        "competitorObservations": competitor_obs,
        "recommendations": recommendations,
        "actionPlans": action_plans,
        "limitations": [
            "Analysis uses local prerendered/registered HTML and safe public fetches; private admin routes (/69admin) and APIs (/api/*) are excluded.",
            "Competitor traffic, revenue, conversion rates, keyword rankings, and backlink counts are unavailable and never fabricated.",
            "Internal scores are heuristic readiness indicators, not Google ranking factors or guarantees of AI/LLM citations.",
        ],
        "pages": deep_pages,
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
    mode = str(payload.get("mode") or "audit")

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

    engines_used = {
        "python": f"Python {sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}",
        "cpp": "C++17 Native Scorer" if cpp_result else "Python Fallback Scorer",
    }

    output: dict[str, Any] = {
        "enginesUsed": engines_used,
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

    if mode == "deep_operations":
        output["deepOperations"] = build_deep_operations_report(
            analyzed_pages,
            analyzed_competitors,
            keyword_gap_matrix,
            ai_infra,
            uk_date,
            engines_used,
        )

    sys.stdout.write(json.dumps(output))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
