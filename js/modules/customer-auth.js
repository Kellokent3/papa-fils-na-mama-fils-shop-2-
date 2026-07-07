/**
 * CustomerAuth
 * ------------
 * A lightweight, no-backend customer account system. Orders are only ever
 * created while a customer is logged in, and every order is stamped with
 * that customer's id — so each person only ever sees their own order
 * history, and it's still there if they log out and come back later (the
 * session is stored in localStorage, not sessionStorage).
 *
 * NOTE: passwords are stored in plain text in localStorage. This is a
 * demo-grade account system suited to a no-backend project, not a secure
 * authentication system — it only keeps customers' order histories apart
 * from one another on a shared device, nothing more.
 */

const CustomerAuth = {
  SESSION_KEY: "current_customer_id",

  _customers() { return Storage.get("customers", []); },
  _save(list) { Storage.set("customers", list); },

  normalizePhone(phone) {
    return (phone || "").replace(/[\s-]/g, "");
  },

  findByPhone(phone) {
    const p = this.normalizePhone(phone);
    return this._customers().find(c => this.normalizePhone(c.phone) === p);
  },

  register({ name, phone, password }) {
    if (this.findByPhone(phone)) {
      return { ok: false, error: "An account with this phone number already exists. Please log in instead." };
    }
    const customer = { id: Utils.genId("CUST"), name, phone, password, createdAt: new Date().toISOString() };
    const list = this._customers();
    list.push(customer);
    this._save(list);
    Storage.set(this.SESSION_KEY, customer.id);
    return { ok: true, customer };
  },

  login(phone, password) {
    const customer = this.findByPhone(phone);
    if (!customer || customer.password !== password) {
      return { ok: false, error: "Phone number or password is incorrect." };
    }
    Storage.set(this.SESSION_KEY, customer.id);
    return { ok: true, customer };
  },

  logout() {
    Storage.remove(this.SESSION_KEY);
  },

  isLoggedIn() {
    return !!this.getCurrentCustomer();
  },

  getCurrentCustomer() {
    const id = Storage.get(this.SESSION_KEY, null);
    if (!id) return null;
    return this._customers().find(c => c.id === id) || null;
  },

  updateProfile(id, data) {
    const list = this._customers();
    const idx = list.findIndex(c => c.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...data };
    this._save(list);
    return list[idx];
  },

  /**
   * Gates a page behind login. If nobody is logged in, hides `contentEl`
   * and shows a "please log in / create an account" prompt inside
   * `gateEl`, linking back to account.html with a return path.
   */
  requirePageLogin(gateEl, contentEl) {
    if (this.isLoggedIn()) {
      gateEl.style.display = "none";
      contentEl.style.display = "";
      return true;
    }
    gateEl.style.display = "";
    contentEl.style.display = "none";
    const returnTo = encodeURIComponent(location.pathname.split("/").pop() + location.search);
    Utils.qsa("[data-account-link]", gateEl).forEach(a => a.setAttribute("href", `account.html?next=${returnTo}`));
    return false;
  }
};
