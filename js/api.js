// Unified Shared Backend + Auth + Real-Time Sync Client
// Uses PowerShell/REST shared DB server when hosted on http(s),
// with optional Supabase REST sync or localStorage + BroadcastChannel fallback.

const TOKEN_KEY = "uzhavan_auth_token";
const USER_KEY = "uzhavan_auth_user";
const LOCAL_DB_KEY = "uzhavan_local_db_v1";
const SETTINGS_KEY = "uzhavan_settings_v1";

function ensureArray(v) {
  if (Array.isArray(v)) return v;
  if (v && typeof v === "object") return [v];
  return [];
}

const DEFAULT_FALLBACK_STATE = {
  users: [
    {
      id: "usr_farmer_1",
      name: "Muthukumar S.",
      nameTa: "முத்துக்குமார் எஸ்.",
      email: "farmer@uzhavan.in",
      phone: "9842100101",
      role: "farmer",
      district: "Madurai",
      organization: "Vaigai Green Farms"
    },
    {
      id: "usr_buyer_1",
      name: "Anitha Rajendran",
      nameTa: "அனிதா ராஜேந்திரன்",
      email: "buyer@uzhavan.in",
      phone: "9840200202",
      role: "buyer",
      district: "Coimbatore",
      organization: "Kongu Fresh Agro Foods Pvt Ltd"
    },
    {
      id: "usr_trans_1",
      name: "Karthikeyan V.",
      nameTa: "கார்த்திகேயன் வி.",
      email: "transport@uzhavan.in",
      phone: "9443300303",
      role: "transporter",
      district: "Salem",
      organization: "Cauvery Cold & Cargo Fleet"
    }
  ],
  listings: [
    {
      id: "lst_101",
      farmerId: "usr_farmer_1",
      farmerName: "Muthukumar S.",
      crop: "tomato",
      district: "Madurai",
      quantityKg: 2400,
      pricePerKg: 34,
      grade: "Grade A",
      harvestDate: "2026-12-04",
      notes: "Firm hybrid PKM-1 tomatoes, crate packed at farm gate.",
      status: "available"
    },
    {
      id: "lst_102",
      farmerId: "usr_farmer_1",
      farmerName: "Muthukumar S.",
      crop: "banana",
      district: "Theni",
      quantityKg: 3500,
      pricePerKg: 42,
      grade: "Export",
      harvestDate: "2026-12-05",
      notes: "G9 Cavendish bunches, uniform maturity 85%.",
      status: "available"
    }
  ],
  buyerPrices: [
    {
      id: "bp_201",
      buyerId: "usr_buyer_1",
      buyerName: "Kongu Fresh Agro Foods Pvt Ltd",
      crop: "tomato",
      district: "Coimbatore",
      pricePerKg: 37,
      minQtyKg: 1000,
      grade: "Grade A",
      validUntil: "2026-12-10",
      source: "Verified Buyer Quote"
    },
    {
      id: "bp_202",
      buyerId: "usr_buyer_1",
      buyerName: "Kongu Fresh Agro Foods Pvt Ltd",
      crop: "banana",
      district: "Coimbatore",
      pricePerKg: 45,
      minQtyKg: 1500,
      grade: "Export",
      validUntil: "2026-12-12",
      source: "Verified Buyer Quote"
    }
  ],
  requests: [],
  vehicles: [
    {
      id: "veh_401",
      transporterId: "usr_trans_1",
      transporterName: "Cauvery Cold & Cargo Fleet",
      name: "Mahindra Bolero Pickup",
      type: "Mini Truck",
      regNo: "TN-30-AK-4821",
      baseDistrict: "Salem",
      capacityKg: 1500,
      ratePerKm: 22,
      coldChain: false,
      available: true
    },
    {
      id: "veh_402",
      transporterId: "usr_trans_1",
      transporterName: "Cauvery Cold & Cargo Fleet",
      name: "Eicher Pro 2049 Reefer",
      type: "Reefer Van",
      regNo: "TN-30-BL-9014",
      baseDistrict: "Madurai",
      capacityKg: 3500,
      ratePerKm: 34,
      coldChain: true,
      available: true
    },
    {
      id: "veh_406",
      transporterId: "usr_trans_demo3",
      transporterName: "Vaigai Express Carriers",
      name: "Tata Ace Gold",
      type: "Light Carrier",
      regNo: "TN-58-FG-3390",
      baseDistrict: "Madurai",
      capacityKg: 1000,
      ratePerKm: 18,
      coldChain: false,
      available: true
    }
  ],
  bookings: [],
  harvestPlans: []
};

export class ApiClient {
  constructor() {
    this.apiBase = window.location.protocol.startsWith("http") ? "" : null;
    this.serverOnline = false;
    this.token = localStorage.getItem(TOKEN_KEY) || null;
    this.user = null;
    try {
      const savedUser = localStorage.getItem(USER_KEY);
      if (savedUser) this.user = JSON.parse(savedUser);
    } catch {}
    this.channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("uzhavanlink_sync") : null;
  }

