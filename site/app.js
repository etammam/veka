(function () {
  "use strict";

  const MS_PER_DAY = 86400000;
  const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
  const WEEKDAY_NAMES = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const MONTH_SHORT = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  // =========================================================================
  // ISO 8601 Week Math (mirrors src/Vecka/Week.swift)
  // =========================================================================

  function makeDay(year, month, day) {
    return new Date(Date.UTC(year, month - 1, day));
  }

  function todayDay() {
    const now = new Date();
    return makeDay(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  function addDays(day, offset) {
    return new Date(day.getTime() + offset * MS_PER_DAY);
  }

  function sameDay(a, b) {
    return (
      a.getUTCFullYear() === b.getUTCFullYear() &&
      a.getUTCMonth() === b.getUTCMonth() &&
      a.getUTCDate() === b.getUTCDate()
    );
  }

  /** Monday = 1 ... Sunday = 7 */
  function isoWeekday(day) {
    return day.getUTCDay() || 7;
  }

  function weekStart(day) {
    return addDays(day, 1 - isoWeekday(day));
  }

  function weekEnd(day) {
    return addDays(weekStart(day), 6);
  }

  function isoYear(day) {
    const thursday = addDays(day, 4 - isoWeekday(day));
    return thursday.getUTCFullYear();
  }

  function weekNumber(day) {
    const y = isoYear(day);
    const week1Monday = weekStart(makeDay(y, 1, 4));
    const currentMonday = weekStart(day);
    return Math.round((currentMonday.getTime() - week1Monday.getTime()) / (7 * MS_PER_DAY)) + 1;
  }

  function weeksOfISOYear(year) {
    const firstMonday = weekStart(makeDay(year, 1, 4));
    const lastMonday = weekStart(makeDay(year, 12, 28));
    const weeks = [];
    let number = 1;
    let start = firstMonday;

    while (start.getTime() <= lastMonday.getTime()) {
      const days = [];
      for (let i = 0; i < 7; i += 1) {
        days.push(addDays(start, i));
      }
      weeks.push({
        number,
        isoYear: year,
        start,
        end: days[6],
        days,
      });
      start = addDays(start, 7);
      number += 1;
    }

    return weeks;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatISODate(day) {
    return (
      day.getUTCFullYear() +
      "-" +
      pad2(day.getUTCMonth() + 1) +
      "-" +
      pad2(day.getUTCDate())
    );
  }

  function parseISODate(str) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    if (!match) return null;
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    const date = makeDay(y, m, d);
    if (
      date.getUTCFullYear() !== y ||
      date.getUTCMonth() + 1 !== m ||
      date.getUTCDate() !== d
    ) {
      return null;
    }
    return date;
  }

  /** Matches ContentView.dayText(_:): "Mon, Nov 23" (adds year if different from referenceYear) */
  function formatDayText(day, referenceYear) {
    const w = WEEKDAY_SHORT[isoWeekday(day) - 1];
    const m = MONTH_SHORT[day.getUTCMonth()];
    const d = day.getUTCDate();
    if (referenceYear != null && day.getUTCFullYear() !== referenceYear) {
      return w + ", " + m + " " + d + ", " + day.getUTCFullYear();
    }
    return w + ", " + m + " " + d;
  }

  function formatShortSpan(start, end) {
    const sm = MONTH_SHORT[start.getUTCMonth()];
    const sd = start.getUTCDate();
    const em = MONTH_SHORT[end.getUTCMonth()];
    const ed = end.getUTCDate();
    if (start.getUTCFullYear() !== end.getUTCFullYear()) {
      return (
        sm + " " + sd + ", " + start.getUTCFullYear() +
        " – " +
        em + " " + ed + ", " + end.getUTCFullYear()
      );
    }
    if (sm === em) {
      return sm + " " + sd + "–" + ed;
    }
    return sm + " " + sd + " – " + em + " " + ed;
  }

  // Export for unit verification in Node environments
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      makeDay,
      addDays,
      isoWeekday,
      weekStart,
      weekEnd,
      isoYear,
      weekNumber,
      weeksOfISOYear,
      formatDayText,
    };
    return;
  }

  // =========================================================================
  // Theme Toggle
  // =========================================================================

  const rootEl = document.documentElement;
  const themeToggle = document.getElementById("theme-toggle");
  const sunIcon = document.getElementById("theme-icon-sun");
  const moonIcon = document.getElementById("theme-icon-moon");
  const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");

  function effectiveTheme() {
    const explicit = rootEl.getAttribute("data-theme");
    if (explicit === "dark" || explicit === "light") return explicit;
    return darkMedia.matches ? "dark" : "light";
  }

  function syncThemeIcons() {
    const isDark = effectiveTheme() === "dark";
    sunIcon.hidden = !isDark;
    moonIcon.hidden = isDark;
    themeToggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light appearance" : "Switch to dark appearance"
    );
  }

  try {
    const saved = localStorage.getItem("vecka-theme");
    if (saved === "light" || saved === "dark") {
      rootEl.setAttribute("data-theme", saved);
    }
  } catch (_) {
    // Ignore storage access restrictions
  }
  syncThemeIcons();

  themeToggle.addEventListener("click", function () {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    rootEl.setAttribute("data-theme", next);
    try {
      localStorage.setItem("vecka-theme", next);
    } catch (_) {
      // Ignore
    }
    syncThemeIcons();
  });

  if (typeof darkMedia.addEventListener === "function") {
    darkMedia.addEventListener("change", syncThemeIcons);
  }

  // =========================================================================
  // Live Hero, Menu Bar Clock & Telemetry
  // =========================================================================

  let today = todayDay();
  let currentWeekNum = weekNumber(today);
  let currentISOYear = isoYear(today);
  let displayedYear = currentISOYear;
  let inspectedWeek = null;

  const brandWeekEl = document.getElementById("brand-week");
  const heroIsoCodeEl = document.getElementById("hero-iso-code");
  const heroDateSpanEl = document.getElementById("hero-date-span");
  const menubarToggleEl = document.getElementById("menubar-toggle");
  const menubarClockEl = document.getElementById("menubar-clock");
  const featWeekNumEl = document.getElementById("feat-week-num");

  const telIsoCodeEl = document.getElementById("tel-iso-code");
  const telWeekPipsEl = document.getElementById("tel-week-pips");
  const telSpanEl = document.getElementById("tel-span");
  const telDayOfWeekEl = document.getElementById("tel-day-of-week");
  const telYearWeeksEl = document.getElementById("tel-year-weeks");
  const telWeeksLeftEl = document.getElementById("tel-weeks-left");
  const railLabelEl = document.getElementById("rail-label");
  const railPercentEl = document.getElementById("rail-percent");
  const yearRailEl = document.getElementById("year-rail");

  function updateClock() {
    const now = new Date();
    const w = WEEKDAY_SHORT[(now.getDay() || 7) - 1];
    const m = MONTH_SHORT[now.getMonth()];
    const d = now.getDate();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    menubarClockEl.textContent = w + " " + m + " " + d + "  " + hh + ":" + mm;
  }

  function renderLiveSummary() {
    today = todayDay();
    currentWeekNum = weekNumber(today);
    currentISOYear = isoYear(today);

    const start = weekStart(today);
    const end = weekEnd(today);
    const dayOfWeek = isoWeekday(today);
    const allWeeks = weeksOfISOYear(currentISOYear);
    const totalWeeks = allWeeks.length;
    const weeksLeft = totalWeeks - currentWeekNum;
    const isoCode = currentISOYear + "-W" + pad2(currentWeekNum);

    brandWeekEl.textContent = String(currentWeekNum);
    heroIsoCodeEl.textContent = isoCode;
    heroDateSpanEl.textContent = formatShortSpan(start, end);
    menubarToggleEl.textContent = "Week " + currentWeekNum;
    featWeekNumEl.textContent = String(currentWeekNum);

    telIsoCodeEl.textContent = isoCode;
    telSpanEl.textContent = formatShortSpan(start, end);
    telDayOfWeekEl.textContent =
      WEEKDAY_NAMES[dayOfWeek - 1] + " · Day " + dayOfWeek + " of 7";
    telYearWeeksEl.textContent = totalWeeks + " weeks in " + currentISOYear;
    telWeeksLeftEl.textContent =
      weeksLeft === 0
        ? "Final week of the ISO year"
        : weeksLeft === 1
          ? "1 week remaining in " + currentISOYear
          : weeksLeft + " weeks remaining in " + currentISOYear;

    // 7-day pips (Mon..Sun)
    telWeekPipsEl.innerHTML = "";
    for (let i = 0; i < 7; i += 1) {
      const pip = document.createElement("span");
      pip.className = "week-pip";
      if (i + 1 < dayOfWeek) pip.classList.add("is-past");
      if (i + 1 === dayOfWeek) pip.classList.add("is-today");
      pip.textContent = WEEKDAY_LETTERS[i];
      pip.title = WEEKDAY_NAMES[i];
      telWeekPipsEl.appendChild(pip);
    }

    // 52/53-tick year progress rail
    const progressPct = Math.round(((currentWeekNum - 1 + dayOfWeek / 7) / totalWeeks) * 100);
    railLabelEl.textContent =
      "ISO Year " + currentISOYear + " · Week " + currentWeekNum + " of " + totalWeeks;
    railPercentEl.textContent = progressPct + "%";

    yearRailEl.style.setProperty("--weeks-in-year", String(totalWeeks));
    yearRailEl.innerHTML = "";
    for (let w = 1; w <= totalWeeks; w += 1) {
      const tick = document.createElement("span");
      tick.className = "year-tick";
      if (w < currentWeekNum) tick.classList.add("is-past");
      if (w === currentWeekNum) tick.classList.add("is-current");
      tick.title = "W" + w;
      yearRailEl.appendChild(tick);
    }
  }

  // =========================================================================
  // Interactive Vecka macOS Popover Replica
  // =========================================================================

  const popoverEl = document.getElementById("vecka-popover");
  const desktopHintEl = document.getElementById("desktop-hint");
  const reopenBtn = document.getElementById("reopen-popover");
  const popQuitBtn = document.getElementById("pop-quit-btn");

  const popWeekLabelEl = document.getElementById("pop-week-label");
  const popWeekNumEl = document.getElementById("pop-week-num");
  const popWeekStartEl = document.getElementById("pop-week-start");
  const popWeekEndEl = document.getElementById("pop-week-end");

  const popPrevYearBtn = document.getElementById("pop-prev-year");
  const popNextYearBtn = document.getElementById("pop-next-year");
  const popYearBtn = document.getElementById("pop-year-btn");
  const popWeeksScrollEl = document.getElementById("pop-weeks-scroll");
  const popWeeksListEl = document.getElementById("pop-weeks-list");

  function setPopoverOpen(isOpen) {
    popoverEl.classList.toggle("is-closed", !isOpen);
    menubarToggleEl.setAttribute("aria-expanded", String(isOpen));
    desktopHintEl.classList.toggle("visible", !isOpen);
    desktopHintEl.setAttribute("aria-hidden", String(isOpen));
  }

  menubarToggleEl.addEventListener("click", function () {
    const isClosed = popoverEl.classList.contains("is-closed");
    setPopoverOpen(isClosed);
  });

  popQuitBtn.addEventListener("click", function () {
    setPopoverOpen(false);
  });

  reopenBtn.addEventListener("click", function () {
    setPopoverOpen(true);
  });

  function updatePopoverHeader(weekObj) {
    const isPreviewingOther =
      weekObj &&
      (weekObj.isoYear !== currentISOYear || weekObj.number !== currentWeekNum);

    if (weekObj) {
      popWeekLabelEl.textContent = isPreviewingOther
        ? "WEEK · " + weekObj.isoYear
        : "WEEK";
      popWeekNumEl.textContent = String(weekObj.number);
      popWeekStartEl.textContent = formatDayText(weekObj.start, weekObj.isoYear);
      popWeekEndEl.textContent = formatDayText(weekObj.end, weekObj.isoYear);
    } else {
      const start = weekStart(today);
      const end = weekEnd(today);
      const refCalYear = today.getUTCFullYear();
      popWeekLabelEl.textContent = "WEEK";
      popWeekNumEl.textContent = String(currentWeekNum);
      popWeekStartEl.textContent = formatDayText(start, refCalYear);
      popWeekEndEl.textContent = formatDayText(end, refCalYear);
    }
  }

  function scrollToWeekRow(weekNum, smooth) {
    const row = popWeeksListEl.querySelector('[data-week="' + weekNum + '"]');
    if (!row) return;
    const containerHeight = popWeeksScrollEl.clientHeight;
    const targetTop = row.offsetTop - containerHeight / 2 + row.offsetHeight / 2;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    popWeeksScrollEl.scrollTo({
      top: Math.max(0, targetTop),
      behavior: smooth && !prefersReduced ? "smooth" : "auto",
    });
  }

  function renderPopoverCalendar(scrollSmooth) {
    const weeks = weeksOfISOYear(displayedYear);

    popYearBtn.textContent = String(displayedYear);
    popYearBtn.classList.toggle("is-other-year", displayedYear !== currentISOYear);
    popWeeksListEl.innerHTML = "";

    const fragment = document.createDocumentFragment();

    weeks.forEach(function (week) {
      const isCurrent =
        displayedYear === currentISOYear && week.number === currentWeekNum;
      const isInspected =
        inspectedWeek &&
        inspectedWeek.isoYear === week.isoYear &&
        inspectedWeek.number === week.number;

      const row = document.createElement("div");
      row.className = "pop-week-row";
      row.dataset.week = String(week.number);
      row.setAttribute("role", "button");
      row.setAttribute("tabindex", "0");
      row.setAttribute(
        "aria-label",
        "Week " + week.number + " of " + week.isoYear + ", " + formatShortSpan(week.start, week.end)
      );

      if (isCurrent) row.classList.add("is-current");
      if (isInspected) row.classList.add("is-inspected");

      const wLabel = document.createElement("span");
      wLabel.className = "pop-w-label";
      wLabel.textContent = "W" + week.number;
      row.appendChild(wLabel);

      week.days.forEach(function (day, idx) {
        const cell = document.createElement("span");
        cell.className = "pop-day";

        const isTodayCell = sameDay(day, today);
        const isDimmed = day.getUTCFullYear() !== displayedYear;
        const isWeekend = idx >= 5;

        if (isTodayCell) cell.classList.add("is-today");
        else if (isDimmed) cell.classList.add("is-dimmed");
        else if (isWeekend) cell.classList.add("is-weekend");

        const inner = document.createElement("span");
        inner.textContent = String(day.getUTCDate());
        cell.appendChild(inner);
        row.appendChild(cell);
      });

      row.addEventListener("mouseenter", function () {
        if (!inspectedWeek) {
          updatePopoverHeader(week);
        }
      });

      function toggleInspect() {
        if (
          inspectedWeek &&
          inspectedWeek.isoYear === week.isoYear &&
          inspectedWeek.number === week.number
        ) {
          inspectedWeek = null;
          updatePopoverHeader(null);
        } else {
          inspectedWeek = week;
          updatePopoverHeader(week);
        }
        popWeeksListEl.querySelectorAll(".pop-week-row.is-inspected").forEach(function (el) {
          el.classList.remove("is-inspected");
        });
        if (inspectedWeek) {
          row.classList.add("is-inspected");
        }
      }

      row.addEventListener("click", toggleInspect);
      row.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleInspect();
        }
      });

      fragment.appendChild(row);
    });

    popWeeksListEl.appendChild(fragment);

    const defaultTarget = displayedYear === currentISOYear ? currentWeekNum : 1;
    requestAnimationFrame(function () {
      scrollToWeekRow(defaultTarget, scrollSmooth);
    });
  }

  popWeeksListEl.addEventListener("mouseleave", function () {
    if (!inspectedWeek) {
      updatePopoverHeader(null);
    }
  });

  popPrevYearBtn.addEventListener("click", function () {
    displayedYear -= 1;
    inspectedWeek = null;
    updatePopoverHeader(null);
    renderPopoverCalendar(false);
  });

  popNextYearBtn.addEventListener("click", function () {
    displayedYear += 1;
    inspectedWeek = null;
    updatePopoverHeader(null);
    renderPopoverCalendar(false);
  });

  popYearBtn.addEventListener("click", function () {
    const changedYear = displayedYear !== currentISOYear;
    displayedYear = currentISOYear;
    inspectedWeek = null;
    updatePopoverHeader(null);
    if (changedYear) {
      renderPopoverCalendar(true);
    } else {
      popWeeksListEl.querySelectorAll(".pop-week-row.is-inspected").forEach(function (el) {
        el.classList.remove("is-inspected");
      });
      scrollToWeekRow(currentWeekNum, true);
    }
  });

  // Accent swatches for the preview stage
  const stageWrapEl = document.getElementById("stage-wrap");
  const swatchBtns = document.querySelectorAll("[data-accent-pick]");

  swatchBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const accent = btn.getAttribute("data-accent-pick");
      stageWrapEl.setAttribute("data-accent", accent);
      swatchBtns.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === btn));
      });
    });
  });

  // =========================================================================
  // ISO 8601 Date Inspector
  // =========================================================================

  const lookupInput = document.getElementById("lookup-date");
  const presetBtns = document.querySelectorAll("[data-preset]");
  const lookupWeekNumEl = document.getElementById("lookup-week-num");
  const lookupIsoYearEl = document.getElementById("lookup-iso-year");
  const lookupIsoCodeEl = document.getElementById("lookup-iso-code");
  const lookupStartEl = document.getElementById("lookup-start");
  const lookupEndEl = document.getElementById("lookup-end");
  const lookupStripEl = document.getElementById("lookup-strip");
  const lookupNoteEl = document.getElementById("lookup-note");

  function renderLookup(day) {
    const wNum = weekNumber(day);
    const yISO = isoYear(day);
    const wd = isoWeekday(day);
    const start = weekStart(day);
    const end = weekEnd(day);
    const calYear = day.getUTCFullYear();
    const totalWeeks = weeksOfISOYear(yISO).length;

    lookupWeekNumEl.textContent = "W" + wNum;
    lookupIsoYearEl.textContent = "ISO Year " + yISO;
    lookupIsoCodeEl.textContent = yISO + "-W" + pad2(wNum) + "-" + wd;
    lookupStartEl.textContent = formatDayText(start, calYear);
    lookupEndEl.textContent = formatDayText(end, calYear);

    lookupStripEl.innerHTML = "";
    for (let i = 0; i < 7; i += 1) {
      const d = addDays(start, i);
      const cell = document.createElement("div");
      cell.className = "strip-day";
      if (sameDay(d, day)) cell.classList.add("is-selected");

      const name = document.createElement("span");
      name.className = "sd-name";
      name.textContent = WEEKDAY_LETTERS[i];

      const num = document.createElement("span");
      num.className = "sd-num";
      num.textContent = String(d.getUTCDate());

      cell.appendChild(name);
      cell.appendChild(num);
      lookupStripEl.appendChild(cell);
    }

    // Contextual ISO 8601 insight
    if (calYear !== yISO) {
      lookupNoteEl.textContent =
        "Notice how calendar year " +
        calYear +
        " belongs to ISO week-numbering year " +
        yISO +
        " because the week's Thursday falls in " +
        yISO +
        ".";
    } else if (wNum === 53) {
      lookupNoteEl.textContent =
        yISO +
        " is a rare 53-week ISO year — December 28 falls in Week 53.";
    } else if (totalWeeks === 53) {
      lookupNoteEl.textContent =
        "ISO year " +
        yISO +
        " has 53 weeks in total. " +
        WEEKDAY_NAMES[wd - 1] +
        " is day " +
        wd +
        " of Week " +
        wNum +
        ".";
    } else {
      lookupNoteEl.textContent =
        "ISO year " +
        yISO +
        " has 52 weeks. " +
        WEEKDAY_NAMES[wd - 1] +
        " is day " +
        wd +
        " of Week " +
        wNum +
        ".";
    }
  }

  function selectLookupDate(day, activePresetKey) {
    lookupInput.value = formatISODate(day);
    presetBtns.forEach(function (btn) {
      btn.classList.toggle(
        "is-active",
        activePresetKey != null && btn.getAttribute("data-preset") === activePresetKey
      );
    });
    renderLookup(day);
  }

  lookupInput.addEventListener("change", function () {
    const parsed = parseISODate(lookupInput.value);
    if (!parsed) return;
    const isToday = sameDay(parsed, today);
    let matchedPreset = isToday ? "today" : null;
    if (!matchedPreset) {
      presetBtns.forEach(function (btn) {
        if (btn.getAttribute("data-preset") === lookupInput.value) {
          matchedPreset = lookupInput.value;
        }
      });
    }
    selectLookupDate(parsed, matchedPreset);
  });

  presetBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const preset = btn.getAttribute("data-preset");
      const target = preset === "today" ? todayDay() : parseISODate(preset);
      if (target) {
        selectLookupDate(target, preset);
      }
    });
  });

  // =========================================================================
  // Latest GitHub Release Hydration (progressive enhancement)
  // =========================================================================

  function hydrateLatestRelease() {
    const heroBtn = document.getElementById("hero-download-btn");
    const heroVer = document.getElementById("hero-version");
    const dmgBtn = document.getElementById("dl-dmg-btn");
    const dmgLabel = document.getElementById("dl-dmg-label");
    const zipBtn = document.getElementById("dl-zip-btn");
    const dlMeta = document.getElementById("dl-meta");

    fetch("https://api.github.com/repos/etammam/veka/releases/latest", {
      headers: { Accept: "application/vnd.github+json" },
    })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .then(function (release) {
        if (!release || !release.tag_name) return;

        const tag = release.tag_name;
        const assets = Array.isArray(release.assets) ? release.assets : [];
        const dmg = assets.find(function (a) {
          return typeof a.name === "string" && a.name.toLowerCase().endsWith(".dmg");
        });
        const zip = assets.find(function (a) {
          return typeof a.name === "string" && a.name.toLowerCase().endsWith(".zip");
        });

        heroVer.textContent = tag;
        heroVer.hidden = false;

        if (dmg && dmg.browser_download_url) {
          heroBtn.href = dmg.browser_download_url;
          dmgBtn.href = dmg.browser_download_url;
          dmgLabel.textContent = "Download " + dmg.name;
        } else if (release.html_url) {
          heroBtn.href = release.html_url;
          dmgBtn.href = release.html_url;
        }

        if (zip && zip.browser_download_url) {
          zipBtn.href = zip.browser_download_url;
          zipBtn.hidden = false;
        }

        if (dlMeta) {
          const releaseUrl = release.html_url || "https://github.com/etammam/veka/releases";
          dlMeta.textContent = "";
          dlMeta.appendChild(document.createTextNode("Latest release "));
          const strong = document.createElement("strong");
          strong.textContent = tag;
          dlMeta.appendChild(strong);
          dlMeta.appendChild(
            document.createTextNode(" · Requires macOS 15.7 or later · Built with SwiftUI · ")
          );
          const link = document.createElement("a");
          link.href = releaseUrl;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Release notes";
          dlMeta.appendChild(link);
        }
      })
      .catch(function () {
        // Keep clean default links to GitHub Releases
      });
  }

  // =========================================================================
  // Initialize & Schedule Minute Refresh
  // =========================================================================

  renderLiveSummary();
  updateClock();
  updatePopoverHeader(null);
  renderPopoverCalendar(false);
  selectLookupDate(today, "today");
  hydrateLatestRelease();

  setInterval(function () {
    updateClock();
    const freshToday = todayDay();
    if (!sameDay(freshToday, today)) {
      const wasFollowingCurrentYear = displayedYear === currentISOYear;
      renderLiveSummary();
      if (wasFollowingCurrentYear) {
        displayedYear = currentISOYear;
        inspectedWeek = null;
        updatePopoverHeader(null);
        renderPopoverCalendar(true);
      }
    }
  }, 30000);
})();
