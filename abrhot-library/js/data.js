/* =========================================================================
   ABRHOT LIBRARY — Mock data layer
   ========================================================================= */

var DB = {

  nextIds: { book: 100, user: 100, loan: 100, reservation: 100 },

  categories: ["Ethiopian Literature", "History", "Poetry", "Science & Tech", "Children", "Religion & Philosophy", "Biography", "Reference"],

  books: [
    { id: 1, title: "Fikir Eske Mekabir", author: "Haddis Alemayehu", category: "Ethiopian Literature", year: 1968, isbn: "978-99944-0-101-4", shelf: "A-12", total: 4, available: 1, initial: "F", spine: "var(--meskel)", rating: 4.8, summary: "A classic Amharic novel following a forbidden love across Ethiopia's feudal class divide." },
    { id: 2, title: "Oromay", author: "Baalu Girma", category: "Ethiopian Literature", year: 1983, isbn: "978-99944-0-102-1", shelf: "A-14", total: 3, available: 0, initial: "O", spine: "var(--indigo)", rating: 4.7, summary: "A gripping political novel set during the Ogaden War." },
    { id: 3, title: "The Kebra Nagast", author: "Traditional (trans. E. A. Wallis Budge)", category: "Religion & Philosophy", year: 1922, isbn: "978-99944-0-103-8", shelf: "R-02", total: 5, available: 3, initial: "K", spine: "var(--gold)", rating: 4.6, summary: "The 'Glory of Kings' — the foundational Ethiopian text." },
    { id: 4, title: "Chronicles of Ethiopia", author: "Richard Pankhurst", category: "History", year: 1967, isbn: "978-99944-0-104-5", shelf: "H-05", total: 3, available: 2, initial: "C", spine: "var(--indigo)", rating: 4.5, summary: "A scholarly survey of Ethiopian history." },
    { id: 5, title: "Cutting for Stone", author: "Abraham Verghese", category: "Ethiopian Literature", year: 2009, isbn: "978-99944-0-105-2", shelf: "A-16", total: 6, available: 4, initial: "C", spine: "var(--meskel)", rating: 4.9, summary: "Twin brothers born in an Addis Ababa mission hospital." },
    { id: 6, title: "Notes from the Hyena's Belly", author: "Nega Mezlekia", category: "Biography", year: 2000, isbn: "978-99944-0-106-9", shelf: "B-03", total: 3, available: 1, initial: "N", spine: "var(--gold)", rating: 4.4, summary: "A memoir of growing up in Jijiga through famine and war." },
    { id: 7, title: "Ethiopian Highland Flora", author: "Sebsebe Demissew", category: "Science & Tech", year: 2015, isbn: "978-99944-0-107-6", shelf: "S-11", total: 2, available: 0, initial: "E", spine: "var(--indigo)", rating: 4.3, summary: "An illustrated field guide to endemic plants." },
    { id: 8, title: "Sew Ledeg Ayaregim", author: "Girma Taffesse", category: "Poetry", year: 1994, isbn: "978-99944-0-108-3", shelf: "P-07", total: 4, available: 2, initial: "S", spine: "var(--meskel)", rating: 4.2, summary: "A beloved collection of Amharic poetry." },
    { id: 9, title: "The Emperor: Downfall of an Autocrat", author: "Ryszard Kapuscinski", category: "History", year: 1978, isbn: "978-99944-0-109-0", shelf: "H-08", total: 3, available: 2, initial: "T", spine: "var(--gold)", rating: 4.5, summary: "A vivid account of the last days of Emperor Haile Selassie." },
    { id: 10, title: "Adwa: African Victory", author: "Raymond Jonas", category: "History", year: 2011, isbn: "978-99944-0-110-6", shelf: "H-09", total: 4, available: 3, initial: "A", spine: "var(--indigo)", rating: 4.7, summary: "A detailed account of the 1896 Battle of Adwa." },
    { id: 11, title: "Tizita for Beginners", author: "Meron Hadero", category: "Ethiopian Literature", year: 2021, isbn: "978-99944-0-111-3", shelf: "A-18", total: 5, available: 3, initial: "T", spine: "var(--meskel)", rating: 4.6, summary: "A short-story collection exploring diaspora and memory." },
    { id: 12, title: "Mathematics for Secondary Schools, Grade 11", author: "Ministry of Education", category: "Reference", year: 2019, isbn: "978-99944-0-112-0", shelf: "R-14", total: 10, available: 8, initial: "M", spine: "var(--indigo)", rating: 4.0, summary: "The standard national curriculum reference." },
    { id: 13, title: "Guzo Bahil", author: "Tsegaye Gebremedhin", category: "Children", year: 2016, isbn: "978-99944-0-113-7", shelf: "C-02", total: 6, available: 5, initial: "G", spine: "var(--gold)", rating: 4.4, summary: "An illustrated children's book of Ethiopian folk tales." },
    { id: 14, title: "Beyond the Mountains: Ethiopian Coffee Culture", author: "Alemtsehay Wodajo", category: "History", year: 2018, isbn: "978-99944-0-114-4", shelf: "H-12", total: 3, available: 1, initial: "B", spine: "var(--meskel)", rating: 4.6, summary: "A cultural history of coffee's origins in Kaffa." },
    { id: 15, title: "Introduction to Ge'ez Grammar", author: "Getatchew Haile", category: "Reference", year: 1996, isbn: "978-99944-0-115-1", shelf: "R-06", total: 3, available: 2, initial: "I", spine: "var(--indigo)", rating: 4.3, summary: "A foundational grammar of the classical Ge'ez language." },
    { id: 16, title: "The Hyena of Kampala Street", author: "Bewketu Seyoum", category: "Ethiopian Literature", year: 2013, isbn: "978-99944-0-116-8", shelf: "A-20", total: 4, available: 0, initial: "H", spine: "var(--gold)", rating: 4.5, summary: "A satirical short-story collection on urban life in Addis Ababa." },
    { id: 17, title: "Rift Valley Geology", author: "Tesfaye Chernet", category: "Science & Tech", year: 2020, isbn: "978-99944-0-117-5", shelf: "S-14", total: 2, available: 1, initial: "R", spine: "var(--meskel)", rating: 4.1, summary: "An introduction to the geology of the Great Rift Valley." },
    { id: 18, title: "Songs My Grandmother Sang", author: "Hirut Bekele", category: "Poetry", year: 2005, isbn: "978-99944-0-118-2", shelf: "P-09", total: 3, available: 3, initial: "S", spine: "var(--indigo)", rating: 4.4, summary: "A quiet collection of poems inspired by oral tradition." }
  ],

  users: [
    { id: 1, name: "Admin User", email: "admin@abrhot.et", password: "admin123", role: "admin", joined: "2021-01-10", phone: "+251 91 000 0001", status: "active" },
    { id: 2, name: "Selamawit Tesfaye", email: "librarian@abrhot.et", password: "lib123", role: "librarian", joined: "2021-03-22", phone: "+251 91 000 0002", status: "active" },
    { id: 3, name: "Dawit Bekele", email: "member@abrhot.et", password: "member123", role: "member", joined: "2022-06-14", phone: "+251 91 000 0003", status: "active" },
    { id: 4, name: "Hana Girma", email: "hana@abrhot.et", password: "member123", role: "member", joined: "2023-02-02", phone: "+251 91 000 0004", status: "active" },
    { id: 5, name: "Yonas Alemu", email: "yonas@abrhot.et", password: "member123", role: "member", joined: "2023-08-19", phone: "+251 91 000 0005", status: "suspended" }
  ],

  loans: [
    { id: 1, bookId: 1, userId: 3, borrowed: "2026-06-20", due: "2026-07-04", returned: null, fine: 0, paid: false },
    { id: 2, bookId: 2, userId: 4, borrowed: "2026-06-10", due: "2026-06-24", returned: null, fine: 0, paid: false },
    { id: 3, bookId: 16, userId: 3, borrowed: "2026-06-01", due: "2026-06-15", returned: null, fine: 0, paid: false },
    { id: 4, bookId: 7, userId: 5, borrowed: "2026-05-25", due: "2026-06-08", returned: null, fine: 0, paid: false },
    { id: 5, bookId: 6, userId: 4, borrowed: "2026-05-01", due: "2026-05-15", returned: "2026-05-14", fine: 0, paid: true },
    { id: 6, bookId: 9, userId: 3, borrowed: "2026-04-02", due: "2026-04-16", returned: "2026-04-20", fine: 40, paid: false }
  ],

  reservations: [
    { id: 1, bookId: 2, userId: 3, date: "2026-07-01", status: "waiting" },
    { id: 2, bookId: 16, userId: 4, date: "2026-06-29", status: "waiting" }
  ],

  events: [
    { day: "12", mon: "JUL", title: "Amharic Poetry Reading Night", note: "Community hall · 6:00 PM" },
    { day: "19", mon: "JUL", title: "Children's Storytime: Folk Tales of the Highlands", note: "Children's wing · 10:00 AM" },
    { day: "26", mon: "JUL", title: "Meet the Author: Diaspora Voices Panel", note: "Main auditorium · 5:30 PM" }
  ],

  rules: { loanDays: 14, finePerDay: 5, maxLoansPerMember: 3 },

  book: function(id) {
    return this.books.find(function(b) { return b.id === id; });
  },

  user: function(id) {
    return this.users.find(function(u) { return u.id === id; });
  },

  activeLoans: function(userId) {
    return this.loans.filter(function(l) { return l.userId === userId && !l.returned; });
  },

  history: function(userId) {
    return this.loans.filter(function(l) { return l.userId === userId; });
  },

  overdue: function() {
    var today = new Date();
    return this.loans.filter(function(l) { return !l.returned && new Date(l.due) < today; });
  }
};