  getSettings() {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    } catch {
      return {};
    }
  }

  saveSettings(settings) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  async detectServer() {
    if (this.apiBase === null) {
      this.serverOnline = false;
      return false;
    }
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (res.ok) {
        const j = await res.json();
        this.serverOnline = Boolean(j.ok);
        return this.serverOnline;
      }
    } catch {}
    this.serverOnline = false;
    return false;
  }

  getLocalDb() {
    try {
      const raw = localStorage.getItem(LOCAL_DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(DEFAULT_FALLBACK_STATE));
    return structuredClone(DEFAULT_FALLBACK_STATE);
  }

  saveLocalDb(db) {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
    if (this.channel) {
      this.channel.postMessage({ type: "db_updated", at: Date.now() });
    }
  }

  async request(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (this.token) headers["Authorization"] = `Bearer ${this.token}`;
    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  async checkSession() {
    await this.detectServer();
    if (!this.token) return null;
    if (this.serverOnline) {
      try {
        const res = await this.request("/api/auth/me");
        this.user = res.user;
        localStorage.setItem(USER_KEY, JSON.stringify(this.user));
        return this.user;
      } catch {
        this.logoutLocal();
        return null;
      }
    }
    return this.user;
  }

  logoutLocal() {
    this.token = null;
    this.user = null;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  async login(email, password) {
    await this.detectServer();
    if (this.serverOnline) {
      const res = await this.request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      this.token = res.token;
      this.user = res.user;
      localStorage.setItem(TOKEN_KEY, this.token);
      localStorage.setItem(USER_KEY, JSON.stringify(this.user));
      return this.user;
    }

    // Local fallback auth
    const db = this.getLocalDb();
    const idNorm = email.trim().toLowerCase();
    const found = db.users.find(
      u => u.email.toLowerCase() === idNorm || u.phone === idNorm
    );
    if (!found || password !== "123456") {
      throw new Error("Invalid email/phone or password (demo password: 123456).");
    }
    this.token = "local_" + found.id;
    this.user = found;
    localStorage.setItem(TOKEN_KEY, this.token);
    localStorage.setItem(USER_KEY, JSON.stringify(this.user));
    return this.user;
  }

  async register({ name, email, phone, password, role, district, organization }) {
    await this.detectServer();
    if (this.serverOnline) {
      const res = await this.request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, phone, password, role, district, organization })
      });
      this.token = res.token;
      this.user = res.user;
      localStorage.setItem(TOKEN_KEY, this.token);
      localStorage.setItem(USER_KEY, JSON.stringify(this.user));
      return this.user;
    }

    const db = this.getLocalDb();
    if (db.users.some(u => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error("Email already registered.");
    }
    const newUser = {
      id: "usr_" + Math.random().toString(36).slice(2, 9),
      name,
      nameTa: name,
      email: email.trim().toLowerCase(),
      phone,
      role,
      district,
      organization,
      createdAt: new Date().toISOString()
    };
    db.users.push(newUser);
    this.saveLocalDb(db);
    this.token = "local_" + newUser.id;
    this.user = newUser;
    localStorage.setItem(TOKEN_KEY, this.token);
    localStorage.setItem(USER_KEY, JSON.stringify(this.user));
    return newUser;
  }

  async logout() {
    if (this.serverOnline && this.token) {
      try {
        await this.request("/api/auth/logout", { method: "POST" });
      } catch {}
    }
    this.logoutLocal();
  }

  async updateProfile(patch) {
    if (this.user) {
      this.user = { ...this.user, ...patch };
      localStorage.setItem(USER_KEY, JSON.stringify(this.user));
    }
    if (this.serverOnline && this.token) {
      try {
        const res = await this.request("/api/auth/me", {
          method: "PATCH",
          body: JSON.stringify(patch)
        });
        this.user = res.user;
        localStorage.setItem(USER_KEY, JSON.stringify(this.user));
      } catch {}
    }
  }

  async fetchState() {
    if (this.serverOnline) {
      const s = await this.request("/api/state");
      return {
        listings: ensureArray(s.listings),
        buyerPrices: ensureArray(s.buyerPrices),
        requests: ensureArray(s.requests),
        vehicles: ensureArray(s.vehicles),
        bookings: ensureArray(s.bookings),
        harvestPlans: ensureArray(s.harvestPlans),
        updatedAt: s.updatedAt
      };
    }
    const db = this.getLocalDb();
    return {
      listings: ensureArray(db.listings),
      buyerPrices: ensureArray(db.buyerPrices),
      requests: ensureArray(db.requests),
      vehicles: ensureArray(db.vehicles),
      bookings: ensureArray(db.bookings),
      harvestPlans: ensureArray(db.harvestPlans),
      updatedAt: new Date().toISOString()
    };
  }

  async createListing(payload) {
    if (this.serverOnline) {
      return await this.request("/api/listings", { method: "POST", body: JSON.stringify(payload) });
    }
    const db = this.getLocalDb();
    const item = { id: "lst_" + Date.now(), farmerId: this.user.id, farmerName: this.user.name, status: "available", ...payload };
    db.listings.unshift(item);
    this.saveLocalDb(db);
    return item;
  }

  async deleteListing(id) {
    if (this.serverOnline) {
      return await this.request(`/api/listings/${id}`, { method: "DELETE" });
    }
    const db = this.getLocalDb();
    db.listings = db.listings.filter(x => x.id !== id);
    this.saveLocalDb(db);
  }

  async createBuyerPrice(payload) {
    if (this.serverOnline) {
      return await this.request("/api/buyer-prices", { method: "POST", body: JSON.stringify(payload) });
    }
    const db = this.getLocalDb();
    const item = { id: "bp_" + Date.now(), buyerId: this.user.id, buyerName: this.user.organization || this.user.name, source: "Verified Buyer Quote", ...payload };
    db.buyerPrices.unshift(item);
    this.saveLocalDb(db);
    return item;
  }

  async deleteBuyerPrice(id) {
    if (this.serverOnline) {
      return await this.request(`/api/buyer-prices/${id}`, { method: "DELETE" });
    }
    const db = this.getLocalDb();
    db.buyerPrices = db.buyerPrices.filter(x => x.id !== id);
    this.saveLocalDb(db);
  }

  async createRequest(payload) {
    if (this.serverOnline) {
      return await this.request("/api/requests", { method: "POST", body: JSON.stringify(payload) });
    }
    const db = this.getLocalDb();
    const item = { id: "req_" + Date.now(), buyerId: this.user.id, buyerName: this.user.organization || this.user.name, status: "pending", ...payload };
    db.requests.unshift(item);
    this.saveLocalDb(db);
    return item;
  }

  async updateRequestStatus(id, status) {
    if (this.serverOnline) {
      return await this.request(`/api/requests/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    }
    const db = this.getLocalDb();
    const r = db.requests.find(x => x.id === id);
    if (r) {
      r.status = status;
      if (status === "accepted") {
        const l = db.listings.find(x => x.id === r.listingId);
        if (l) {
          l.quantityKg = Math.max(0, Number(l.quantityKg) - Number(r.quantityKg));
          if (l.quantityKg === 0) l.status = "sold";
        }
      }
      this.saveLocalDb(db);
    }
  }

  async createVehicle(payload) {
    if (this.serverOnline) {
      return await this.request("/api/vehicles", { method: "POST", body: JSON.stringify(payload) });
    }
    const db = this.getLocalDb();
    const item = { id: "veh_" + Date.now(), transporterId: this.user.id, transporterName: this.user.organization || this.user.name, available: true, ...payload };
    db.vehicles.unshift(item);
    this.saveLocalDb(db);
    return item;
  }

  async deleteVehicle(id) {
    if (this.serverOnline) {
      return await this.request(`/api/vehicles/${id}`, { method: "DELETE" });
    }
    const db = this.getLocalDb();
    db.vehicles = db.vehicles.filter(x => x.id !== id);
    this.saveLocalDb(db);
  }

  async createBooking(payload) {
    if (this.serverOnline) {
      return await this.request("/api/bookings", { method: "POST", body: JSON.stringify(payload) });
    }
    const db = this.getLocalDb();
    const item = { id: "bkg_" + Date.now(), bookedById: this.user.id, bookedByName: this.user.name, status: "requested", ...payload };
    db.bookings.unshift(item);
    this.saveLocalDb(db);
    return item;
  }

  async updateBookingStatus(id, status) {
    if (this.serverOnline) {
      return await this.request(`/api/bookings/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    }
    const db = this.getLocalDb();
    const b = db.bookings.find(x => x.id === id);
    if (b) {
      b.status = status;
      this.saveLocalDb(db);
    }
  }

  async saveHarvestPlan(payload) {
    if (this.serverOnline) {
      return await this.request("/api/harvest-plans", { method: "POST", body: JSON.stringify(payload) });
    }
    const db = this.getLocalDb();
    const item = { id: "hp_" + Date.now(), farmerId: this.user.id, createdAt: new Date().toISOString(), ...payload };
    db.harvestPlans.unshift(item);
    this.saveLocalDb(db);
    return item;
  }

  async deleteHarvestPlan(id) {
    if (this.serverOnline) {
      return await this.request(`/api/harvest-plans/${id}`, { method: "DELETE" });
    }
    const db = this.getLocalDb();
    db.harvestPlans = db.harvestPlans.filter(x => x.id !== id);
    this.saveLocalDb(db);
  }

  async fetchAgmarknet(cropAgmarknetName) {
    if (!this.serverOnline) return { ok: false, reason: "offline" };
    const settings = this.getSettings();
    const keyParam = settings.agmarknetKey ? `&apiKey=${encodeURIComponent(settings.agmarknetKey)}` : "";
    try {
      return await this.request(`/api/agmarknet?crop=${encodeURIComponent(cropAgmarknetName)}${keyParam}`);
    } catch {
      return { ok: false, reason: "error" };
    }
  }
}
