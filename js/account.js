/* Account page: auth forms when logged out, private dashboard when logged in */

(function () {
  const authSection = document.getElementById("auth-section");
  const dashboardSection = document.getElementById("dashboard-section");
  if (!authSection) return;

  const params = new URLSearchParams(location.search);
  const nextPage = params.get("next");

  function fieldError(input, isInvalid, message) {
    const field = input.closest(".field");
    field.classList.toggle("invalid", isInvalid);
    const err = field.querySelector(".error");
    if (err && message) err.textContent = message;
  }

  function render() {
    const customer = CustomerAuth.getCurrentCustomer();
    if (customer) {
      authSection.style.display = "none";
      dashboardSection.style.display = "";
      document.getElementById("account-heading").textContent = `Hi, ${customer.name.split(" ")[0]}!`;
      document.getElementById("account-subheading").textContent = "Manage your orders and profile below.";
      document.getElementById("welcome-heading").textContent = `Welcome back, ${customer.name.split(" ")[0]}!`;
      renderOrders(customer);
      populateProfileForm(customer);
    } else {
      authSection.style.display = "";
      dashboardSection.style.display = "none";
    }
  }

  /* ---------- Tabs: login / register ---------- */
  const tabLogin = document.getElementById("tab-login");
  const tabRegister = document.getElementById("tab-register");
  const loginPanel = document.getElementById("login-panel");
  const registerPanel = document.getElementById("register-panel");
  tabLogin.addEventListener("click", () => {
    tabLogin.classList.add("active"); tabRegister.classList.remove("active");
    loginPanel.style.display = ""; registerPanel.style.display = "none";
  });
  tabRegister.addEventListener("click", () => {
    tabRegister.classList.add("active"); tabLogin.classList.remove("active");
    registerPanel.style.display = ""; loginPanel.style.display = "none";
  });

  function goNext() {
    UI.toast(`Welcome, ${CustomerAuth.getCurrentCustomer().name.split(" ")[0]}!`, "success");
    if (nextPage) { location.href = decodeURIComponent(nextPage); }
    else { render(); document.getElementById("site-header").dispatchEvent(new Event("refresh")); location.reload(); }
  }

  document.getElementById("fill-demo-btn")?.addEventListener("click", () => {
    document.querySelector('input[name="loginPhone"]').value = "0788000000";
    document.querySelector('input[name="loginPassword"]').value = "demo1234";
  });

  /* ---------- Login ---------- */
  document.getElementById("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const phone = f.loginPhone.value.trim();
    const password = f.loginPassword.value;
    fieldError(f.loginPhone, !Utils.validatePhone(phone), "Enter a valid phone number.");
    if (!Utils.validatePhone(phone)) return;
    const result = CustomerAuth.login(phone, password);
    const errEl = document.getElementById("login-error");
    if (!result.ok) { errEl.textContent = result.error; errEl.style.display = "block"; return; }
    errEl.style.display = "none";
    goNext();
  });

  /* ---------- Register ---------- */
  document.getElementById("register-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const name = f.registerName.value.trim();
    const phone = f.registerPhone.value.trim();
    const password = f.registerPassword.value;

    let valid = true;
    fieldError(f.registerName, name.length < 2, "Please enter your full name.");
    fieldError(f.registerPhone, !Utils.validatePhone(phone), "Enter a valid Rwandan phone number.");
    fieldError(f.registerPassword, password.length < 4, "Password must be at least 4 characters.");
    if (name.length < 2 || !Utils.validatePhone(phone) || password.length < 4) valid = false;
    if (!valid) return;

    const result = CustomerAuth.register({ name, phone, password });
    const errEl = document.getElementById("register-error");
    if (!result.ok) { errEl.textContent = result.error; errEl.style.display = "block"; return; }
    errEl.style.display = "none";
    goNext();
  });

  /* ---------- Dashboard tabs ---------- */
  Utils.qsa("[data-dtab]").forEach(btn => {
    btn.addEventListener("click", () => {
      Utils.qsa("[data-dtab]").forEach(b => b.classList.toggle("active", b === btn));
      ["orders", "profile"].forEach(t => {
        document.getElementById(`dtab-${t}`).style.display = (t === btn.dataset.dtab) ? "" : "none";
      });
    });
  });

  function renderOrders(customer) {
    const items = DataStore.getOrdersByCustomer(customer.id);
    const body = document.getElementById("my-orders-body");
    if (!items.length) {
      body.innerHTML = `<div class="empty-state"><i class="fa-solid fa-cart-shopping"></i><p>You haven't placed any orders yet.</p></div>`;
      return;
    }
    body.innerHTML = `<table class="admin-table"><thead><tr><th>Items</th><th>Total</th><th>Status</th><th>Date</th></tr></thead><tbody>
      ${items.map(o => `
        <tr>
          <td>${o.items.map(i => `${i.qty}× ${Utils.escapeHtml(i.name)}`).join(", ")}</td>
          <td>${Utils.formatCurrency(o.total)}</td>
          <td><span class="status-pill ${o.status === "delivered" || o.status === "confirmed" ? "in" : o.status === "cancelled" ? "out" : "pending"}">${o.status}</span></td>
          <td>${Utils.formatDate(o.createdAt)}</td>
        </tr>`).join("")}
    </tbody></table>`;
  }

  function populateProfileForm(customer) {
    const f = document.getElementById("profile-form");
    f.profileName.value = customer.name;
    f.profilePhone.value = customer.phone;
  }
  document.getElementById("profile-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const customer = CustomerAuth.getCurrentCustomer();
    const data = { name: f.profileName.value.trim(), phone: f.profilePhone.value.trim() };
    if (f.profilePassword.value) data.password = f.profilePassword.value;
    CustomerAuth.updateProfile(customer.id, data);
    f.profilePassword.value = "";
    UI.toast("Profile updated.", "success");
    render();
  });

  document.getElementById("logout-btn").addEventListener("click", () => {
    CustomerAuth.logout();
    UI.toast("Logged out.", "success");
    location.href = "index.html";
  });

  render();
})();
