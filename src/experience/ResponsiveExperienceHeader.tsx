import { useState } from "react";
import "./optical-experience.css";
import { ChevronDown, Crown, LayoutGrid, Search, User, Wallet, X, Home, ClipboardList, Headphones } from "lucide-react";

type Props = {
  balance: string;
  onHome: () => void;
  onServices: () => void;
  onOrders: () => void;
  onSupport: () => void;
  onWallet: () => void;
  onAccount: () => void;
  onSearch: () => void;
};

export default function ResponsiveExperienceHeader(props: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const go = (action: () => void) => { setMobileOpen(false); action(); };
  return (
    <>
      <div className="rg-device-header">
        <a className="rg-device-brand" href="#home" onClick={(e) => { e.preventDefault(); props.onHome(); }} aria-label="ROYAL GAMING trang chủ">
          <span className="rg-device-monogram"><Crown size={19}/></span>
          <span><strong>ROYAL GAMING</strong><small>PREMIUM GAME MARKET</small></span>
        </a>
        <nav className="rg-device-desktop-nav" aria-label="Điều hướng chính">
          <button onClick={props.onHome}>Trang chủ</button>
          <button onClick={props.onServices}>Khám phá</button>
          <button onClick={props.onOrders}>Đơn hàng</button>
          <button onClick={props.onSupport}>Hỗ trợ</button>
        </nav>
        <div className="rg-device-desktop-actions">
          <button className="rg-optic-icon" aria-label="Tìm kiếm" onClick={props.onSearch}><Search size={18}/></button>
          <button className="rg-optic-wallet" onClick={props.onWallet}><Wallet size={16}/>{props.balance}</button>
          <button className="rg-optic-account" onClick={props.onAccount}><User size={16}/>Tài khoản</button>
        </div>
        <div className="rg-device-mobile-actions">
          <button className="rg-optic-icon" aria-label="Tìm kiếm" onClick={props.onSearch}><Search size={18}/></button>
          <button className="rg-optic-icon" aria-label="Mở điều hướng" aria-expanded={mobileOpen} onClick={() => setMobileOpen(v => !v)}>{mobileOpen ? <X size={19}/> : <LayoutGrid size={19}/>}</button>
        </div>
      </div>
      {mobileOpen && <div className="rg-mobile-drawer" role="dialog" aria-label="Điều hướng ROYAL GAMING">
        <div className="rg-mobile-drawer-head"><span>KHÁM PHÁ ROYAL</span><button aria-label="Đóng" onClick={() => setMobileOpen(false)}><X size={18}/></button></div>
        <button onClick={() => go(props.onHome)}><Home size={18}/>Trang chủ</button>
        <button onClick={() => go(props.onServices)}><LayoutGrid size={18}/>Khám phá dịch vụ</button>
        <button onClick={() => go(props.onOrders)}><ClipboardList size={18}/>Đơn hàng</button>
        <button onClick={() => go(props.onWallet)}><Wallet size={18}/>Ví của tôi <span>{props.balance}</span></button>
        <button onClick={() => go(props.onAccount)}><User size={18}/>Tài khoản</button>
        <button onClick={() => go(props.onSupport)}><Headphones size={18}/>Trung tâm hỗ trợ</button>
      </div>}
    </>
  );
}
