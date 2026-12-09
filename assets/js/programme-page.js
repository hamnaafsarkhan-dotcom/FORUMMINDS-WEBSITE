/* ==========================================================================
   ForumMinds — programme-page.js
   Powers the programme detail pages (programme-*.html).

   The written content on those pages (overview, objectives, agenda) is real
   HTML in the page itself. Everything factual that also appears elsewhere on
   the site (dates, duration, format, venue, level, fee, related programmes,
   Course structured data) comes from data/programmes.js, so a detail page
   can never disagree with the calendar or the catalogue.

   TWO PLACES USE THE BUILDERS BELOW
   1. tools/prerender.js runs them in Node and writes the result into each
      page's HTML, so search engines and AI tools that don't run JavaScript
      still see the dates, venue, price and Course data (SEO pass, Dec 2026).
   2. This file runs them again in the browser and redraws the same blocks,
      so the page is always right even if prerender was not re-run.
   Keep the builders free of `document` so both can use them.

   The page identifies itself with:  <body data-programme="piping-vibration">
   ========================================================================== */

var FMProgrammePage = (function () {
  "use strict";

  function fmtName(p) {
    var fmt = FM.format(p.format);
    return fmt ? fmt.name : p.format;
  }

  /* ------------------------------------------------------------------------
     Hero meta line: "7–9 Dec 2026 · 3 days · Live Online · Intermediate"
     ------------------------------------------------------------------------ */
  function metaHtml(p) {
    var bits = [
      FM.dateRange(p),
      p.days + " day" + (p.days === 1 ? "" : "s"),
      fmtName(p),
      FM.venueLabel(p),   /* null when it would just repeat the format */
      p.level
    ];
    return bits.filter(Boolean).map(function (b) {
      return "<span>" + FM.esc(b) + "</span>";
    }).join("");
  }

  /* ------------------------------------------------------------------------
     Enrolment panel
     ------------------------------------------------------------------------ */
  function enrolHtml(p) {
    var venue = FM.venueLabel(p);

    /* City venues are proposals, not bookings — say so where the venue is
       stated, rather than letting the row read as a confirmed fact. */
    var venueProposed = FM.venueIsProposed(p);
    var venueText = venue + (venueProposed ? " (proposed)" : "");

    var spec = [
      ["Dates", FM.dateRange(p)],
      ["Duration", p.days + " day" + (p.days === 1 ? "" : "s")],
      ["Format", fmtName(p)],
      /* Venue is dropped when it only repeats the format, e.g. Live Online */
      venue ? ["Venue", venueText] : null,
      ["Level", p.level],
      ["Facilitator", p.trainer],
      ["Fee", p.fee]
    ].filter(Boolean);

    return '<div class="enrol__head">' +
        '<span class="eyebrow">' +
          (p.startDate ? "Next session" : "Available on request") + "</span>" +
        '<span class="enrol__dates">' + FM.esc(FM.dateRange(p)) + "</span>" +
      "</div>" +
      '<div class="enrol__body">' +
        '<ul class="enrol__spec">' +
          spec.map(function (r) {
            return "<li><span class=\"k\">" + FM.esc(r[0]) + "</span>" +
                   "<span class=\"v\">" + FM.esc(r[1]) + "</span></li>";
          }).join("") +
        "</ul>" +
        '<a class="btn btn--primary btn--block" href="register.html?programme=' +
          encodeURIComponent(p.slug) + '">Register for this programme ' +
          '<span class="arw" aria-hidden="true">&rarr;</span></a>' +
        '<p class="enrol__note">No payment is taken online. We confirm availability ' +
          'and send a written quotation before anything is booked.</p>' +
        (venueProposed
          ? '<p class="enrol__note enrol__note--flag">The city shown is the ' +
            'proposed location. The exact venue is confirmed in writing before ' +
            'booking, and we will tell you if it changes.</p>'
          : "") +
        '<a class="btn btn--ghost btn--block" style="margin-top:0.75rem" ' +
          'href="contact.html">Ask a question</a>' +
      "</div>";
  }

  /* ------------------------------------------------------------------------
     Related programmes: same practice area, this one excluded, max 4
     ------------------------------------------------------------------------ */
  function related(p) {
    var siblings = [];
    var seen = {};

    p.category.forEach(function (catId) {
      FM.byCategory(catId).forEach(function (other) {
        if (other.slug !== p.slug && !seen[other.slug]) {
          seen[other.slug] = true;
          siblings.push(other);
        }
      });
    });

    /* Nothing else in this discipline yet — fall back to what is coming up
       next, so the section never renders empty. */
    if (!siblings.length) {
      siblings = FM.upcoming(3).filter(function (o) { return o.slug !== p.slug; });
    }

    return FM.sorted(siblings).slice(0, 4);
  }

  /* ------------------------------------------------------------------------
     Course structured data (schema.org JSON-LD)

     `offers` is emitted only for a programme carrying the machine-readable
     feeAmount/feeCurrency pair. One still priced "On request" gets no offers
     block at all — a price field with no price in it is worse than no price
     field. `location` names the venue as written in programmes.js.

     URLs use the short address (no ".html"), to match the canonical tag and
     sitemap.xml.
     ------------------------------------------------------------------------ */
  function courseData(p) {
    var course = {
      "@context": "https://schema.org",
      "@type": "Course",
      "name": p.title,
      "description": p.summary,
      "url": "https://forumminds.com/" + (p.url || "register.html").replace(/\.html$/, ""),
      "provider": {
        "@type": "Organization",
        "name": "ForumMinds",
        "url": "https://forumminds.com/"
      },
      "educationalLevel": p.level,
      "inLanguage": "en"
    };

    if (p.image) {
      course.image = "https://forumminds.com/" + p.image;
    }

    if (typeof p.feeAmount === "number" && p.feeCurrency) {
      course.offers = {
        "@type": "Offer",
        "price": p.feeAmount,
        "priceCurrency": p.feeCurrency,
        "category": "Paid",
        "url": "https://forumminds.com/register?programme=" +
               encodeURIComponent(p.slug)
      };
    }

    if (p.startDate) {
      var mode = p.format === "online" ? "online" : "onsite";

      var instance = {
        "@type": "CourseInstance",
        "courseMode": mode,
        "startDate": p.startDate,
        "endDate": p.endDate || p.startDate,
        "courseWorkload": "P" + p.days + "D"
      };

      var where = FM.venueLabel(p);
      if (where) {
        instance.location = { "@type": "Place", "name": where };
      }

      course.hasCourseInstance = instance;
    }

    return course;
  }

  return {
    metaHtml: metaHtml,
    enrolHtml: enrolHtml,
    related: related,
    courseData: courseData
  };
})();


