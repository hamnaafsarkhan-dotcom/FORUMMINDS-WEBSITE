"""Apply the approved category-page layout (see HANDOFF section 18) to one page.
Usage: python3 -I catbuild.py <site-root> <config.json>"""
import json, re, sys, html as H, os
root, cfg = sys.argv[1], json.load(open(sys.argv[2]))
p = os.path.join(root, cfg["file"]); s = open(p).read()
COUNTRIES = "the UAE, Saudi Arabia, Qatar, Kuwait, Bahrain and Oman"
e = H.escape

s, n = re.subn(r'<p class="page-head__lede">.*?</p>', '<p class="page-head__lede">' + cfg["lede"] + '</p>', s, count=1, flags=re.S)
assert n == 1
s, n = re.subn(r'(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*(")',
               lambda m: m.group(1) + e(cfg["meta"]) + m.group(2), s)
assert n == 3, n

cards = "\n".join(f'''        <div class="card">
          <h3 style="font-size:1.05rem">{e(t)}</h3>
          <p style="font-size:0.875rem;margin-top:0.5rem">{e(d)}</p>
        </div>''' for t, d in cfg["skills"])
rows = "\n".join("            <tr>\n              <th scope=\"row\">" + e(r[0]) + "</th>\n" +
                 "".join(f"              <td>{e(c)}</td>\n" for c in r[1:]) + "            </tr>" for r in cfg["table"])
proof = "\n".join(f"          <li>{e(x)}</li>" for x in cfg["proof"])
faq_html = "\n".join(f'''            <details>
              <summary>{e(q)}</summary>
              <p>{e(a)}</p>
            </details>''' for q, a in cfg["faqs"])

new = f'''
  <section class="section section--panel">
    <div class="wrap">
      <div class="sec-head">
        <span class="eyebrow">{e(cfg.get("skills_eyebrow", "What your team will learn"))}</span>
        <h2>{e(cfg["skills_h2"])}</h2>
        <p class="measure">{e(cfg["skills_intro"])}</p>
      </div>
      <div class="grid grid--3">
{cards}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="sec-head">
        <span class="eyebrow">Delivery</span>
        <h2>{e(cfg["formats_h2"])}</h2>
        <p class="measure">The same content and facilitators in every format. Tell us how many delegates you have and where they sit, and we will recommend the option that costs you least.</p>
      </div>
      <div class="table-scroll">
        <table class="cmp">
          <caption class="visually-hidden">{e(cfg["formats_h2"])}: formats compared</caption>
          <thead>
            <tr>
              <th scope="col">&nbsp;</th>
              <th scope="col">Live online</th>
              <th scope="col">In person</th>
              <th scope="col">In-house</th>
            </tr>
          </thead>
          <tbody>
{rows}
          </tbody>
        </table>
      </div>
      <p style="margin-top:1rem;font-size:0.875rem"><a class="link-arw" href="training-formats.html">More about our training formats <span class="arw" aria-hidden="true">&rarr;</span></a></p>
    </div>
  </section>

  <section class="section section--panel">
    <div class="wrap">
      <div class="grid grid--2">
        <div>
          <span class="eyebrow">Why ForumMinds</span>
          <h2>{e(cfg["why_h2"])}</h2>
          <p class="measure">{e(cfg["why_intro"])}</p>
        </div>
        <ul class="tick-list" style="align-content:start">
{proof}
        </ul>
      </div>
    </div>
  </section>
'''
anchor = '''  <section class="section section--panel">
    <div class="wrap">
      <div class="grid grid--2">
        <div>
          <span class="eyebrow">Who this is for</span>'''
assert s.count(anchor) == 1
s = s.replace(anchor, new + "\n" + anchor.replace("section section--panel", "section", 1))

faq_section = f'''  <section class="section section--panel">
    <div class="wrap">
      <div class="grid grid--2">
        <div>
          <span class="eyebrow">Common questions</span>
          <h2>{e(cfg["faq_h2"])}</h2>
          <p class="measure">Anything else, email <a href="mailto:trainings@forumminds.com">trainings@forumminds.com</a>. We reply within one business day.</p>
        </div>
        <div class="faq" style="margin-top:0">
{faq_html}
        </div>
      </div>
    </div>
  </section>

'''
rel = '''  <section class="section">
    <div class="wrap">
      <div class="sec-head">
        <span class="eyebrow">Related areas</span>'''
assert s.count(rel) == 1
s = s.replace(rel, faq_section + rel)

ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
    {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in cfg["faqs"]]}
block = (f'<!-- FAQ structured data. It must say exactly what the "{cfg["faq_h2"]}"\n'
         '     section on this page says: edit both together. -->\n<script type="application/ld+json">\n' +
         json.dumps(ld, indent=2, ensure_ascii=False) + "\n</script>\n")
assert "FAQPage" not in s
i = s.index("<!-- prerender:crumbs-ld:start"); s = s[:i] + block + s[i:]
open(p, "w").write(s); print("built", cfg["file"])
