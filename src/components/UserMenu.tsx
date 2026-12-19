"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, RefreshCw } from "lucide-react";
import { getInitials } from "@/lib/format";
import type { UserSummary } from "@/types/docs";

const DEMO_ACCOUNTS = [
  {
    name: "Maya Lin",
    email: "maya@ajaia.demo",
    roleTitle: "Product Lead",
    avatarColor: "#4F46E5",
  },
  {
    name: "Alex Rivera",
    email: "alex@ajaia.demo",
    roleTitle: "Staff Engineer",
    avatarColor: "#0D9488",
  },
  {
    name: "Samira Patel",
    email: "sam@ajaia.demo",
    roleTitle: "Design Systems",
    avatarColor: "#D97706",
  },
];

interface UserMenuProps {
  user: UserSummary;
}

export function UserMenu({ user }: UserMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [switchingEmail, setSwitchingEmail] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  async function handleSwitchAccount(demoEmail: string) {
    setSwitchingEmail(demoEmail);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demoEmail }),
      });
      if (res.ok) {
        setOpen(false);
        router.refresh();
        window.location.reload();
      }
    } finally {
      setSwitchingEmail(null);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 text-sm font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white"
          style={{ backgroundColor: user.avatarColor }}
        >
          {getInitials(user.name)}
        </span>
        <span className="hidden max-w-[130px] truncate sm:inline">
          {user.name}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div
          className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-lg ring-1 ring-slate-900/5"
          role="menu"
        >
          <div className="border-b border-slate-100 px-3 py-2.5">
            <p className="text-sm font-semibold text-slate-900">{user.name}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
            <span className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {user.roleTitle}
            </span>
          </div>

          <div className="px-2 pt-2 pb-1">
            <div className="flex items-center gap-1.5 px-1 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              <RefreshCw className="h-3 w-3" />
              Switch Demo Account
            </div>
            <div className="space-y-1">
              {DEMO_ACCOUNTS.map((account) => {
                const isCurrent =
                  account.email.toLowerCase() === user.email.toLowerCase();
                return (
                  <button
                    key={account.email}
                    type="button"
                    disabled={isCurrent || switchingEmail !== null}
                    onClick={() => handleSwitchAccount(account.email)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs transition ${
                      isCurrent
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                      style={{ backgroundColor: account.avatarColor }}
                    >
                      {getInitials(account.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{account.name}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {account.roleTitle}
                      </p>
                    </div>
                    {isCurrent ? (
                      <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                        Active
                      </span>
                    ) : switchingEmail === account.email ? (
                      <span className="text-[10px] text-slate-400">
                        Switching…
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-1 border-t border-slate-100 pt-1">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 transition hover:bg-rose-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