/* ==========================================================================
   In the browser: redraw the blocks from the same builders.
   Skipped in Node (tools/prerender.js has no document).
   ========================================================================== */
(function () {
  "use strict";

  if (typeof document === "undefined" || typeof FM === "undefined") { return; }

  var slug = document.body.getAttribute("data-programme");
  if (!slug) { return; }

  var p = FM.find(slug);

  if (!p) {
    /* The slug in the page does not match anything in programmes.js. Say so
       loudly in the console rather than silently rendering a broken page. */
    if (window.console) {
      console.error('programme-page.js: no programme with slug "' + slug +
                    '" in data/programmes.js');
    }
    return;
  }

  var meta = document.getElementById("prog-meta");
  if (meta) { meta.innerHTML = FMProgrammePage.metaHtml(p); }

  var enrol = document.getElementById("enrol");
  if (enrol) { enrol.innerHTML = FMProgrammePage.enrolHtml(p); }

  var related = document.getElementById("related");
  if (related) { FMDocket.render(related, FMProgrammePage.related(p)); }

  /* Page title: deliberately NOT changed here (SEO pass, Dec 2026). Google
     indexes the title after JavaScript runs, so replacing it hid the
     search-focused <title> written in the HTML. */

  /* Course data: prerender writes it into the page as
     <script type="application/ld+json" id="course-ld">. Refresh that one
     rather than adding a second copy; create it only if it is missing. */
  var json = JSON.stringify(FMProgrammePage.courseData(p), null, 2);
  var ld = document.getElementById("course-ld");
  if (!ld) {
    ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.id = "course-ld";
    document.head.appendChild(ld);
  }
  if (ld.textContent !== json) { ld.textContent = json; }
})();
