// High-speed C++17 Text, TF-IDF, Cosine Similarity, Keyword Gap & Readability Scorer
// Invoked by server/advisor/seo_agent.py via stdin/stdout line protocol (zero external deps).
// Input lines:
//   DOC\t<role:own|comp>\t<id>\t<text>
// Output:
//   Compact JSON with per-doc metrics, per-doc top terms, own vs competitor term frequency matrix, and similarity.

#include <algorithm>
#include <cctype>
#include <cmath>
#include <iostream>
#include <sstream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

struct DocStats {
  std::string role;
  std::string id;
  int word_count = 0;
  int sentence_count = 0;
  int syllable_count = 0;
  double flesch_reading_ease = 0.0;
  std::unordered_map<std::string, int> tf;
};

static const std::unordered_set<std::string>& stop_words() {
  static const std::unordered_set<std::string> sw = {
      "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "do",
      "for", "from", "get", "has", "have", "how", "if", "in", "into", "is",
      "it", "its", "more", "most", "new", "not", "of", "on", "one", "or",
      "our", "out", "over", "per", "she", "so", "than", "that", "the",
      "their", "them", "then", "there", "these", "they", "this", "to",
      "up", "us", "use", "using", "was", "we", "were", "what", "when",
      "where", "which", "who", "why", "will", "with", "you", "your",
      "about", "all", "also", "any", "been", "being", "both", "could",
      "each", "even", "here", "just", "like", "made", "make", "many",
      "may", "much", "must", "need", "only", "other", "own", "same",
      "should", "some", "such", "take", "well", "work", "would", "site",
      "page", "pages", "click", "read", "view", "home", "cookie", "cookies",
      "privacy", "policy", "terms", "rights", "reserved", "menu", "skip"
  };
  return sw;
}

static bool is_vowel(char c) {
  return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u' || c == 'y';
}

static int estimate_syllables(const std::string& w) {
  if (w.empty()) return 0;
  if (w.size() <= 3) return 1;
  int count = 0;
  bool prev_v = false;
  for (size_t i = 0; i < w.size(); ++i) {
    bool v = is_vowel(w[i]);
    if (v && !prev_v) ++count;
    prev_v = v;
  }
  if (w.back() == 'e' && w.size() > 3 && count > 1) {
    --count;
  }
  return std::max(1, count);
}

static std::string json_escape(const std::string& s) {
  std::string out;
  out.reserve(s.size() + 8);
  for (unsigned char c : s) {
    switch (c) {
      case '"': out += "\\\""; break;
      case '\\': out += "\\\\"; break;
      case '\b': out += "\\b"; break;
      case '\f': out += "\\f"; break;
      case '\n': out += "\\n"; break;
      case '\r': out += "\\r"; break;
      case '\t': out += "\\t"; break;
      default:
        if (c < 0x20) {
          out += ' ';
        } else {
          out += static_cast<char>(c);
        }
    }
  }
  return out;
}

static DocStats analyze_text(const std::string& role, const std::string& id, const std::string& text) {
  DocStats d;
  d.role = role;
  d.id = id;

  const auto& sw = stop_words();
  std::string current;
  int sentences = 0;

  auto flush_word = [&]() {
    if (current.empty()) return;
    ++d.word_count;
    d.syllable_count += estimate_syllables(current);
    if (current.size() >= 3 && sw.find(current) == sw.end()) {
      ++d.tf[current];
    }
    current.clear();
  };

  for (unsigned char uc : text) {
    if (uc == '.' || uc == '!' || uc == '?') {
      ++sentences;
    }
    if (std::isalnum(uc)) {
      current.push_back(static_cast<char>(std::tolower(uc)));
    } else {
      flush_word();
    }
  }
  flush_word();

  d.sentence_count = std::max(1, sentences);
  int words = std::max(1, d.word_count);
  double asl = static_cast<double>(words) / static_cast<double>(d.sentence_count);
  double asw = static_cast<double>(std::max(words, d.syllable_count)) / static_cast<double>(words);
  double fre = 206.835 - (1.015 * asl) - (84.6 * asw);
  d.flesch_reading_ease = std::max(0.0, std::min(100.0, fre));
  return d;
}

