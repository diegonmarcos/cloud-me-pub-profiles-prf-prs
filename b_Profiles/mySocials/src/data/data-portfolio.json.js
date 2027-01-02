// GENERATED FROM portfolio.json by front-data-json-js-wrapper.sh — DO NOT EDIT BY HAND.
// Re-generate with: bash a_Portals/linktree/src/data/build.sh
(function () {
  var g = (typeof globalThis !== "undefined") ? globalThis : (typeof window !== "undefined" ? window : this);
  g.PORTAL_DATA = g.PORTAL_DATA || {};
  g.PORTAL_DATA["portfolio"] = {
  "_description": "#2020 Personal portfolio (portfolio.html): the one page that represents every page of Cloud Me > Pers. This file is the declared content and structure. gen-portfolio.py resolves each `fact`, `collection` and `feed` against the already published data files of this folder and writes data-portfolio.json.js (PORTAL_DATA.portfolio); the page renders from that and holds no content literals. PRIVACY: an entry with visibility `device` carries no data and no public link, only a label and what kind of thing it is; its content lives in the Cloud Me app. Nothing from profile-health.json, profile-dd.json or the mock strava.json is read.",
  "app": { "section": "pers", "bridge": "CloudMeNav", "target_prefix": "page:pers/" },
  "meta": {
    "title": "Diego, in seven orbits",
    "description": "A personal portfolio: profiles, achievements and references, drawn as one orrery.",
    "theme_color": "#0b0414"
  },
  "hero": {
    "eyebrow": "Pers / Personal",
    "title_lead": "Diego,",
    "title_tail": "in seven orbits.",
    "tagline": { "file": "social.json", "path": "bio/0" },
    "portrait": { "image": "media/profile-photo.jpg", "out": "portfolio-portrait.webp", "size": 360, "alt": "Portrait of Diego" },
    "hint_3d": "Drag to turn. Tap a body to read it.",
    "hint_lite": "Tap a body to read it.",
    "scroll": "Scroll for the index"
  },
  "controls": {
    "on": "Turn 3D on",
    "off": "Turn 3D off",
    "unavailable": "3D is not available on this device",
    "loading": "Starting 3D",
    "lite_reason_motion": "Reduced motion is on, so the page opened in its still form.",
    "lite_reason_webgl": "This device has no WebGL, so the page shows its still form.",
    "lite_reason_choice": "3D is off.",
    "lite_reason_slow": "3D was too slow here, so the page went back to its still form."
  },
  "labels": {
    "index_title": "The index",
    "index_lead": "Seven orbits, one for each row of Pers. Everything under Pers is here.",
    "search": "Filter pages",
    "search_placeholder": "Type a page name",
    "filter_all": "All",
    "filter_public": "Public",
    "filter_device": "On device",
    "none": "No page matches.",
    "open": "Open",
    "open_app": "Open in Cloud Me",
    "here": "You are here",
    "badge_public": "Public page",
    "badge_device": "On device",
    "badge_here": "This page",
    "badge_external": "Public site",
    "close": "Close",
    "skip": "Skip to the index",
    "pages": "pages",
    "sealed_title": "Kept on the device",
    "sealed_body": "This page is part of the Cloud Me app. Its records stay on the phone and are not published here, so there is nothing to open on the web.",
    "sealed_short": "Not published. Opens in Cloud Me.",
    "no_public_data": "No public data. The record stays in the app.",
    "prev": "Previous body",
    "next": "Next body",
    "orbit": "Orbit",
    "back_top": "Back to the orrery"
  },
  "groups": [
    {
      "id": "profiles",
      "label": "Profiles",
      "numeral": "I",
      "line": "Who I am, in every form I have kept.",
      "hue": "#b9a2ff",
      "radius": 1.15,
      "tilt": -16
    },
    {
      "id": "socials",
      "label": "Socials",
      "numeral": "II",
      "line": "Every feed, one by one.",
      "hue": "#c38bff",
      "radius": 2.95,
      "tilt": -14
    },
    {
      "id": "scanners",
      "label": "Scanners",
      "numeral": "III",
      "line": "What reads me.",
      "hue": "#ff8fb1",
      "radius": 1.5,
      "tilt": -13
    },
    {
      "id": "achieves",
      "label": "Achieves",
      "numeral": "IV",
      "line": "What is done, and what is next.",
      "hue": "#79e2c0",
      "radius": 2.55,
      "tilt": -18
    },
    {
      "id": "trackers",
      "label": "Trackers",
      "numeral": "V",
      "line": "What I measure, day by day.",
      "hue": "#7fd1ff",
      "radius": 1.85,
      "tilt": -17
    },
    {
      "id": "refs",
      "label": "Refs",
      "numeral": "VI",
      "line": "What I keep coming back to.",
      "hue": "#f3b765",
      "radius": 2.2,
      "tilt": -12
    },
    {
      "id": "connect",
      "label": "Connect",
      "numeral": "VII",
      "line": "How to reach me.",
      "hue": "#ff9fb4",
      "radius": 0.8,
      "tilt": -15
    }
  ],
  "entries": [
    { "id": "personal-hub", "visibility": "here", "body": "sun",
      "line": "This page: the whole of Pers in one place." },
    { "id": "pers-cards", "visibility": "device", "body": "sealed", "line": "The track record as A4 pages." },
    { "id": "personal", "visibility": "public", "href": "index.html", "body": "cluster",
      "line": "One profile, every era: the feeds, kept in one place.",
      "feeds": [
        { "label": "Instagram", "handle": { "file": "ig2-diegonmarcos.json", "path": "profile/username" }, "href": "instagram-diegonmarcos.html", "count": { "file": "ig2-diegonmarcos.json", "path": "posts", "len": true }, "unit": "posts" },
        { "label": "Instagram", "handle": { "file": "ig0-diegocnmarcos_.json", "path": "profile/username" }, "href": "instagram-diegocnmarcos_.html", "count": { "file": "ig0-diegocnmarcos_.json", "path": "posts", "len": true }, "unit": "posts" },
        { "label": "Instagram", "handle": { "file": "ig1-diegocmarcos_.json", "path": "profile/username" }, "href": "instagram-diegocmarcos_.html", "count": { "file": "ig1-diegocmarcos_.json", "path": "posts", "len": true }, "unit": "posts" },
        { "label": "Facebook", "handle": { "file": "facebook-diegonmarcos.json", "path": "profile/username" }, "href": "facebook-diegonmarcos.html", "count": { "file": "facebook-diegonmarcos.json", "path": "posts", "len": true }, "unit": "posts" },
        { "label": "Pinterest", "handle": { "file": "pinterest.json", "path": "profile/username" }, "href": "pinterest.html", "count": { "file": "pinterest.json", "path": "profile/pins" }, "unit": "pins" },
        { "label": "YouTube", "handle": { "file": "youtube.json", "path": "profile/channel" }, "href": "youtube.html", "count": { "file": "youtube.json", "path": "playlists", "len": true }, "unit": "playlists" },
        { "label": "Tidal", "handle": { "file": "tidal.json", "path": "profile/username" }, "href": "tidal.html", "count": { "file": "tidal.json", "path": "profile/playlists" }, "unit": "playlists" },
        { "label": "LinkedIn", "handle": { "file": "linkedin.json", "path": "profile/url" }, "href": "linkedin.html", "count": { "file": "linkedin.json", "path": "experience", "len": true }, "unit": "roles" }
      ] },
    { "id": "story", "visibility": "public", "href": "social.html", "body": "gem", "line": "The story view of the profile." },
    { "id": "ig0", "visibility": "public", "href": "instagram-diegocnmarcos_.html", "body": "gem", "line": "Instagram.",
      "fact": { "count": { "file": "ig0-diegocnmarcos_.json", "path": "posts", "len": true }, "unit": "posts" } },
    { "id": "ig1", "visibility": "public", "href": "instagram-diegocmarcos_.html", "body": "gem", "line": "Instagram.",
      "fact": { "count": { "file": "ig1-diegocmarcos_.json", "path": "posts", "len": true }, "unit": "posts" } },
    { "id": "ig2", "visibility": "public", "href": "instagram-diegonmarcos.html", "body": "gem", "line": "Instagram.",
      "fact": { "count": { "file": "ig2-diegonmarcos.json", "path": "posts", "len": true }, "unit": "posts" } },
    { "id": "face0", "visibility": "public", "href": "facebook-diegonmarcos.html", "body": "gem", "line": "Facebook.",
      "fact": { "count": { "file": "facebook-diegonmarcos.json", "path": "posts", "len": true }, "unit": "posts" } },
    { "id": "pinterest", "visibility": "public", "href": "pinterest.html", "body": "gem", "line": "The boards.",
      "fact": { "count": { "file": "pinterest.json", "path": "profile/pins" }, "unit": "pins" } },
    { "id": "youtube", "visibility": "public", "href": "youtube.html", "body": "gem", "line": "The playlists.",
      "fact": { "count": { "file": "youtube.json", "path": "playlists", "len": true }, "unit": "playlists" } },
    { "id": "tidal", "visibility": "public", "href": "tidal.html", "body": "gem", "line": "The music.",
      "fact": { "count": { "file": "tidal.json", "path": "profile/playlists" }, "unit": "playlists" } },
    { "id": "linkedin", "visibility": "public", "href": "linkedin.html", "body": "gem", "line": "The roles.",
      "fact": { "count": { "file": "linkedin.json", "path": "experience", "len": true }, "unit": "roles" } },
    { "id": "orkut", "visibility": "public", "href": "orkut.html", "body": "gem", "line": "The archive." },
    { "id": "icq", "visibility": "public", "href": "icq.html", "body": "gem", "line": "The archive." },
    { "id": "dms", "visibility": "public", "href": "dms.html", "body": "gem", "line": "Every channel, each with a QR code." },
    { "id": "social", "visibility": "public", "href": "social.html", "body": "gem",
      "line": "The short version of me: photos, prompts, interests.",
      "fact": { "count": { "file": "social.json", "path": "interests", "len": true }, "unit": "interests" } },
    { "id": "biomed", "visibility": "device", "body": "sealed", "line": "The biomedical profile scan." },
    { "id": "prakriti", "visibility": "external", "href": "https://diegonmarcos.github.io/pakriti/", "body": "ringed",
      "line": "The Ayurvedic clinical profile." },
    { "id": "astro", "visibility": "external", "href": "https://diegonmarcos.github.io/myAstro/", "body": "ringed",
      "line": "The sky, as it was and as it is." },
    { "id": "heritage", "visibility": "device", "body": "sealed",
      "line": "The family tree." },
    { "id": "geo", "visibility": "device", "body": "globe",
      "line": "Places lived in and passed through.",
      "fact": { "text": { "file": "social.json", "path": "travel/cities" }, "unit": "cities" },
      "note": { "file": "social.json", "path": "travel/note" } },
    { "id": "endurance", "visibility": "device", "body": "sealed",
      "line": "Travel and adventure, done and to do." },
    { "id": "growth", "visibility": "device", "body": "sealed",
      "line": "Growth, health, creativity, career." },
    { "id": "community", "visibility": "device", "body": "sealed",
      "line": "Relationships and community." },
    { "id": "by30", "visibility": "device", "body": "sealed",
      "line": "The goals set for thirty." },
    { "id": "by40", "visibility": "device", "body": "sealed",
      "line": "The goals set for forty." },
    { "id": "by50", "visibility": "device", "body": "sealed",
      "line": "The goals set for fifty." },

    { "id": "trk-nav", "visibility": "device", "body": "sealed",
      "line": "Where I have been: the timeline of places and trips." },
    { "id": "trk-health", "visibility": "device", "body": "sealed",
      "line": "Trackers, plan and record." },
    { "id": "trk-money", "visibility": "device", "body": "sealed",
      "line": "Daily spending, with Analytics and Statements." },
    { "id": "trk-media", "visibility": "device", "body": "sealed",
      "line": "The photos and videos, in Cloud Gallery." },

    { "id": "shelf", "visibility": "public", "href": "shelf.html", "body": "books",
      "line": "The books on the shelf.",
      "fact": { "count": { "file": "shelf.json", "path": "books", "len": true }, "unit": "books" },
      "collection": { "file": "shelf.json", "path": "books", "title": "title", "by": "author", "color": "spine" } },
    { "id": "vinyl", "visibility": "public", "href": "vinyl.html", "body": "records",
      "line": "The records in the crate.",
      "fact": { "count": { "file": "vinyl.json", "path": "vinyls", "len": true }, "unit": "records" },
      "collection": { "file": "vinyl.json", "path": "vinyls", "title": "title", "by": "artist", "year": "year", "color": "color" } },
    { "id": "bar", "visibility": "public", "href": "bar-cellar.html", "body": "bottles",
      "line": "The bottles in the cellar.",
      "fact": { "count": { "file": "bar-cellar.json", "path": "wines", "len": true }, "unit": "bottles" },
      "collection": { "file": "bar-cellar.json", "path": "wines", "title": "name", "by": "region", "year": "year", "color": "glass", "color2": "foil" } },
    { "id": "menu", "visibility": "public", "href": "menu.html", "body": "plates",
      "line": { "file": "menu.json", "path": "subtitle" },
      "name": { "file": "menu.json", "path": "name" },
      "fact": { "count": { "file": "menu.json", "path": "sections/*/items", "len": true }, "unit": "dishes" },
      "collection": { "file": "menu.json", "path": "sections", "title": "title", "count": "items" } },
    { "id": "theater", "visibility": "public", "href": "theater.html", "body": "frames",
      "line": "The films worth the dark.",
      "fact": { "count": { "file": "theater.json", "path": "films", "len": true }, "unit": "films" },
      "collection": { "file": "theater.json", "path": "films", "title": "title", "by": "director", "year": "year", "color": "color" } },
    { "id": "articles", "visibility": "public", "href": "articles.html", "body": "sheets",
      "line": "The gonzo archive.",
      "fact": { "count": { "html": "articles.html", "pattern": "^\\s*title: \"(.+)\",\\s*$", "len": true }, "unit": "pieces" },
      "collection": { "html": "articles.html", "pattern": "^\\s*title: \"(.+)\",\\s*$" } },

    { "id": "pers-vcard-personal", "visibility": "external", "href": "https://linktree.diegonmarcos.com/vcard-personal.html", "body": "beacon",
      "line": "The personal card, with its QR code." },
    { "id": "pers-id-es", "visibility": "device", "body": "sealed",
      "line": "The Spanish identity card, in Cloud Me." },
    { "id": "pers-id-br", "visibility": "device", "body": "sealed",
      "line": "The Brazilian identity card, in Cloud Me." },
    { "id": "pers-accounts-wires", "visibility": "device", "body": "sealed",
      "line": "EUR, Bizum, PIX and stablecoin wallets, in Cloud Me." }
  ],
  "chapters": [
    {
      "id": "profiles",
      "kicker": "Orbit I",
      "title": "Profiles",
      "lead": { "file": "social.json", "path": "bio", "join": true },
      "blocks": [
        { "kind": "portrait" },
        { "kind": "prompts", "source": { "file": "social.json", "path": "prompts" }, "q": "q", "a": "a" },
        { "kind": "facts", "source": { "file": "social.json", "path": "facts" }, "show": ["home", "languages", "work", "education"], "key": "icon", "label": "label", "value": "value" },
        { "kind": "chips", "title": "Interests", "source": { "file": "social.json", "path": "interests" } },
                { "kind": "entries", "ids": "*" }
      ]
    },
    {
      "id": "socials",
      "kicker": "Orbit II",
      "title": "Socials",
      "lead": "Every social profile, a page of its own.",
      "blocks": [
        { "kind": "feeds", "title": "Media, by the numbers", "entry": "personal" },
        { "kind": "entries", "ids": "*" }
      ]
    },
    {
      "id": "scanners",
      "kicker": "Orbit III",
      "title": "Scanners",
      "lead": "The scanners of one person.",
      "blocks": [
        { "kind": "entries", "ids": "*" }
      ]
    },
    {
      "id": "achieves",
      "kicker": "Orbit IV",
      "title": "Achieves",
      "lead": "Seven ledgers of things done and things to do. They are written on the phone and they stay there.",
      "blocks": [
        { "kind": "sealed", "ids": "*" }
      ]
    },
    {
      "id": "trackers",
      "kicker": "Orbit V",
      "title": "Trackers",
      "lead": "Four trackers: Nav, Health, Money and Media. They are written on the phone and they stay there.",
      "blocks": [
        { "kind": "sealed", "ids": "*" }
      ]
    },
    {
      "id": "refs",
      "kicker": "Orbit VI",
      "title": "Refs",
      "lead": "Six collections. Each body in the orrery is built from its own list: one object per book, record, bottle, film.",
      "blocks": [
        { "kind": "collection", "entry": "shelf", "style": "spines" },
        { "kind": "collection", "entry": "vinyl", "style": "discs" },
        { "kind": "collection", "entry": "bar", "style": "bottles" },
        { "kind": "collection", "entry": "menu", "style": "courses" },
        { "kind": "collection", "entry": "theater", "style": "frames" },
        { "kind": "collection", "entry": "articles", "style": "titles" }
      ]
    },
    {
      "id": "connect",
      "kicker": "Orbit VII",
      "title": "Connect",
      "lead": "The closest orbit: the personal card, the two identity cards and the accounts.",
      "blocks": [
        { "kind": "entries", "ids": "*" }
      ]
    }
  ],
  "colophon": {
    "title": "Colophon",
    "lines": [
      "Drawn with three.js, bundled with the page. Every shape is procedural: no downloaded models.",
      "Each count and list is read from the same data files that feed the pages it points to.",
      "Health, the Achieves ledgers and the Trackers are private. They appear here as sealed bodies and open only inside Cloud Me.",
      "Display type: Instrument Serif, SIL Open Font License 1.1."
    ]
  }
}
;
})();
