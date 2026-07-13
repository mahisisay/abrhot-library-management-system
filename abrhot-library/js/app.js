/* =========================================================================
   ABRHOT LIBRARY — Application logic
   ========================================================================= */

var STATE = {
  user: null,
  catalog: { q: "", cat: "all", avail: "all", page: 1 },
  dashTab: { admin: "overview", librarian: "overview", member: "overview" },
  bookForm: { open: false, editId: null }
};

/* ---------------------------- small helpers ---------------------------- */
function $(sel, ctx) {
  ctx = ctx || document;
  return ctx.querySelector(sel);
}

function $$(sel, ctx) {
  ctx = ctx || document;
  return Array.from(ctx.querySelectorAll(sel));
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, function(s) {
    var map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[s];
  });
}

function isoDate(d) {
  return d.toISOString().slice(0, 10);
}

function formatDate(d) {
  var dt = (d instanceof Date) ? d : new Date(d);
  return dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function daysDiff(dateStr) {
  return Math.round((new Date(dateStr) - new Date()) / 86400000);
}

function toast(msg, type) {
  type = type || "success";
  var stack = $("#toast-stack");
  var el = document.createElement("div");
  el.className = "toast " + type;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(function() { el.remove(); }, 4200);
}

/* ------------------------------- router --------------------------------- */
function go(route) {
  location.hash = "#/" + route;
}

function currentRoute() {
  return (location.hash.replace(/^#\//, "") || "home").split("?")[0];
}

function render() {
  var route = currentRoute();
  if (route === "dashboard" && !STATE.user) {
    toast("Log in to view your dashboard", "error");
    route = "auth";
    location.hash = "#/auth";
    return;
  }
  $$(".view").forEach(function(v) { v.classList.add("hidden"); });
  var target = document.getElementById("view-" + route) ? route : "home";
  document.getElementById("view-" + target).classList.remove("hidden");
  $$("[data-nav]").forEach(function(a) {
    a.classList.toggle("active", a.dataset.nav === target);
  });
  var navLinks = $("#nav-links");
  if (navLinks) navLinks.classList.remove("open");

  renderNavActions();
  if (target === "home") renderHome();
  if (target === "catalog") renderCatalog();
  if (target === "auth") renderAuthDefaults();
  if (target === "dashboard") renderDashboard();

  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}

/* --------------------------------- nav ----------------------------------- */
function renderNavActions() {
  var box = $("#nav-actions");
  var dashLink = $('[data-nav="dashboard"]');
  if (STATE.user) {
    if (dashLink) dashLink.classList.remove("hidden");
    box.innerHTML =
      '<span class="nav-user-chip">' +
      '<span class="chip-label">' + escapeHtml(STATE.user.name.split(" ")[0]) + '</span>' +
      '<span class="role-pill">' + STATE.user.role + '</span>' +
      '</span>' +
      '<button class="btn btn-ghost-light btn-sm" data-action="logout">Log out</button>';
  } else {
    if (dashLink) dashLink.classList.add("hidden");
    box.innerHTML = '<a href="#/auth" class="btn btn-gold btn-sm">Log in</a>';
  }
}

/* --------------------------------- home ----------------------------------- */
function renderHome() {
  $("#stat-titles").textContent = DB.books.length;
  $("#stat-members").textContent = DB.users.filter(function(u) { return u.role === "member"; }).length;
  $("#stat-loans").textContent = DB.loans.filter(function(l) { return !l.returned; }).length;

  var featured = DB.books.slice().sort(function(a, b) { return b.rating - a.rating; }).slice(0, 4);
  $("#home-featured-grid").innerHTML = featured.map(bookCardHTML).join("");

  $("#home-events-list").innerHTML = DB.events.map(function(e) {
    return '<div class="event-row">' +
      '<div class="event-date"><b>' + e.day + '</b>' + e.mon + '</div>' +
      '<div><strong>' + escapeHtml(e.title) + '</strong><div style="font-size:.85rem;color:#5a4b3a;">' + escapeHtml(e.note) +
      '</div></div>' +
      '<div><span class="badge ok">Open to all</span></div>' +
      '</div>';
  }).join("");
}

/* -------------------------------- catalog --------------------------------- */
function populateCategorySelect() {
  var sel = $("#catalog-category");
  if (!sel || sel.dataset.filled) return;
  sel.insertAdjacentHTML("beforeend", DB.categories.map(function(c) {
    return '<option value="' + c + '">' + c + '</option>';
  }).join(""));
  sel.dataset.filled = "1";
}

function bookCardHTML(b) {
  return '<article class="book-card" data-action="open-book" data-id="' + b.id + '">' +
    '<div class="book-spine" style="background:' + b.spine + '"><span class="book-initial">' + b.initial + '</span></div>' +
    '<div class="book-body">' +
    '<span class="book-cat">' + escapeHtml(b.category) + '</span>' +
    '<h3 class="book-title">' + escapeHtml(b.title) + '</h3>' +
    '<p class="book-author">' + escapeHtml(b.author) + '</p>' +
    '<div class="book-status">' +
    '<span>' + b.year + ' · Shelf ' + b.shelf + '</span>' +
    '<span class="' + (b.available > 0 ? "avail" : "unavail") + '">' + (b.available > 0 ? b.available + " available" :
      "All checked out") + '</span>' +
    '</div>' +
    '</div>' +
    '</article>';
}

function filteredBooks() {
  var q = STATE.catalog.q;
  var cat = STATE.catalog.cat;
  var avail = STATE.catalog.avail;
  return DB.books.filter(function(b) {
    var matchQ = !q || b.title.toLowerCase().indexOf(q.toLowerCase()) !== -1 || b.author.toLowerCase().indexOf(q
      .toLowerCase()) !== -1;
    var matchCat = cat === "all" || b.category === cat;
    var matchAvail = avail === "all" || (avail === "available" ? b.available > 0 : b.available === 0);
    return matchQ && matchCat && matchAvail;
  });
}

function renderCatalog() {
  populateCategorySelect();
  var searchInput = $("#catalog-search");
  if (searchInput) searchInput.value = STATE.catalog.q;

  var catSelect = $("#catalog-category");
  if (catSelect) catSelect.value = STATE.catalog.cat;

  var availSelect = $("#catalog-availability");
  if (availSelect) availSelect.value = STATE.catalog.avail;

  var all = filteredBooks();
  var pageSize = 8;
  var totalPages = Math.max(1, Math.ceil(all.length / pageSize));
  if (STATE.catalog.page > totalPages) STATE.catalog.page = totalPages;
  var start = (STATE.catalog.page - 1) * pageSize;
  var items = all.slice(start, start + pageSize);

  var metaEl = $("#catalog-meta");
  if (metaEl) metaEl.textContent = all.length + " title" + (all.length !== 1 ? "s" : "") + " found";

  var gridEl = $("#catalog-grid");
  if (gridEl) {
    gridEl.innerHTML = items.length ? items.map(bookCardHTML).join("") :
      '<div class="empty-state" style="grid-column:1/-1;"><span class="glyph">✟</span>No titles match your search.</div>';
  }

  var pagEl = $("#catalog-pagination");
  if (pagEl) {
    pagEl.innerHTML = "";
    if (totalPages > 1) {
      for (var p = 1; p <= totalPages; p++) {
        var btn = document.createElement("button");
        btn.textContent = p;
        btn.className = p === STATE.catalog.page ? "active" : "";
        (function(page) {
          btn.addEventListener("click", function() {
            STATE.catalog.page = page;
            renderCatalog();
          });
        })(p);
        pagEl.appendChild(btn);
      }
    }
  }
}

/* ---------------------------- book detail modal ---------------------------- */
function openBookModal(bookId) {
  var b = DB.book(bookId);
  if (!b) return;
  var user = STATE.user;
  var footer = "";

  if (!user) {
    footer = '<button class="btn btn-primary" data-action="go-auth">Log in to reserve</button>';
  } else if (user.role === "member") {
    var borrowed = DB.loans.some(function(l) { return l.bookId === b.id && l.userId === user.id && !l.returned; });
    var reserved = DB.reservations.some(function(r) { return r.bookId === b.id && r.userId === user.id && r.status ===
        "waiting"; });
    if (borrowed) {
      footer = '<span class="badge ok">You currently have this on loan</span>';
    } else if (reserved) {
      footer = '<span class="badge warn">Already on your reservation list</span>' +
        '<button class="btn btn-ghost btn-sm" data-action="cancel-res-modal" data-id="' + b.id +
        '">Cancel reservation</button>';
    } else {
      footer = '<button class="btn btn-gold" data-action="reserve-modal" data-id="' + b.id + '">Reserve this book</button>';
    }
  } else if (user.role === "librarian" || user.role === "admin") {
    var members = DB.users.filter(function(u) { return u.role === "member" && u.status === "active"; });
    footer = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
      '<select id="issue-member-select" ' + (b.available < 1 ? "disabled" : "") + '>' +
      '<option value="">Select member…</option>' +
      members.map(function(m) { return '<option value="' + m.id + '">' + escapeHtml(m.name) + '</option>'; }).join("") +
      '</select>' +
      '<button class="btn btn-primary btn-sm" data-action="issue-modal" data-id="' + b.id + '" ' + (b.available < 1 ?
        "disabled" : "") + '>Issue to member</button>' +
      '</div>' +
      '<button class="btn btn-ghost btn-sm" data-action="edit-book-modal" data-id="' + b.id + '">Edit book</button>';
  }

  var modalRoot = $("#modal-root");
  if (!modalRoot) return;

  modalRoot.innerHTML =
    '<div class="modal-backdrop" data-action="backdrop">' +
    '<div class="modal" role="dialog" aria-modal="true" aria-label="' + escapeHtml(b.title) + ' details">' +
    '<div class="modal-head">' +
    '<div>' +
    '<span class="eyebrow">' + escapeHtml(b.category) + '</span>' +
    '<h2 style="margin-top:.2em;">' + escapeHtml(b.title) + '</h2>' +
    '<p style="margin:0;color:#5a4b3a;">by ' + escapeHtml(b.author) + ' · ' + b.year + '</p>' +
    '</div>' +
    '<button class="modal-close" data-action="close-modal" aria-label="Close">×</button>' +
    '</div>' +
    '<div class="modal-body">' +
    '<div class="detail-grid">' +
    '<div class="book-spine spine-lg" style="background:' + b.spine + '"><span class="book-initial">' + b.initial +
    '</span></div>' +
    '<div>' +
    '<ul class="meta-list">' +
    '<li><span>ISBN</span><span class="mono">' + b.isbn + '</span></li>' +
    '<li><span>Shelf location</span><span class="mono">' + b.shelf + '</span></li>' +
    '<li><span>Copies</span><span>' + b.available + ' of ' + b.total + ' available</span></li>' +
    '<li><span>Rating</span><span>★ ' + b.rating.toFixed(1) + '</span></li>' +
    '</ul>' +
    '<p style="margin-top:14px;">' + escapeHtml(b.summary) + '</p>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div class="modal-foot">' + footer + '</div>' +
    '</div>' +
    '</div>';
}

function closeModal() {
  var modalRoot = $("#modal-root");
  if (modalRoot) modalRoot.innerHTML = "";
}

/* ------------------------------ core actions -------------------------------- */
function issueBookToUser(bookId, userId) {
  var book = DB.book(bookId);
  var member = DB.user(userId);
  if (!book || !member) { toast("Select a member first", "error"); return false; }
  if (book.available < 1) { toast("No copies available", "error"); return false; }
  if (DB.activeLoans(userId).length >= DB.rules.maxLoansPerMember) {
    toast(member.name + " has reached the " + DB.rules.maxLoansPerMember + "-book borrowing limit", "error");
    return false;
  }
  book.available--;
  var today = new Date();
  var due = new Date();
  due.setDate(today.getDate() + DB.rules.loanDays);
  DB.loans.push({ id: DB.nextIds.loan++, bookId: bookId, userId: userId, borrowed: isoDate(today), due: isoDate(due),
    returned: null, fine: 0, paid: false });
  var rIdx = -1;
  for (var i = 0; i < DB.reservations.length; i++) {
    if (DB.reservations[i].bookId === bookId && DB.reservations[i].userId === userId && DB.reservations[i].status ===
      "waiting") {
      rIdx = i;
      break;
    }
  }
  if (rIdx > -1) DB.reservations.splice(rIdx, 1);
  toast('Issued "' + book.title + '" to ' + member.name + ' — due ' + formatDate(due), "success");
  return true;
}

function returnLoan(loanId) {
  var loan = null;
  for (var i = 0; i < DB.loans.length; i++) {
    if (DB.loans[i].id === loanId) { loan = DB.loans[i]; break; }
  }
  if (!loan || loan.returned) return;
  var today = new Date();
  loan.returned = isoDate(today);
  var daysLate = Math.max(0, Math.round((today - new Date(loan.due)) / 86400000));
  loan.fine = daysLate * DB.rules.finePerDay;
  loan.paid = loan.fine === 0;
  var book = DB.book(loan.bookId);
  book.available = Math.min(book.total, book.available + 1);
  toast(daysLate > 0 ? "Returned — " + daysLate + "d late, fine ETB " + loan.fine : "Returned on time", daysLate > 0 ?
    "error" : "success");
  renderDashboard();
}

function reserveBook(bookId, userId) {
  DB.reservations.push({ id: DB.nextIds.reservation++, bookId: bookId, userId: userId, date: isoDate(new Date()),
    status: "waiting" });
  toast("Reservation placed — we'll notify you when it's ready", "success");
}

function cancelReservation(resId) {
  var newRes = [];
  for (var i = 0; i < DB.reservations.length; i++) {
    if (DB.reservations[i].id !== resId) newRes.push(DB.reservations[i]);
  }
  DB.reservations = newRes;
  toast("Reservation cancelled");
  renderDashboard();
}

function fulfillReservation(resId) {
  var res = null;
  for (var i = 0; i < DB.reservations.length; i++) {
    if (DB.reservations[i].id === resId) { res = DB.reservations[i]; break; }
  }
  if (!res) return;
  var book = DB.book(res.bookId);
  if (book.available < 1) { toast("No copies available yet", "error"); return; }
  if (issueBookToUser(res.bookId, res.userId)) {
    var newRes = [];
    for (var j = 0; j < DB.reservations.length; j++) {
      if (DB.reservations[j].id !== resId) newRes.push(DB.reservations[j]);
    }
    DB.reservations = newRes;
  }
  renderDashboard();
}

function payFine(loanId) {
  for (var i = 0; i < DB.loans.length; i++) {
    if (DB.loans[i].id === loanId) { DB.loans[i].paid = true;
      toast("Payment recorded — thank you", "success"); break; }
  }
  renderDashboard();
}

function requestRenewal() { toast("Renewal request sent to the front desk", "success"); }

function pickSpineColor(id) { return ["var(--meskel)", "var(--indigo)", "var(--gold)"][id % 3]; }

function upsertBook(data, editId) {
  if (editId) {
    var b = DB.book(editId);
    var deltaTotal = data.total - b.total;
    b.title = data.title;
    b.author = data.author;
    b.category = data.category;
    b.year = data.year;
    b.isbn = data.isbn;
    b.shelf = data.shelf;
    b.summary = data.summary;
    b.total = data.total;
    b.available = Math.max(0, Math.min(b.total, b.available + deltaTotal));
    toast("Book updated", "success");
  } else {
    var id = DB.nextIds.book++;
    var newBook = {
      id: id,
      title: data.title,
      author: data.author,
      category: data.category,
      year: data.year,
      isbn: data.isbn,
      shelf: data.shelf,
      total: data.total,
      available: data.total,
      initial: data.title.trim().charAt(0).toUpperCase() || "?",
      spine: pickSpineColor(id),
      rating: 4.0,
      summary: data.summary
    };
    DB.books.push(newBook);
    toast("Book added to catalog", "success");
  }
  renderDashboard();
}

function deleteBook(bookId) {
  var hasActiveLoan = false;
  for (var i = 0; i < DB.loans.length; i++) {
    if (DB.loans[i].bookId === bookId && !DB.loans[i].returned) { hasActiveLoan = true; break; }
  }
  if (hasActiveLoan) {
    toast("Cannot delete — this title has active loans", "error");
    return;
  }
  var newBooks = [];
  for (var j = 0; j < DB.books.length; j++) {
    if (DB.books[j].id !== bookId) newBooks.push(DB.books[j]);
  }
  DB.books = newBooks;
  toast("Book removed from catalog", "success");
  renderDashboard();
}

function updateUserRole(userId, role) {
  var u = DB.user(userId);
  if (u) { u.role = role;
    toast(u.name + "'s role set to " + role, "success"); }
  renderDashboard();
}

function toggleUserStatus(userId) {
  var u = DB.user(userId);
  if (u) { u.status = u.status === "active" ? "suspended" : "active";
    toast(u.name + " is now " + u.status, "success"); }
  renderDashboard();
}

function deleteUser(userId) {
  if (STATE.user && STATE.user.id === userId) { toast("You can't delete the account you're logged in as", "error"); return; }
  var hasActiveLoan = false;
  for (var i = 0; i < DB.loans.length; i++) {
    if (DB.loans[i].userId === userId && !DB.loans[i].returned) { hasActiveLoan = true; break; }
  }
  if (hasActiveLoan) { toast("Cannot delete — member has active loans", "error"); return; }
  var newUsers = [];
  for (var j = 0; j < DB.users.length; j++) {
    if (DB.users[j].id !== userId) newUsers.push(DB.users[j]);
  }
  DB.users = newUsers;
  toast("Member account removed", "success");
  renderDashboard();
}

/* --------------------------------- auth ----------------------------------- */
function renderAuthDefaults() {
  showAuthTab("login");
  var loginForm = $("#login-form");
  if (loginForm) loginForm.reset();
  var registerForm = $("#register-form");
  if (registerForm) registerForm.reset();
}

function showAuthTab(tab) {
  var tabLogin = $("#tab-login");
  var tabRegister = $("#tab-register");
  var loginPanel = $("#login-panel");
  var registerPanel = $("#register-panel");

  if (tabLogin) tabLogin.classList.toggle("active", tab === "login");
  if (tabRegister) tabRegister.classList.toggle("active", tab === "register");
  if (loginPanel) loginPanel.classList.toggle("hidden", tab !== "login");
  if (registerPanel) registerPanel.classList.toggle("hidden", tab !== "register");
}

function login(email, password) {
  var u = null;
  for (var i = 0; i < DB.users.length; i++) {
    if (DB.users[i].email.toLowerCase() === email.toLowerCase() && DB.users[i].password === password) {
      u = DB.users[i];
      break;
    }
  }
  if (!u) { toast("Invalid email or password", "error"); return false; }
  if (u.status === "suspended") { toast("This account is suspended — contact the front desk", "error"); return false; }
  STATE.user = u;
  toast("Welcome back, " + u.name.split(" ")[0], "success");
  return true;
}

function register(data) {
  var exists = false;
  for (var i = 0; i < DB.users.length; i++) {
    if (DB.users[i].email.toLowerCase() === data.email.toLowerCase()) { exists = true; break; }
  }
  if (exists) {
    toast("An account with that email already exists", "error");
    return false;
  }
  var u = { id: DB.nextIds.user++, name: data.name, email: data.email, password: data.password, role: "member",
    joined: isoDate(new Date()), phone: data.phone || "—", status: "active" };
  DB.users.push(u);
  STATE.user = u;
  toast("Account created — welcome to Abrhot Library!", "success");
  return true;
}

function logout() { STATE.user = null;
  toast("Signed out");
  go("home"); }

/* ------------------------------- dashboard ---------------------------------- */
function statCard(value, label) {
  return '<div class="stat-card"><b>' + value + '</b><span>' + label + '</span></div>';
}

function loanStatusBadge(loan) {
  if (loan.returned) return loan.fine > 0 ? '<span class="badge due">Returned late</span>' :
    '<span class="badge ok">Returned on time</span>';
  var d = daysDiff(loan.due);
  if (d < 0) return '<span class="badge due">Overdue ' + Math.abs(d) + 'd</span>';
  if (d <= 3) return '<span class="badge warn">Due in ' + d + 'd</span>';
  return '<span class="badge ok">On loan</span>';
}

function estimateFine(loan) {
  if (loan.returned) return loan.fine;
  var late = Math.max(0, -daysDiff(loan.due));
  return late * DB.rules.finePerDay;
}

function renderDashboard() {
  var user = STATE.user;
  if (!user) return;

  var eyebrow = $("#dash-eyebrow");
  if (eyebrow) eyebrow.textContent = user.role === "admin" ? "Administrator" : user.role === "librarian" ?
    "Librarian desk" : "My library";

  var heading = $("#dash-heading");
  if (heading) heading.textContent = "Welcome, " + user.name.split(" ")[0];

  var root = $("#dashboard-root");
  if (!root) return;

  if (user.role === "admin") root.innerHTML = adminDashboardHTML();
  else if (user.role === "librarian") root.innerHTML = librarianDashboardHTML();
  else root.innerHTML = memberDashboardHTML();

  setTimeout(wireDashboard, 50);
}

function dashShell(role, tabs, panels) {
  var active = STATE.dashTab[role] || tabs[0].key;
  var html = '<div class="dash-layout">' +
    '<aside class="dash-side">' +
    '<div class="who"><b>' + escapeHtml(STATE.user.name) + '</b><span class="role-pill">' + STATE.user.role + '</span></div>';
  for (var i = 0; i < tabs.length; i++) {
    html += '<button class="dash-tab ' + (tabs[i].key === active ? "active" : "") + '" data-tab="' + tabs[i].key + '">' + tabs[
      i].label + '</button>';
  }
  html += '</aside><div class="dash-main">';
  for (var j = 0; j < panels.length; j++) {
    html += '<div class="dash-panel ' + (panels[j].key === active ? "active" : "") + '" id="panel-' + panels[j].key + '">' +
      panels[j].html + '</div>';
  }
  html += '</div></div>';
  return html;
}

/* ---- shared: book manager ---- */
function bookFormHTML() {
  if (!STATE.bookForm.open) {
    return '<button class="btn btn-gold btn-sm" data-action="open-book-form">+ Add a new title</button>';
  }
  var b = STATE.bookForm.editId ? DB.book(STATE.bookForm.editId) : null;
  return '<div class="form-card" style="margin-bottom:20px;">' +
    '<h3>' + (b ? "Edit book" : "Add a new title") + '</h3>' +
    '<form id="book-form">' +
    '<div class="grid-2">' +
    '<div class="field"><label>Title</label><input name="title" required value="' + (b ? escapeHtml(b.title) : "") +
    '"></div>' +
    '<div class="field"><label>Author</label><input name="author" required value="' + (b ? escapeHtml(b.author) : "") +
    '"></div>' +
    '<div class="field"><label>Category</label><select name="category">' +
    DB.categories.map(function(c) { return '<option ' + (b && b.category === c ? "selected" : "") + '>' + c +
      '</option>'; }).join("") +
    '</select></div>' +
    '<div class="field"><label>Year</label><input type="number" name="year" required value="' + (b ? b.year : 2026) +
    '"></div>' +
    '<div class="field"><label>ISBN</label><input name="isbn" required value="' + (b ? b.isbn : "") + '"></div>' +
    '<div class="field"><label>Shelf location</label><input name="shelf" required value="' + (b ? b.shelf : "") +
    '"></div>' +
    '<div class="field"><label>Total copies</label><input type="number" min="1" name="total" required value="' + (b ?
      b.total : 1) + '"></div>' +
    '</div>' +
    '<div class="field"><label>Summary</label><textarea name="summary" rows="3">' + (b ? escapeHtml(b.summary) : "") +
    '</textarea></div>' +
    '<div style="display:flex;gap:10px;">' +
    '<button class="btn btn-primary" type="submit">' + (b ? "Save changes" : "Add book") + '</button>' +
    '<button class="btn btn-ghost" type="button" data-action="cancel-book-form">Cancel</button>' +
    '</div>' +
    '</form>' +
    '</div>';
}

function booksManagerHTML() {
  return '<div class="panel-toolbar"><h3>Catalog (' + DB.books.length + ' titles)</h3></div>' +
    bookFormHTML() +
    '<div class="table-wrap"><table class="data-table">' +
    '<thead><tr><th>Title</th><th>Author</th><th>Category</th><th>Copies</th><th>Actions</th></tr></thead>' +
    '<tbody>' +
    DB.books.map(function(b) {
      return '<tr>' +
        '<td>' + escapeHtml(b.title) + '</td>' +
        '<td>' + escapeHtml(b.author) + '</td>' +
        '<td>' + escapeHtml(b.category) + '</td>' +
        '<td class="mono">' + b.available + '/' + b.total + '</td>' +
        '<td class="table-actions">' +
        '<button class="btn btn-ghost btn-sm" data-action="edit-book" data-id="' + b.id + '">Edit</button>' +
        '<button class="btn btn-outline-danger btn-sm" data-action="delete-book" data-id="' + b.id +
        '">Delete</button>' +
        '</td>' +
        '</tr>';
    }).join("") +
    '</tbody></table></div>';
}

/* ---- ADMIN ---- */
function adminDashboardHTML() {
  var totalMembers = DB.users.filter(function(u) { return u.role === "member"; }).length;
  var activeLoans = DB.loans.filter(function(l) { return !l.returned; }).length;
  var finesCollected = 0;
  for (var i = 0; i < DB.loans.length; i++) {
    if (DB.loans[i].paid && DB.loans[i].fine > 0) finesCollected += DB.loans[i].fine;
  }
  var overdue = DB.overdue().length;

  var overviewHTML =
    '<div class="stat-row">' +
    statCard(DB.books.length, "Titles in catalog") +
    statCard(totalMembers, "Registered members") +
    statCard(activeLoans, "Active loans") +
    statCard(overdue, "Overdue right now") +
    '</div>' +
    '<div class="card">' +
    '<h3>Fines collected to date</h3>' +
    '<p style="font-family:\'Fraunces\',serif;font-size:2rem;color:var(--meskel);margin:0;">ETB ' + finesCollected +
    '</p>' +
    '</div>';

  var usersHTML =
    '<div class="panel-toolbar"><h3>Members & staff (' + DB.users.length + ')</h3></div>' +
    '<div class="table-wrap"><table class="data-table">' +
    '<thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>' +
    '<tbody>' +
    DB.users.map(function(u) {
      return '<tr>' +
        '<td>' + escapeHtml(u.name) + '</td>' +
        '<td>' + escapeHtml(u.email) + '</td>' +
        '<td><select data-action="change-role" data-id="' + u.id + '" ' + (u.id === STATE.user.id ? "disabled" :
          "") + '>' +
        ["member", "librarian", "admin"].map(function(r) {
          return '<option value="' + r + '" ' + (u.role === r ? "selected" : "") + '>' + r +
            '</option>';
        }).join("") +
        '</select></td>' +
        '<td><span class="badge ' + (u.status === "active" ? "ok" : "due") + '">' + u.status + '</span></td>' +
        '<td class="mono">' + u.joined + '</td>' +
        '<td class="table-actions">' +
        '<button class="btn btn-ghost btn-sm" data-action="toggle-status" data-id="' + u.id + '">' + (u.status ===
          "active" ? "Suspend" : "Activate") + '</button>' +
        '<button class="btn btn-outline-danger btn-sm" data-action="delete-user" data-id="' + u.id + '" ' + (u
          .id === STATE.user.id ? "disabled" : "") + '>Delete</button>' +
        '</td>' +
        '</tr>';
    }).join("") +
    '</tbody></table></div>';

  var reportsHTML =
    '<div class="card" style="margin-bottom:20px;">' +
    '<h3>Overdue loans</h3>' +
    '<div class="table-wrap"><table class="data-table">' +
    '<thead><tr><th>Member</th><th>Book</th><th>Due</th><th>Days late</th><th>Est. fine</th></tr></thead>' +
    '<tbody>' +
    (DB.overdue().length ? DB.overdue().map(function(l) {
      return '<tr><td>' + escapeHtml(DB.user(l.userId).name) + '</td><td>' + escapeHtml(DB.book(l.bookId)
        .title) + '</td><td class="mono">' + l.due + '</td><td>' + Math.abs(daysDiff(l.due)) +
        '</td><td>ETB ' + estimateFine(l) + '</td></tr>';
    }).join("") : '<tr><td colspan="5">No overdue loans right now.</td></tr>') +
    '</tbody></table></div>' +
    '</div>' +
    '<div class="card">' +
    '<h3>Titles per category</h3>' +
    '<ul class="meta-list">' +
    DB.categories.map(function(c) {
      return '<li><span>' + c + '</span><span>' + DB.books.filter(function(b) { return b.category === c; })
        .length + '</span></li>';
    }).join("") +
    '</ul>' +
    '</div>';

  return dashShell("admin",
    [{ key: "overview", label: "Overview" }, { key: "books", label: "Manage books" }, { key: "members",
      label: "Manage members" }, { key: "reports", label: "Reports" }],
    [{ key: "overview", html: overviewHTML }, { key: "books", html: booksManagerHTML() }, { key: "members",
      html: usersHTML }, { key: "reports", html: reportsHTML }]
  );
}

/* ---- LIBRARIAN ---- */
function librarianDashboardHTML() {
  var availableCopies = 0;
  for (var i = 0; i < DB.books.length; i++) availableCopies += DB.books[i].available;
  var activeLoans = DB.loans.filter(function(l) { return !l.returned; });
  var waitingRes = DB.reservations.filter(function(r) { return r.status === "waiting"; });
  var overdue = DB.overdue();

  var overviewHTML =
    '<div class="stat-row">' +
    statCard(availableCopies, "Copies on shelf") +
    statCard(activeLoans.length, "Active loans") +
    statCard(waitingRes.length, "Reservations waiting") +
    statCard(overdue.length, "Overdue") +
    '</div>';

  var members = DB.users.filter(function(u) { return u.role === "member" && u.status === "active"; });
  var availableBooks = DB.books.filter(function(b) { return b.available > 0; });
  var issueReturnHTML =
    '<div class="card" style="margin-bottom:22px;">' +
    '<h3>Issue a book</h3>' +
    '<form id="issue-form" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;">' +
    '<div class="field" style="flex:1;min-width:180px;margin:0;"><label>Member</label>' +
    '<select name="userId" required><option value="">Select member…</option>' +
    members.map(function(m) { return '<option value="' + m.id + '">' + escapeHtml(m.name) + '</option>'; }).join(
      "") +
    '</select></div>' +
    '<div class="field" style="flex:1;min-width:180px;margin:0;"><label>Book</label>' +
    '<select name="bookId" required><option value="">Select title…</option>' +
    availableBooks.map(function(b) { return '<option value="' + b.id + '">' + escapeHtml(b.title) + ' (' + b
      .available + ' left)</option>'; }).join("") +
    '</select></div>' +
    '<button class="btn btn-primary" type="submit">Issue book</button>' +
    '</form>' +
    '</div>' +
    '<div class="panel-toolbar"><h3>Active loans (' + activeLoans.length + ')</h3></div>' +
    '<div class="table-wrap"><table class="data-table">' +
    '<thead><tr><th>Member</th><th>Book</th><th>Due</th><th>Status</th><th>Actions</th></tr></thead>' +
    '<tbody>' +
    (activeLoans.length ? activeLoans.map(function(l) {
      return '<tr>' +
        '<td>' + escapeHtml(DB.user(l.userId).name) + '</td>' +
        '<td>' + escapeHtml(DB.book(l.bookId).title) + '</td>' +
        '<td class="mono">' + l.due + '</td>' +
        '<td>' + loanStatusBadge(l) + '</td>' +
        '<td><button class="btn btn-gold btn-sm" data-action="return-loan" data-id="' + l.id +
        '">Mark returned</button></td>' +
        '</tr>';
    }).join("") : '<tr><td colspan="5">No active loans.</td></tr>') +
    '</tbody></table></div>';

  var reservationsHTML =
    '<div class="panel-toolbar"><h3>Reservation queue (' + waitingRes.length + ')</h3></div>' +
    '<div class="table-wrap"><table class="data-table">' +
    '<thead><tr><th>Member</th><th>Book</th><th>Requested</th><th>Actions</th></tr></thead>' +
    '<tbody>' +
    (waitingRes.length ? waitingRes.map(function(r) {
      var book = DB.book(r.bookId);
      return '<tr>' +
        '<td>' + escapeHtml(DB.user(r.userId).name) + '</td>' +
        '<td>' + escapeHtml(book.title) + '</td>' +
        '<td class="mono">' + r.date + '</td>' +
        '<td class="table-actions">' +
        '<button class="btn btn-gold btn-sm" data-action="fulfill-res" data-id="' + r.id + '" ' + (book
          .available < 1 ? "disabled" : "") + '>' + (book.available < 1 ? "Awaiting copy" :
          "Fulfill") + '</button>' +
        '<button class="btn btn-ghost btn-sm" data-action="cancel-res" data-id="' + r.id +
        '">Cancel</button>' +
        '</td>' +
        '</tr>';
    }).join("") : '<tr><td colspan="4">No reservations waiting.</td></tr>') +
    '</tbody></table></div>';

  var overdueHTML =
    '<div class="panel-toolbar"><h3>Overdue loans (' + overdue.length + ')</h3></div>' +
    '<div class="table-wrap"><table class="data-table">' +
    '<thead><tr><th>Member</th><th>Book</th><th>Due</th><th>Days late</th><th>Est. fine</th><th>Actions</th></tr></thead>' +
    '<tbody>' +
    (overdue.length ? overdue.map(function(l) {
      return '<tr>' +
        '<td>' + escapeHtml(DB.user(l.userId).name) + '</td>' +
        '<td>' + escapeHtml(DB.book(l.bookId).title) + '</td>' +
        '<td class="mono">' + l.due + '</td>' +
        '<td>' + Math.abs(daysDiff(l.due)) + '</td>' +
        '<td>ETB ' + estimateFine(l) + '</td>' +
        '<td class="table-actions">' +
        '<button class="btn btn-ghost btn-sm" data-action="remind-loan" data-id="' + l.id +
        '">Send reminder</button>' +
        '<button class="btn btn-gold btn-sm" data-action="return-loan" data-id="' + l.id +
        '">Mark returned</button>' +
        '</td>' +
        '</tr>';
    }).join("") : '<tr><td colspan="6">Nothing overdue — well done.</td></tr>') +
    '</tbody></table></div>';

  return dashShell("librarian",
    [{ key: "overview", label: "Overview" }, { key: "issue", label: "Issue & return" }, { key: "books",
      label: "Manage catalog" }, { key: "reservations", label: "Reservations" }, { key: "overdue",
      label: "Overdue" }],
    [{ key: "overview", html: overviewHTML }, { key: "issue", html: issueReturnHTML }, { key: "books",
      html: booksManagerHTML() }, { key: "reservations", html: reservationsHTML }, { key: "overdue",
      html: overdueHTML }]
  );
}

/* ---- MEMBER ---- */
function memberDashboardHTML() {
  var user = STATE.user;
  var activeLoans = DB.activeLoans(user.id);
  var reservations = DB.reservations.filter(function(r) { return r.userId === user.id; });
  var history = DB.history(user.id);
  var unpaidFines = history.filter(function(l) { return l.returned && l.fine > 0 && !l.paid; });
  var totalOwed = 0;
  for (var i = 0; i < unpaidFines.length; i++) totalOwed += unpaidFines[i].fine;
  var nextDue = activeLoans.length ? activeLoans.reduce(function(min, l) {
    return new Date(l.due) < new Date(min.due) ? l : min;
  }).due : null;

  var overviewHTML =
    '<div class="stat-row">' +
    statCard(activeLoans.length, "Books on loan") +
    statCard(reservations.filter(function(r) { return r.status === "waiting"; }).length, "Reservations waiting") +
    statCard("ETB " + totalOwed, "Fines owed") +
    statCard(nextDue ? formatDate(nextDue) : "—", "Next due date") +
    '</div>';

  var loansHTML =
    '<div class="panel-toolbar"><h3>My current loans</h3></div>' +
    '<div class="table-wrap"><table class="data-table">' +
    '<thead><tr><th>Book</th><th>Borrowed</th><th>Due</th><th>Status</th><th>Actions</th></tr></thead>' +
    '<tbody>' +
    (activeLoans.length ? activeLoans.map(function(l) {
      return '<tr>' +
        '<td>' + escapeHtml(DB.book(l.bookId).title) + '</td>' +
        '<td class="mono">' + l.borrowed + '</td>' +
        '<td class="mono">' + l.due + '</td>' +
        '<td>' + loanStatusBadge(l) + '</td>' +
        '<td><button class="btn btn-ghost btn-sm" data-action="request-renewal">Request renewal</button></td>' +
        '</tr>';
    }).join("") : '<tr><td colspan="5">You have no books on loan. <a href="#/catalog">Browse the catalog →</a></td></tr>') +
    '</tbody></table></div>';

  var resHTML =
    '<div class="panel-toolbar"><h3>My reservations</h3></div>' +
    '<div class="table-wrap"><table class="data-table">' +
    '<thead><tr><th>Book</th><th>Requested</th><th>Status</th><th>Actions</th></tr></thead>' +
    '<tbody>' +
    (reservations.length ? reservations.map(function(r) {
      return '<tr>' +
        '<td>' + escapeHtml(DB.book(r.bookId).title) + '</td>' +
        '<td class="mono">' + r.date + '</td>' +
        '<td><span class="badge warn">' + r.status + '</span></td>' +
        '<td><button class="btn btn-outline-danger btn-sm" data-action="cancel-res" data-id="' + r.id +
        '">Cancel</button></td>' +
        '</tr>';
    }).join("") : '<tr><td colspan="4">No reservations yet.</td></tr>') +
    '</tbody></table></div>';

  var historyHTML =
    '<div class="panel-toolbar"><h3>Borrowing history</h3></div>' +
    '<div class="table-wrap"><table class="data-table">' +
    '<thead><tr><th>Book</th><th>Borrowed</th><th>Returned</th><th>Fine</th></tr></thead>' +
    '<tbody>' +
    (history.length ? history.map(function(l) {
      return '<tr>' +
        '<td>' + escapeHtml(DB.book(l.bookId).title) + '</td>' +
        '<td class="mono">' + l.borrowed + '</td>' +
        '<td class="mono">' + (l.returned || "—") + '</td>' +
        '<td>' + (l.fine > 0 ? "ETB " + l.fine : "—") + '</td>' +
        '</tr>';
    }).join("") : '<tr><td colspan="4">No history yet.</td></tr>') +
    '</tbody></table></div>';

  var finesHTML =
    '<div class="card" style="margin-bottom:18px;">' +
    '<h3>Outstanding balance</h3>' +
    '<p style="font-family:\'Fraunces\',serif;font-size:2rem;color:var(--meskel);margin:0;">ETB ' + totalOwed +
    '</p>' +
    '</div>' +
    '<div class="table-wrap"><table class="data-table">' +
    '<thead><tr><th>Book</th><th>Returned</th><th>Fine</th><th>Actions</th></tr></thead>' +
    '<tbody>' +
    (unpaidFines.length ? unpaidFines.map(function(l) {
      return '<tr>' +
        '<td>' + escapeHtml(DB.book(l.bookId).title) + '</td>' +
        '<td class="mono">' + l.returned + '</td>' +
        '<td>ETB ' + l.fine + '</td>' +
        '<td><button class="btn btn-gold btn-sm" data-action="pay-fine" data-id="' + l.id +
        '">Pay now</button></td>' +
        '</tr>';
    }).join("") : '<tr><td colspan="4">No outstanding fines. 🎉</td></tr>') +
    '</tbody></table></div>';

  var profileHTML =
    '<div class="form-card" style="max-width:480px;">' +
    '<h3>My profile</h3>' +
    '<form id="profile-form">' +
    '<div class="field"><label>Full name</label><input name="name" required value="' + escapeHtml(user.name) +
    '"></div>' +
    '<div class="field"><label>Email</label><input value="' + escapeHtml(user.email) + '" disabled></div>' +
    '<div class="field"><label>Phone</label><input name="phone" value="' + escapeHtml(user.phone) + '"></div>' +
    '<div class="field"><label>New password (optional)</label><input type="password" name="password" placeholder="Leave blank to keep current password"></div>' +
    '<button class="btn btn-primary" type="submit">Save changes</button>' +
    '</form>' +
    '</div>';

  return dashShell("member",
    [{ key: "overview", label: "Overview" }, { key: "loans", label: "My loans" }, { key: "reservations",
      label: "Reservations" }, { key: "history", label: "History" }, { key: "fines", label: "Fines" },
      { key: "profile", label: "Profile" }],
    [{ key: "overview", html: overviewHTML }, { key: "loans", html: loansHTML }, { key: "reservations",
      html: resHTML }, { key: "history", html: historyHTML }, { key: "fines", html: finesHTML },
      { key: "profile", html: profileHTML }]
  );
}

/* ---- wiring for dashboard ---- */
function wireDashboard() {
  var role = STATE.user.role;

  // Tab clicks
  var tabs = $$(".dash-tab");
  for (var i = 0; i < tabs.length; i++) {
    (function(tab) {
      tab.removeEventListener("click", handleDashTabClick);
      tab.addEventListener("click", handleDashTabClick);
    })(tabs[i]);
  }

  function handleDashTabClick() {
    var tabKey = this.dataset.tab;
    STATE.dashTab[role] = tabKey;
    var allTabs = $$(".dash-tab");
    for (var i = 0; i < allTabs.length; i++) allTabs[i].classList.remove("active");
    var allPanels = $$(".dash-panel");
    for (var j = 0; j < allPanels.length; j++) allPanels[j].classList.remove("active");
    this.classList.add("active");
    var panel = document.getElementById("panel-" + tabKey);
    if (panel) panel.classList.add("active");
  }

  // Issue form
  var issueForm = $("#issue-form");
  if (issueForm) {
    issueForm.removeEventListener("submit", handleIssueSubmit);
    issueForm.addEventListener("submit", handleIssueSubmit);
  }

  function handleIssueSubmit(e) {
    e.preventDefault();
    var fd = new FormData(this);
    var bookId = Number(fd.get("bookId"));
    var userId = Number(fd.get("userId"));
    if (!bookId || !userId) { toast("Choose a member and a book", "error"); return; }
    if (issueBookToUser(bookId, userId)) renderDashboard();
  }

  // Book form
  var bookForm = $("#book-form");
  if (bookForm) {
    bookForm.removeEventListener("submit", handleBookSubmit);
    bookForm.addEventListener("submit", handleBookSubmit);
  }

  function handleBookSubmit(e) {
    e.preventDefault();
    var fd = new FormData(this);
    var data = {
      title: fd.get("title").trim(),
      author: fd.get("author").trim(),
      category: fd.get("category"),
      year: Number(fd.get("year")),
      isbn: fd.get("isbn").trim(),
      shelf: fd.get("shelf").trim(),
      total: Math.max(1, Number(fd.get("total"))),
      summary: fd.get("summary").trim() || "No summary provided yet."
    };
    upsertBook(data, STATE.bookForm.editId);
    STATE.bookForm = { open: false, editId: null };
    renderDashboard();
  }

  // Profile form
  var profileForm = $("#profile-form");
  if (profileForm) {
    profileForm.removeEventListener("submit", handleProfileSubmit);
    profileForm.addEventListener("submit", handleProfileSubmit);
  }

  function handleProfileSubmit(e) {
    e.preventDefault();
    var fd = new FormData(this);
    STATE.user.name = fd.get("name").trim() || STATE.user.name;
    STATE.user.phone = fd.get("phone").trim() || STATE.user.phone;
    if (fd.get("password")) STATE.user.password = fd.get("password");
    toast("Profile updated", "success");
    renderDashboard();
  }

  // Delegated events for dynamic content
  var root = $("#dashboard-root");
  if (root) {
    root.removeEventListener("click", dashboardActionHandler);
    root.removeEventListener("change", dashboardActionHandler);
    root.addEventListener("click", dashboardActionHandler);
    root.addEventListener("change", dashboardActionHandler);
  }
}

function dashboardActionHandler(e) {
  var el = e.target.closest("[data-action]");
  if (!el) return;
  var id = Number(el.dataset.id);
  switch (el.dataset.action) {
    case "open-book-form":
      STATE.bookForm = { open: true, editId: null };
      renderDashboard();
      break;
    case "cancel-book-form":
      STATE.bookForm = { open: false, editId: null };
      renderDashboard();
      break;
    case "edit-book":
      STATE.bookForm = { open: true, editId: id };
      renderDashboard();
      break;
    case "delete-book":
      if (confirm("Remove this title from the catalog?")) { deleteBook(id); }
      break;
    case "change-role":
      updateUserRole(id, el.value);
      break;
    case "toggle-status":
      toggleUserStatus(id);
      break;
    case "delete-user":
      if (confirm("Remove this account?")) { deleteUser(id); }
      break;
    case "return-loan":
      returnLoan(id);
      break;
    case "remind-loan":
      toast("Reminder sent to member", "success");
      break;
    case "fulfill-res":
      fulfillReservation(id);
      break;
    case "cancel-res":
      cancelReservation(id);
      break;
    case "pay-fine":
      payFine(id);
      break;
    case "request-renewal":
      requestRenewal();
      break;
  }
}

/* ---------------------------- global click wiring ---------------------------- */
document.addEventListener("click", function(e) {
  var el = e.target.closest("[data-action]");
  if (el) {
    var action = el.dataset.action;
    var id = Number(el.dataset.id);

    switch (action) {
      case "logout":
        logout();
        break;
      case "show-login":
        showAuthTab("login");
        break;
      case "show-register":
        showAuthTab("register");
        break;
      case "go-auth":
        closeModal();
        go("auth");
        break;
      case "close-modal":
        closeModal();
        break;
      case "backdrop":
        if (e.target === el) closeModal();
        break;
      case "open-book":
        openBookModal(id);
        break;
      case "reserve-modal":
        reserveBook(id, STATE.user.id);
        openBookModal(id);
        renderCatalog();
        break;
      case "cancel-res-modal": {
        var res = null;
        for (var i = 0; i < DB.reservations.length; i++) {
          if (DB.reservations[i].bookId === id && DB.reservations[i].userId === STATE.user.id) {
            res = DB.reservations[i];
            break;
          }
        }
        if (res) cancelReservation(res.id);
        openBookModal(id);
        break;
      }
      case "issue-modal": {
        var sel = document.getElementById("issue-member-select");
        var userId = Number(sel.value);
        if (!userId) { toast("Select a member first", "error"); return; }
        if (issueBookToUser(id, userId)) {
          closeModal();
          renderCatalog();
          if (currentRoute() === "dashboard") renderDashboard();
        }
        break;
      }
      case "edit-book-modal":
        closeModal();
        STATE.bookForm = { open: true, editId: id };
        go("dashboard");
        STATE.dashTab[STATE.user.role] = "books";
        renderDashboard();
        break;
    }
  }

  // Quick category chips
  var quick = e.target.closest("[data-quick-cat]");
  if (quick) {
    e.preventDefault();
    STATE.catalog = { q: "", cat: quick.dataset.quickCat, avail: "all", page: 1 };
    go("catalog");
  }
});

/* ---------------------------- top-level page wiring ---------------------------- */
document.addEventListener("DOMContentLoaded", function() {

  // Nav toggle
  var navToggle = $("#nav-toggle");
  if (navToggle) {
    navToggle.addEventListener("click", function() {
      var navLinks = $("#nav-links");
      if (navLinks) navLinks.classList.toggle("open");
    });
  }

  // Hero search
  var heroSearchBtn = $("#hero-search-btn");
  if (heroSearchBtn) {
    heroSearchBtn.addEventListener("click", function() {
      var input = $("#hero-search-input");
      STATE.catalog.q = input ? input.value.trim() : "";
      STATE.catalog.page = 1;
      go("catalog");
    });
  }

  var heroSearchInput = $("#hero-search-input");
  if (heroSearchInput) {
    heroSearchInput.addEventListener("keydown", function(e) {
      if (e.key === "Enter") {
        var btn = $("#hero-search-btn");
        if (btn) btn.click();
      }
    });
  }

  // Catalog filters
  var catalogSearch = $("#catalog-search");
  if (catalogSearch) {
    catalogSearch.addEventListener("input", function(e) {
      STATE.catalog.q = e.target.value;
      STATE.catalog.page = 1;
      renderCatalog();
    });
  }

  var catalogCategory = $("#catalog-category");
  if (catalogCategory) {
    catalogCategory.addEventListener("change", function(e) {
      STATE.catalog.cat = e.target.value;
      STATE.catalog.page = 1;
      renderCatalog();
    });
  }

  var catalogAvailability = $("#catalog-availability");
  if (catalogAvailability) {
    catalogAvailability.addEventListener("change", function(e) {
      STATE.catalog.avail = e.target.value;
      STATE.catalog.page = 1;
      renderCatalog();
    });
  }

  // Login form
  var loginForm = $("#login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", function(e) {
      e.preventDefault();
      var fd = new FormData(this);
      if (login(fd.get("email"), fd.get("password"))) go("dashboard");
    });
  }

  // Register form
  var registerForm = $("#register-form");
  if (registerForm) {
    registerForm.addEventListener("submit", function(e) {
      e.preventDefault();
      var fd = new FormData(this);
      if (register({ name: fd.get("name"), email: fd.get("email"), phone: fd.get("phone"), password: fd.get(
          "password") })) go("dashboard");
    });
  }

  // Contact form
  var contactForm = $("#contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", function(e) {
      e.preventDefault();
      toast("Message sent — we'll reply within two business days", "success");
      this.reset();
    });
  }

  window.addEventListener("hashchange", render);
  render();
});