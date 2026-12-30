import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell, Check, ChevronDown, ChevronRight, Coins, Crown, Flame, Gift, Headphones,
  Heart, Home, LayoutGrid, Lock, MessageCircle, Minus, Phone, Plus, Search,
  ShieldCheck, ShoppingBag, ShoppingCart, Sparkles, Star, Swords, Ticket,
  Trash2, User, Waves, Zap, Send, History, BadgePercent, Settings, Eye, ImagePlus, X,
  Wallet, ArrowRight, Box, EyeOff, LogOut, Mail, Copy,
} from "lucide-react";
import { auth, googleProvider } from "./firebase";
import { SHOP_SERVICES, type ShopCategory, type ShopService } from "../shared/catalog.js";
import { signInWithPopup, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, setPersistence, browserLocalPersistence, browserSessionPersistence } from "firebase/auth";
import { ensureAccount, getAccount, getWalletStatus, listDonations, createTopup, createOrder, createSupport, createDonation, analyzeTopupReceipt, approveTopup, type AccountData, type Donation, type Order, type Topup } from "./api";
import "./index.css";
import "./royal-luxury.css";
import heroUrl from "./assets/c08c1373c12dda61-image_dbcd84b204ac.webp";
import swordsUrl from "./assets/c71f09f621d2c609-image_0abc38409f05.webp";
import coinsUrl from "./assets/4f20c87e8389d981-image_a1e6d4b4b841.webp";
import seaUrl from "./assets/d83572e29f9c3864-image_83b19a861cba.webp";
import raceUrl from "./assets/eaf225e03cdab76b-image_78e079da5799.webp";
import fruitUrl from "./assets/130f5f66fec40939-image_f9ecf881f576.webp";
import ticketUrl from "./assets/f195af778e7ebba2-image_18ba7d70fb55.webp";
import avatarUrl from "./assets/e8c217d95d111ebd-image_f2d2383cfc52.webp";
import loginBgUrl from "./assets/8d06d701d36090c8-image_adbc655f503b.webp";
import googleArtUrl from "./assets/7fdc780a318894ee-image_2d0d0a29022d.webp";
import emailArtUrl from "./assets/54871f662f6ed44e-image_48e74b18f03f.webp";
const HOTLINE = "0355 123 456";
const fmt = (n: number) => n.toLocaleString("vi-VN") + "đ";
const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
};

type CatId = ShopCategory;
type Service = ShopService;

const CATS: { id: CatId; name: string; desc: string; img: string; icon: any; color: string }[] = [
  { id: "kiem", name: "Vật phẩm & Kiếm", desc: "Full vỏ, CDK, Tam Bảo Kiếm, Yama…", img: swordsUrl, icon: Swords, color: "#22d3ee" },
  { id: "tien", name: "Cày tiền & Điểm F", desc: "Beli 10M – 40M, giao nhanh", img: coinsUrl, icon: Coins, color: "#ffb800" },
  { id: "sea", name: "Sea Event & Raid", desc: "Raid, Lôi V2, Control V2, kéo Tym…", img: seaUrl, icon: Waves, color: "#38bdf8" },
  { id: "cap", name: "Cày cấp & Tộc V4", desc: "Gạt cần, Full Gear, tộc V4, cày Lv…", img: raceUrl, icon: Crown, color: "#ff2ea6" },
];
const catName = (id: CatId) => CATS.find((c) => c.id === id)!.name;

const SERVICES: Service[] = SHOP_SERVICES;
const byId = (id: string) => SERVICES.find((s) => s.id === id)!;
const FEATURED = ["combo", "full-gear", "control-v2", "full-vo"].map(byId);

type Tab = "home" | "cats" | "cart" | "support" | "account" | "donate" | "topup";
const TITLES: Record<Tab, string> = {
  home: "Trang chủ", cats: "Danh mục", cart: "Giỏ hàng",
  support: "Hỗ trợ", account: "Tài khoản", donate: "Donate", topup: "Nạp tiền vào ví",
};

const FAQS = [
  { q: "Nạp tiền vào ví thế nào?", tag: "Nạp tiền", a: "Đăng nhập bằng Google hoặc Email để nhận mã tài khoản TN-XXXXXX ở mục Tài khoản. Muốn nạp thì bấm nút Ví, chọn số tiền, tạo yêu cầu rồi nhắn admin bên Zalo kèm mã TN của bạn và số tiền muốn nạp. Admin nhận tiền sẽ cộng số dư vào đúng tài khoản đó, sau đó mua dịch vụ trừ thẳng số dư trong giỏ hàng." },
  { q: "Làm sao để nhận dịch vụ sau khi thanh toán?", tag: "Thanh toán", a: "Đặt đơn trong giỏ hàng, nhập ID tài khoản rồi nhắn Zalo cho shop kèm mã đơn. Shop xác nhận và bắt đầu cày, xong sẽ báo lại qua Zalo trong thời gian sớm nhất." },
  { q: "Giao hàng tự động hoạt động thế nào?", tag: "Đơn hàng", a: "Sau khi shop xác nhận đơn qua Zalo, dịch vụ được thực hiện trực tiếp trên tài khoản của bạn. Bạn theo dõi trạng thái đơn ở mục Tài khoản." },
  { q: "Acc có được bảo hành không?", tag: "Bảo hành", a: "Có. Dịch vụ làm chưa xong hoặc lỗi do shop sẽ được làm lại / bảo hành đầy đủ. Nhắn Zalo kèm mã đơn để shop xử lý." },
  { q: "Các phương thức thanh toán nào được hỗ trợ?", tag: "Thanh toán", a: "Nhắn Zalo cho shop sau khi đặt đơn để được hướng dẫn thanh toán. Hotline hỗ trợ: " + HOTLINE + "." },
];

