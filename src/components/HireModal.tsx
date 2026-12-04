"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { DepartmentDTO } from "@/lib/types";
import { writeAuthHeaders } from "@/lib/writeToken";

type Props = {
  open: boolean;
  departments: DepartmentDTO[];
  onClose: () => void;
  onHired: () => void;
};

export default function HireModal({ open, departments, onClose, onHired }: Props) {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [gender, setGender] = useState("male");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const hireDepts = departments.filter((d) => d.code !== "SHARED");

  async function submit() {
    setError("");
    if (!name.trim() || !role.trim() || !departmentId) {
      setError("أكمل الحقول المطلوبة");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/agents/hire", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...writeAuthHeaders(),
        },
        body: JSON.stringify({ name, role, departmentId, gender }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "فشل التعيين");
      }
      setName("");
      setRole("");
      onHired();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطأ");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="panel w-full max-w-md p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">تعيين موظف جديد</h2>
          <button type="button" className="btn-ghost p-2" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3">
          <label className="block text-sm">
            الاسم
            <input
              className="mt-1 w-full rounded-xl border border-[var(--line)] bg-black/20 px-3 py-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            المسمى
            <input
              className="mt-1 w-full rounded-xl border border-[var(--line)] bg-black/20 px-3 py-2"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </label>
          <label className="block text-sm">
            القسم
            <select
              className="mt-1 w-full rounded-xl border border-[var(--line)] bg-black/20 px-3 py-2"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
            >
              <option value="">اختر القسم</option>
              {hireDepts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            الجنس
            <select
              className="mt-1 w-full rounded-xl border border-[var(--line)] bg-black/20 px-3 py-2"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="male">ذكر</option>
              <option value="female">أنثى</option>
            </select>
          </label>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <button type="button" className="btn-primary w-full" disabled={loading} onClick={() => void submit()}>
            {loading ? "جاري الإرسال..." : "إرسال عبر ليلى للموافقة"}
          </button>
        </div>
      </div>
    </div>
  );
}
