import React, { useCallback, useEffect, useState } from "react";
import {
  Truck,
  Scale,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  Trash2,
  Sparkles,
} from "lucide-react";
import { api, ApiError } from "../lib/apiClient";

const DEFAULT_TIERS = [
  { max_kg: 0.5, fee: 49 },
  { max_kg: 1, fee: 79 },
  { max_kg: 2, fee: 99 },
  { max_kg: 999, fee: 149 },
];

const emptyForm = {
  active_method: "FLAT_RATE",
  flat_fee: "99",
  free_shipping_threshold: "2000",
  weight_tiers: DEFAULT_TIERS.map((t) => ({ ...t })),
};

export default function Shipping() {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setMsg({ text: "", type: "" });
    try {
      const data = await api.get("/api/admin/shipping/settings");
      const s = data.data || {};
      setForm({
        active_method: s.active_method === "WEIGHT_BASED" ? "WEIGHT_BASED" : "FLAT_RATE",
        flat_fee: String(s.flat_fee ?? 99),
        free_shipping_threshold: String(s.free_shipping_threshold ?? 2000),
        weight_tiers:
          Array.isArray(s.weight_tiers) && s.weight_tiers.length > 0
            ? s.weight_tiers.map((t) => ({
                max_kg: Number(t.max_kg) || 0,
                fee: Number(t.fee) || 0,
              }))
            : DEFAULT_TIERS.map((t) => ({ ...t })),
      });
    } catch (err) {
      setMsg({
        text: err instanceof ApiError ? err.message : "Failed to load shipping settings",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const inputClass =
    "w-full bg-[#121A2F] border border-indigo-950 rounded-xl px-3 py-2.5 text-slate-100 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20";
  const labelClass =
    "text-[10px] font-bold text-slate-500 uppercase tracking-wide block mb-1.5";

  const selectMethod = (method) => {
    setForm((f) => ({ ...f, active_method: method }));
    setMsg({ text: "", type: "" });
  };

  const updateTier = (idx, key, value) => {
    setForm((f) => ({
      ...f,
      weight_tiers: f.weight_tiers.map((t, i) =>
        i === idx ? { ...t, [key]: value } : t
      ),
    }));
  };

  const addTier = () => {
    setForm((f) => ({
      ...f,
      weight_tiers: [...f.weight_tiers, { max_kg: "", fee: "" }],
    }));
  };

  const removeTier = (idx) => {
    setForm((f) => ({
      ...f,
      weight_tiers: f.weight_tiers.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ text: "", type: "" });
    try {
      const payload = {
        active_method: form.active_method,
        flat_fee: Number(form.flat_fee) || 0,
        free_shipping_threshold: Number(form.free_shipping_threshold) || 0,
        weight_tiers: (form.weight_tiers || [])
          .map((t) => ({
            max_kg: Number(t.max_kg),
            fee: Number(t.fee),
          }))
          .filter((t) => Number.isFinite(t.max_kg) && t.max_kg > 0 && Number.isFinite(t.fee) && t.fee >= 0),
      };

      if (payload.active_method === "WEIGHT_BASED" && payload.weight_tiers.length === 0) {
        throw new Error("Add at least one weight tier");
      }

      await api.put("/api/admin/shipping/settings", payload);
      setMsg({ text: "Shipping settings saved", type: "success" });
      loadSettings();
    } catch (err) {
      setMsg({
        text: err instanceof ApiError ? err.message : err.message || "Save failed",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
      </div>
    );
  }

  const isFlat = form.active_method === "FLAT_RATE";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
          <Truck className="w-6 h-6 text-sky-400" />
          <span>Shipping methods</span>
        </h1>
        <p className="text-slate-400 text-xs mt-1">
          Choose one store-wide shipping rule. Cart, checkout, and placed orders use these fees
          (flat rate or weight tiers + free-shipping threshold). Pincode COD, ETA, and extra surcharges
          are in the database table <code className="text-slate-300">ServiceablePincode</code> (seed or MySQL Workbench)—no pincode editor in this UI yet.
        </p>
      </div>

      {msg.text ? (
        <div
          className={`p-3 rounded-xl border flex items-center gap-3 text-xs font-semibold ${
            msg.type === "success"
              ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300"
              : "bg-rose-950/40 border-rose-500/40 text-rose-300"
          }`}
        >
          {msg.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          {msg.text}
        </div>
      ) : null}

      <div className="grid sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => selectMethod("FLAT_RATE")}
          className={`text-left rounded-2xl border p-5 transition-all ${
            isFlat
              ? "bg-sky-600/15 border-sky-500/50 shadow-lg shadow-sky-900/20"
              : "bg-[#0E1526] border-indigo-950/60 hover:border-indigo-800/60"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                  isFlat ? "bg-sky-500/20 text-sky-300" : "bg-slate-800 text-slate-400"
                }`}
              >
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Flat rate shipping</h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  One fixed delivery fee for every order (with optional free threshold).
                </p>
              </div>
            </div>
            {isFlat ? (
              <span className="text-[10px] font-bold uppercase tracking-wide text-sky-300 bg-sky-500/10 border border-sky-500/30 px-2 py-1 rounded-lg">
                Active
              </span>
            ) : null}
          </div>
        </button>

        <button
          type="button"
          onClick={() => selectMethod("WEIGHT_BASED")}
          className={`text-left rounded-2xl border p-5 transition-all ${
            !isFlat
              ? "bg-amber-600/15 border-amber-500/50 shadow-lg shadow-amber-900/20"
              : "bg-[#0E1526] border-indigo-950/60 hover:border-indigo-800/60"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                  !isFlat ? "bg-amber-500/20 text-amber-300" : "bg-slate-800 text-slate-400"
                }`}
              >
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Weight based shipping</h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Fee from cart total weight using your kg tiers (product weight_kg).
                </p>
              </div>
            </div>
            {!isFlat ? (
              <span className="text-[10px] font-bold uppercase tracking-wide text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-1 rounded-lg">
                Active
              </span>
            ) : null}
          </div>
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-[#0E1526] border border-indigo-950/60 rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-white">
            {isFlat ? "Flat rate settings" : "Weight based settings"}
          </h3>
          <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
            Store-wide rule
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {isFlat ? (
            <div>
              <label className={labelClass}>Flat fee ₹</label>
              <input
                type="number"
                min="0"
                step="any"
                required
                value={form.flat_fee}
                onChange={(e) => setForm((f) => ({ ...f, flat_fee: e.target.value }))}
                className={inputClass}
              />
            </div>
          ) : null}

          <div className={isFlat ? "" : "sm:col-span-2 sm:max-w-sm"}>
            <label className={labelClass}>Free shipping over ₹</label>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={form.free_shipping_threshold}
              onChange={(e) =>
                setForm((f) => ({ ...f, free_shipping_threshold: e.target.value }))
              }
              className={inputClass}
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Subtotal at or above this amount ships free (₹0).
            </p>
          </div>
        </div>

        {!isFlat ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <label className={labelClass + " mb-0"}>Weight tiers</label>
                <p className="text-[10px] text-slate-500 mt-1">
                  First tier where cart weight ≤ Max kg wins. Products default to 0.5 kg if unset.
                </p>
              </div>
              <button
                type="button"
                onClick={addTier}
                className="text-[11px] font-bold text-indigo-300 hover:text-white bg-indigo-600/20 hover:bg-indigo-600 border border-indigo-500/30 px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Add tier
              </button>
            </div>

            <div className="space-y-2">
              {form.weight_tiers.map((tier, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end bg-[#121A2F]/70 border border-indigo-950/70 rounded-xl p-3"
                >
                  <div>
                    <label className={labelClass}>Max kg</label>
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      required
                      value={tier.max_kg}
                      onChange={(e) => updateTier(idx, "max_kg", e.target.value)}
                      className={inputClass}
                      placeholder="e.g. 1"
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Fee ₹</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      required
                      value={tier.fee}
                      onChange={(e) => updateTier(idx, "fee", e.target.value)}
                      className={inputClass}
                      placeholder="e.g. 79"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTier(idx)}
                    disabled={form.weight_tiers.length <= 1}
                    className="p-2.5 text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-xl transition-colors disabled:opacity-30"
                    title="Remove tier"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="pt-2 flex items-center justify-end">
          <button
            type="submit"
            disabled={saving}
            className="bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-black text-xs px-6 py-2.5 rounded-xl shadow-lg shadow-sky-500/20 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>Save shipping settings</span>
          </button>
        </div>
      </form>
    </div>
  );
}