int main() {
  std::ios::sync_with_stdio(false);
  std::cin.tie(nullptr);

  std::vector<DocStats> docs;
  std::string line;
  while (std::getline(std::cin, line)) {
    if (line.rfind("DOC\t", 0) != 0) continue;
    size_t p1 = 4;
    size_t p2 = line.find('\t', p1);
    if (p2 == std::string::npos) continue;
    size_t p3 = line.find('\t', p2 + 1);
    if (p3 == std::string::npos) continue;
    std::string role = line.substr(p1, p2 - p1);
    std::string id = line.substr(p2 + 1, p3 - (p2 + 1));
    std::string text = line.substr(p3 + 1);
    docs.push_back(analyze_text(role, id, text));
  }

  std::unordered_map<std::string, int> df;
  std::unordered_map<std::string, int> own_tf;
  std::unordered_map<std::string, int> comp_tf;

  for (const auto& d : docs) {
    for (const auto& kv : d.tf) {
      ++df[kv.first];
      if (d.role == "own") {
        own_tf[kv.first] += kv.second;
      } else if (d.role == "comp") {
        comp_tf[kv.first] += kv.second;
      }
    }
  }

  double n_docs = static_cast<double>(std::max<size_t>(1, docs.size()));
  auto tfidf_vec = [&](const std::unordered_map<std::string, int>& counts) {
    std::unordered_map<std::string, double> v;
    for (const auto& kv : counts) {
      double idf = std::log((n_docs + 1.0) / (static_cast<double>(df[kv.first]) + 1.0)) + 1.0;
      v[kv.first] = (1.0 + std::log(static_cast<double>(kv.second))) * idf;
    }
    return v;
  };

  auto own_vec = tfidf_vec(own_tf);
  auto comp_vec = tfidf_vec(comp_tf);

  auto cosine = [](const std::unordered_map<std::string, double>& a,
                   const std::unordered_map<std::string, double>& b) -> double {
    if (a.empty() || b.empty()) return 0.0;
    double dot = 0.0, na = 0.0, nb = 0.0;
    for (const auto& kv : a) {
      na += kv.second * kv.second;
      auto it = b.find(kv.first);
      if (it != b.end()) dot += kv.second * it->second;
    }
    for (const auto& kv : b) nb += kv.second * kv.second;
    if (na <= 0.0 || nb <= 0.0) return 0.0;
    return dot / (std::sqrt(na) * std::sqrt(nb));
  };

  double own_vs_comp_similarity = cosine(own_vec, comp_vec);

  struct GapItem {
    std::string term;
    int comp_freq;
    int own_freq;
    int gap;
  };
  std::vector<GapItem> comp_gap;
  for (const auto& kv : comp_tf) {
    int own_c = 0;
    auto it = own_tf.find(kv.first);
    if (it != own_tf.end()) own_c = it->second;
    if (kv.second >= 2 && kv.second > own_c) {
      comp_gap.push_back({kv.first, kv.second, own_c, kv.second - own_c});
    }
  }
  std::sort(comp_gap.begin(), comp_gap.end(), [](const GapItem& x, const GapItem& y) {
    if (x.gap != y.gap) return x.gap > y.gap;
    return x.comp_freq > y.comp_freq;
  });
  if (comp_gap.size() > 18) comp_gap.resize(18);

  std::cout << "{\"engine\":\"cpp17\",\"docCount\":" << docs.size()
            << ",\"ownVsCompetitorCosine\":" << std::round(own_vs_comp_similarity * 1000.0) / 1000.0
            << ",\"docs\":[";
  for (size_t i = 0; i < docs.size(); ++i) {
    const auto& d = docs[i];
    if (i > 0) std::cout << ",";
    std::vector<std::pair<std::string, int>> top_terms(d.tf.begin(), d.tf.end());
    std::sort(top_terms.begin(), top_terms.end(), [](const auto& a, const auto& b) {
      return a.second > b.second;
    });
    if (top_terms.size() > 10) top_terms.resize(10);

    std::cout << "{\"role\":\"" << json_escape(d.role) << "\""
              << ",\"id\":\"" << json_escape(d.id) << "\""
              << ",\"words\":" << d.word_count
              << ",\"sentences\":" << d.sentence_count
              << ",\"flesch\":" << std::round(d.flesch_reading_ease * 10.0) / 10.0
              << ",\"topTerms\":[";
    for (size_t j = 0; j < top_terms.size(); ++j) {
      if (j > 0) std::cout << ",";
      std::cout << "{\"term\":\"" << json_escape(top_terms[j].first) << "\",\"count\":" << top_terms[j].second << "}";
    }
    std::cout << "]}";
  }
  std::cout << "],\"competitorTermGaps\":[";
  for (size_t i = 0; i < comp_gap.size(); ++i) {
    if (i > 0) std::cout << ",";
    std::cout << "{\"term\":\"" << json_escape(comp_gap[i].term)
              << "\",\"gap\":" << comp_gap[i].gap
              << ",\"compFreq\":" << comp_gap[i].comp_freq
              << ",\"ownFreq\":" << comp_gap[i].own_freq << "}";
  }
  std::cout << "]}\n";
  return 0;
}
