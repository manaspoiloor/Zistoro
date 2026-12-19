const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

// Product grid
document.getElementById("grid").innerHTML = PRODUCTS.map((p) => `
  <article class="card">
    <div class="photo">${p.image ? `<img src="${p.image}" alt="${p.name}" loading="lazy">` : `<span class="ph">Photo</span>`}</div>
    <p class="card-type">${p.type}</p>
    <h3>${p.name}</h3>
    <p class="price">₹${p.price.toLocaleString("en-IN")}</p>
    <a class="link" href="${waLink(`Hi Zistoro, I want to order: ${p.name} (₹${p.price})`)}" target="_blank" rel="noopener">Order on WhatsApp</a>
  </article>`).join("");

// WhatsApp + Instagram links
document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = waLink(a.dataset.wa || "Hi Zistoro, I'd like to know more.");
  a.target = "_blank"; a.rel = "noopener";
});
document.querySelectorAll("[data-ig]").forEach((a) => { a.href = INSTAGRAM; a.target = "_blank"; a.rel = "noopener"; });
document.getElementById("year").textContent = new Date().getFullYear();

// Mobile menu
const menu = document.getElementById("menu"), toggle = document.getElementById("toggle");
toggle.addEventListener("click", () => {
  const open = menu.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
menu.addEventListener("click", (e) => { if (e.target.tagName === "A") { menu.classList.remove("open"); toggle.setAttribute("aria-expanded", false); } });
