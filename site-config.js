/* ZISTORO central settings and default website content.
   Used by index.html, admin.html, shipping-policy.html and return-replacement-policy.html.
   Everything here is the DEFAULT. Once the backend is connected, anything saved in the admin panel
   (Website content, Settings) overrides these defaults on the live site. */
(function () {
  var Z = window.ZIS = {
    contact: {
      whatsapp: "919074942439",            // country code + number, no + or spaces
      email: "zistorofashion@gmail.com",   // primary email
      instagram: "zistoro.official"
    },
    shipping: {
      dispatchTime: "1\u20133 working days",                  // time before the parcel is dispatched
      deliveryTime: "4\u20138 working days after dispatch"    // estimate only, never a guarantee
    },
    returns: {
      reportWindow: "48 hours"       // how soon after delivery a damaged/defective/incorrect item must be reported
    },
    sizeUnit: "",                    // e.g. "inches" or "cm". Shown with size measurements once they are filled in.
    backend: {
      // Fill these two after creating the Supabase project (see SETUP.md). Both values are public by design.
      // Leave both empty to keep the site fully static (built-in products, WhatsApp ordering only).
      supabaseUrl: "https://mezfvkawtqeybatonhjq.supabase.co/rest/v1/",
      supabaseAnonKey: "sb_publishable_oz-Pie56NERJkJWHr5yhKg_JWHQc1hf"
    },
    policyUpdated: ""                // optional, e.g. "2 November 2026". Shown on the policy pages when filled.
  };
  var c = Z.contact;
  Z.base = JSON.parse(JSON.stringify({ contact: Z.contact, shipping: Z.shipping, returns: Z.returns, sizeUnit: Z.sizeUnit }));
  Z.announce = { on: false, text: "", link: "" };

  function derive() {
    c.whatsappDisplay = "+" + c.whatsapp.slice(0, 2) + " " + c.whatsapp.slice(2);
    c.instagramHandle = "@" + c.instagram;
  }
  derive();
  Z.waLink = function (t) { return "https://wa.me/" + c.whatsapp + (t ? "?text=" + encodeURIComponent(t) : ""); };
  Z.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (x) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[x]; }); };

  /* {dispatch} {delivery} {window} {whatsapp} {email} {instagram} can be used inside any editable text */
  Z.token = function (s) {
    var map = { dispatch: Z.shipping.dispatchTime, delivery: Z.shipping.deliveryTime, window: Z.returns.reportWindow, whatsapp: c.whatsappDisplay, email: c.email, instagram: c.instagramHandle };
    return Z.esc(s).replace(/\{(dispatch|delivery|window|whatsapp|email|instagram)\}/g, function (_, k) { return Z.esc(map[k]); });
  };
  Z.plain = function (s) { return Z.token(s).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"'); };
  /* tiny text format: blank line = new paragraph, "- " = bullet, **bold** */
  Z.md = function (s) {
    var out = [], list = null, para = [];
    function inline(x) { return Z.token(x).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"); }
    function fp() { if (para.length) { out.push("<p>" + inline(para.join(" ")) + "</p>"); para = []; } }
    function fl() { if (list) { out.push("<ul>" + list.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + "</ul>"); list = null; } }
    String(s || "").split("\n").forEach(function (line) {
      var t = line.trim();
      if (!t) { fp(); fl(); } else if (t.indexOf("- ") === 0) { fp(); (list = list || []).push(t.slice(2)); } else { fl(); para.push(t); }
    });
    fp(); fl(); return out.join("");
  };

  Z.applySettings = function (s) {
    if (!s) return;
    if (s.whatsapp) { var d = String(s.whatsapp).replace(/\D/g, ""); if (d.length >= 10) c.whatsapp = d; }
    if (s.email) c.email = String(s.email).trim();
    if (s.instagram) c.instagram = String(s.instagram).trim().replace(/^@/, "");
    if (s.dispatchTime) Z.shipping.dispatchTime = String(s.dispatchTime);
    if (s.deliveryTime) Z.shipping.deliveryTime = String(s.deliveryTime);
    if (s.reportWindow) Z.returns.reportWindow = String(s.reportWindow);
    if (typeof s.sizeUnit === "string") Z.sizeUnit = s.sizeUnit;
    Z.announce = { on: !!s.announceOn, text: s.announceText || "", link: s.announceLink || "" };
    derive();
  };

  /* reads the editable content rows from the database (public read, no SDK needed) */
  Z.loadContent = function () {
    var b = Z.backend;
    if (!b || !b.supabaseUrl || !b.supabaseAnonKey) return Promise.resolve({});
    return fetch(b.supabaseUrl + "/rest/v1/site_content?select=key,value", { headers: { apikey: b.supabaseAnonKey, Authorization: "Bearer " + b.supabaseAnonKey } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) { var m = {}; (rows || []).forEach(function (r) { m[r.key] = r.value; }); return m; })
      .catch(function () { return {}; });
  };

  Z.fill = function () {
    document.querySelectorAll("[data-cfg]").forEach(function (el) {
      var v = el.getAttribute("data-cfg").split(".").reduce(function (o, k) { return o && o[k]; }, Z);
      if (!v) return;
      el.textContent = (el.getAttribute("data-prefix") || "") + v;
      var l = el.getAttribute("data-link");
      if (l === "wa") el.href = Z.waLink();
      if (l === "mail") el.href = "mailto:" + c.email;
      if (l === "ig") el.href = "https://www.instagram.com/" + c.instagram;
    });
  };

  /* builds a policy page from {title, updated, intro, sections:[{h,b}]} */
  Z.policyHtml = function (p) {
    var upd = p.updated || Z.policyUpdated, done = false;
    var contact = '<ul><li>WhatsApp: <a data-cfg="contact.whatsappDisplay" data-link="wa" href="#"></a></li><li>Email: <a data-cfg="contact.email" data-link="mail" href="#"></a></li><li>Instagram: <a data-cfg="contact.instagramHandle" data-link="ig" href="#"></a></li></ul>';
    var html = "<h1>" + Z.token(p.title) + '</h1><p class="upd">' + (upd ? "Last updated: " + Z.esc(upd) : "") + "</p>" + Z.md(p.intro);
    (p.sections || []).forEach(function (s) {
      html += "<h2>" + Z.token(s.h) + "</h2>" + Z.md(s.b);
      if (/^\s*contact/i.test(s.h)) { html += contact; done = true; }
    });
    if (!done) html += "<h2>Contact Us</h2>" + contact;
    return html + '<p class="sign">ZISTORO &mdash; Wear Your Style.</p>';
  };

  /* ---------- default website content (the admin panel edits copies of these) ---------- */
  Z.defaults = {
    hero: {
      interval: 6.5,
      slides: [
        { image: "images/hero.jpg", alt: "Zistoro cotton co-ord sets", eyebrow: "New collection", title: "Cotton", title2: "Co-Ord Sets", line: "Modest. Modern. Effortless.", button: "Shop the collection", filter: "Co-ord sets" },
        { image: "images/hero-2.jpg", alt: "Zistoro blue floral kurti set", eyebrow: "New drop", title: "Floral", title2: "Kurti Sets", line: "Elegance in every detail.", button: "Shop kurti sets", filter: "Kurti sets" }
      ]
    },
    home: {
      shopHeading: "Collections",
      shopLede: "Tap a piece to see sizes and order it on WhatsApp.",
      whyOn: true, whyHeading: "Why ZISTORO?",
      why: [
        { title: "Modest silhouettes", text: "Relaxed cuts with sleeves and lengths made for modest everyday dressing." },
        { title: "Thoughtfully curated", text: "A considered edit of pieces, chosen for how they look and wear day to day." },
        { title: "Everyday comfort", text: "Cotton fabrics and easy, elastic-waist pants for comfortable daily wear." },
        { title: "Minimal, modern design", text: "Quiet colours, clean lines and one considered detail per piece." }
      ],
      aboutOn: true,
      about: "Zistoro began in Kerala with a simple idea: clothes that feel modest without feeling plain. Soft fabrics, quiet colours and cuts you can wear to class, to work or to a family visit.",
      contactHeading: "Contact",
      contactLede: "Questions about a size, a colour or an order? Message us and we will reply on WhatsApp."
    },
    pages: {
      steps: ["Pick a piece and your size.", "Tap \u201cOrder on WhatsApp\u201d. Your choice is already typed in the message.", "We confirm the price, delivery time and payment details with you on chat."],
      sizeNote: "Not sure about your size? Message us on WhatsApp.",
      faq: [
        { q: "Delivery locations", a: "We currently deliver to serviceable PIN codes across India. Delivery availability is confirmed before your order is finalized.", link: "shipping-policy.html" },
        { q: "Dispatch and delivery time", a: "Dispatch: {dispatch}. Estimated delivery: {delivery}. These are estimates, not guaranteed dates.", link: "shipping-policy.html" },
        { q: "Shipping charge", a: "Shipping charges are confirmed with you on WhatsApp before your order is finalized.", link: "shipping-policy.html" },
        { q: "Returns and replacements", a: "We do not accept returns for change of mind, styling preference or size selection. If you receive a damaged, defective or incorrect item, contact us within {window} of delivery with your order number and clear photographs, plus a continuous, unedited unboxing video where available. We will review your request and contact you with the next steps. This does not affect applicable consumer rights.", link: "return-replacement-policy.html" },
        { q: "Payment", a: "Payment details are shared on WhatsApp once your order is confirmed.", link: "" },
        { q: "Do colours match the photos?", a: "Colours can look slightly different on different screens. To check a colour, message us on WhatsApp.", link: "" }
      ]
    },
    policy_shipping: {
      title: "Shipping & Delivery Policy", updated: "",
      intro: "At ZISTORO, we aim to process and deliver your order with care. Please review the following information before placing your order.",
      sections: [
        { h: "Delivery Locations", b: "We currently deliver to serviceable PIN codes across India. Delivery availability will be confirmed before your order is finalized." },
        { h: "Order Processing & Dispatch", b: "Orders are processed after order and payment confirmation. Please allow **{dispatch}** for dispatch.\n\nIf additional processing time is required, we will communicate the update to you." },
        { h: "Estimated Delivery", b: "The estimated delivery time is **{delivery}**.\n\nThis is an estimate, not a guaranteed delivery date. Actual delivery may vary depending on your location, courier operations, weather, local conditions, or other circumstances beyond our control." },
        { h: "Shipping Charges", b: "Shipping charges will be confirmed with you on WhatsApp before your order is finalized. We will communicate the applicable shipping charge before confirming the order." },
        { h: "Order Tracking", b: "When tracking details are available, we will share them with you through WhatsApp or your provided contact details." },
        { h: "Incorrect Address or Failed Delivery", b: "Please provide a complete and accurate delivery address and contact number.\n\nIf a parcel is returned due to an incorrect address, an unavailable recipient, or repeated failed delivery attempts, additional shipping charges may apply for re-dispatch. Any applicable charge must be communicated before re-dispatch." },
        { h: "Contact Us", b: "For shipping or order-related assistance, contact us:" }
      ]
    },
    policy_returns: {
      title: "Return & Replacement Policy", updated: "",
      intro: "At ZISTORO, each order is checked before dispatch. If there is an issue with your order, please contact us so we can review it.",
      sections: [
        { h: "Change of Mind or Size Preference", b: "At this time, we do not accept returns for change of mind, styling preference, or size selection.\n\nPlease review the product details and size guide carefully before placing your order.\n\nThis policy does not affect applicable consumer rights regarding products that are damaged, defective, incorrect, or materially different from what was ordered." },
        { h: "Damaged, Defective, or Incorrect Items", b: "If you receive a damaged, defective, or incorrect item, please contact us within **{window}** of delivery.\n\nTo help us review your request, please share:\n- Your order number\n- Clear photographs of the product and packaging\n- A continuous, unedited unboxing video showing the sealed parcel being opened, where available" },
        { h: "Review & Resolution", b: "Once we receive your details, our team will review the issue and contact you regarding the next steps.\n\nDepending on the verified issue, applicable requirements, and product availability, we may arrange an eligible replacement or refund. The resolution will be communicated to you after review." },
        { h: "Return Shipping", b: "If an issue is verified as our responsibility, ZISTORO will communicate the return or replacement shipping arrangements to you.\n\nPlease do not send an item back before receiving return instructions from our team." },
        { h: "Important", b: "Please keep the product, tags, and original packaging until your request has been reviewed." },
        { h: "Contact Us", b: "For return or replacement assistance, contact us:" }
      ]
    }
  };
})();