export default function App() {
  const [phase, setPhase] = useState<"splash" | "login" | "shop">("splash");
  const [accountCode, setAccountCode] = useState("");
  const [tab, setTab] = useState<Tab>("home");
  const [displayName, setDisplayName] = useState("bạn");
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<"all" | CatId>("all");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [addedId, setAddedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [account, setAccount] = useState<AccountData | null>(null);
  const [accountErr, setAccountErr] = useState("");
  const [donations, setDonations] = useState<Donation[]>([]);
  const [accessBlocked, setAccessBlocked] = useState("");
  const [megaOpen, setMegaOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const cartItems = useMemo(
    () => Object.entries(cart).filter(([, q]) => q > 0).map(([id, qty]) => ({ svc: byId(id), qty })),
    [cart],
  );
  const cartCount = cartItems.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cartItems.reduce((s, i) => s + i.svc.price * i.qty, 0);
  const balance = account?.balance ?? 0;

  const loadAccount = async () => {
    try {
      const [acc, dons] = await Promise.all([getAccount(), listDonations()]);
      setAccount(acc); setDonations(dons); setAccountErr("");
      if (acc.accountCode) setAccountCode(acc.accountCode);
    } catch (error: any) {
      setAccountErr(error?.message || "Chưa tải được dữ liệu tài khoản. Thử lại nhé.");
    }
  };


  useEffect(() => {
    if (phase !== "shop" || !auth.currentUser) return;
    let alive = true;
    let checking = false;
    const checkAccessAndWallet = async () => {
      if (checking || document.visibilityState === "hidden") return;
      checking = true;
      try {
        const status = await getWalletStatus();
        if (alive) setAccount((current) => current ? { ...current, balance: status.balance, accountCode: status.accountCode || current.accountCode } : current);
      } catch (error: any) {
        const message = String(error?.message || "");
        if (alive && (/ACCOUNT_BLOCKED|bị tạm khóa|bị khóa vĩnh viễn|kết nối mạng này đang bị chặn/i.test(message))) {
          setAccessBlocked(message);
          setPhase("login");
          await signOut(auth).catch(() => {});
        }
      } finally {
        checking = false;
      }
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") checkAccessAndWallet();
    };
    const timer = window.setInterval(checkAccessAndWallet, 5000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    checkAccessAndWallet();
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [phase]);
  const go = (t: Tab) => { setTab(t); window.scrollTo({ top: 0 }); };
  const addToCart = (id: string) => {
    setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
    setAddedId(id);
    setNotice("Đã thêm “" + byId(id).name + "” vào giỏ hàng");
    setTimeout(() => setAddedId(null), 1400);
  };
  const buyNow = (id: string) => { addToCart(id); go("cart"); };
  const setQty = (id: string, qty: number) =>
    setCart((c) => { const n = { ...c }; if (qty <= 0) delete n[id]; else n[id] = qty; return n; });

  const enterShop = async (name: string, method: "google" | "email", password = "", remember = true) => {
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
    let credential;
    if (method === "google") {
      googleProvider.setCustomParameters({ prompt: "select_account" });
      credential = await signInWithPopup(auth, googleProvider);
    } else {
      credential = await signInWithEmailAndPassword(auth, name.trim(), password);
    }
    const user = credential.user;
    const clean = (user.displayName || user.email?.split("@")[0] || name).trim();

    // Authentication has succeeded at this point. Do not send the customer back
    // to the login screen just because the profile API/Firestore is temporarily down.
    setDisplayName(clean || "bạn");
    setTab("home"); setPhase("shop"); window.scrollTo({ top: 0 });
    try {
      const info = await ensureAccount(clean, method);
      setDisplayName(info.displayName || clean || "bạn");
      setAccountCode(info.code || "");
      setAccountErr("");
    } catch (error: any) {
      setAccountErr("Đăng nhập thành công nhưng chưa đồng bộ được hồ sơ: " + (error?.message || "Lỗi máy chủ."));
    }
    await loadAccount();
  };

  const finishSplash = async () => {
    // Chờ Firebase khôi phục phiên thật, sau đó đồng bộ hồ sơ và dữ liệu tài khoản
    // trước khi đóng màn hình tải. Không dùng thời gian giả hoặc video.
    try {
      await auth.authStateReady();
    } catch {
      setPhase("login");
      window.scrollTo({ top: 0 });
      return;
    }
    const user = auth.currentUser;
    if (!user) {
      setPhase("login");
      window.scrollTo({ top: 0 });
      return;
    }

    const clean = (user.displayName || user.email?.split("@")[0] || "bạn").trim();
    const method = user.providerData.some((provider) => provider.providerId === "password") ? "email" : "google";
    setDisplayName(clean || "bạn");
    setTab("home");

    try {
      const info = await ensureAccount(clean, method);
      setDisplayName(info.displayName || clean || "bạn");
      setAccountCode(info.code || "");
      setAccountErr("");
    } catch (error: any) {
      setAccountErr("Đã khôi phục đăng nhập nhưng chưa đồng bộ được hồ sơ: " + (error?.message || "Lỗi máy chủ."));
    }
    await loadAccount();
    setPhase("shop");
    window.scrollTo({ top: 0 });
  };

  const filtered = SERVICES.filter((s) =>
    (catFilter === "all" || s.cat === catFilter) &&
    s.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div
      data-safe-area-inset-root
      className="stars relative min-h-screen overflow-x-clip"
      style={{
        boxSizing: "border-box",
        paddingTop: "var(--safe-area-inset-top)",
        background:
          "radial-gradient(900px 500px at 85% -5%,rgba(255,184,0,.22),transparent 60%),radial-gradient(800px 600px at -10% 20%,rgba(139,43,255,.4),transparent 60%),radial-gradient(700px 500px at 110% 70%,rgba(255,46,166,.25),transparent 60%),linear-gradient(180deg,#0d0630,#07031c 40%,#0a0430)",
      }}
    >
      {accessBlocked && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/85 p-4" role="alertdialog" aria-modal="true">
          <section className="w-full max-w-md rounded-2xl border border-red-400/70 bg-[#10091f] p-5 text-white shadow-2xl">
            <h2 className="text-xl font-extrabold text-red-300">Thông báo hạn chế truy cập</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{accessBlocked}</p>
            <button type="button" onClick={() => setAccessBlocked("")} className="mt-5 w-full rounded-xl bg-red-500 px-4 py-3 font-bold text-white">Đã hiểu</button>
          </section>
        </div>
      )}
      {phase === "splash" ? (
        <SplashView onDone={finishSplash} />
      ) : phase === "login" ? (
        <LoginView onEnter={enterShop} />
      ) : (
      <>
      <div className="rg-announcement"><span className="rg-status-dot" /> ROYAL GAMING SERVICE DESK <span className="rg-announcement-separator">/</span> Hỗ trợ đơn hàng và giao dịch minh bạch</div>
      <header className="rg-header">
        <div className="rg-header-inner">
          <button type="button" className="rg-brand" onClick={() => go("home")} aria-label="ROYAL GAMING - Trang chủ">
            <span className="rg-brand-mark">R</span><span><strong>ROYAL GAMING</strong><small>DIGITAL SERVICE HOUSE</small></span>
          </button>
          <nav className="rg-desktop-links" aria-label="Điều hướng">
            <button type="button" onClick={() => go("home")}>Trang chủ</button>
            <button type="button" aria-expanded={megaOpen} onClick={() => setMegaOpen(v => !v)}>Dịch vụ <ChevronDown size={14}/></button>
            <button type="button" onClick={() => go("account")}>Đơn hàng</button>
            <button type="button" onClick={() => go("support")}>Hỗ trợ</button>
          </nav>
          <div className="rg-header-actions">
            <button type="button" className="rg-icon-button" aria-label="Tìm kiếm dịch vụ" onClick={() => setSearchOpen(true)}><Search size={18}/></button>
            <button type="button" className="rg-wallet-link" onClick={() => go("topup")}><Wallet size={16}/><span>{fmt(balance)}</span></button>
            <button type="button" className="rg-account-link" onClick={() => go("account")}><User size={17}/><span>Tài khoản</span></button>
            <button type="button" className="rg-mobile-menu" aria-label="Mở danh mục dịch vụ" onClick={() => setMegaOpen(v => !v)}><LayoutGrid size={19}/></button>
          </div>
        </div>
        {megaOpen && <div className="rg-mega-menu">
          <div className="rg-mega-intro"><span className="rg-eyebrow">SERVICE COLLECTION</span><h3>Dịch vụ được tuyển chọn</h3><p>Chọn đúng mục tiêu, xem giá rõ ràng và tạo đơn trong vài bước.</p><button type="button" onClick={() => {setMegaOpen(false);go("cats");}}>Xem toàn bộ dịch vụ <ArrowRight size={15}/></button></div>
          <div className="rg-mega-categories">{CATS.map(c=><button key={c.id} type="button" onClick={()=>{setCatFilter(c.id);setMegaOpen(false);go("home");}}><img src={c.img} alt=""/><span><strong>{c.name}</strong><small>{SERVICES.filter(s=>s.cat===c.id).length} dịch vụ · thời gian xác nhận khi đặt</small></span><ChevronRight size={16}/></button>)}</div>
        </div>}
      </header>
      {searchOpen && <div className="rg-search-backdrop" role="dialog" aria-modal="true" aria-label="Tìm kiếm dịch vụ" onMouseDown={e=>{if(e.target===e.currentTarget)setSearchOpen(false);}}>
        <div className="rg-search-panel"><div className="rg-search-heading"><span className="rg-eyebrow">SEARCH ROYAL SERVICES</span><button type="button" className="rg-icon-button" aria-label="Đóng tìm kiếm" onClick={()=>setSearchOpen(false)}><X size={18}/></button></div>
          <label className="rg-search-field"><Search size={19}/><input autoFocus value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){setSearchOpen(false);go("home");}}} placeholder="Bạn đang tìm dịch vụ nào?"/></label>
          <button type="button" className="rg-search-submit" onClick={()=>{setSearchOpen(false);go("home");}}>Xem kết quả <ArrowRight size={16}/></button>
        </div>
      </div>}
      <div className="shop-shell mx-auto w-full max-w-3xl px-3 pb-32 sm:px-5">
        {/* ===== HERO ===== */}
        <header className="relative -mx-3 sm:-mx-5">
          <img src={heroUrl} alt="ROYAL GAMING — gaming services" className="h-52 w-full object-cover object-[center_30%] sm:h-72" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0d0630]" />
          <div className="absolute inset-x-0 bottom-1 text-center px-3">
            <p className="royal-wordmark font-display text-[clamp(2.2rem,10vw,4.4rem)] font-black leading-none tracking-[.08em]">
              ROYAL <span>GAMING</span>
            </p>
            <p className="mt-2 text-[10px] font-extrabold tracking-[.34em] text-amber-100 sm:text-xs">
              PREMIUM GAME SERVICES
            </p>
            <span className="mt-3 inline-flex rounded-full border border-amber-300/60 bg-black/45 px-4 py-1 text-[10px] font-bold tracking-[.2em] text-amber-100 backdrop-blur">
              ✦ PLAY • LEVEL UP • DOMINATE ✦
            </span>
          </div>
        </header>

        {/* ===== GREETING BAR ===== */}
        <section className="neon-card pop mt-2 p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <img src={avatarUrl} alt="ROYAL GAMING" className="h-14 w-14 shrink-0 rounded-full border-2 border-fuchsia-400 object-cover shadow-[0_0_18px_rgba(255,46,166,.7)]" />
              <div className="min-w-0">
                <p className="text-xs text-[var(--muted)]">Xin chào,</p>
                <p className="font-display flex items-center gap-1.5 text-xl font-extrabold leading-tight">
                  <span className="min-w-0 [overflow-wrap:break-word]">{displayName}</span>
                  <Crown className="h-5 w-5 shrink-0 text-amber-400" />
                </p>
                <span className="mt-0.5 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/60 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" /> Đang hoạt động
                </span>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:ml-auto">
              <button type="button" onClick={() => go("topup")} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-400/70 bg-black/40 px-3 py-2 font-bold text-amber-300 sm:flex-none">
                <Wallet className="h-5 w-5 shrink-0" />
                <span className="whitespace-nowrap">Ví {fmt(balance)}</span>
                <span className="btn-fire flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-white"><Plus className="h-4 w-4" /></span>
              </button>
              <button type="button" onClick={() => go("donate")} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-400/70 bg-black/40 px-3 py-2 font-bold text-amber-300 sm:flex-none">
                <Coins className="h-5 w-5 shrink-0" />
                <span className="whitespace-nowrap">Donate</span>
                <span className="btn-fire flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-white"><Plus className="h-4 w-4" /></span>
              </button>
              <button type="button" aria-label="Thông báo" onClick={() => setNotice("Shop đang online — nhắn Zalo hoặc gọi " + HOTLINE + " để được hỗ trợ nhanh nhất!")}
                className="relative rounded-xl border border-violet-500/70 bg-black/40 p-2.5">
                <Bell className="h-5 w-5" />
              </button>
              <button type="button" aria-label="Giỏ hàng" onClick={() => go("cart")}
                className="relative rounded-xl border border-violet-500/70 bg-black/40 p-2.5">
                <ShoppingCart className="h-5 w-5" />
                {cartCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-extrabold">{cartCount}</span>
                )}
              </button>
            </div>
          </div>
          {notice && (
            <p className="pop mt-3 flex items-start gap-2 rounded-xl border border-fuchsia-400/60 bg-fuchsia-500/15 px-3 py-2 text-sm font-semibold [overflow-wrap:anywhere]">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-300" /> {notice}
            </p>
          )}
        </section>

        <h1 className="sr-only">{TITLES[tab]}</h1>

        {tab === "home" && (
          <HomeView
            query={query} setQuery={setQuery}
            catFilter={catFilter} setCatFilter={setCatFilter}
            filtered={filtered}
            addedId={addedId} addToCart={addToCart} buyNow={buyNow}
            go={go} setNotice={setNotice}
          />
        )}
        {tab === "cats" && (
          <CatsView query={query} setQuery={setQuery} addedId={addedId} addToCart={addToCart} buyNow={buyNow} />
        )}
        {tab === "cart" && (
          <CartView
            items={cartItems} total={cartTotal} setQty={setQty} balance={balance}
            clear={() => { setCart({}); setNotice("Đã xóa tất cả khỏi giỏ hàng"); }}
            go={go} lastOrder={lastOrder}
            onOrdered={(o) => { setLastOrder(o); setCart({}); loadAccount(); }}
          />
        )}
        {tab === "support" && <SupportView onSent={loadAccount} />}
        {tab === "donate" && (
          <DonateView donations={donations} onDonated={(d) => { setDonations((x) => [d, ...x]); loadAccount(); }} />
        )}
        {tab === "topup" && (
          <TopupView
            balance={balance} topups={account?.topups ?? []}
            accountCode={accountCode || account?.accountCode || ""} displayName={displayName}
            onCreated={() => loadAccount()}
          />
        )}
        {tab === "account" && (
          <AccountView account={account} err={accountErr} retry={loadAccount} go={go} lastOrder={lastOrder} displayName={displayName}
            accountCode={accountCode || account?.accountCode || ""}
            onLogout={async () => { await signOut(auth); setAccount(null); setAccountCode(""); setPhase("login"); setTab("home"); window.scrollTo({ top: 0 }); }} />
        )}

        {/* ===== TRUST BADGES ===== */}
        <section className="mt-5 grid grid-cols-3 gap-2">
          {[
            { icon: ShieldCheck, t: "Uy Tín", s: "Bảo hành đầy đủ", c: "text-emerald-400 border-emerald-400/60" },
            { icon: Zap, t: "Nhanh Chóng", s: "Giao hàng tự động", c: "text-amber-400 border-amber-400/60" },
            { icon: Lock, t: "An Toàn", s: "Bảo mật tuyệt đối", c: "text-sky-400 border-sky-400/60" },
          ].map((b) => (
            <div key={b.t} className={`neon-card flex items-center gap-2 p-2.5 ${b.c}`}>
              <b.icon className="h-7 w-7 shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-sm font-extrabold leading-tight text-white sm:text-base">{b.t}</p>
                <p className="text-[11px] leading-tight text-[var(--muted)]">{b.s}</p>
              </div>
            </div>
          ))}
        </section>

        <footer className="mt-5 pb-2 text-center text-xs text-[var(--muted)]">
          <p className="flex flex-wrap items-center justify-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Dịch vụ game chuyên nghiệp <span aria-hidden>•</span> ROYAL GAMING © 2026
          </p>
        </footer>
      </div>

      {/* ===== BOTTOM NAV ===== */}
      <nav className="shop-nav fixed inset-x-0 bottom-0 z-40 px-2 pb-2" aria-label="Điều hướng chính">
        <div className="shop-nav-inner mx-auto grid max-w-3xl grid-cols-5 gap-1 rounded-2xl border border-violet-500/70 bg-[#0a0430]/95 p-1.5 shadow-[0_-6px_30px_rgba(139,43,255,.45)] backdrop-blur">
          {([
            { id: "home", label: "Trang chủ", icon: Home },
            { id: "cats", label: "Danh mục", icon: LayoutGrid },
            { id: "cart", label: "Giỏ hàng", icon: ShoppingBag },
            { id: "support", label: "Hỗ trợ", icon: MessageCircle },
            { id: "account", label: "Tài khoản", icon: User },
          ] as const).map((n) => (
            <button
              key={n.id} type="button" onClick={() => go(n.id)}
              aria-current={tab === n.id ? "page" : undefined}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[11px] font-bold sm:text-xs ${
                tab === n.id || ((tab === "donate" || tab === "topup") && n.id === "account")
                  ? "chip-active border border-fuchsia-400 text-pink-300"
                  : "border border-transparent text-violet-200"
              }`}
            >
              <n.icon className="h-6 w-6" />
              {n.label}
              {n.id === "cart" && cartCount > 0 && (
                <span className="absolute right-2 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-extrabold text-white">{cartCount}</span>
              )}
            </button>
          ))}
        </div>
      </nav>
      <ShopAIChat onAddToCart={addToCart} onBuyNow={buyNow} topups={account?.topups ?? []} onRefreshAccount={loadAccount} />
      </>
      )}
    </div>
  );
}

/* ================= SPLASH (tải dữ liệu thật) ================= */

function SplashView({ onDone }: { onDone: () => void }) {
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    // Bắt đầu khôi phục phiên Firebase và tải dữ liệu thật ngay khi mở trang.
    onDone();
  }, [onDone]);

  return (
    <main className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#07031c] px-5 text-white">
      <img
        src={loginBgUrl}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full scale-110 object-cover object-[center_top] opacity-35 blur-md"
      />
      <div className="absolute inset-0 bg-[#07031c]/65" />
      <section className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
        <div className="mb-7 flex h-20 w-20 items-center justify-center rounded-3xl border border-amber-300/40 bg-black/30 shadow-[0_0_40px_rgba(230,189,105,.16)]">
          <span className="font-display text-3xl font-black text-amber-200">RG</span>
        </div>
        <h1 className="font-display text-2xl font-black tracking-[.12em] text-amber-100">ROYAL GAMING</h1>
        <p className="mt-2 text-xs font-semibold tracking-[.24em] text-amber-100/70">PREMIUM GAME SERVICES</p>
        <div className="mt-10 h-10 w-10 animate-spin rounded-full border-[3px] border-amber-200/20 border-t-amber-300" role="status" aria-label="Đang tải" />
        <p className="mt-5 text-sm font-bold text-white">Đang tải cửa hàng...</p>
        <p className="mt-2 text-xs leading-relaxed text-violet-200">
          Đang khôi phục phiên đăng nhập và đồng bộ dữ liệu tài khoản.
        </p>
      </section>
    </main>
  );
}

/* ================= LOGIN (Google + Email) ================= */

function LoginView({ onEnter }: { onEnter: (name: string, method: "google" | "email", password?: string, remember?: boolean) => Promise<void> }) {
  const [method, setMethod] = useState<"google" | "email">("google");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [forgot, setForgot] = useState(false);
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);
  const runLogin = async (method: "google" | "email") => { setBusy(true); setAuthError(""); try { await onEnter(username.trim(), method, password, remember); } catch (e: any) { setAuthError(e?.code === "auth/invalid-credential" ? "Email hoặc mật khẩu không chính xác." : e?.code === "auth/popup-closed-by-user" ? "Bạn đã đóng cửa sổ chọn tài khoản." : e?.message || "Đăng nhập thất bại. Kiểm tra lại thông tin."); } finally { setBusy(false); } };
  const enter = () => runLogin("email");
  const enterGoogle = () => runLogin("google");

  return (
    <main className="pop relative">
      <img src={loginBgUrl} alt="Thuyền trưởng tóc mây trắng, lâu đài bay và thác nước"
        className="absolute inset-0 h-full w-full object-cover object-[center_top]" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#07031c]/10 via-[#07031c]/35 to-[#07031c]" />
      <div className="relative mx-auto w-full max-w-xl px-3 pb-6 pt-3 sm:px-5">
        {/* Logo y như ảnh */}
        <div className="text-center drop-shadow-[0_3px_0_rgba(0,0,0,.75)]">
          <p className="royal-wordmark font-display text-[clamp(2.1rem,10vw,4rem)] font-black leading-none tracking-[.08em]">
            ROYAL <span>GAMING</span>
          </p>
          <p className="mt-3 text-xs font-extrabold tracking-[.34em] text-amber-100 sm:text-sm">
            PREMIUM GAME SERVICES
          </p>
          <span className="mt-3 inline-flex rounded-full border border-amber-300/60 bg-black/35 px-5 py-1.5 text-[11px] font-bold tracking-[.2em] text-amber-100">
            ✦ YOUR GAME. YOUR KINGDOM. ✦
          </span>
          <p className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm font-bold text-white sm:text-base">
            <ShieldCheck className="h-5 w-5 text-sky-300" /> Uy Tín <span aria-hidden>•</span> Nhanh Chóng <span aria-hidden>•</span> An Toàn
            <Sparkles className="h-5 w-5 text-fuchsia-300" />
          </p>
        </div>

        {/* Card đăng nhập */}
        <section className="mt-3 rounded-[28px] border border-violet-400/50 bg-[#0d0630]/85 p-4 shadow-[0_0_35px_rgba(139,43,255,.45)] backdrop-blur sm:p-6">
          <h1 className="font-display text-center text-[clamp(1.5rem,7vw,2.2rem)] font-extrabold leading-tight">
            Chào Mừng{" "}
            <span className="bg-gradient-to-r from-violet-300 via-pink-400 to-amber-400 bg-clip-text text-transparent">Trở Lại!</span>
          </h1>
          <p className="mt-1 text-center text-sm text-violet-100 sm:text-base">
            Đăng nhập để khám phá ROYAL GAMING
          </p>

          {/* 2 phương thức đăng nhập: Google + Email */}
          <div className="mt-4 grid grid-cols-2 gap-2.5" role="tablist" aria-label="Phương thức đăng nhập">
            <button type="button" role="tab" aria-selected={method === "google"} onClick={() => setMethod("google")}
              className={`relative overflow-hidden rounded-2xl border-2 text-left ${method === "google" ? "border-fuchsia-400 shadow-[0_0_18px_rgba(255,46,166,.65)]" : "border-violet-500/60"}`}>
              <img src={googleArtUrl} alt="Đăng nhập bằng Google" className="h-20 w-full object-cover sm:h-24" />
              <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-[#0a0430] via-[#0a0430]/85 to-transparent px-3 pb-2 pt-7">
                <span className="font-display flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-base font-extrabold text-red-500">G</span>
                <span className="font-display text-base font-extrabold">Google</span>
                {method === "google" && <Check className="ml-auto h-5 w-5 shrink-0 text-emerald-400" />}
              </span>
            </button>
            <button type="button" role="tab" aria-selected={method === "email"} onClick={() => setMethod("email")}
              className={`relative overflow-hidden rounded-2xl border-2 text-left ${method === "email" ? "border-fuchsia-400 shadow-[0_0_18px_rgba(255,46,166,.65)]" : "border-violet-500/60"}`}>
              <img src={emailArtUrl} alt="Đăng nhập bằng Email" className="h-20 w-full object-cover sm:h-24" />
              <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-[#0a0430] via-[#0a0430]/85 to-transparent px-3 pb-2 pt-7">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600">
                  <Mail className="h-4 w-4" />
                </span>
                <span className="font-display text-base font-extrabold">Email</span>
                {method === "email" && <Check className="ml-auto h-5 w-5 shrink-0 text-emerald-400" />}
              </span>
            </button>
          </div>

          {authError && method === "google" && <p role="alert" className="mt-3 rounded-xl border border-red-400/70 bg-red-500/15 px-3 py-2.5 text-sm font-semibold text-red-200">{authError}</p>}
          {method === "email" ? (
          <>

          <label className="mt-5 flex overflow-hidden rounded-2xl border border-violet-500/70 bg-black/60">
            <span className="flex w-14 shrink-0 items-center justify-center border-r border-violet-500/50 bg-violet-900/70">
              <User className="h-6 w-6" />
            </span>
            <input value={username} onChange={(e) => setUsername(e.target.value)}
              placeholder="Email của bạn" autoComplete="email" inputMode="email"
              className="w-full min-w-0 bg-transparent px-3 py-4 text-base text-white placeholder:text-violet-300/80" />
          </label>

          <label className="mt-3 flex overflow-hidden rounded-2xl border border-violet-500/70 bg-black/60">
            <span className="flex w-14 shrink-0 items-center justify-center border-r border-violet-500/50 bg-violet-900/70">
              <Lock className="h-6 w-6" />
            </span>
            <input value={password} onChange={(e) => setPassword(e.target.value)}
              type={showPw ? "text" : "password"} placeholder="Mật khẩu" autoComplete="current-password"
              onKeyDown={(e) => { if (e.key === "Enter") enter(); }}
              className="w-full min-w-0 bg-transparent px-3 py-4 text-base text-white placeholder:text-violet-300/80" />
            <button type="button" aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              onClick={() => setShowPw(!showPw)} className="shrink-0 px-3 text-violet-200">
              {showPw ? <EyeOff className="h-6 w-6" /> : <Eye className="h-6 w-6" />}
            </button>
          </label>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 font-semibold">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)}
                className="h-6 w-6 shrink-0 accent-fuchsia-500" />
              Ghi nhớ đăng nhập
            </label>
            <button type="button" onClick={() => setForgot(!forgot)}
              className="font-bold text-pink-400 underline underline-offset-4">
              Quên mật khẩu?
            </button>
          </div>
          {forgot && (
            <button type="button" onClick={async () => { try { if (!username.trim()) throw new Error("Nhập email trước khi gửi liên kết đặt lại mật khẩu."); await sendPasswordResetEmail(auth, username.trim()); setAuthError("Đã gửi email đặt lại mật khẩu nếu địa chỉ tồn tại."); } catch (e: any) { setAuthError(e.message || "Không gửi được email đặt lại mật khẩu."); } }} className="mt-3 w-full rounded-xl border border-sky-400/60 bg-sky-500/15 px-3 py-2.5 text-sm font-semibold">Gửi liên kết đặt lại mật khẩu đến email này</button>
          )}
          {authError && <p role="alert" className="mt-3 rounded-xl border border-red-400/70 bg-red-500/15 px-3 py-2.5 text-sm font-semibold text-red-200">{authError}</p>}

          <button type="button" disabled={busy} onClick={enter}
            className="btn-fire font-display relative mt-4 w-full rounded-2xl px-4 py-4 text-2xl font-extrabold tracking-wider text-white">
            {busy ? "ĐANG XÁC THỰC…" : "ĐĂNG NHẬP"}
            <span className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border-2 border-black/30 bg-black/20">
              <ArrowRight className="h-6 w-6" />
            </span>
          </button>

          <p className="mt-3 text-center text-sm leading-relaxed text-violet-200">
            Bạn vào shop bằng tài khoản hiện tại — mật khẩu nhập ở đây không được lưu lại.
          </p>

          </>
          ) : (
          <div className="pop">
            <p className="mt-4 text-center text-sm leading-relaxed text-violet-100">
              Bạn đã chọn <strong>Google</strong>. Bấm nút bên dưới để vào shop bằng tài khoản
              hiện tại của bạn — shop tự tạo mã tài khoản <strong className="text-amber-300">TN-XXXXXX</strong> riêng cho bạn.
            </p>
            <button type="button" disabled={busy} onClick={enterGoogle}
              className="mt-4 flex w-full items-center justify-center gap-3 rounded-2xl border border-violet-400/70 bg-white px-4 py-4 text-base font-extrabold text-slate-800 shadow-[0_0_20px_rgba(56,189,248,.45)]">
              <span className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-xl font-extrabold shadow ring-1 ring-slate-200">
                <span className="text-red-500">G</span>
              </span>
              {busy ? "ĐANG KẾT NỐI…" : "Tiếp tục với Google"}
            </button>
            <p className="mt-3 text-center text-sm leading-relaxed text-violet-200">
              Google sẽ mở cửa sổ chọn tài khoản thật. Shop không yêu cầu hoặc lưu mật khẩu Google của bạn.
            </p>
          </div>
          )}

          <p className="mt-4 border-t border-violet-500/40 pt-3 text-center text-xs leading-relaxed text-violet-300">
            Đăng nhập được xác thực bởi Firebase Authentication. Mã TN, ví và lịch sử giao dịch được lưu theo UID Firebase. Tài liệu:{" "}
            <a
              href="https://firebase.google.com/docs/auth/web/google-signin"
              target="_blank"
              rel="noopener"
              className="font-bold text-sky-300 underline underline-offset-4 [overflow-wrap:anywhere]"
            >
              Authenticate Using Google with JavaScript | Firebase Authentication
            </a>
          </p>
        </section>
        <p className="mt-3 text-center text-[11px] leading-relaxed text-violet-300">
          Cấu hình Firebase Web SDK của shop:{" "}
          <a href="https://firebase.google.com/docs/web/setup#available-libraries" target="_blank" rel="noopener"
            className="font-semibold text-sky-300 underline underline-offset-4 [overflow-wrap:anywhere]">
            https://firebase.google.com/docs/web/setup#available-libraries
          </a>
        </p>
      </div>
    </main>
  );
}

/* ================= TOP UP (NẠP TIỀN VÀO VÍ) ================= */

function TopupView({ balance, topups, accountCode, displayName, onCreated }: {
  balance: number; topups: Topup[]; accountCode: string; displayName: string;
  onCreated: (t: Topup) => void;
}) {
  const [amount, setAmount] = useState(50000);
  const [custom, setCustom] = useState("");
  const [name, setName] = useState(displayName !== "bạn" ? displayName : "");
  const [contact, setContact] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState<Topup | null>(null);
  const [busy, setBusy] = useState(false);
  const finalAmount = custom.trim() ? Number(custom.replace(/[^\d]/g, "")) || 0 : amount;

  const submit = async () => {
    if (!name.trim()) { setErr("Nhập tên của bạn để shop biết ai nạp nhé."); return; }
    if (!contact.trim()) { setErr("Nhập số Zalo của bạn để shop xác nhận tiền nạp."); return; }
    if (finalAmount < 10000) { setErr("Nạp tối thiểu 10.000đ nhé."); return; }
    setBusy(true); setErr("");
    try {
      const t = await createTopup({ name: name.trim(), contact: contact.trim(), amount: finalAmount });
      setDone(t); onCreated(t);
    } catch (e: any) { setErr(e?.message || "Chưa tạo được yêu cầu nạp. Thử lại nhé."); }
    finally { setBusy(false); }
  };

  return (
    <main className="pop space-y-4">
      <section className="relative overflow-hidden rounded-[28px] border border-amber-300/35 bg-[radial-gradient(circle_at_85%_10%,rgba(245,190,90,.25),transparent_38%),linear-gradient(135deg,#172235,#090f1b_72%)] p-5 shadow-[0_24px_70px_rgba(0,0,0,.38)] sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border border-amber-200/10" />
        <div className="pointer-events-none absolute -right-4 -top-8 h-32 w-32 rounded-full border border-amber-200/10" />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/35 bg-amber-200/10 px-3 py-1 text-[10px] font-black tracking-[.22em] text-amber-100">ROYAL GAMING · SECURE WALLET</span>
          <h2 className="mt-4 font-display text-3xl font-black leading-tight text-white sm:text-4xl">Nạp tiền <span className="title-grad">vào ví</span></h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">Nạp một lần, dùng số dư để thanh toán nhanh cho các đơn hàng trong ROYAL GAMING.</p>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-black/25 p-4 backdrop-blur">
              <p className="text-[10px] font-bold tracking-[.2em] text-slate-400">SỐ DƯ HIỆN TẠI</p>
              <p className="mt-1 font-display text-3xl font-black text-amber-300">{fmt(balance)}</p>
              <p className="mt-1 text-xs text-slate-400">Số dư đồng bộ theo tài khoản của bạn</p>
            </div>
            <div className="rounded-2xl border border-amber-200/20 bg-amber-200/[.07] p-4">
              <p className="text-[10px] font-bold tracking-[.2em] text-amber-100/70">MÃ TÀI KHOẢN</p>
              <p className="mt-1 font-display text-2xl font-black tracking-wider text-white">{accountCode || "TN-••••••"}</p>
              <p className="mt-1 text-xs text-slate-300">Dùng mã này để admin nhận diện tài khoản nạp.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,.85fr)]">
        <section className="neon-card overflow-hidden p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-black tracking-[.2em] text-amber-200/70">01 · PAYMENT QR</p>
              <h3 className="mt-1 font-display text-xl font-extrabold text-white">Quét mã để chuyển khoản</h3>
            </div>
            <span className="rounded-full border border-emerald-300/30 bg-emerald-300/10 px-3 py-1 text-[10px] font-bold text-emerald-200">QR nhận tiền</span>
          </div>
          <div className="mt-4 rounded-3xl bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-950 p-3 shadow-[0_18px_42px_rgba(29,78,216,.25)]">
            <div className="rounded-2xl bg-white p-3">
              <img src="/payment-qr.png" alt="Mã QR chuyển khoản ROYAL GAMING" className="mx-auto block aspect-square w-full max-w-[300px] object-contain" />
            </div>
          </div>
          <p className="mt-3 text-center text-xs leading-relaxed text-slate-300">Mở ứng dụng ngân hàng, quét mã QR phía trên và kiểm tra kỹ thông tin người nhận trước khi xác nhận chuyển khoản.</p>
          <div className="mt-3 rounded-xl border border-amber-300/25 bg-amber-300/[.07] p-3 text-xs leading-relaxed text-amber-100">
            <strong>Lưu ý:</strong> QR này là mã nhận tiền, không phải biên lai. Sau khi chuyển khoản, hãy tải ảnh biên lai giao dịch ở phần AI bên dưới để NVIDIA AI hỗ trợ đối chiếu.
          </div>
        </section>

        <section className="neon-card p-4 sm:p-5">
          <p className="text-[10px] font-black tracking-[.2em] text-amber-200/70">02 · CREATE REQUEST</p>
          <h3 className="mt-1 font-display text-xl font-extrabold text-white">Tạo yêu cầu nạp</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">Chọn số tiền, điền thông tin rồi gửi yêu cầu để theo dõi giao dịch.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[50000,100000,200000,500000,1000000].map(a=>(
              <button key={a} type="button" onClick={()=>{setAmount(a);setCustom("");}}
                className={`rounded-xl border px-3 py-3 text-sm font-extrabold transition ${!custom&&amount===a?"chip-active border-amber-300 text-amber-100":"border-white/10 bg-black/25 text-slate-200 hover:border-amber-200/50"}`}>
                {fmt(a)}
              </button>
            ))}
          </div>
          <label className="mt-3 block text-sm font-semibold text-slate-200">Số tiền khác
            <input value={custom} onChange={e=>setCustom(e.target.value)} inputMode="numeric" placeholder="Nhập số tiền (VND)"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white placeholder:text-slate-500"/>
          </label>
          <label className="mt-3 block text-sm font-semibold text-slate-200">Tên người nạp *
            <input value={name} onChange={e=>setName(e.target.value)} placeholder="Tên của bạn"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white placeholder:text-slate-500"/>
          </label>
          <label className="mt-3 block text-sm font-semibold text-slate-200">Số Zalo liên hệ *
            <input value={contact} onChange={e=>setContact(e.target.value)} placeholder="Số điện thoại Zalo" inputMode="tel"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white placeholder:text-slate-500"/>
          </label>
          <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3 text-xs leading-relaxed text-slate-300">
            <p><strong className="text-amber-200">Quy trình:</strong> Tạo yêu cầu → chuyển khoản theo QR → gửi biên lai cho AI → admin xác nhận tiền thực nhận.</p>
            <p className="mt-1.5 text-slate-400">Nạp tối thiểu 10.000đ. AI chỉ hỗ trợ đọc và đối chiếu ảnh, không tự cộng tiền vào ví.</p>
          </div>
          {err && <p className="mt-3 rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{err}</p>}
          <button type="button" onClick={submit} disabled={busy}
            className="btn-fire mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 font-extrabold text-[#17130b] disabled:opacity-60">
            <Wallet className="h-5 w-5"/>{busy?"Đang tạo yêu cầu…":"Tạo yêu cầu nạp "+fmt(finalAmount)}
          </button>
          {done && <div className="mt-3 rounded-xl border border-emerald-300/30 bg-emerald-300/10 p-3 text-sm leading-relaxed text-emerald-100">
            <strong>Đã tạo yêu cầu {done.code}</strong><br/>Số tiền: {fmt(done.amount)}. Hãy dùng mã yêu cầu này khi gửi biên lai để admin đối chiếu.
          </div>}
        </section>
      </div>

      <section className="neon-card p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-300/10"><Sparkles className="h-6 w-6 text-cyan-200"/></span>
          <div><p className="text-[10px] font-black tracking-[.2em] text-cyan-100/70">03 · NVIDIA VISION</p><h3 className="font-display text-xl font-extrabold text-white">Gửi ảnh cho NVIDIA AI phân tích</h3></div>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">Chọn yêu cầu nạp đang chờ, sau đó tải ảnh biên lai giao dịch (không tải ảnh QR nhận tiền) để AI đọc số tiền và nội dung chuyển khoản.</p>
        <ReceiptAICheck topups={topups} onUpdated={onCreated}/>
      </section>

      <section className="neon-card p-4 sm:p-5">
        <h3 className="font-display text-lg font-extrabold text-white">Lịch sử nạp tiền</h3>
        {topups.length===0 ? <p className="mt-3 text-center text-sm text-slate-400">Chưa có yêu cầu nạp tiền nào.</p> : (
          <div className="mt-3 space-y-2">
            {topups.map(t=>(
              <article key={t.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-black/20 p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-300/10 text-amber-200"><Coins className="h-5 w-5"/></span>
                <div className="min-w-0 flex-1"><p className="break-all font-bold text-white">{t.code} · {t.name}</p><p className="text-[11px] text-slate-400">{fmtDate(t.createdAt)}</p></div>
                <div className="ml-auto text-right"><p className="font-display text-lg font-extrabold text-amber-300">+{fmt(t.amount)}</p><span className={`text-[11px] font-bold ${t.status==="da-nap"?"text-emerald-300":"text-amber-200"}`}>{t.status==="da-nap"?"Đã cộng vào ví":"Chờ xác nhận"}</span></div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function ReceiptAICheck({ topups, onUpdated }: { topups: Topup[]; onUpdated: (t: Topup) => void }) {
  const [target, setTarget] = useState(topups.find(t => t.status === "cho-xac-nhan")?.id || "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = topups.filter(t => t.status === "cho-xac-nhan" || t.status === "ai-review");

  // Top-up data arrives asynchronously; keep the selection in sync after it loads.
  useEffect(() => {
    if (!pending.some(t => t.id === target)) {
      setTarget(pending[0]?.id || "");
    }
  }, [topups, target]);

  const analyze = async () => {
    if (!target) { setResult("Bạn cần tạo hoặc chọn yêu cầu nạp tiền trước."); return; }
    if (!file) { setResult("Hãy chọn ảnh biên lai chuyển khoản."); return; }
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 3 * 1024 * 1024) {
      setResult("Chỉ nhận ảnh PNG, JPG hoặc WEBP tối đa 3 MB."); return;
    }
    setBusy(true); setResult("Đang gửi ảnh để NVIDIA AI phân tích...");
    try {
      const dataUrl = await new Promise<string>((resolve,reject) => {
        const reader = new FileReader(); reader.onload=()=>resolve(String(reader.result||"")); reader.onerror=()=>reject(new Error("Không đọc được ảnh."));
        reader.readAsDataURL(file);
      });
      const r = await analyzeTopupReceipt(target, dataUrl);
      setResult(r.analysis + "\n\nKết luận: " + r.verdict.toUpperCase() + ". " + (r.note || ""));
      if (r.imageDeleted) { setFile(null); setPreview(""); }
      onUpdated(topups.find(t=>t.id===target)!);
    } catch(e:any) { setResult(e?.message || "Không thể phân tích ảnh."); }
    finally { setBusy(false); }
  };
  return <section className="neon-card mt-4 p-4">
    <div className="flex items-center gap-2"><ShieldCheck className="h-6 w-6 text-cyan-300"/><h3 className="font-display text-xl font-extrabold">AI kiểm tra biên lai chuyển khoản</h3></div>
    <p className="mt-1 text-xs text-violet-200">Tải ảnh biên lai chuyển khoản lên để NVIDIA AI đọc số tiền, người nhận và mã yêu cầu. Nếu AI thấy thông tin khớp, ảnh sẽ tự động bị xóa; nếu không khớp hoặc chưa đủ căn cứ, ảnh được lưu riêng tư để Admin mở xem và xóa. AI không thể chứng minh ảnh là thật hoặc tiền đã vào ngân hàng; Admin vẫn phải tự kiểm tra giao dịch thực nhận trước khi cộng ví.</p>
    <p className="mt-2 rounded-xl border border-fuchsia-400/40 bg-fuchsia-500/10 p-3 text-xs leading-relaxed text-violet-100">Bạn cũng có thể mở chatbot <strong className="text-fuchsia-200">Hỏi AI</strong>, tải ảnh biên lai vào khung chat rồi gửi đúng câu lệnh <code className="rounded bg-black/40 px-1.5 py-0.5 font-extrabold text-amber-300">duyệt nạp tiền</code>. Chữ hoa hay chữ thường đều được; câu khác cùng nghĩa sẽ không kích hoạt kiểm tra.</p>
    <label className="mt-3 block text-sm font-semibold">Yêu cầu nạp cần kiểm tra
      <select value={target} onChange={e=>setTarget(e.target.value)} className="mt-1 w-full rounded-xl border border-violet-500/70 bg-[#100832] px-3 py-3 text-white">
        <option value="">Chọn yêu cầu nạp</option>
        {pending.map(t=><option key={t.id} value={t.id}>{t.code} · {fmt(t.amount)} · {t.status==="ai-review"?"Đã gửi AI":"Chờ xác nhận"}</option>)}
      </select>
    </label>
    <label className="mt-3 block rounded-xl border border-dashed border-cyan-400/70 bg-black/30 p-4 text-center text-sm">
      <span className="block font-bold text-cyan-200">Chọn ảnh chuyển khoản</span>
      <span className="mt-1 block text-xs text-violet-200">PNG / JPG / WEBP · tối đa 3 MB</span>
      <input className="mt-3 block w-full text-xs" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0]||null;setFile(f);setPreview(f?URL.createObjectURL(f):"");setResult("");}} />
    </label>
    {preview && <img src={preview} alt="Ảnh biên lai đã chọn" className="mt-3 max-h-64 w-full rounded-xl border border-violet-500/50 object-contain"/>}
    <button type="button" onClick={analyze} disabled={busy} className="btn-fire mt-3 w-full rounded-xl px-4 py-3 font-extrabold text-[#17130b] disabled:cursor-wait disabled:opacity-60">{busy?"AI đang phân tích...":"Gửi ảnh cho NVIDIA AI phân tích"}</button>
    {result && <pre className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-violet-500/50 bg-black/40 p-3 text-xs leading-relaxed text-violet-100">{result}</pre>}
  </section>;
}

/* ================= shared bits ================= */

function SearchBar({ query, setQuery, placeholder }: { query: string; setQuery: (s: string) => void; placeholder: string }) {
  return (
    <div className="mt-3 flex gap-2">
      <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-violet-500/70 bg-black/50 px-3">
        <Search className="h-5 w-5 shrink-0 text-violet-300" />
        <input
          value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full min-w-0 bg-transparent py-3 text-sm text-white placeholder:text-violet-300/70"
        />
      </label>
      <button type="button" onClick={() => setQuery(query.trim())} className="btn-fire flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-3 text-sm font-extrabold text-white sm:px-5">
        <Search className="h-4 w-4" /> Tìm kiếm
      </button>
    </div>
  );
}

function ServiceCard({ svc, added, onAdd, onBuy }: { svc: Service; added: boolean; onAdd: () => void; onBuy: () => void }) {
  const cat = CATS.find((c) => c.id === svc.cat)!;
  const Icon = cat.icon;
  return (
    <article className="neon-card relative flex flex-col overflow-hidden p-3">
      {svc.tag && (
        <span className={`absolute left-0 top-0 z-10 rounded-br-xl px-2.5 py-1 text-[11px] font-extrabold tracking-wider ${
          svc.tag === "HOT" ? "bg-gradient-to-r from-red-600 to-orange-500" : "bg-gradient-to-r from-violet-600 to-fuchsia-500"
        }`}>{svc.tag}</span>
      )}
      <div
        className="flex h-24 items-center justify-center rounded-xl border border-violet-500/40 sm:h-28"
        style={{ background: `radial-gradient(220px 120px at 50% 0%, ${cat.color}55, transparent 70%),linear-gradient(160deg,#241064,#0a0430)` }}
      >
        <Icon className="floaty h-14 w-14" style={{ color: cat.color, filter: `drop-shadow(0 0 12px ${cat.color})` }} />
      </div>
      <h3 className="font-display mt-2.5 text-base font-bold leading-snug [overflow-wrap:anywhere]">{svc.name}</h3>
      <p className="mt-0.5 text-xs text-[var(--muted)]">{svc.desc}</p>\n      <p className="rg-service-meta">Thời gian và điều kiện hỗ trợ được xác nhận theo từng đơn.</p>
      <p className="mt-1 text-[11px] font-semibold" style={{ color: cat.color }}>{cat.name}</p>
      <p className="font-display mt-auto pt-2 text-xl font-extrabold text-pink-400 drop-shadow-[0_0_10px_rgba(255,46,166,.5)]">
        {fmt(svc.price)}
      </p>
      <div className="mt-2 flex gap-1.5">
        <button type="button" onClick={onBuy} className="btn-fire flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-sm font-extrabold text-white">
          <ShoppingCart className="h-4 w-4" /> MUA NGAY
        </button>
        <button
          type="button" onClick={onAdd} aria-label={"Thêm " + svc.name + " vào giỏ"}
          className={`flex w-11 shrink-0 items-center justify-center rounded-lg border font-extrabold ${
            added ? "border-emerald-400 bg-emerald-400/20 text-emerald-300" : "border-fuchsia-400/70 bg-fuchsia-500/15 text-fuchsia-200"
          }`}
        >
          {added ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
        </button>
      </div>
    </article>
  );
}

function ServiceGrid({ list, addedId, addToCart, buyNow }: {
  list: Service[]; addedId: string | null; addToCart: (id: string) => void; buyNow: (id: string) => void;
}) {
  if (list.length === 0)
    return <p className="neon-card mt-4 p-5 text-center text-sm text-[var(--muted)]">Không tìm thấy dịch vụ nào khớp.</p>;
  return (
    <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
      {list.map((s) => (
        <ServiceCard key={s.id} svc={s} added={addedId === s.id} onAdd={() => addToCart(s.id)} onBuy={() => buyNow(s.id)} />
      ))}
    </div>
  );
}

function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mt-6 flex flex-wrap items-end justify-between gap-2">
      <h2 className="font-display flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">{children}</h2>
      {action}
    </div>
  );
}

/* ================= HOME ================= */

function HomeView(p: {
  query: string; setQuery: (s: string) => void;
  catFilter: "all" | CatId; setCatFilter: (c: "all" | CatId) => void;
  filtered: Service[]; addedId: string | null;
  addToCart: (id: string) => void; buyNow: (id: string) => void;
  go: (t: Tab) => void; setNotice: (s: string) => void;
}) {
  const searching = p.query.trim() !== "" || p.catFilter !== "all";
  return (
    <main className="pop">
      <SearchBar query={p.query} setQuery={p.setQuery} placeholder="Tìm dịch vụ, kiếm, tộc V4…" />

      <div className="mt-3 grid grid-cols-5 gap-1.5 sm:gap-2">
        <button type="button" onClick={() => p.setCatFilter("all")}
          className={`neon-card flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-bold sm:text-xs ${p.catFilter === "all" ? "chip-active" : ""}`}>
          <Sparkles className="h-6 w-6 text-fuchsia-400" /> Tất cả
        </button>
        {CATS.map((c) => (
          <button key={c.id} type="button" onClick={() => p.setCatFilter(c.id)}
            className={`neon-card flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-bold leading-tight sm:text-xs ${p.catFilter === c.id ? "chip-active" : ""}`}>
            <c.icon className="h-6 w-6" style={{ color: c.color }} />
            {c.id === "kiem" ? "Vật phẩm" : c.id === "tien" ? "Cày tiền" : c.id === "sea" ? "Sea / Raid" : "Cấp & V4"}
          </button>
        ))}
      </div>

      <section className="rg-home-hero">
        <div className="rg-home-hero-copy">
          <span className="rg-eyebrow">ROYAL GAMING · PREMIUM GAME SERVICES</span>
          <h2>Chơi theo cách của bạn.<br/><em>Phần còn lại, để chúng tôi.</em></h2>
          <p>Dịch vụ game được tuyển chọn, báo giá rõ ràng và theo dõi đơn ngay trong tài khoản.</p>
          <div className="rg-hero-actions"><button type="button" onClick={()=>p.go("cats")}>Khám phá dịch vụ <ArrowRight size={16}/></button><button type="button" className="rg-text-action" onClick={()=>p.go("support")}>Tư vấn trước khi đặt</button></div>
          <div className="rg-hero-meta"><span><ShieldCheck size={15}/> Quy trình minh bạch</span><span><Lock size={15}/> Bảo mật tài khoản</span></div>
        </div>
        <div className="rg-home-hero-art"><img src={heroUrl} alt="Không gian gaming ROYAL GAMING" loading="eager"/><div className="rg-art-caption"><span>01 / SERVICE EXPERIENCE</span><strong>Made for your next level.</strong></div></div>
      </section>
      {searching ? (
        <>
          <SectionTitle>Kết quả <span className="title-grad">({p.filtered.length})</span></SectionTitle>
          <ServiceGrid list={p.filtered} addedId={p.addedId} addToCart={p.addToCart} buyNow={p.buyNow} />
        </>
      ) : (
        <>
          <SectionTitle
            action={
              <button type="button" onClick={() => p.go("cats")} className="flex items-center gap-0.5 text-sm font-bold text-violet-200">
                Xem tất cả <ChevronRight className="h-4 w-4" />
              </button>
            }
          >
            Dịch vụ <span className="title-grad">nổi bật</span> <Flame className="h-7 w-7 text-orange-500" />
          </SectionTitle>
          <ServiceGrid list={FEATURED} addedId={p.addedId} addToCart={p.addToCart} buyNow={p.buyNow} />

          <SectionTitle>Danh mục <span className="title-grad">dịch vụ</span></SectionTitle>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3">
            {CATS.map((c) => (
              <button key={c.id} type="button" onClick={() => { p.setCatFilter(c.id); window.scrollTo({ top: 0 }); }}
                className="neon-card relative overflow-hidden text-left">
                <img src={c.img} alt={c.name} className="h-24 w-full object-cover sm:h-32" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0a0430] via-[#0a0430]/80 to-transparent px-3 pb-2 pt-8">
                  <span className="font-display block text-base font-extrabold leading-tight">{c.name}</span>
                  <span className="text-[11px] font-semibold" style={{ color: c.color }}>
                    {SERVICES.filter((s) => s.cat === c.id).length} dịch vụ
                  </span>
                </span>
              </button>
            ))}
          </div>

          <SectionTitle>Tất cả <span className="title-grad">28 dịch vụ</span></SectionTitle>
          <ServiceGrid list={SERVICES} addedId={p.addedId} addToCart={p.addToCart} buyNow={p.buyNow} />
        </>
      )}

      <section className="editorial-feature mt-12 grid gap-8 overflow-hidden rounded-[28px] lg:grid-cols-[1.05fr_.95fr] lg:items-center">
        <div className="feature-copy px-5 py-8 sm:px-9 lg:py-12">
          <p className="eyebrow">ROYAL SERVICE STANDARD · 01</p>
          <h2 className="mt-4 max-w-xl font-display text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">Nâng tầm trải nghiệm game. <span className="text-gold">Không mất thời gian chờ đợi.</span></h2>
          <p className="mt-4 max-w-lg text-sm leading-7 text-muted sm:text-base">Từ vật phẩm hiếm đến những cột mốc khó chinh phục, chọn dịch vụ phù hợp và theo dõi từng đơn ngay trong tài khoản.</p>
          <button type="button" onClick={() => p.go("cats")} className="luxury-button mt-7 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold">Khám phá dịch vụ <ArrowRight className="h-4 w-4"/></button>
        </div>
        <div className="feature-art relative min-h-[250px] sm:min-h-[340px]">
          <img src={seaUrl} alt="Hình ảnh thế giới game và hành trình khám phá" className="absolute inset-0 h-full w-full object-cover"/>
          <div className="absolute inset-0 bg-gradient-to-r from-[#101311] via-transparent to-transparent"/>
        </div>
      </section>

      <section className="mt-12">
        <div className="eyebrow">THE ROYAL DIFFERENCE</div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <article className="story-card p-5"><ShieldCheck className="h-6 w-6 text-gold"/><h3 className="mt-4 text-lg font-semibold">Rõ ràng từ đầu</h3><p className="mt-2 text-sm leading-6 text-muted">Giá dịch vụ hiển thị trước khi đặt. Mã đơn và trạng thái được lưu trong tài khoản.</p></article>
          <article className="story-card p-5"><Wallet className="h-6 w-6 text-gold"/><h3 className="mt-4 text-lg font-semibold">Ví dùng chung</h3><p className="mt-2 text-sm leading-6 text-muted">Số dư gắn với tài khoản, đồng bộ giữa điện thoại và máy tính.</p></article>
          <article className="story-card p-5"><Headphones className="h-6 w-6 text-gold"/><h3 className="mt-4 text-lg font-semibold">Có người hỗ trợ</h3><p className="mt-2 text-sm leading-6 text-muted">Liên hệ shop khi cần xác nhận đơn, kiểm tra giao dịch hoặc hỗ trợ sau mua.</p></article>
        </div>
      </section>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><div className="eyebrow">CURATED FOR PLAYERS</div><h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">Chọn theo mục tiêu của bạn</h2></div>
          <button type="button" onClick={() => p.go("cats")} className="text-sm font-semibold text-gold">Xem toàn bộ dịch vụ <ArrowRight className="ml-1 inline h-4 w-4"/></button>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CATS.map((c) => <button key={c.id} type="button" onClick={() => {p.setCatFilter(c.id);p.go("home");}} className="category-editorial text-left">
            <img src={c.img} alt={c.name} loading="lazy"/><span className="category-shade"/><span className="category-caption"><span className="eyebrow">COLLECTION 0{CATS.indexOf(c)+1}</span><strong>{c.name}</strong><small>{SERVICES.filter(s=>s.cat===c.id).length} dịch vụ</small></span>
          </button>)}
        </div>
      </section>

      <section className="mt-12 rounded-[28px] border border-white/10 bg-[#171b18] p-5 sm:p-8">
        <div className="eyebrow">A BETTER WAY TO ORDER</div>
        <h2 className="mt-2 max-w-2xl font-display text-2xl font-semibold sm:text-3xl">Một quy trình đơn giản, từ lựa chọn đến hoàn tất.</h2>
        <div className="mt-7 grid gap-5 sm:grid-cols-3">
          {["Chọn dịch vụ phù hợp","Tạo đơn và xác nhận thông tin","Theo dõi tiến độ trong tài khoản"].map((t,i)=><div key={t} className="border-t border-white/15 pt-4"><span className="text-sm text-gold">0{i+1}</span><p className="mt-2 font-semibold">{t}</p></div>)}
        </div>
      </section>

      <section className="rg-price-section">
        <div className="rg-section-heading"><div><span className="rg-eyebrow">CLEAR PRICING</span><h2>Bắt đầu từ nhu cầu của bạn</h2><p>Giá hiển thị trước khi đặt. Chi tiết và yêu cầu cụ thể được xác nhận trong đơn.</p></div><button type="button" onClick={()=>p.go("cats")}>Bảng giá đầy đủ <ArrowRight size={15}/></button></div>
        <div className="rg-price-grid">{FEATURED.slice(0,3).map((s,i)=><article className="rg-price-card" key={s.id}><span className="rg-price-index">0{i+1} / FEATURED</span><h3>{s.name}</h3><p>{s.desc}</p><strong>{fmt(s.price)}</strong><button type="button" onClick={()=>p.buyNow(s.id)}>Chọn dịch vụ <ArrowRight size={14}/></button></article>)}</div>
      </section>
      <section className="rg-reviews-section">
        <div className="rg-section-heading"><div><span className="rg-eyebrow">CUSTOMER NOTES</span><h2>Trải nghiệm được đặt lên trước</h2><p>Các thẻ dưới đây là dữ liệu minh họa cho bố cục đánh giá; không phải nhận xét đã xác minh.</p></div></div>
        <div className="rg-review-grid">{[
          ["Quy trình rõ ràng","Thông tin đơn và chi phí được hiển thị trước khi xác nhận."],
          ["Dễ theo dõi","Có mã đơn để tiện trao đổi và kiểm tra tiến độ."],
          ["Hỗ trợ đúng trọng tâm","Có kênh liên hệ khi cần làm rõ yêu cầu dịch vụ."],
          ["Thanh toán minh bạch","Trạng thái nạp tiền và xác nhận được tách bạch."],
          ["Chọn gói dễ hiểu","Mô tả dịch vụ và giá được trình bày gọn gàng."],
          ["Có thông tin bảo hành","Điều kiện hỗ trợ được trao đổi theo từng dịch vụ."]
        ].map((r,i)=><article className="rg-review-card" key={i}><span className="rg-review-stars">★★★★★</span><h3>{r[0]}</h3><p>{r[1]}</p><small>Đánh giá minh họa</small></article>)}</div>
      </section>
      <section className="rg-faq-section">
        <div className="rg-section-heading"><div><span className="rg-eyebrow">HELP CENTER</span><h2>Những điều cần biết</h2></div><button type="button" onClick={()=>p.go("support")}>Liên hệ hỗ trợ <ArrowRight size={15}/></button></div>
        <div className="rg-faq-list">{[
          ["Tôi đặt dịch vụ như thế nào?","Chọn dịch vụ, xem giá, thêm vào giỏ và gửi yêu cầu. Shop sẽ xác nhận thông tin trước khi bắt đầu."],
          ["Số dư ví được lấy từ đâu?","Số dư được tải từ hệ thống tài khoản hiện có và đồng bộ với máy chủ; giao diện không tự tạo hay tự cộng số dư."],
          ["Khi nào đơn được xử lý?","Thời gian dự kiến sẽ được xác nhận theo từng yêu cầu và độ phức tạp của dịch vụ."],
          ["Tôi cần hỗ trợ sau khi đặt đơn?","Mở mục Tài khoản để xem đơn, hoặc vào Hỗ trợ và gửi mã đơn để được kiểm tra."]
        ].map((f,i)=><details key={i}><summary>{f[0]}<ChevronDown size={17}/></summary><p>{f[1]}</p></details>)}</div>
      </section>
      <section className="rg-support-banner"><div><span className="rg-eyebrow">NEED A HAND?</span><h2>Cần tư vấn trước khi đặt?</h2><p>Trao đổi với đội ngũ hỗ trợ để xác nhận yêu cầu, chi phí và thời gian dự kiến.</p></div><button type="button" onClick={()=>p.go("support")}>Liên hệ hỗ trợ <ArrowRight size={16}/></button></section>
      {/* donate strip */}
      <button type="button" onClick={() => p.go("donate")} className="neon-card mt-6 flex w-full items-center gap-3 p-4 text-left">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-fuchsia-600 shadow-[0_0_18px_rgba(255,46,166,.7)]">
          <Heart className="h-6 w-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-display block text-lg font-extrabold">Donate ủng hộ shop</span>
          <span className="text-xs text-[var(--muted)]">Ủng hộ đội ngũ ROYAL GAMING</span>
        </span>
        <ChevronRight className="h-6 w-6 shrink-0 text-fuchsia-300" />
      </button>
    </main>
  );
}

/* ================= CATEGORIES ================= */

function CatsView(p: {
  query: string; setQuery: (s: string) => void; addedId: string | null;
  addToCart: (id: string) => void; buyNow: (id: string) => void;
}) {
  const [open, setOpen] = useState<"all" | CatId | null>(null);
  const list = (open === null ? [] : SERVICES.filter((s) => open === "all" || s.cat === open))
    .filter((s) => s.name.toLowerCase().includes(p.query.trim().toLowerCase()));

  return (
    <main className="pop">
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-fuchsia-400/70 bg-fuchsia-500/20 shadow-[0_0_18px_rgba(255,46,166,.5)]">
          <LayoutGrid className="h-7 w-7 text-fuchsia-300" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-3xl font-extrabold leading-none">Danh <span className="title-grad">Mục</span> <Sparkles className="inline h-5 w-5 text-amber-300" /></h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Chọn danh mục để khám phá dịch vụ</p>
        </div>
        <button type="button" onClick={() => setOpen("all")} className={`rounded-full border border-violet-400 px-4 py-2 text-sm font-bold ${open === "all" ? "chip-active" : "bg-violet-600/30"}`}>
          Tất cả
        </button>
      </div>

      <SearchBar query={p.query} setQuery={p.setQuery} placeholder="Tìm danh mục, dịch vụ…" />

      <div className="mt-3 space-y-2.5">
        {CATS.map((c, i) => {
          const count = SERVICES.filter((s) => s.cat === c.id).length;
          const isOpen = open === c.id;
          return (
            <div key={c.id}>
              <button type="button" onClick={() => setOpen(isOpen ? null : c.id)}
                aria-expanded={isOpen}
                className={`neon-card flex w-full items-center gap-3 overflow-hidden p-0 text-left ${isOpen ? "chip-active" : ""}`}>
                <span className="relative h-20 w-24 shrink-0 sm:h-24 sm:w-36">
                  <img src={c.img} alt={c.name} className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-0 top-0 rounded-br-lg bg-gradient-to-r from-orange-600 to-amber-500 px-2 py-0.5 text-[10px] font-extrabold">HOT</span>}
                  {i === 3 && <span className="absolute left-0 top-0 rounded-br-lg bg-gradient-to-r from-violet-600 to-fuchsia-500 px-2 py-0.5 text-[10px] font-extrabold">PHỔ BIẾN</span>}
                </span>
                <span className="min-w-0 flex-1 py-2">
                  <span className="font-display block text-lg font-extrabold leading-tight sm:text-xl">{c.name}</span>
                  <span className="block truncate text-xs text-[var(--muted)] sm:text-sm">{c.desc}</span>
                  <span className="mt-1 flex items-center gap-1 text-xs font-semibold" style={{ color: c.color }}>
                    <c.icon className="h-3.5 w-3.5" /> {count} dịch vụ
                  </span>
                </span>
                <span className="mr-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 shadow-[0_0_14px_currentColor]" style={{ color: c.color, borderColor: c.color }}>
                  <ChevronRight className={`h-6 w-6 text-white transition-transform ${isOpen ? "rotate-90" : ""}`} />
                </span>
              </button>
              {isOpen && <ServiceGrid list={list} addedId={p.addedId} addToCart={p.addToCart} buyNow={p.buyNow} />}
            </div>
          );
        })}
      </div>

      {open === "all" && (
        <>
          <SectionTitle>Tất cả <span className="title-grad">28 dịch vụ</span></SectionTitle>
          <ServiceGrid list={list} addedId={p.addedId} addToCart={p.addToCart} buyNow={p.buyNow} />
        </>
      )}
      {open === null && p.query.trim() !== "" && (
        <>
          <SectionTitle>Kết quả tìm <span className="title-grad">kiếm</span></SectionTitle>
          <ServiceGrid
            list={SERVICES.filter((s) => s.name.toLowerCase().includes(p.query.trim().toLowerCase()))}
            addedId={p.addedId} addToCart={p.addToCart} buyNow={p.buyNow}
          />
        </>
      )}
    </main>
  );
}

/* ================= CART ================= */

function CartView(p: {
  items: { svc: Service; qty: number }[]; total: number; balance: number;
  setQty: (id: string, q: number) => void; clear: () => void;
  go: (t: Tab) => void; lastOrder: Order | null; onOrdered: (o: Order) => void;
}) {
  const [accountId, setAccountId] = useState("");
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Order | null>(null);
  const [payMethod, setPayMethod] = useState<"zalo" | "vi">("zalo");
  const walletShort = p.total - p.balance;

  const checkout = async () => {
    if (p.items.length === 0) { setErr("Giỏ hàng đang trống, chọn dịch vụ trước nhé."); return; }
    if (!accountId.trim()) { setErr("Nhập ID tài khoản Roblox của bạn để shop cày đúng acc."); return; }
    if (!contact.trim()) { setErr("Nhập số Zalo của bạn để shop liên hệ xác nhận đơn."); return; }
    if (payMethod === "vi" && walletShort > 0) {
      setErr("Số dư ví còn thiếu " + fmt(walletShort) + ". Nạp thêm vào ví hoặc chọn thanh toán qua Zalo nhé.");
      return;
    }
    setBusy(true); setErr("");
    try {
      const order = await createOrder({
        accountId: accountId.trim(), contact: contact.trim(), note: note.trim(),
        payWithWallet: payMethod === "vi",
        items: p.items.map((i) => ({ id: i.svc.id, name: i.svc.name, price: i.svc.price, qty: i.qty })),
      });
      setDone(order); p.onOrdered(order);
    } catch (e: any) {
      setErr(e?.message || "Chưa tạo được đơn. Kiểm tra lại rồi bấm Thanh Toán lại nhé.");
    } finally { setBusy(false); }
  };

  return (
    <main className="pop">
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-fuchsia-400/70 bg-fuchsia-500/20 shadow-[0_0_18px_rgba(255,46,166,.5)]">
          <ShoppingCart className="h-7 w-7 text-fuchsia-300" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-3xl font-extrabold leading-none">Giỏ <span className="title-grad">Hàng</span> <Sparkles className="inline h-5 w-5 text-amber-300" /></h2>
          <p className="mt-1 text-sm text-[var(--muted)]">{p.items.length} dịch vụ trong giỏ hàng của bạn</p>
        </div>
        {p.items.length > 0 && (
          <button type="button" onClick={p.clear} className="btn-fire flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-extrabold text-white">
            <Trash2 className="h-4 w-4" /> Xóa tất cả
          </button>
        )}
      </div>

      {done && (
        <section className="neon-card pop mt-4 border-emerald-400/70 p-4">
          <p className="font-display flex items-center gap-2 text-xl font-extrabold text-emerald-300">
            <ShieldCheck className="h-6 w-6" /> Đặt đơn thành công!
          </p>
          <p className="mt-2 text-sm leading-relaxed">
            Mã đơn của bạn: <strong className="text-amber-300">{done.code}</strong> — tổng{" "}
            <strong className="text-pink-400">{fmt(done.total)}</strong> cho tài khoản{" "}
            <strong className="[overflow-wrap:anywhere]">{done.accountId}</strong>.
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-violet-100">
            {done.payment === "vi" ? (
              <>Đã trừ <strong className="text-amber-300">{fmt(done.total)}</strong> từ ví của bạn. Nhắn <strong>Zalo cho shop</strong> (hotline {HOTLINE}) kèm mã đơn{" "}
              <strong className="text-amber-300">{done.code}</strong> để shop bắt đầu cày ngay.</>
            ) : (
              <>Bước cuối: nhắn <strong>Zalo cho shop</strong> (hotline {HOTLINE}) kèm mã đơn{" "}
              <strong className="text-amber-300">{done.code}</strong> để shop xác nhận và hướng dẫn thanh toán.</>
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href="tel:+84355123456" className="btn-fire flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold text-white">
              <Phone className="h-4 w-4" /> Gọi / Zalo {HOTLINE}
            </a>
            <button type="button" onClick={() => p.go("account")} className="rounded-xl border border-violet-400 px-4 py-2.5 text-sm font-bold">
              Xem đơn của tôi
            </button>
          </div>
        </section>
      )}

      {p.items.length === 0 && !done && (
        <section className="neon-card mt-4 p-6 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-violet-300" />
          <p className="font-display mt-2 text-xl font-extrabold">Giỏ hàng đang trống</p>
          <button type="button" onClick={() => p.go("cats")} className="btn-fire mt-3 rounded-xl px-5 py-2.5 text-sm font-extrabold text-white">
            Khám phá dịch vụ →
          </button>
        </section>
      )}

      <div className="mt-3 space-y-2.5">
        {p.items.map(({ svc, qty }) => {
          const cat = CATS.find((c) => c.id === svc.cat)!;
          return (
            <article key={svc.id} className="neon-card relative overflow-hidden p-3">
              {svc.tag && <span className="absolute left-0 top-0 rounded-br-lg bg-gradient-to-r from-orange-600 to-amber-500 px-2 py-0.5 text-[10px] font-extrabold">{svc.tag}</span>}
              <div className="flex gap-3">
                <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl border border-violet-500/40"
                  style={{ background: `radial-gradient(160px 90px at 50% 0%, ${cat.color}55, transparent 70%),linear-gradient(160deg,#241064,#0a0430)` }}>
                  <cat.icon className="h-10 w-10" style={{ color: cat.color }} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-base font-bold leading-snug [overflow-wrap:anywhere]">{svc.name}</h3>
                  <p className="text-xs text-[var(--muted)]">{svc.desc}</p>
                  <p className="mt-0.5 text-[11px] font-semibold" style={{ color: cat.color }}>{cat.name}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <div className="flex items-center gap-1 rounded-full border border-violet-500/70 bg-black/40 p-1">
                    <button type="button" aria-label="Giảm số lượng" onClick={() => p.setQty(svc.id, qty - 1)} className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-600/40">
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-6 text-center font-extrabold">{qty}</span>
                    <button type="button" aria-label="Tăng số lượng" onClick={() => p.setQty(svc.id, qty + 1)} className="btn-fire flex h-7 w-7 items-center justify-center rounded-full text-white">
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <button type="button" aria-label={"Xóa " + svc.name} onClick={() => p.setQty(svc.id, 0)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-red-500/70 bg-red-500/15 text-red-400">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="font-display mt-2 text-xl font-extrabold text-amber-400">
                {fmt(svc.price * qty)}
                {qty > 1 && <span className="ml-2 text-sm font-semibold text-[var(--muted)]">({fmt(svc.price)} × {qty})</span>}
              </p>
            </article>
          );
        })}
      </div>

      {p.items.length > 0 && (
        <>
          <section className="neon-card mt-4 p-4">
            <h3 className="font-display flex items-center gap-2 text-lg font-extrabold">
              <User className="h-5 w-5 text-fuchsia-300" /> Thông tin nhận dịch vụ
            </h3>
            <label className="mt-3 block text-sm font-semibold">ID tài khoản Roblox *
              <input value={accountId} onChange={(e) => setAccountId(e.target.value)} placeholder="Nhập ID / tên tài khoản của bạn…"
                className="mt-1.5 w-full rounded-xl border border-violet-500/70 bg-black/50 px-3 py-3 text-sm text-white placeholder:text-violet-300/70" />
            </label>
            <label className="mt-3 block text-sm font-semibold">Số Zalo của bạn *
              <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Nhập số Zalo để shop xác nhận đơn…" inputMode="tel"
                className="mt-1.5 w-full rounded-xl border border-violet-500/70 bg-black/50 px-3 py-3 text-sm text-white placeholder:text-violet-300/70" />
            </label>
            <label className="mt-3 block text-sm font-semibold">Ghi chú cho shop
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Ví dụ: Gear 2 tộc Cá, làm buổi tối…"
                className="mt-1.5 w-full rounded-xl border border-violet-500/70 bg-black/50 px-3 py-3 text-sm text-white placeholder:text-violet-300/70" />
            </label>
          </section>

          <section className="neon-card mt-3 p-4">
            <h3 className="font-display flex items-center gap-2 text-lg font-extrabold">
              <ShoppingCart className="h-5 w-5 text-fuchsia-300" /> Tạm Tính
            </h3>
            <div className="mt-3 space-y-2 text-sm">
              <p className="flex justify-between"><span>Tổng tiền hàng</span><strong>{fmt(p.total)}</strong></p>
              <p className="flex justify-between">
                <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-400" /> Giảm giá</span>
                <strong className="text-emerald-400">-0đ</strong>
              </p>
            </div>
            <div className="my-3 border-t border-dashed border-violet-500/60" />
            <p className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-lg font-extrabold">Tổng thanh toán</span>
              <span className="font-display text-3xl font-extrabold text-amber-400 drop-shadow-[0_0_12px_rgba(255,184,0,.6)]">{fmt(p.total)}</span>
            </p>
            <p className="font-display mt-4 text-base font-extrabold">Cách thanh toán</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button type="button" onClick={() => setPayMethod("vi")} aria-pressed={payMethod === "vi"}
                className={`rounded-xl border border-violet-500/70 bg-black/40 p-3 text-left ${payMethod === "vi" ? "chip-active" : ""}`}>
                <span className="flex items-center gap-2 font-extrabold">
                  <Wallet className="h-5 w-5 text-amber-300" /> Trừ số dư ví
                </span>
                <span className="mt-0.5 block text-xs text-violet-100">
                  Số dư hiện có: <strong className="text-amber-300">{fmt(p.balance)}</strong>
                  {walletShort > 0 ? <> — còn thiếu {fmt(walletShort)}</> : <> — đủ thanh toán đơn này</>}
                </span>
              </button>
              <button type="button" onClick={() => setPayMethod("zalo")} aria-pressed={payMethod === "zalo"}
                className={`rounded-xl border border-violet-500/70 bg-black/40 p-3 text-left ${payMethod === "zalo" ? "chip-active" : ""}`}>
                <span className="flex items-center gap-2 font-extrabold">
                  <MessageCircle className="h-5 w-5 text-sky-300" /> Thanh toán qua Zalo
                </span>
                <span className="mt-0.5 block text-xs text-violet-100">Đặt đơn xong nhắn Zalo cho shop để chuyển khoản.</span>
              </button>
            </div>
            {payMethod === "vi" && walletShort > 0 && (
              <button type="button" onClick={() => p.go("topup")}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/70 bg-amber-500/15 px-4 py-3 text-sm font-extrabold text-amber-200">
                <Plus className="h-4 w-4" /> Nạp thêm {fmt(walletShort)} vào ví
              </button>
            )}
            {err && <p className="pop mt-3 rounded-xl border border-red-400/70 bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-200">{err}</p>}
            <button type="button" onClick={checkout} disabled={busy}
              className="btn-fire mt-3 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-4 text-lg font-extrabold text-white disabled:opacity-60">
              <ShoppingCart className="h-6 w-6" /> {busy ? "Đang tạo đơn…" : payMethod === "vi" ? "Thanh Toán Bằng Ví" : "Thanh Toán Ngay"} <ChevronRight className="h-5 w-5" />
            </button>
            <p className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-violet-200">
              <span className="flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Thanh toán an toàn</span>
              <span className="flex items-center gap-1"><Zap className="h-3.5 w-3.5 text-amber-400" /> Giao hàng tự động</span>
              <span className="flex items-center gap-1"><Lock className="h-3.5 w-3.5 text-sky-400" /> Bảo hành đầy đủ</span>
            </p>
            <p className="mt-2 text-center text-xs text-[var(--muted)]">
              {payMethod === "vi"
                ? "Tiền trừ thẳng từ ví. Sau khi đặt, nhắn Zalo kèm mã đơn để shop bắt đầu cày."
                : "Sau khi bấm thanh toán, nhắn Zalo cho shop kèm mã đơn để xác nhận."}
            </p>
          </section>
        </>
      )}

      <button type="button" onClick={() => p.go("home")} className="neon-card mt-4 flex w-full items-center gap-3 p-3 text-left">
        <img src={avatarUrl} alt="ROYAL GAMING" className="h-12 w-12 rounded-xl border border-fuchsia-400/70 object-cover" />
        <span className="min-w-0 flex-1">
          <span className="font-display block text-base font-extrabold">Tiếp tục mua sắm</span>
          <span className="text-xs text-[var(--muted)]">Khám phá thêm dịch vụ hot</span>
        </span>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-fuchsia-400 text-fuchsia-300">
          <ChevronRight className="h-6 w-6" />
        </span>
      </button>
    </main>
  );
}

/* ================= SUPPORT ================= */

function SupportView({ onSent }: { onSent: () => void }) {
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [channel, setChannel] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const faqs = FAQS.filter((f) => f.q.toLowerCase().includes(faqQuery.trim().toLowerCase()));

  const submit = async () => {
    if (!name.trim() || !contact.trim() || !message.trim()) {
      setErr("Điền đủ tên, email / Zalo và nội dung cần hỗ trợ nhé."); return;
    }
    setBusy(true); setErr("");
    try {
      await createSupport({ name: name.trim(), contact: contact.trim(), message: message.trim() });
      setSent(true); setMessage(""); onSent();
    } catch { setErr("Chưa gửi được yêu cầu. Thử lại nhé."); }
    finally { setBusy(false); }
  };

  const channels = [
    { id: "zalo", name: "Zalo Hỗ Trợ", sub: "Chat nhanh 24/7", badge: "Z", cls: "from-sky-500 to-blue-600", note: "Nhắn Zalo qua số " + HOTLINE + " — shop phản hồi nhanh nhất ở đây." },
    { id: "fb", name: "Facebook", sub: "ROYAL GAMING", badge: "f", cls: "from-blue-600 to-blue-800", note: "Tìm fanpage “ROYAL GAMING” trên Facebook để nhắn cho shop." },
    { id: "discord", name: "Discord", sub: "Cộng đồng Blox Fruits", badge: "◉", cls: "from-indigo-500 to-violet-700", note: "Vào cộng đồng Discord Blox Fruits của shop để hỏi đáp cùng anh em." },
    { id: "hotline", name: "Hotline", sub: HOTLINE, badge: "☎", cls: "from-emerald-500 to-green-700", note: "Gọi trực tiếp " + HOTLINE + " khi cần gấp." },
  ];

  return (
    <main className="pop">
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-fuchsia-400/70 bg-fuchsia-500/20 shadow-[0_0_18px_rgba(255,46,166,.5)]">
          <Headphones className="h-7 w-7 text-fuchsia-300" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-3xl font-extrabold leading-none">Hỗ <span className="title-grad">Trợ</span> <Sparkles className="inline h-5 w-5 text-amber-300" /></h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Chúng tôi luôn sẵn sàng hỗ trợ bạn 24/7</p>
        </div>
        <div className="text-right">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/70 bg-emerald-400/10 px-3 py-1 text-sm font-bold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Online
          </span>
          <p className="mt-1 text-[11px] text-[var(--muted)]">Phản hồi nhanh</p>
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-violet-500/70 bg-black/50 px-3">
          <Search className="h-5 w-5 shrink-0 text-violet-300" />
          <input value={faqQuery} onChange={(e) => setFaqQuery(e.target.value)} placeholder="Tìm câu hỏi thường gặp…"
            className="w-full min-w-0 bg-transparent py-3 text-sm text-white placeholder:text-violet-300/70" />
        </label>
        <button type="button" onClick={() => setFaqQuery(faqQuery.trim())} className="btn-fire shrink-0 rounded-xl px-5 py-3 text-sm font-extrabold text-white">Tìm</button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {channels.map((c) => (
          <button key={c.id} type="button" onClick={() => setChannel(c.note)}
            className="neon-card flex items-center gap-2.5 p-3 text-left">
            <span className={`font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xl font-extrabold ${c.cls}`}>{c.badge}</span>
            <span className="min-w-0 flex-1">
              <span className="font-display block truncate text-base font-extrabold">{c.name}</span>
              <span className="block truncate text-[11px] text-[var(--muted)]">{c.sub}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-violet-300" />
          </button>
        ))}
      </div>
      {channel && (
        <p className="pop mt-2.5 rounded-xl border border-sky-400/60 bg-sky-500/15 px-3 py-2.5 text-sm font-semibold [overflow-wrap:anywhere]">{channel}</p>
      )}
      <a href="tel:+84355123456" className="btn-fire mt-2.5 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold text-white">
        <Phone className="h-4 w-4" /> Gọi / Zalo {HOTLINE}
      </a>

      <SectionTitle
        action={<button type="button" onClick={() => { setFaqQuery(""); setOpenFaq(0); }} className="flex items-center gap-0.5 text-sm font-bold text-violet-200">Xem tất cả <ChevronRight className="h-4 w-4" /></button>}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-sky-400 text-base text-sky-300">?</span>
        Câu hỏi thường gặp
      </SectionTitle>

      <div className="mt-3 space-y-2">
        {faqs.length === 0 && <p className="neon-card p-4 text-center text-sm text-[var(--muted)]">Không có câu hỏi nào khớp.</p>}
        {faqs.map((f, i) => {
          const open = openFaq === i;
          return (
            <div key={f.q} className={`neon-card overflow-hidden ${open ? "chip-active" : ""}`}>
              <button type="button" aria-expanded={open} onClick={() => setOpenFaq(open ? null : i)}
                className="flex w-full items-center gap-2.5 p-3.5 text-left">
                {i === 0 ? <Ticket className="h-5 w-5 shrink-0 text-sky-300" />
                  : i === 1 ? <Zap className="h-5 w-5 shrink-0 text-amber-400" />
                  : i === 2 ? <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
                  : <BadgePercent className="h-5 w-5 shrink-0 text-pink-400" />}
                <span className="min-w-0 flex-1 font-bold leading-snug">{f.q}</span>
                <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
              </button>
              {open && (
                <div className="px-3.5 pb-3.5">
                  <span className="inline-block rounded-full bg-sky-600/40 px-2.5 py-0.5 text-[11px] font-bold text-sky-200">{f.tag}</span>
                  <p className="mt-2 flex gap-2 text-sm leading-relaxed text-violet-100">
                    <span className="flex-1">{f.a}</span>
                    <Check className="h-5 w-5 shrink-0 text-emerald-400" />
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <section className="neon-card mt-4 p-4">
        <h3 className="font-display flex items-center gap-2.5 text-lg font-extrabold">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600">
            <Send className="h-5 w-5" />
          </span>
          <span>
            Gửi yêu cầu hỗ trợ
            <span className="block text-xs font-semibold text-[var(--muted)]">Đội ngũ Admin sẽ phản hồi trong thời gian sớm nhất</span>
          </span>
        </h3>
        <label className="mt-3 flex items-center gap-2 rounded-xl border border-violet-500/70 bg-black/50 px-3">
          <User className="h-5 w-5 shrink-0 text-violet-300" />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nhập tên của bạn…"
            className="w-full min-w-0 bg-transparent py-3 text-sm text-white placeholder:text-violet-300/70" />
        </label>
        <label className="mt-2 flex items-center gap-2 rounded-xl border border-violet-500/70 bg-black/50 px-3">
          <MessageCircle className="h-5 w-5 shrink-0 text-violet-300" />
          <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Nhập email hoặc Zalo của bạn…"
            className="w-full min-w-0 bg-transparent py-3 text-sm text-white placeholder:text-violet-300/70" />
        </label>
        <label className="mt-2 flex items-start gap-2 rounded-xl border border-violet-500/70 bg-black/50 px-3 py-1">
          <MessageCircle className="mt-2.5 h-5 w-5 shrink-0 text-violet-300" />
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} placeholder="Nhập nội dung cần hỗ trợ…"
            className="w-full min-w-0 bg-transparent py-2.5 text-sm text-white placeholder:text-violet-300/70" />
        </label>
        {err && <p className="pop mt-3 rounded-xl border border-red-400/70 bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-200">{err}</p>}
        {sent && (
          <p className="pop mt-3 flex items-center gap-2 rounded-xl border border-emerald-400/70 bg-emerald-500/15 px-3 py-2.5 text-sm font-semibold text-emerald-200">
            <Check className="h-5 w-5 shrink-0" /> Đã gửi yêu cầu! Shop sẽ phản hồi qua Zalo / email của bạn.
          </p>
        )}
        <button type="button" onClick={submit} disabled={busy}
          className="btn-fire mt-3 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-base font-extrabold text-white disabled:opacity-60">
          <Send className="h-5 w-5" /> {busy ? "Đang gửi…" : "Gửi Yêu Cầu"} <ChevronRight className="h-5 w-5" />
        </button>
      </section>
    </main>
  );
}

/* ================= DONATE ================= */

function DonateView({ donations, onDonated }: { donations: Donation[]; onDonated: (d: Donation) => void }) {
  const [amount, setAmount] = useState(20000);
  const [custom, setCustom] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState<Donation | null>(null);
  const [busy, setBusy] = useState(false);
  const confirmedDonations = donations.filter((d) => d.status === "da-xac-nhan");
  const total = confirmedDonations.reduce((s, d) => s + d.amount, 0);
  const finalAmount = custom.trim() ? Number(custom.replace(/[^\d]/g, "")) || 0 : amount;

  const submit = async () => {
    if (!name.trim()) { setErr("Nhập tên của bạn để shop ghi danh Donate nhé."); return; }
    if (finalAmount < 1000) { setErr("Số tiền Donate tối thiểu 1.000đ."); return; }
    setBusy(true); setErr("");
    try {
      const d = await createDonation({ name: name.trim(), amount: finalAmount, message: message.trim() });
      setDone(d); onDonated(d);
    } catch { setErr("Chưa ghi nhận được Donate. Thử lại nhé."); }
    finally { setBusy(false); }
  };

  return (
    <main className="pop">
      <section className="neon-card relative mt-4 overflow-hidden">
        <img src={ticketUrl} alt="Rương quà và vé vàng Donate" className="h-40 w-full object-cover sm:h-52" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0430] via-transparent to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-4">
          <h2 className="font-display flex items-center gap-2 text-3xl font-extrabold">
            <Heart className="h-8 w-8 text-pink-500" /> Donate <span className="title-grad">ủng hộ shop</span>
          </h2>
          <p className="text-sm text-violet-100">Mỗi lượt Donate giúp ROYAL GAMING duy trì và nâng cấp dịch vụ.</p>
        </div>
      </section>

      <section className="neon-card mt-3 p-4">
        <p className="font-display text-lg font-extrabold">Chọn số tiền</p>
        <div className="mt-2.5 grid grid-cols-4 gap-2">
          {[10000, 20000, 50000, 100000].map((a) => (
            <button key={a} type="button" onClick={() => { setAmount(a); setCustom(""); }}
              className={`rounded-xl border border-violet-500/70 bg-black/40 px-1 py-2.5 text-sm font-extrabold ${!custom && amount === a ? "chip-active text-pink-200" : ""}`}>
              {fmt(a)}
            </button>
          ))}
        </div>
        <label className="mt-3 block text-sm font-semibold">Hoặc nhập số tiền khác
          <input value={custom} onChange={(e) => setCustom(e.target.value)} inputMode="numeric" placeholder="Ví dụ: 30000"
            className="mt-1.5 w-full rounded-xl border border-violet-500/70 bg-black/50 px-3 py-3 text-sm text-white placeholder:text-violet-300/70" />
        </label>
        <label className="mt-3 block text-sm font-semibold">Tên của bạn *
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tên hiển thị trên bảng Donate…"
            className="mt-1.5 w-full rounded-xl border border-violet-500/70 bg-black/50 px-3 py-3 text-sm text-white placeholder:text-violet-300/70" />
        </label>
        <label className="mt-3 block text-sm font-semibold">Lời nhắn
          <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Chúc shop ngày càng đông khách!"
            className="mt-1.5 w-full rounded-xl border border-violet-500/70 bg-black/50 px-3 py-3 text-sm text-white placeholder:text-violet-300/70" />
        </label>
        {err && <p className="pop mt-3 rounded-xl border border-red-400/70 bg-red-500/15 px-3 py-2 text-sm font-semibold text-red-200">{err}</p>}
        {done && (
          <p className="pop mt-3 rounded-xl border border-amber-300/70 bg-amber-500/10 px-3 py-2.5 text-sm font-semibold leading-relaxed text-amber-100">
            Đã gửi yêu cầu Donate <strong>{fmt(done.amount)}</strong>. Khoản này chỉ xuất hiện trên bảng công khai sau khi Admin kiểm tra ngân hàng và xác nhận đã nhận tiền. Nhắn Zalo {HOTLINE} nếu cần hướng dẫn chuyển khoản.
          </p>
        )}
        <button type="button" onClick={submit} disabled={busy}
          className="btn-fire mt-3 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-base font-extrabold text-white disabled:opacity-60">
          <Gift className="h-5 w-5" /> {busy ? "Đang gửi yêu cầu…" : "Gửi yêu cầu Donate " + fmt(finalAmount)}
        </button>
        <a href="https://zalo.me/84355123456" target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center justify-center gap-2 rounded-xl border border-violet-400 px-4 py-3 text-sm font-bold">
          <Phone className="h-4 w-4" /> Nhắn Zalo {HOTLINE} để chuyển khoản
        </a>
      </section>

      <SectionTitle>Bảng <span className="title-grad">Donate</span>
        {confirmedDonations.length > 0 && <span className="text-base font-bold text-amber-300">Tổng đã xác nhận {fmt(total)}</span>}
      </SectionTitle>
      {confirmedDonations.length === 0 ? (
        <p className="neon-card mt-3 p-5 text-center text-sm text-[var(--muted)]">Chưa có lượt Donate nào — bạn là người đầu tiên nhé!</p>
      ) : (
        <div className="mt-3 space-y-2">
          {confirmedDonations.map((d, i) => (
            <article key={d.id} className="neon-card flex items-center gap-3 p-3">
              <span className={`font-display flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-extrabold ${
                i === 0 ? "bg-gradient-to-br from-amber-400 to-orange-500 text-black" : "bg-violet-600/40"
              }`}>{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold [overflow-wrap:anywhere]">{d.name}</p>
                {d.message && <p className="text-xs text-[var(--muted)] [overflow-wrap:anywhere]">{d.message}</p>}
                <p className="text-[11px] text-violet-300">{fmtDate(d.createdAt)}</p>
              </div>
              <p className="font-display shrink-0 text-lg font-extrabold text-amber-400">{fmt(d.amount)}</p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

/* ================= ACCOUNT ================= */

function AccountView(p: {
  account: AccountData | null; err: string; retry: () => void;
  go: (t: Tab) => void; lastOrder: Order | null; displayName: string;
  accountCode: string;
  onLogout: () => void;
}) {
  const [panel, setPanel] = useState<string | null>("orders");
  const [adminOpen, setAdminOpen] = useState(true);
  const [twoFa, setTwoFa] = useState(true);
  const [approving, setApproving] = useState<string | null>(null);
  const [approveMsg, setApproveMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const copyCode = () => {
    if (!p.accountCode) return;
    const ta = document.createElement("textarea");
    ta.value = p.accountCode;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const approve = async (t: Topup) => {
    setApproving(t.id); setApproveMsg("");
    try {
      await approveTopup(t.id);
      setApproveMsg("Đã cộng " + fmt(t.amount) + " vào ví của " + t.name + " (" + t.code + ").");
      p.retry();
    } catch (e: any) {
      setApproveMsg(e?.message || "Chưa xác nhận được, thử lại nhé.");
    } finally { setApproving(null); }
  };
  const acc = p.account;
  const orders = acc?.orders ?? [];
  const shownOrders = p.lastOrder && !orders.some((o) => o.id === p.lastOrder!.id)
    ? [p.lastOrder, ...orders] : orders;
  const spent = shownOrders.reduce((s, o) => s + o.total, 0);

  const rows = [
    { id: "profile", icon: User, t: "Thông tin cá nhân", s: "Tên, email, số điện thoại", c: "from-sky-500 to-blue-700", badge: "✓ Đã xác thực" },
    { id: "orders", icon: ShoppingCart, t: acc?.isOwner ? "Đơn hàng của shop" : "Đơn hàng của tôi", s: "Theo dõi trạng thái đơn hàng", c: "from-fuchsia-500 to-pink-700", badge: shownOrders.length ? String(shownOrders.length) : "" },
    { id: "topup", icon: Wallet, t: acc?.isOwner ? "Nạp tiền của khách" : "Ví & lịch sử nạp tiền", s: "Số dư ví: " + fmt(acc?.balance ?? 0), c: "from-amber-500 to-yellow-600", badge: acc?.topups.some((t) => t.status !== "da-nap") ? String(acc.topups.filter((t) => t.status !== "da-nap").length) : "" },
    { id: "donate", icon: Gift, t: "Donate ủng hộ shop", s: "Ủng hộ ROYAL GAMING", c: "from-amber-500 to-orange-600", badge: "" },
    { id: "history", icon: History, t: "Lịch sử giao dịch", s: "Xem các giao dịch gần đây", c: "from-emerald-500 to-green-700", badge: "" },
    { id: "support", icon: MessageCircle, t: "Yêu cầu hỗ trợ", s: "Các yêu cầu bạn đã gửi", c: "from-orange-500 to-red-600", badge: acc?.tickets.length ? String(acc.tickets.length) : "" },
    { id: "settings", icon: Settings, t: "Cài đặt tài khoản", s: "Thông báo, bảo mật", c: "from-violet-500 to-purple-700", badge: "" },
  ];

  return (
    <main className="pop">
      {/* welcome / login-style panel */}
      <section className="neon-card mt-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <img src={avatarUrl} alt="Ảnh đại diện ROYAL GAMING" className="h-20 w-20 shrink-0 rounded-full border-[3px] border-fuchsia-400 object-cover shadow-[0_0_24px_rgba(255,46,166,.8)]" />
            <div className="min-w-0">
              <p className="text-xs text-[var(--muted)]">Xin chào,</p>
              <p className="font-display flex items-center gap-1.5 text-2xl font-extrabold leading-tight">
                <span className="min-w-0 [overflow-wrap:break-word]">{p.displayName}</span>
                <Crown className="h-6 w-6 shrink-0 text-amber-400" />
              </p>
              <span className="mt-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/60 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" /> Đang hoạt động
              </span>
              <span className="ml-1.5 mt-1 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-0.5 text-[11px] font-extrabold text-black">
                <Crown className="h-3.5 w-3.5 shrink-0" /> VIP · ROYAL GAMING
              </span>
            </div>
          </div>
          <button type="button" onClick={() => p.go("topup")}
            className="btn-fire flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold text-white sm:ml-auto">
            <Wallet className="h-4 w-4" /> Ví {fmt(acc?.balance ?? 0)} — Nạp thêm
          </button>
        </div>
        <div className="mt-3 rounded-2xl border border-amber-400/70 bg-amber-500/10 px-3 py-3">
          <p className="text-[11px] font-bold tracking-widest text-violet-200">MÃ NHẬN BIẾT TÀI KHOẢN CỦA BẠN</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <p className="font-display min-w-0 flex-1 text-3xl font-extrabold tracking-wider text-amber-300 [overflow-wrap:anywhere]">
              {p.accountCode || "TN-••••••"}
            </p>
            <button type="button" onClick={copyCode} disabled={!p.accountCode}
              className="flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/70 bg-black/40 px-3 py-2 text-sm font-extrabold text-amber-200 disabled:opacity-50">
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              {copied ? "Đã copy" : "Copy mã"}
            </button>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-violet-100">
            {p.accountCode
              ? "Muốn nạp tiền: liên hệ admin bên Zalo " + HOTLINE + " và gửi mã này, admin sẽ cộng số dư vào đúng tài khoản của bạn."
              : "Mã TN riêng sẽ hiện ở đây sau khi bạn đăng nhập bằng Google hoặc Email."}
            {p.account?.loginMethod ? " · Lựa chọn vào shop: " + (p.account.loginMethod === "google" ? "Google" : "Email") : ""}
          </p>
        </div>
      </section>

      {p.err && (
        <p className="pop mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-red-400/70 bg-red-500/15 px-3 py-2.5 text-sm font-semibold text-red-100">
          {p.err}
          <button type="button" onClick={p.retry} className="rounded-lg bg-red-500/40 px-3 py-1.5 font-extrabold">Thử lại</button>
        </p>
      )}
      {!acc && !p.err && <p className="neon-card mt-3 p-4 text-center text-sm text-[var(--muted)]">Đang tải tài khoản…</p>}

      <section className="mt-3 grid grid-cols-4 gap-2">
        {[
          { icon: ShoppingBag, v: String(shownOrders.length), label: "Đơn hàng", c: "text-pink-400" },
          { icon: ShieldCheck, v: String(acc?.tickets.length ?? 0), label: "Hỗ trợ", c: "text-sky-400" },
          { icon: Star, v: fmt(spent).replace("đ", ""), label: "Đã đặt (đ)", c: "text-amber-400" },
          { icon: Wallet, v: fmt(acc?.balance ?? 0).replace("đ", ""), label: "Ví (đ)", c: "text-fuchsia-400" },
        ].map((s) => (
          <div key={s.label} className="neon-card p-2.5 text-center">
            <p className="flex items-center justify-center gap-1">
              <s.icon className={`h-5 w-5 ${s.c}`} />
              <span className="font-display text-base font-extrabold sm:text-lg">{s.v}</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--muted)]">{s.label}</p>
          </div>
        ))}
      </section>


      {acc?.isOwner && (
        <section className="neon-card pop mt-4 overflow-hidden border border-amber-400/60">
          <button type="button" onClick={() => setAdminOpen((v) => !v)} aria-expanded={adminOpen}
            className="flex w-full items-center gap-3 bg-gradient-to-r from-amber-500/20 via-orange-500/10 to-fuchsia-500/20 p-4 text-left">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-300/60 bg-amber-400/15 text-amber-300"><ShieldCheck className="h-7 w-7" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg font-extrabold text-amber-200">ADMIN CONTROL PANEL</span>
              <span className="block text-xs text-violet-200">Quản lý shop · Chỉ chủ shop mới xem được</span>
            </span>
            <ChevronDown className={`h-5 w-5 text-amber-200 transition-transform ${adminOpen ? "rotate-180" : ""}`} />
          </button>
          {adminOpen && (
            <div className="space-y-3 p-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: "Tổng đơn", value: acc.orders.length, color: "text-pink-300" },
                  { label: "Chờ nạp", value: acc.topups.filter((t) => t.status !== "da-nap").length, color: "text-amber-300" },
                  { label: "Yêu cầu hỗ trợ", value: acc.tickets.length, color: "text-sky-300" },
                  { label: "Lượt donate", value: acc.donations.length, color: "text-emerald-300" },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-violet-500/40 bg-black/20 p-3 text-center">
                    <p className={`font-display text-2xl font-extrabold ${item.color}`}>{item.value}</p>
                    <p className="text-[11px] text-violet-200">{item.label}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setPanel("orders")} className="rounded-xl border border-fuchsia-400/50 bg-fuchsia-500/10 p-3 text-left text-sm font-bold text-pink-200">
                  <ShoppingCart className="mb-1 h-5 w-5" /> Quản lý đơn hàng
                </button>
                <button type="button" onClick={() => setPanel("topup")} className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-3 text-left text-sm font-bold text-amber-200">
                  <Wallet className="mb-1 h-5 w-5" /> Duyệt nạp tiền
                </button>
                <button type="button" onClick={() => setPanel("support")} className="rounded-xl border border-sky-400/50 bg-sky-500/10 p-3 text-left text-sm font-bold text-sky-200">
                  <MessageCircle className="mb-1 h-5 w-5" /> Xem hỗ trợ
                </button>
                <button type="button" onClick={() => setPanel("history")} className="rounded-xl border border-emerald-400/50 bg-emerald-500/10 p-3 text-left text-sm font-bold text-emerald-200">
                  <History className="mb-1 h-5 w-5" /> Lịch sử giao dịch
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-violet-300">Dữ liệu được máy chủ lọc theo ADMIN_UID. Các thao tác cộng ví vẫn được API kiểm tra quyền admin.</p>
            </div>
          )}
        </section>
      )}

      <button type="button" onClick={() => p.go("donate")} className="neon-card relative mt-3 block w-full overflow-hidden text-left">
        <img src={ticketUrl} alt="Rương quà tích điểm" className="absolute inset-y-0 left-0 h-full w-1/3 object-cover" />
        <span className="absolute inset-0 bg-gradient-to-r from-transparent via-[#160a45]/70 to-[#160a45]" />
        <span className="relative block px-4 py-4 pl-[36%]">
          <span className="font-display block text-xl font-extrabold">Tích điểm đổi quà</span>
          <span className="block text-xs text-violet-100">Mua càng nhiều, ưu đãi càng lớn!</span>
          <span className="mt-2 inline-block rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-1.5 text-sm font-extrabold text-black">
            Donate ngay &gt;
          </span>
        </span>
      </button>

      <h2 className="font-display mt-6 flex items-center gap-2 text-2xl font-extrabold">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-violet-400"><User className="h-5 w-5" /></span>
        Thông tin tài khoản
      </h2>

      <div className="mt-3 space-y-2">
        {rows.map((r) => (
          <div key={r.id}>
            <button type="button"
              onClick={() => (r.id === "donate" ? p.go("donate") : setPanel(panel === r.id ? null : r.id))}
              aria-expanded={panel === r.id}
              className={`neon-card flex w-full items-center gap-3 p-3 text-left ${panel === r.id ? "chip-active" : ""}`}>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${r.c}`}>
                <r.icon className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-display block text-base font-extrabold leading-tight">{r.t}</span>
                <span className="block truncate text-xs text-[var(--muted)]">{r.s}</span>
              </span>
              {r.badge && (
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                  r.badge.startsWith("✓") ? "bg-sky-600/50 text-sky-100" : "bg-red-500 text-white"
                }`}>{r.badge}</span>
              )}
              <ChevronRight className={`h-5 w-5 shrink-0 text-violet-300 transition-transform ${panel === r.id ? "rotate-90" : ""}`} />
            </button>

            {panel === r.id && r.id === "profile" && (
              <div className="neon-card pop mt-2 p-4 text-sm leading-relaxed">
                <p><strong>Shop:</strong> ROYAL GAMING — Gaming Services</p>
                <p className="mt-1"><strong>Hotline / Zalo:</strong> {HOTLINE}</p>
                <p className="mt-1"><strong>Facebook:</strong> ROYAL GAMING</p>
                <p className="mt-1 text-[var(--muted)]">Khi đặt đơn, nhớ nhập đúng ID tài khoản Roblox để shop cày đúng acc.</p>
              </div>
            )}
            {panel === r.id && r.id === "orders" && (
              <div className="mt-2 space-y-2">
                {shownOrders.length === 0 && (
                  <p className="neon-card p-4 text-center text-sm text-[var(--muted)]">
                    Chưa có đơn nào. <button type="button" onClick={() => p.go("cats")} className="font-extrabold text-pink-300">Đặt dịch vụ đầu tiên →</button>
                  </p>
                )}
                {shownOrders.map((o) => (
                  <article key={o.id} className="neon-card pop p-3.5">
                    <p className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-amber-300">{o.code}</strong>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${o.payment === "vi" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-200"}`}>
                        {o.payment === "vi" ? "Đã thanh toán bằng ví" : "Chờ shop xác nhận qua Zalo"}
                      </span>
                    </p>
                    <p className="mt-1.5 text-sm [overflow-wrap:anywhere]">
                      Acc: <strong>{o.accountId}</strong> · Zalo: {o.contact}
                    </p>
                    <ul className="mt-1.5 space-y-0.5 text-sm text-violet-100">
                      {o.items.map((i) => (
                        <li key={i.id} className="flex justify-between gap-2">
                          <span className="[overflow-wrap:anywhere]">{i.name} × {i.qty}</span>
                          <span className="shrink-0">{fmt(i.price * i.qty)}</span>
                        </li>
                      ))}
                    </ul>
                    {o.note && <p className="mt-1 text-xs text-[var(--muted)] [overflow-wrap:anywhere]">Ghi chú: {o.note}</p>}
                    <p className="mt-2 flex justify-between border-t border-dashed border-violet-500/50 pt-2 text-sm">
                      <span className="text-[var(--muted)]">{fmtDate(o.createdAt)}</span>
                      <strong className="font-display text-lg text-pink-400">{fmt(o.total)}</strong>
                    </p>
                  </article>
                ))}
              </div>
            )}
            {panel === r.id && r.id === "topup" && (
              <div className="mt-2 space-y-2">
                <div className="neon-card pop flex flex-wrap items-center gap-3 p-3.5">
                  <p className="min-w-0 flex-1 text-sm">
                    Số dư ví{acc?.isOwner ? " của bạn" : ""}:{" "}
                    <strong className="font-display text-xl text-amber-400">{fmt(acc?.balance ?? 0)}</strong>
                  </p>
                  <button type="button" onClick={() => p.go("topup")} className="btn-fire rounded-xl px-4 py-2.5 text-sm font-extrabold text-white">
                    Nạp tiền ngay
                  </button>
                </div>
                {approveMsg && (
                  <p className="pop rounded-xl border border-emerald-400/70 bg-emerald-500/15 px-3 py-2.5 text-sm font-semibold text-emerald-100 [overflow-wrap:anywhere]">{approveMsg}</p>
                )}
                {(acc?.topups.length ?? 0) === 0 && (
                  <p className="neon-card p-4 text-center text-sm text-[var(--muted)]">Chưa có lần nạp nào.</p>
                )}
                {(acc?.topups ?? []).map((t) => (
                  <article key={t.id} className="neon-card pop p-3.5 text-sm">
                    <p className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-amber-300">{t.code}</strong>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        t.status === "da-nap" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-200"
                      }`}>{t.status === "da-nap" ? "Đã cộng vào ví" : "Chờ shop xác nhận"}</span>
                    </p>
                    <p className="mt-1.5 [overflow-wrap:anywhere]">
                      <strong>{t.name}</strong> · Zalo: {t.contact} · {fmtDate(t.createdAt)}
                    </p>
                    <p className="font-display mt-1 text-lg font-extrabold text-amber-400">+{fmt(t.amount)}</p>
                    {acc?.isOwner && t.status !== "da-nap" && (
                      <button type="button" onClick={() => approve(t)} disabled={approving === t.id}
                        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60">
                        <Check className="h-4 w-4" />
                        {approving === t.id ? "Đang cộng ví…" : "Đã nhận tiền — cộng " + fmt(t.amount) + " vào ví khách"}
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}
            {panel === r.id && r.id === "history" && (
              <div className="neon-card pop mt-2 p-4 text-sm">
                {shownOrders.length === 0 && (acc?.donations.length ?? 0) === 0
                  ? <p className="text-center text-[var(--muted)]">Chưa có giao dịch nào.</p>
                  : (
                    <ul className="space-y-2">
                      {shownOrders.map((o) => (
                        <li key={"o" + o.id} className="flex justify-between gap-2">
                          <span className="[overflow-wrap:anywhere]">Đơn {o.code}</span>
                          <strong className="shrink-0 text-pink-300">{fmt(o.total)}</strong>
                        </li>
                      ))}
                      {(acc?.donations ?? []).map((d) => (
                        <li key={"d" + d.id} className="flex justify-between gap-2">
                          <span className="[overflow-wrap:anywhere]">Donate của {d.name}</span>
                          <strong className="shrink-0 text-amber-300">{fmt(d.amount)}</strong>
                        </li>
                      ))}
                    </ul>
                  )}
              </div>
            )}
            {panel === r.id && r.id === "support" && (
              <div className="mt-2 space-y-2">
                {(acc?.tickets.length ?? 0) === 0 && (
                  <p className="neon-card p-4 text-center text-sm text-[var(--muted)]">
                    Chưa gửi yêu cầu nào. <button type="button" onClick={() => p.go("support")} className="font-extrabold text-pink-300">Gửi yêu cầu →</button>
                  </p>
                )}
                {(acc?.tickets ?? []).map((t) => (
                  <article key={t.id} className="neon-card pop p-3.5 text-sm">
                    <p className="font-bold [overflow-wrap:anywhere]">{t.name} <span className="font-semibold text-[var(--muted)]">· {t.contact}</span></p>
                    <p className="mt-1 [overflow-wrap:anywhere]">{t.message}</p>
                    <p className="mt-1 text-[11px] text-violet-300">{fmtDate(t.createdAt)}</p>
                  </article>
                ))}
              </div>
            )}
            {panel === r.id && r.id === "settings" && (
              <div className="neon-card pop mt-2 p-4 text-sm">
                <p className="flex items-center gap-2"><Eye className="h-4 w-4 text-sky-300" /> Dữ liệu ví, đơn hàng và lịch sử giao dịch được lưu theo UID Firebase của tài khoản đã xác thực{acc?.isOwner ? " (bạn là chủ shop nên thấy tất cả)" : ""}.</p>
                <p className="mt-2 flex items-center gap-2"><Bell className="h-4 w-4 text-amber-300" /> Shop liên hệ xác nhận đơn qua Zalo bạn đã nhập khi đặt.</p>
              </div>
            )}
          </div>
        ))}

        <div className="neon-card flex items-center gap-3 p-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-700">
            <Lock className="h-6 w-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="font-display block text-base font-extrabold leading-tight">Bảo mật 2 lớp</span>
            <span className="block text-xs text-[var(--muted)]">Bảo vệ tài khoản của bạn</span>
          </span>
          <button type="button" role="switch" aria-checked={twoFa} aria-label="Bảo mật 2 lớp"
            onClick={() => setTwoFa(!twoFa)}
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${twoFa ? "bg-emerald-500 shadow-[0_0_14px_rgba(16,185,129,.8)]" : "bg-violet-800"}`}>
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-all ${twoFa ? "left-7" : "left-1"}`} />
          </button>
        </div>

        <button type="button" onClick={() => p.go("topup")}
          className="flex w-full items-center gap-3 rounded-2xl border border-amber-400/70 bg-gradient-to-r from-amber-950 via-amber-900/60 to-amber-950 p-3.5 text-left shadow-[0_0_18px_rgba(255,184,0,.35)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-amber-400/70 text-amber-300">
            <Wallet className="h-5 w-5" />
          </span>
          <span className="font-display flex-1 text-center text-lg font-extrabold text-amber-300">Nạp tiền vào ví</span>
          <ChevronRight className="h-5 w-5 shrink-0 text-amber-300" />
        </button>
      </div>

      <button type="button" onClick={p.onLogout}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/70 bg-red-500/15 px-4 py-3.5 font-extrabold text-red-300">
        <LogOut className="h-5 w-5" /> Đăng xuất
      </button>

      <p className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-sky-400" /> Phiên bản · 1.0.5</span>
        <span>ROYAL GAMING © 2026</span>
      </p>
    </main>
  );
}


/* ================= AI SHOP CHAT ================= */
type AIChatMessage = { role: "user" | "assistant"; content: string; serviceIds?: string[]; imagePreview?: string };

function ShopAIChat({ onAddToCart, onBuyNow, topups, onRefreshAccount }: {
  onAddToCart: (id: string) => void;
  onBuyNow: (id: string) => void;
  topups: Topup[];
  onRefreshAccount: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState("");
  const [targetTopupId, setTargetTopupId] = useState("");
  const pendingTopups = topups.filter((t) => t.status === "cho-xac-nhan" || t.status === "ai-review");

  useEffect(() => {
    setTargetTopupId((current) =>
      pendingTopups.some((t) => t.id === current)
        ? current
        : pendingTopups.length === 1 ? pendingTopups[0].id : "",
    );
  }, [topups]);

  useEffect(() => {
    if (!receiptFile) {
      setReceiptPreview("");
      return;
    }
    const url = URL.createObjectURL(receiptFile);
    setReceiptPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [receiptFile]);

  const appendAssistant = (content: string) => {
    setMessages((current) => [...current, { role: "assistant", content }]);
  };

  const readImageAsDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Không đọc được ảnh biên lai."));
    reader.readAsDataURL(file);
  });

  const send = async (text?: string) => {
    const content = (text ?? draft).trim();
    if (!content || busy) return;

    // The receipt-review action is deliberately bound to this exact phrase only.
    // Case differences are accepted; synonyms, extra words, and punctuation are not.
    const isReceiptCommand = content.toLocaleLowerCase("vi-VN") === "duyệt nạp tiền";
    if (receiptFile && !isReceiptCommand) {
      setError('Đã đính kèm ảnh. Để kiểm tra biên lai, hãy gửi đúng câu lệnh "duyệt nạp tiền" (chữ hoa/thường đều được).');
      return;
    }

    if (isReceiptCommand) {
      setDraft("");
      setError("");

      if (!receiptFile) {
        setMessages((current) => [...current, { role: "user", content }]);
        appendAssistant('Hãy tải ảnh biên lai vào khung chat trước, sau đó gửi đúng câu lệnh "duyệt nạp tiền".');
        return;
      }
      if (!/^image\/(png|jpeg|webp)$/.test(receiptFile.type) || receiptFile.size > 3 * 1024 * 1024) {
        setMessages((current) => [...current, { role: "user", content, imagePreview: receiptPreview || undefined }]);
        appendAssistant("Ảnh không hợp lệ. Chỉ nhận PNG, JPG hoặc WEBP tối đa 3 MB.");
        return;
      }
      const selectedTopup = pendingTopups.find((t) => t.id === targetTopupId)
        || (pendingTopups.length === 1 ? pendingTopups[0] : undefined);
      if (!selectedTopup) {
        setMessages((current) => [...current, { role: "user", content, imagePreview: receiptPreview || undefined }]);
        appendAssistant(pendingTopups.length
          ? "Bạn hãy chọn đúng yêu cầu nạp tiền trong danh sách phía trên khung chat, rồi gửi lại câu lệnh."
          : "Bạn chưa có yêu cầu nạp tiền đang chờ xác nhận. Hãy tạo yêu cầu trong mục Nạp tiền trước nhé.");
        return;
      }

      setBusy(true);
      let userMessageAdded = false;
      try {
        const imageData = await readImageAsDataUrl(receiptFile);
        setMessages((current) => [...current, { role: "user", content, imagePreview: imageData }]);
        userMessageAdded = true;
        const result = await analyzeTopupReceipt(selectedTopup.id, imageData);
        const details = [
          result.analysis,
          "Kết luận AI: " + result.verdict.toUpperCase() + ".",
          result.note || "",
        ].filter(Boolean).join("\n\n");
        appendAssistant(details + "\n\nLưu ý: AI chỉ đối chiếu nội dung hiển thị trên ảnh, không xác nhận tiền đã vào ngân hàng và không tự cộng số dư. Admin vẫn phải kiểm tra giao dịch thực nhận.");
        setReceiptFile(null);
        await onRefreshAccount();
      } catch (e: any) {
        if (!userMessageAdded) {
          setMessages((current) => [...current, { role: "user", content, imagePreview: receiptPreview || undefined }]);
        }
        appendAssistant(e?.message || "Không thể kiểm tra ảnh biên lai. Bạn thử lại nhé.");
      } finally {
        setBusy(false);
      }
      return;
    }

    const next = [...messages, { role: "user" as const, content }];
    setMessages(next);
    setDraft("");
    setError("");
    setBusy(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Bạn cần đăng nhập để sử dụng trợ lý shop.");
      const idToken = await user.getIdToken();
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + idToken },
        // Only the latest customer message is sent. Client-supplied assistant history
        // is never trusted by the server as conversation instructions.
        body: JSON.stringify({ message: content }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "AI đang bận. Bạn thử lại sau nhé.");
      const serviceIds = Array.isArray(data.serviceIds)
        ? data.serviceIds.filter((id: string) => SERVICES.some((s) => s.id === id)).slice(0, 3)
        : [];
      setMessages([...next, {
        role: "assistant",
        content: String(data.reply || "Mình chưa có câu trả lời phù hợp."),
        serviceIds,
      }]);
    } catch (e: any) {
      setError(e?.message || "Không kết nối được với trợ lý AI.");
    } finally {
      setBusy(false);
    }
  };

  const renderServiceCards = (ids: string[]) => (
    <div className="mt-3 space-y-2">
      {ids.map((id) => {
        const svc = SERVICES.find((s) => s.id === id);
        if (!svc) return null;
        return (
          <div key={id} className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-white">{svc.name}</p>
                <p className="mt-1 text-[11px] text-violet-200">{svc.desc}</p>
                <p className="mt-1 text-xs font-extrabold text-amber-300">{fmt(svc.price)}</p>
                <p className="mt-1 text-[10px] text-violet-300">{catName(svc.cat)}</p>
              </div>
              {svc.tag && <span className="shrink-0 rounded-full bg-fuchsia-500/20 px-2 py-1 text-[9px] font-black text-pink-200">{svc.tag}</span>}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => onAddToCart(id)} className="rounded-lg border border-fuchsia-400/60 px-2 py-2 text-[11px] font-bold text-pink-200 hover:bg-fuchsia-500/20">Thêm vào giỏ</button>
              <button type="button" onClick={() => onBuyNow(id)} className="rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 px-2 py-2 text-[11px] font-extrabold text-white">Đặt ngay</button>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="fixed bottom-24 right-3 z-50 sm:bottom-6 sm:right-6">
      {open && (
        <section className="mb-3 flex h-[min(76dvh,620px)] w-[min(94vw,400px)] flex-col overflow-hidden rounded-2xl border border-fuchsia-400/60 bg-[#10072f] shadow-[0_0_35px_rgba(217,70,239,.35)]">
          <header className="flex items-center gap-3 border-b border-violet-500/50 bg-gradient-to-r from-violet-900 to-fuchsia-900 p-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10"><Sparkles className="h-5 w-5 text-amber-300" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-display font-extrabold text-white">Trợ lý AI ROYAL GAMING</p>
              <p className="text-[11px] text-emerald-200">Tra giá thật · Gợi ý dịch vụ · Thêm giỏ nhanh</p>
            </div>
            <button type="button" aria-label="Làm mới cuộc trò chuyện" title="Làm mới cuộc trò chuyện" onClick={() => { setMessages([]); setError(""); }} className="rounded-lg px-2 py-2 text-xs text-violet-100 hover:bg-white/10">Làm mới</button>
            <button type="button" aria-label="Đóng chat" onClick={() => setOpen(false)} className="rounded-lg p-2 text-violet-100 hover:bg-white/10"><ChevronDown className="h-5 w-5" /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {messages.length === 0 && (
              <div className="rounded-xl border border-violet-500/40 bg-violet-500/10 p-3 text-sm text-violet-100">
                <p className="font-bold text-white">Chào bạn! Muốn tìm dịch vụ nào?</p>
                <p className="mt-1">Mình tra trực tiếp bảng giá đang dùng khi đặt đơn, rồi đưa sản phẩm phù hợp kèm nút thêm giỏ hoặc đặt ngay.</p>
                <p className="mt-2 text-xs text-amber-200">Kiểm tra biên lai: tải ảnh vào khung chat rồi gửi chính xác câu lệnh <strong>duyệt nạp tiền</strong>. Chữ hoa/thường đều được; câu khác cùng nghĩa không kích hoạt.</p>
                <p className="mt-3 text-[11px] font-extrabold uppercase tracking-wide text-amber-300">Gợi ý nhanh từ shop</p>
                {renderServiceCards(["combo", "cdk", "beli-30"])}
                <div className="mt-3 flex flex-wrap gap-2">
                  {["Tìm dịch vụ dưới 20.000đ", "Mình muốn cày cấp", "Tư vấn tộc V4", "Có combo tiết kiệm không?"].map((q) => (
                    <button key={q} type="button" onClick={() => send(q)} className="rounded-full border border-fuchsia-400/50 px-2.5 py-1.5 text-xs font-semibold text-pink-200 hover:bg-fuchsia-500/20">{q}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "ml-7 rounded-2xl rounded-br-sm bg-violet-700/80 p-3 text-sm text-white" : "mr-2 rounded-2xl rounded-bl-sm border border-violet-500/40 bg-white/5 p-3 text-sm text-violet-100"}>
                <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.content}</p>
                {m.imagePreview && <img src={m.imagePreview} alt="Biên lai chuyển khoản người dùng gửi" className="mt-2 max-h-52 w-full rounded-lg border border-violet-400/40 object-contain" />}
                {m.role === "assistant" && (m.serviceIds ?? []).length > 0 && renderServiceCards(m.serviceIds!)}
              </div>
            ))}
            {busy && <p className="mr-8 rounded-xl bg-white/5 p-3 text-xs text-violet-200"><span className="animate-pulse">AI đang tra bảng giá và chọn dịch vụ phù hợp…</span></p>}
            {error && <p className="rounded-xl border border-red-400/40 bg-red-500/10 p-2 text-xs text-red-200">{error}</p>}
          </div>
          <div className="border-t border-violet-500/40 p-3">
            {pendingTopups.length > 1 && (
              <label className="mb-2 block text-[11px] font-semibold text-violet-200">Chọn yêu cầu nạp cần kiểm tra
                <select value={targetTopupId} onChange={(e) => setTargetTopupId(e.target.value)} className="mt-1 w-full rounded-lg border border-violet-500/50 bg-[#100832] px-2 py-2 text-xs text-white">
                  <option value="">Chọn mã yêu cầu nạp</option>
                  {pendingTopups.map((t) => <option key={t.id} value={t.id}>{t.code} · {fmt(t.amount)}</option>)}
                </select>
              </label>
            )}
            {receiptFile && (
              <div className="mb-2 flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10 p-2">
                {receiptPreview && <img src={receiptPreview} alt="Ảnh biên lai đã chọn" className="h-14 w-14 rounded-lg object-cover" />}
                <span className="min-w-0 flex-1 truncate text-xs text-cyan-100">{receiptFile.name}</span>
                <button type="button" onClick={() => setReceiptFile(null)} aria-label="Bỏ ảnh đã chọn" className="rounded-lg p-2 text-violet-200 hover:bg-white/10"><X className="h-4 w-4" /></button>
              </div>
            )}
            <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="flex items-center gap-2">
              <label className="flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-cyan-400/60 bg-cyan-500/10 p-3 text-cyan-200 hover:bg-cyan-500/20" title="Tải ảnh biên lai">
                <ImagePlus className="h-4 w-4" />
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => {
                  const selected = e.currentTarget.files?.[0] || null;
                  e.currentTarget.value = "";
                  if (selected && (!/^image\/(png|jpeg|webp)$/.test(selected.type) || selected.size > 3 * 1024 * 1024)) {
                    setError("Chỉ nhận ảnh PNG, JPG hoặc WEBP tối đa 3 MB.");
                    return;
                  }
                  setError("");
                  setReceiptFile(selected);
                }} />
              </label>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={receiptFile ? 'Gõ chính xác: duyệt nạp tiền' : "Ví dụ: có gì dưới 30k?"} maxLength={700} className="min-w-0 flex-1 rounded-xl border border-violet-500/50 bg-black/30 px-3 py-2.5 text-sm text-white outline-none placeholder:text-violet-300 focus:border-fuchsia-400" />
              <button type="submit" disabled={!draft.trim() || busy} aria-label="Gửi tin nhắn" className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 p-3 text-white disabled:opacity-40"><Send className="h-4 w-4" /></button>
            </form>
            {error && <p className="mt-2 text-[11px] text-red-300">{error}</p>}
            <p className="mt-2 text-center text-[10px] text-violet-400">Không gửi mật khẩu, OTP hoặc mã đăng nhập cho AI. Ảnh biên lai tối đa 3 MB.</p>
          </div>
        </section>
      )}
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? "Đóng trợ lý AI" : "Mở trợ lý AI"} className="ml-auto flex items-center gap-2 rounded-full border border-fuchsia-300/70 bg-gradient-to-r from-violet-700 to-fuchsia-600 px-4 py-3 font-extrabold text-white shadow-[0_0_24px_rgba(217,70,239,.55)]">
        <Sparkles className="h-5 w-5 text-amber-300" /> <span>{open ? "Đóng AI" : "Hỏi AI"}</span>
      </button>
    </div>
  );
}
