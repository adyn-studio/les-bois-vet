/* Les Bois Veterinary Hospital - small enhancements.
   Everything here is optional: the page and the request form work without it. */
(function () {
  "use strict";

  /* ---------- header shadow on scroll ---------- */
  var hdr = document.querySelector(".hdr");
  var onScroll = function () {
    if (!hdr) return;
    hdr.classList.toggle("hdr--scrolled", window.scrollY > 8);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- mobile menu ---------- */
  var burger = document.getElementById("burger");
  var nav = document.getElementById("nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- today's hours, in the clinic's own time zone ---------- */
  (function today() {
    var line = document.getElementById("todayLine");
    var bar = document.getElementById("todayHours");
    if (!line && !bar) return;

    var OPEN = 7 * 60 + 30;   // 7:30 am
    var CLOSE = 18 * 60;      // 6:00 pm
    var NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    var now;
    try {
      var parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Boise",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(new Date());
      var get = function (t) {
        for (var i = 0; i < parts.length; i++) if (parts[i].type === t) return parts[i].value;
        return "";
      };
      var days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      now = {
        day: days.indexOf(get("weekday")),
        mins: parseInt(get("hour"), 10) * 60 + parseInt(get("minute"), 10)
      };
    } catch (err) {
      return; // no Intl support: the static hours stay as they are
    }
    if (isNaN(now.day) || now.day < 0 || isNaN(now.mins)) return;

    var weekday = now.day >= 1 && now.day <= 5;
    var state, barText, short;

    if (weekday && now.mins >= OPEN && now.mins < CLOSE) {
      state = "open";
      barText = "Open now, until 6:00 pm";
      short = "Open now, until 6:00 pm";
    } else if (weekday && now.mins < OPEN) {
      state = "closed";
      barText = "Opens today at 7:30 am";
      short = "Opens today at 7:30 am";
    } else {
      state = "closed";
      var next = now.day === 5 ? "Monday" : now.day === 6 ? "Monday" : "tomorrow";
      if (now.day === 6) next = "Monday";
      barText = now.day === 0 || now.day === 6 ? "Closed for the weekend" : "Closed for today";
      short = barText + ", opens " + next + " at 7:30 am";
    }

    if (bar) bar.textContent = barText;
    if (line) {
      line.innerHTML = '<span class="dot' + (state === "closed" ? " dot--closed" : "") + '" aria-hidden="true"></span> ' + short;
    }
  })();

  /* ---------- reveal on scroll ---------- */
  var reveals = document.querySelectorAll(
    ".hero__copy, .hero__media, .split__copy, .split__fig, .sec__head, .svc, .pharm, .card, .doc, .gallery li, .visit__info, .visit__map, .req__copy, .reqform"
  );
  if ("IntersectionObserver" in window && reveals.length) {
    Array.prototype.forEach.call(reveals, function (el, i) {
      el.classList.add("rv");
      el.style.transitionDelay = (Math.min(i % 5, 4) * 55) + "ms";
    });
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    Array.prototype.forEach.call(reveals, function (el) { io.observe(el); });
  }

  /* ---------- preferred day: today or later, weekdays only ---------- */
  var day = document.getElementById("rf-day");
  if (day) {
    var iso = function (d) {
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    };
    var today = new Date();
    day.min = iso(today);
    day.max = iso(new Date(today.getTime() + 1000 * 60 * 60 * 24 * 90));
    day.addEventListener("change", function () {
      var v = day.value;
      if (!v) return;
      var picked = new Date(v + "T12:00:00");
      var wd = picked.getDay();
      if (wd === 0 || wd === 6) {
        status("We are closed on Saturdays and Sundays. Please pick a weekday, or call us.");
        day.setCustomValidity("Closed at weekends");
      } else {
        status("");
        day.setCustomValidity("");
      }
    });
  }

  /* ---------- request form ---------- */
  var form = document.getElementById("requestForm");
  var statusEl = document.getElementById("requestStatus");
  var fields = document.getElementById("requestFields");
  var done = document.getElementById("requestDone");
  var doneText = document.getElementById("requestDoneText");
  var again = document.getElementById("requestAgain");

  function status(msg) {
    if (statusEl) statusEl.textContent = msg || "";
  }

  if (form && window.fetch) {
    form.addEventListener("submit", function (e) {
      if (!form.checkValidity()) return; // let the browser show its own messages
      e.preventDefault();
      var btn = form.querySelector(".reqform__submit");
      var label = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Sending..."; }
      status("");

      fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form)
      })
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (body) { return { ok: res.ok, body: body }; }); })
        .then(function (r) {
          if (r.ok && (r.body.success === true || r.body.success === "true")) {
            var pet = form.querySelector("#rf-pet");
            var who = form.querySelector("#rf-name");
            if (doneText) {
              doneText.textContent =
                "Thank you" + (who && who.value ? ", " + who.value.split(" ")[0] : "") + ". " +
                (pet && pet.value ? pet.value + "'s" : "Your pet's") +
                " request is with the hospital. We will call you back to agree a time.";
            }
            if (fields) fields.hidden = true;
            if (done) done.hidden = false;
            if (done && done.scrollIntoView) done.scrollIntoView({ block: "center", behavior: "smooth" });
            form.reset();
          } else {
            status("That did not go through. Please call (208) 343-2539 or email lesboisvh@gmail.com.");
          }
        })
        .catch(function () {
          status("That did not go through. Please call (208) 343-2539 or email lesboisvh@gmail.com.");
        })
        .then(function () {
          if (btn) { btn.disabled = false; btn.textContent = label; }
        });
    });
  }

  if (again) {
    again.addEventListener("click", function () {
      if (done) done.hidden = true;
      if (fields) fields.hidden = false;
      status("");
      var first = document.getElementById("rf-name");
      if (first) first.focus();
    });
  }
})();
