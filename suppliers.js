(() => {
  const list = document.getElementById("suppliersList");
  const search = document.getElementById("supplierSearch");
  const year = document.getElementById("year");
  const menuButton = document.getElementById("mobileMenuBtn");
  const nav = document.getElementById("mainNav");
  let suppliers = [];

  if (year) year.textContent = new Date().getFullYear();

  menuButton?.addEventListener("click", () => {
    const isOpen = nav?.classList.toggle("open") || false;
    menuButton.setAttribute("aria-expanded", String(isOpen));
  });
  nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
  }));

  function showState(message) {
    list.replaceChildren();
    const state = document.createElement("div");
    state.className = "suppliers-state";
    state.textContent = message;
    list.append(state);
  }

  function render() {
    const query = (search.value || "").trim().toLocaleLowerCase("fa");
    const filtered = suppliers
      .filter(item => (item.name + " " + item.description + " " + (item.phones || []).join(" ")).toLocaleLowerCase("fa").includes(query))
      .sort((a, b) => a.name.localeCompare(b.name, "fa"));

    list.replaceChildren();
    if (!filtered.length) {
      showState(suppliers.length ? "تأمین‌کننده‌ای با این عبارت پیدا نشد." : "هنوز تأمین‌کننده‌ای در فهرست ثبت نشده است.");
      return;
    }

    filtered.forEach(item => {
      const card = document.createElement("article");
      card.className = "supplier-card";
      const title = document.createElement("h2");
      title.textContent = item.name;
      const description = document.createElement("p");
      description.textContent = item.description;
      card.append(title, description);
      if (item.phones.length) {
        const phoneList = document.createElement("div");
        phoneList.className = "supplier-phones";
        item.phones.forEach(phone => {
          const link = document.createElement("a");
          link.href = "tel:" + phone.replace(/[^+0-9]/g, "");
          link.dir = "ltr";
          link.textContent = phone;
          phoneList.append(link);
        });
        card.append(phoneList);
      }
      list.append(card);
    });
  }

  fetch("./suppliers.json", { cache: "no-cache" })
    .then(response => {
      if (!response.ok) throw new Error("فایل فهرست در دسترس نیست.");
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error("ساختار فایل فهرست معتبر نیست.");
      suppliers = data.filter(item =>
        item && typeof item.name === "string" && item.name.trim() &&
        typeof item.description === "string"
      ).map(item => ({
        name: item.name.trim(),
        description: item.description.trim(),
        phones: Array.isArray(item.phones) ? item.phones.filter(phone => typeof phone === "string" && phone.trim()).map(phone => phone.trim()) : []
      }));
      render();
    })
    .catch(() => showState("دریافت فهرست ممکن نشد. لطفاً بعداً دوباره تلاش کن."));
  search?.addEventListener("input", render);
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  }
})();