import React, { useState, useEffect } from "react";
import {
  Sliders,
  Plus,
  Edit3,
  ToggleLeft,
  ToggleRight,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api, ApiError } from "../lib/apiClient";

const emptyAttribute = { name: "", placeholder: "", hint: "" };

export default function Attributes() {
  const [attributes, setAttributes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyAttribute);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [search, setSearch] = useState("");

  const fetchAttributes = async () => {
    setLoading(true);
    try {
      const data = await api.get(
        `/api/admin/attributes?limit=100&search=${encodeURIComponent(search)}`
      );
      setAttributes(data.data || []);
    } catch {
      setMsg({ text: "Failed to fetch attributes", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttributes();
  }, [search]);

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyAttribute);
    setShowForm(true);
    setMsg({ text: "", type: "" });
  };

  const openEdit = (attr) => {
    setEditingId(attr.id);
    setForm({
      name: attr.name || "",
      placeholder: attr.placeholder || "",
      hint: attr.hint || "",
    });
    setShowForm(true);
    setMsg({ text: "", type: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ text: "", type: "" });
    try {
      const payload = {
        name: form.name.trim(),
        placeholder: form.placeholder.trim(),
        hint: form.hint.trim(),
      };
      if (editingId) {
        await api.put(`/api/admin/attributes/${editingId}`, payload);
      } else {
        await api.post("/api/admin/attributes", payload);
      }
      setMsg({
        text: editingId ? "Attribute updated!" : "Attribute created!",
        type: "success",
      });
      setShowForm(false);
      setForm(emptyAttribute);
      setEditingId(null);
      fetchAttributes();
    } catch (err) {
      setMsg({
        text: err instanceof ApiError ? err.message : err.message,
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleAttribute = async (id) => {
    try {
      await api.patch(`/api/admin/attributes/toggle/${id}`);
      fetchAttributes();
    } catch {}
  };

  const deleteAttribute = async (id, name) => {
    if (!window.confirm(`Delete attribute "${name}"? Categories already using it keep their own copy.`)) {
      return;
    }
    try {
      await api.delete(`/api/admin/attributes/${id}`);
      setMsg({ text: "Attribute deleted", type: "success" });
      fetchAttributes();
    } catch (err) {
      setMsg({
        text: err instanceof ApiError ? err.message : "Failed to delete attribute",
        type: "error",
      });
    }
  };

  const inputClass =
    "w-full bg-[#121A2F] border border-indigo-950 rounded-xl px-4 py-2.5 text-slate-100 text-xs font-sans outline-none transition-all duration-200 placeholder:text-slate-600 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20";
  const labelClass =
    "text-[11px] font-bold text-slate-400 uppercase tracking-wide block mb-1.5";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
            <Sliders className="w-6 h-6 text-amber-400" />
            <span>Attribute Management</span>
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Create reusable product specs (Scale, Material, Battery…). Assign them from Categories.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md shadow-indigo-600/20 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Attribute</span>
        </button>
      </div>

      {msg.text && (
        <div
          className={`p-3 rounded-xl border flex items-center gap-3 text-xs font-semibold animate-fadeIn ${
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
      )}

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search attributes..."
          className={inputClass + " pl-10"}
        />
      </div>

      {showForm && (
        <div className="bg-[#0E1526] border border-indigo-950/60 rounded-2xl p-6 shadow-lg max-w-lg animate-fadeIn">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white">
              {editingId ? "Edit Attribute" : "Add New Attribute"}
            </h2>
            <button
              onClick={() => setShowForm(false)}
              className="p-1 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={labelClass}>Attribute Name *</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Scale, Material, Battery Specs"
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Placeholder / Example</label>
              <input
                name="placeholder"
                value={form.placeholder}
                onChange={handleChange}
                placeholder="e.g. 1:18 Scale"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Hint / Help Text</label>
              <input
                name="hint"
                value={form.hint}
                onChange={handleChange}
                placeholder="e.g. Model scale ratio"
                className={inputClass}
              />
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-xs font-bold text-slate-400 hover:text-white px-4 py-2 rounded-xl border border-slate-800 hover:border-slate-700 transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs px-6 py-2.5 rounded-xl shadow-lg shadow-orange-500/25 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{editingId ? "Update Attribute" : "Create Attribute"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-[#0E1526] border border-indigo-950/60 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
          </div>
        ) : attributes.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-sm">
            No attributes found. Add your first reusable product spec!
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-indigo-950/60 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="text-left px-5 py-3">Name</th>
                <th className="text-left px-5 py-3">Placeholder</th>
                <th className="text-left px-5 py-3">Hint</th>
                <th className="text-center px-5 py-3">Status</th>
                <th className="text-center px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {attributes.map((attr) => (
                <tr
                  key={attr.id}
                  className="border-b border-indigo-950/30 hover:bg-indigo-950/20 transition-colors"
                >
                  <td className="px-5 py-3 font-bold text-white">{attr.name}</td>
                  <td className="px-5 py-3 text-slate-400">
                    {attr.placeholder || "—"}
                  </td>
                  <td className="px-5 py-3 text-slate-400 max-w-[220px] truncate">
                    {attr.hint || "—"}
                  </td>
                  <td className="px-5 py-3 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        attr.is_active
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                      }`}
                    >
                      {attr.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => openEdit(attr)}
                        className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all"
                        title="Edit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => toggleAttribute(attr.id)}
                        className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 rounded-lg transition-all"
                        title="Toggle Status"
                      >
                        {attr.is_active ? (
                          <ToggleRight className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-rose-400" />
                        )}
                      </button>
                      <button
                        onClick={() => deleteAttribute(attr.id, attr.name)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
