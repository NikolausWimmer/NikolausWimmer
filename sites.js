/* Lehrangebot: Standort anklicken, Kurzübersicht ein- und ausklappen. */
(function () {
  var btns = [].slice.call(document.querySelectorAll(".site-btn"));
  if (!btns.length) return;

  var panels = btns.map(function (b) {
    return document.getElementById(b.getAttribute("aria-controls"));
  });
  var hint = document.getElementById("site-hint");

  function setOpen(i, open) {
    btns[i].setAttribute("aria-expanded", open ? "true" : "false");
    panels[i].hidden = !open;
  }

  btns.forEach(function (_, i) { setOpen(i, false); });
  if (hint) hint.hidden = false;

  btns.forEach(function (b, i) {
    b.addEventListener("click", function () {
      var wasOpen = b.getAttribute("aria-expanded") === "true";
      btns.forEach(function (_, j) { setOpen(j, false); });
      setOpen(i, !wasOpen);
      if (hint) hint.hidden = !wasOpen;
    });
  });
})();
