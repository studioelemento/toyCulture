import React, { useState, useEffect } from "react";
import { Link, useLocation, Outlet } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/apiClient";
import { storefrontUrl } from "../lib/storefrontUrl";
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  ShoppingBag,
  Tags,
  Award,
  FolderTree,
  ExternalLink,
  Search,
  Bell,
  CheckCircle2,
  ChevronRight,
  Menu,
  X,
  Sparkles,
  Star,
  Users,
  Ticket,
  Truck,
  Sliders,
} from "lucide-react";

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dbStatus, setDbStatus] = useState("checking");

  useEffect(() => {
    api.get("/health")
      .then((data) => setDbStatus(data?.db === "mysql" ? "connected" : "error"))
      .catch(() => setDbStatus("error"));
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  const pageTitle =
    location.pathname === "/"
      ? "Dashboard"
      : location.pathname.replace(/^\//, "").replace(/-/g, " ");

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const navItems = [
    { label: "Dashboard", path: "/", icon: LayoutDashboard },
    { label: "Orders", path: "/orders", icon: ShoppingBag },
    { label: "Coupons", path: "/coupons", icon: Ticket },
    { label: "Shipping", path: "/shipping", icon: Truck },
    { label: "Products", path: "/products", icon: Package },
    { label: "Categories", path: "/categories", icon: FolderTree },
    { label: "Attributes", path: "/attributes", icon: Sliders },
    { label: "Brands", path: "/brands", icon: Award },
    { label: "Customers", path: "/customers", icon: Users },
    { label: "Reviews", path: "/reviews", icon: Star },
  ];

  const isActive = (path) => {
    if (path === "/" && location.pathname === "/") return true;
    if (path !== "/" && location.pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100 flex font-sans selection:bg-indigo-500/30 selection:text-indigo-200 overflow-x-hidden">
      {/* ── Sidebar (Desktop) ── */}
      <aside className="hidden lg:flex w-64 bg-[#0E1526]/90 backdrop-blur-xl border-r border-indigo-950/50 flex-col justify-between shrink-0 fixed inset-y-0 left-0 z-40">
        <div>
          {/* Logo / Brand */}
          <div className="h-16 px-6 border-b border-indigo-950/40 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-amber-500 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-white block leading-tight">
                  Toy<span className="text-amber-400">Culture</span>
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-400 block">
                  Admin Workspace
                </span>
              </div>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 px-3 py-2">
              Management
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    active
                      ? "bg-gradient-to-r from-indigo-600/30 to-purple-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      active ? "text-indigo-400" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 ml-auto" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: Database status & Store link */}
        <div className="p-4 border-t border-indigo-950/40 space-y-3">
          {/* MySQL status */}
          <div className="bg-[#121A2F] border border-indigo-900/30 rounded-xl p-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  dbStatus === "connected"
                    ? "bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400"
                    : dbStatus === "checking"
                    ? "bg-amber-400"
                    : "bg-rose-400"
                }`}
              />
              <span className="text-slate-300 font-medium">MySQL</span>
            </div>
            <span
              className={`text-[10px] font-bold uppercase ${
                dbStatus === "connected"
                  ? "text-emerald-400"
                  : dbStatus === "checking"
                  ? "text-amber-400"
                  : "text-rose-400"
              }`}
            >
              {dbStatus === "connected" ? "Live DB" : dbStatus}
            </span>
          </div>

          {/* Quick link to Storefront */}
          <a
            href={storefrontUrl("/")}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-slate-800 to-slate-800/80 hover:from-slate-700 hover:to-slate-700/80 border border-slate-700/60 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-200 transition-all group"
          >
            <span>Customer Storefront</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-400 transition-colors" />
          </a>
        </div>
      </aside>

      {/* ── Mobile Sidebar Drawer ── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-[min(18rem,88vw)] bg-[#0E1526] p-6 flex flex-col border-r border-indigo-950 max-h-[100dvh] overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto">
              <div className="flex items-center justify-between pb-6 border-b border-indigo-950">
                <span className="font-extrabold text-lg text-white">
                  Toy<span className="text-amber-400">Culture</span> Admin
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="min-h-11 min-w-11 flex items-center justify-center p-2 text-slate-400 hover:text-white rounded-lg"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="py-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.path);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold ${
                        active
                          ? "bg-indigo-600/30 text-white border border-indigo-500/40"
                          : "text-slate-400 hover:text-white hover:bg-slate-800/40"
                      }`}
                    >
                      <Icon className="w-4 h-4 text-indigo-400" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
            <div className="space-y-3 border-t border-indigo-950 pt-4">
              <div className="bg-[#121A2F] border border-indigo-900/30 rounded-xl p-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      dbStatus === "connected"
                        ? "bg-emerald-400 animate-pulse"
                        : dbStatus === "checking"
                        ? "bg-amber-400"
                        : "bg-rose-400"
                    }`}
                  />
                  <span className="text-slate-300 font-medium">MySQL</span>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase ${
                    dbStatus === "connected"
                      ? "text-emerald-400"
                      : dbStatus === "checking"
                      ? "text-amber-400"
                      : "text-rose-400"
                  }`}
                >
                  {dbStatus === "connected" ? "Live DB" : dbStatus}
                </span>
              </div>
              <a
                href={storefrontUrl("/")}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-slate-800 border border-slate-700 rounded-xl py-3 text-xs font-bold text-slate-200"
              >
                <span>Customer Storefront</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Content Area ── */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="h-16 bg-[#0E1526]/80 backdrop-blur-xl border-b border-indigo-950/40 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="min-h-11 min-w-11 flex items-center justify-center p-2 lg:hidden text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/60"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="sm:hidden text-sm font-semibold text-slate-200 capitalize truncate max-w-[140px]">
              {pageTitle}
            </span>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <span>Admin</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
              <span className="text-slate-200 font-semibold capitalize">
                {location.pathname === "/"
                  ? "Dashboard"
                  : location.pathname.replace("/", "").replace("-", " ")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {user?.email && (
              <span className="hidden md:inline text-xs text-slate-500 truncate max-w-[160px]">{user.email}</span>
            )}
            <a
              href={storefrontUrl("/shop")}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-10 min-w-10 sm:min-h-0 sm:min-w-0 flex items-center justify-center gap-1.5 text-xs font-medium text-slate-400 hover:text-amber-400 border border-slate-800 hover:border-amber-500/30 px-2.5 sm:px-3 py-1.5 rounded-xl transition-all"
              title="Live Shop"
            >
              <span className="hidden sm:inline">Live Shop</span>
              <ExternalLink className="w-4 h-4 sm:w-3 sm:h-3" />
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs font-semibold text-slate-400 hover:text-white border border-slate-800 px-2.5 sm:px-3 py-1.5 rounded-xl whitespace-nowrap"
            >
              Log out
            </button>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
