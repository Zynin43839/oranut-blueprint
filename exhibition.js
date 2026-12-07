/* RAG-Diary exhibition interactions. Plain DOM, no dependencies. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ROOT = document.documentElement.getAttribute("data-asset-root") || ".";
  var EN = (document.documentElement.lang || "th").indexOf("en") === 0;
  function t(th, en) { return EN ? en : th; }

  /* ---------- floor plan + reveal ---------- */

  var rooms = Array.prototype.slice.call(document.querySelectorAll(".room"));
  var links = Array.prototype.slice.call(document.querySelectorAll(".floorplan a"));

  function setCurrent(id) {
    links.forEach(function (link) {
      var on = link.getAttribute("href") === "#" + id;
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window) {
    var roomObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      });
    }, { rootMargin: "-45% 0px -45% 0px", threshold: 0 });
    rooms.forEach(function (room) { roomObserver.observe(room); });

    var reveals = document.querySelectorAll(".reveal");
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { revealObserver.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- room 02: keyword vs meaning ---------- */

  var entries = [
    { date: "12 ต.ค.", mood: "คาดหวัง", text: "วันแรกที่เริ่มเขียนไดอารี่เล่มนี้ ตั้งใจว่าจะเล่าเรื่องเล็ก ๆ ที่เกิดขึ้นในแต่ละวัน ให้ครบหนึ่งปี" },
    { date: "18 ต.ค.", mood: "ไว้ใจ", text: "เช้านี้ฝนตกหนักมาก นั่งมองจากหน้าต่างพร้อมกาแฟอุ่น ๆ รู้สึกสงบดี" },
    { date: "24 ต.ค.", mood: "ยินดี", text: "ประชุมโปรเจกต์ใหม่ ทีมตกลงกันได้เร็วเกินคาด งานเดินหน้าได้ก่อนกำหนดสองวัน" },
    { date: "29 ต.ค.", mood: "ประหลาดใจ", text: "ลองทำอาหารเมนูใหม่ ไม่สำเร็จตามที่คิดไว้ แต่ก็ได้เรียนรู้ว่าต้องลดไฟลงครึ่งหนึ่ง" },
    { date: "2 พ.ย.", mood: "กลัว", text: "รู้สึกกังวลเรื่องกำหนดส่งหนังสือ กลัวว่าจะไม่ทัน แต่ยังมีเวลาเหลืออีกสองสัปดาห์" },
    { date: "6 พ.ย.", mood: "เศร้า", text: "ปิดวันด้วยการเดินเล่นสั้น ๆ แถวบ้าน อากาศเย็นสบาย ทำให้ความคิดที่ฟุ้งซ่านสงบลง" }
  ];

  var presets = {
    "ฝนตก": {
      keyword: [1],
      semantic: [{ i: 1, score: 98 }, { i: 5, score: 72 }, { i: 0, score: 55 }]
    },
    "วันที่ต้องอยู่บ้านเพราะข้างนอกเปียก": {
      keyword: [],
      semantic: [{ i: 1, score: 74.6 }, { i: 5, score: 66 }, { i: 4, score: 41 }]
    },
    "ประชุมเลื่อน": {
      keyword: [],
      semantic: [{ i: 2, score: 81 }, { i: 4, score: 58 }, { i: 0, score: 44 }]
    }
  };

  var input = document.getElementById("q");
  var keywordList = document.getElementById("kw-results");
  var keywordCount = document.getElementById("kw-count");
  var meaningList = document.getElementById("sem-results");
  var meaningCount = document.getElementById("sem-count");
  var meaningNote = document.getElementById("sem-note");
  var presetButtons = Array.prototype.slice.call(document.querySelectorAll(".query-chips button"));

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function highlight(text, query) {
    var safe = escapeHtml(text);
    if (!query) return safe;
    var pieces = query.trim().split(/\s+/).filter(function (piece) { return piece.length > 1; });
    pieces.forEach(function (piece) {
      var pattern = new RegExp("(" + escapeHtml(piece).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "g");
      safe = safe.replace(pattern, "<mark>$1</mark>");
    });
    return safe;
  }

  function renderKeyword(query) {
    var q = query.trim();
    var hits = q ? entries.map(function (entry, i) { return { i: i, entry: entry }; })
      .filter(function (row) { return row.entry.text.indexOf(q) !== -1; }) : [];
    keywordCount.textContent = hits.length + t(" รายการ", " entries");
    if (!hits.length) {
      keywordList.innerHTML = '<li class="empty">' + t(
        "ไม่พบคำนี้ในบันทึก — การค้นด้วยคำต้องพิมพ์ให้ตรงเท่านั้น",
        "No entry contains this word. Keyword search needs an exact match."
      ) + "</li>";
      return;
    }
    keywordList.innerHTML = hits.map(function (row) {
      return '<li class="hit"><p>' + highlight(row.entry.text, q) + '</p><div class="meta"><span>' +
        row.entry.date + " · " + row.entry.mood + "</span></div></li>";
    }).join("");
  }

  function renderMeaning(query) {
    var q = query.trim();
    var preset = presets[q];
    if (!preset) {
      meaningCount.textContent = t("ตัวอย่าง", "sample");
      meaningList.innerHTML = "";
      meaningNote.hidden = false;
      meaningNote.textContent = t(
        "ตัวอย่างนี้บันทึกผลไว้ 3 คำค้น ลองเลือกจากปุ่มด้านบน เพื่อดูอันดับและคะแนนจริงจากเดโม",
        "This exhibit stores three example queries. Pick one above to see the recorded ranking and scores."
      );
      return;
    }
    meaningNote.hidden = true;
    meaningCount.textContent = preset.semantic.length + t(" รายการ", " entries");
    meaningList.innerHTML = preset.semantic.map(function (row) {
      var entry = entries[row.i];
      return '<li class="hit"><p>' + escapeHtml(entry.text) + '</p><div class="meta"><span>' +
        entry.date + " · " + entry.mood + '</span><span class="score">' + row.score + "%</span></div></li>";
    }).join("");
  }

  function updateSearch() {
    var q = input.value;
    renderKeyword(q);
    renderMeaning(q);
    presetButtons.forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-q") === q ? "true" : "false");
    });
  }

  if (input) {
    input.addEventListener("input", updateSearch);
    presetButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        input.value = button.getAttribute("data-q");
        updateSearch();
      });
    });
    input.value = "วันที่ต้องอยู่บ้านเพราะข้างนอกเปียก";
    updateSearch();
  }

  /* ---------- room 03: desk + trace ---------- */

  var docs = [
    ["D-00", "README", "meta", "แผนที่ของเอกสารทั้ง 25 ฉบับ และวิธีอ่าน", "The map of the 25 documents and how to read them"],
    ["D-01", "Case Study", "meta", "เรื่องเล่าโครงการตั้งแต่โจทย์ถึงบทเรียน", "The project story from the problem to the lessons"],
    ["D-02", "Product Brief", "discover", "ปัญหาธุรกิจ ผู้ใช้ และขอบเขต v1.0", "The business problem, users and v1.0 scope"],
    ["D-03", "Stakeholder Matrix", "discover", "ผู้มีส่วนได้เสีย 9 กลุ่ม และแผนมีส่วนร่วม", "Nine stakeholder groups and the engagement plan"],
    ["D-04", "AS-IS / TO-BE", "discover", "6 Pain Points และ 7 ช่องว่างที่ระบบปิด", "Six pain points and seven gaps the system closes"],
    ["D-05", "SRS", "require", "FR 18 ข้อ NFR 8 ข้อ พร้อมเกณฑ์ Given/When/Then", "18 functional and 8 non-functional requirements with Given/When/Then criteria"],
    ["D-06", "User Stories", "require", "12 เรื่องราวผู้ใช้ และเกณฑ์ยอมรับรายข้อ", "12 user stories with per-story acceptance criteria"],
    ["D-07", "Use Cases", "require", "6 กรณีใช้งาน พร้อมทางเลือกและทางผิดพลาด", "6 use cases with alternative and failure paths"],
    ["D-08", "Business Rules", "require", "10 กฎธุรกิจ รวมความยินยอมและ RLS", "10 business rules, including consent and RLS"],
    ["D-09", "Traceability Matrix", "require", "FR/NFR 26 แถว โยงหน้าจอ API และ TC", "26 FR/NFR rows tying each to a screen, an API and a TC"],
    ["D-10", "Process Flows", "model", "3 กระบวนการแบบ swimlane", "3 processes as swimlanes"],
    ["D-11", "C4 Architecture", "model", "Context, Container และ Component", "Context, container and component views"],
    ["D-12", "Data Model", "model", "พจนานุกรมข้อมูล ดัชนี และฟังก์ชันค้น", "Data dictionary, indexes and search functions"],
    ["D-13", "Sequence Diagrams", "model", "6 ลำดับข้อความ รวมเส้นทางผิดพลาด", "6 message sequences including failure paths"],
    ["D-14", "DFD & Privacy", "model", "18 เส้นข้อมูล และจุดข้ามขอบเขต", "18 data flows and the trust boundaries"],
    ["D-15", "UI Wireframes", "design", "6 wireframe และ design tokens ที่ใช้จริง", "6 wireframes and the design tokens in use"],
    ["D-16", "API Contract", "design", "22 ปลายทาง พร้อมรหัสข้อผิดพลาด", "22 endpoints with their error codes"],
    ["D-17", "ADR", "design", "14 บันทึกการตัดสินใจ (ใช้จริง 12)", "14 decision records (12 in force)"],
    ["D-18", "NFR Spec", "quality", "8 สถานการณ์คุณภาพที่วัดได้", "8 measurable quality scenarios"],
    ["D-19", "Risk Register", "quality", "15 ความเสี่ยง พร้อมเจ้าของและแผนรับมือ", "15 risks with owners and mitigations"],
    ["D-20", "Test Plan", "quality", "27 กรณีทดสอบ และเกณฑ์เข้า-ออก", "27 test cases and the entry/exit criteria"],
    ["D-21", "UAT", "quality", "8 สถานการณ์ยอมรับ (ยังไม่รัน)", "8 acceptance scenarios (not yet run)"],
    ["D-22", "Roadmap", "deliver", "3 รุ่น และ 5 จุดส่งมอบ", "3 releases and 5 milestones"],
    ["D-23", "Change Request Log", "deliver", "16 คำขอเปลี่ยนแปลงที่ปิดแล้ว", "16 change requests, all closed"],
    ["D-24", "Glossary", "deliver", "คำย่อและศัพท์ที่ใช้ทั้งชุด", "The abbreviations and terms used across the set"]
  ];

  var docGrid = document.getElementById("doc-grid");
  var docDetail = document.getElementById("doc-detail");
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filters button"));
  var currentFilter = "all";

  function renderDocs() {
    if (!docGrid) return;
    var shown = docs.filter(function (doc) { return currentFilter === "all" || doc[2] === currentFilter; });
    docGrid.innerHTML = shown.map(function (doc) {
      return '<button class="doc" type="button" data-id="' + doc[0] + '" aria-pressed="false"><b>' +
        doc[0] + "</b><span>" + doc[1] + "</span></button>";
    }).join("");
    Array.prototype.forEach.call(docGrid.querySelectorAll(".doc"), function (button) {
      button.addEventListener("click", function () { showDoc(button.getAttribute("data-id")); });
    });
  }

  function showDoc(id) {
    var doc = docs.filter(function (row) { return row[0] === id; })[0];
    if (!doc || !docDetail) return;
    Array.prototype.forEach.call(docGrid.querySelectorAll(".doc"), function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-id") === id ? "true" : "false");
    });
    docDetail.innerHTML = "<h3>" + doc[0] + " · " + doc[1] + "</h3><p>" + doc[EN ? 4 : 3] +
      '</p><div class="links"><a href="' + ROOT + "/assets/docs/" + doc[0] + '.pdf" target="_blank" rel="noopener">' + t("เปิด PDF (ไทย)", "Thai PDF") + "</a>" +
      '<a href="' + ROOT + "/assets/docs/en/" + doc[0] + '.pdf" target="_blank" rel="noopener">' + t("English PDF", "English PDF") + "</a></div>";
  }

  if (docGrid) {
    filterButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        currentFilter = button.getAttribute("data-filter");
        filterButtons.forEach(function (other) {
          other.setAttribute("aria-pressed", other === button ? "true" : "false");
        });
        renderDocs();
      });
    });
    renderDocs();
    showDoc("D-19");
  }

  var traceData = {
    "FR-01": {
      th: ["SRS 5.1 · ลงทะเบียนบัญชี", "/register", "POST /auth/register", "TC-01"],
      en: ["SRS 5.1 · register an account", "/register", "POST /auth/register", "TC-01"]
    },
    "FR-15": {
      th: ["SRS 3 · แยกข้อมูลตามผู้ใช้", "ทุกหน้า", "ทุกปลายทางที่เข้าถึงข้อมูล", "TC-15, TC-17"],
      en: ["SRS 3 · isolate data per user", "every screen", "every data endpoint", "TC-15, TC-17"]
    },
    "FR-18": {
      th: ["SRS 3 · บันทึกอารมณ์", "/write, /diary", "POST /notes, PATCH /notes/:id", "TC-26"],
      en: ["SRS 3 · record a mood", "/write, /diary", "POST /notes, PATCH /notes/:id", "TC-26"]
    },
    "FR-19": {
      th: ["SRS 3 · วาดภาพจากอารมณ์", "/diary", "POST /notes/:id/image", "TC-27"],
      en: ["SRS 3 · paint from the mood", "/diary", "POST /notes/:id/image", "TC-27"]
    }
  };
  var traceRow = document.getElementById("trace-row");
  var traceLine = document.getElementById("trace-line");

  function showTrace(id) {
    var data = traceData[id];
    if (!data || !traceLine) return;
    Array.prototype.forEach.call(traceRow.querySelectorAll("button"), function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-fr") === id ? "true" : "false");
    });
    var labels = t(
      ["ข้อกำหนด", "หน้าจอ", "API", "กรณีทดสอบ"],
      ["Requirement", "Screen", "API", "Test case"]
    );
    traceLine.innerHTML = data[EN ? "en" : "th"].map(function (value, index) {
      return '<div class="trace-step"><b>' + labels[index] + "</b><p>" + value + "</p></div>";
    }).join("");
  }

  if (traceRow) {
    Array.prototype.forEach.call(traceRow.querySelectorAll("button"), function (button) {
      button.addEventListener("click", function () { showTrace(button.getAttribute("data-fr")); });
    });
    showTrace("FR-19");
  }

  /* ---------- room 04: painting + consent ---------- */

  var moodButtons = Array.prototype.slice.call(document.querySelectorAll(".moods button"));
  var levelButtons = Array.prototype.slice.call(document.querySelectorAll(".levels button"));
  var painting = document.getElementById("painting");
  var paintingCaption = document.getElementById("painting-caption");
  var consent = document.getElementById("consent");
  var consentNote = document.getElementById("consent-note");

  var moodNames = {
    joy: ["ยินดี", "Joy"], trust: ["ไว้ใจ", "Trust"], anticipation: ["คาดหวัง", "Anticipation"], surprise: ["ประหลาดใจ", "Surprise"],
    fear: ["กลัว", "Fear"], sadness: ["เศร้า", "Sadness"], disgust: ["รังเกียจ", "Disgust"], anger: ["โกรธ", "Anger"]
  };
  function moodName(key) { return moodNames[key][EN ? 1 : 0]; }
  var state = { mood: "trust", level: 2 };

  function paint() {
    if (!painting) return;
    painting.src = ROOT + "/assets/img/paint/" + state.mood + "-" + state.level + ".jpg";
    painting.alt = t(
      "ภาพที่วาดบนเซิร์ฟเวอร์จากอารมณ์ " + moodName(state.mood) + " ระดับ " + state.level,
      "A painting drawn on the server from " + moodName(state.mood).toLowerCase() + " at intensity " + state.level
    );
    if (paintingCaption) {
      paintingCaption.textContent = t(
        moodName(state.mood) + " · ความเข้ม " + state.level + " · วาดบนเซิร์ฟเวอร์",
        moodName(state.mood) + " · intensity " + state.level + " · painted on the server"
      );
    }
  }

  moodButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      state.mood = button.getAttribute("data-mood");
      moodButtons.forEach(function (other) {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      });
      paint();
    });
  });
  levelButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      state.level = Number(button.getAttribute("data-level"));
      levelButtons.forEach(function (other) {
        other.setAttribute("aria-pressed", other === button ? "true" : "false");
      });
      paint();
    });
  });

  if (consent) {
    consent.addEventListener("click", function () {
      var granted = consent.getAttribute("aria-checked") === "true";
      consent.setAttribute("aria-checked", granted ? "false" : "true");
      if (consentNote) {
        consentNote.textContent = granted
          ? t(
            "ปิดความยินยอม: เส้นที่ส่งข้อความออก (ค้นหา สนทนา สรุป) จะตอบ 403 แต่ภาพจากอารมณ์ยังใช้ได้",
            "Consent off: the outbound routes (search, chat, summary) answer 403, while the mood painting still works."
          )
          : t(
            "เปิดความยินยอม: เส้นที่ต้องใช้ AI ทำงานได้ หลังบันทึกความยินยอมฝั่งเซิร์ฟเวอร์",
            "Consent on: AI routes work once the consent is recorded on the server."
          );
      }
    });
  }

  if (painting) paint();

  /* ---------- room 05: counters ---------- */

  var counters = document.querySelectorAll(".counter b[data-count]");
  function runCounters() {
    Array.prototype.forEach.call(counters, function (node) {
      var target = Number(node.getAttribute("data-count"));
      if (reduce) { node.textContent = String(target); return; }
      var started = null;
      var suffix = node.getAttribute("data-suffix") || "";
      function step(now) {
        if (!started) started = now;
        var progress = Math.min(1, (now - started) / 1100);
        node.textContent = String(Math.round(target * progress)) + suffix;
        if (progress < 1) window.requestAnimationFrame(step);
      }
      window.requestAnimationFrame(step);
    });
  }
  if (counters.length) {
    if ("IntersectionObserver" in window) {
      var counterObserver = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          runCounters();
          counterObserver.disconnect();
        }
      }, { threshold: 0.4 });
      counterObserver.observe(document.querySelector(".counters"));
    } else {
      runCounters();
    }
  }
})();
