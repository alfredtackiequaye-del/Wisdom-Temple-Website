import React, { useState, useMemo, useEffect } from "react";
import {
  PrayerRequest,
  VisitPlan,
  ContactMessage,
  ChurchEvent,
  EventRegistration,
  GivingRecord,
  StaffUser,
  StaffRole,
  PageId,
} from "../types";
import { exportToCSV } from "../utils/csvExport";
import { exportBannersJson } from "../utils/bannerManager";
import { exportContentJson } from "../utils/contentManager";
import { ICGCLogo } from "../components/ICGCLogo";
import { AdminBannerManager } from "../components/AdminBannerManager";
import { AdminContentManager } from "../components/AdminContentManager";
import { AdminAlbumManager } from "../components/AdminAlbumManager";
import {
  ChangePasswordForm,
  MIN_STAFF_PASSWORD_LENGTH,
  passwordHint,
  StaffSignIn,
} from "../components/StaffAccess";
import {
  Users,
  Heart,
  Mail,
  Shield,
  Layers,
  Lock,
  Download,
  Search,
  CheckCircle2,
  Clock,
  Ticket,
  DollarSign,
  Smartphone,
  Building2,
  FileSpreadsheet,
  HelpCircle,
  X,
  Phone,
  Calendar,
  AlertCircle,
  UserCheck,
  UserPlus,
  Key,
  LogOut,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldAlert,
  Trash2,
  Edit2,
  Edit3,
  FileText,
  Image as ImageIcon,
  Images,
  Sparkles,
} from "lucide-react";

interface AdminViewProps {
  initialTab?: string;
  prayerRequests: PrayerRequest[];
  visitPlans: VisitPlan[];
  contactMessages: ContactMessage[];
  givingRecords: GivingRecord[];
  eventRegistrations: EventRegistration[];
  events: ChurchEvent[];
  onUpdatePrayerStatus: (
    id: string,
    status: "new" | "prayed" | "archived",
  ) => void;
  onUpdateVisitStatus: (
    id: string,
    status: "planned" | "welcomed" | "followup-assigned",
  ) => void;
  onUpdateMessageStatus: (
    id: string,
    status: "unread" | "read" | "replied",
  ) => void;
  onUpdateGivingStatus: (
    id: string,
    status: "pending-verification" | "confirmed",
  ) => void;
  onNavigate: (page: PageId, subTab?: string) => void;
}

type AdminTab =
  | "giving"
  | "events"
  | "prayers"
  | "visits"
  | "messages"
  | "banners"
  | "albums"
  | "content"
  | "staff";

const TAB_ACCESS: Record<AdminTab, StaffRole[]> = {
  giving: ["super-admin", "finance"],
  events: ["super-admin", "secretariat", "protocol"],
  prayers: ["super-admin", "pastoral"],
  visits: ["super-admin", "protocol", "secretariat"],
  messages: ["super-admin", "secretariat"],
  banners: ["super-admin"],
  albums: ["super-admin", "secretariat"],
  content: ["super-admin"],
  staff: ["super-admin"],
};

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
/** Lock the portal after this long without any interaction. */
const IDLE_LOCK_MS = 30 * 60 * 1000;

const STAFF_ROLE_OPTIONS: { value: StaffRole; label: string }[] = [
  { value: "secretariat", label: "Secretariat & Correspondence" },
  { value: "protocol", label: "Protocol & Guest Reception" },
  { value: "pastoral", label: "Pastoral Care & Prayer Lead" },
  { value: "finance", label: "Treasury & Accounts Officer" },
  { value: "super-admin", label: "Head Administrator (full access)" },
];

/** One access request: who asked, and the role to approve them with. */
function PendingStaffRow({
  staff,
  onApprove,
  onDecline,
}: {
  staff: StaffUser;
  onApprove: (role: StaffRole) => void;
  onDecline: () => void;
}) {
  const [role, setRole] = useState<StaffRole>(staff.role);
  return (
    <div className="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
      <div className="text-sm">
        <strong className="text-forest-900 font-semibold">{staff.name}</strong>
        <span className="text-slate-500"> · {staff.email}{staff.phone ? ` · ${staff.phone}` : ""}</span>
        <p className="text-xs text-slate-600 mt-0.5">
          {staff.department || "No department given"} · asked on {staff.dateAdded}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={`Role for ${staff.name}`}
          value={role}
          onChange={(e) => setRole(e.target.value as StaffRole)}
          className="px-3 py-2 bg-mist-50 border border-mist-300 rounded-xl text-sm text-forest-900 focus:outline-none focus:ring-2 focus:ring-gold-500"
        >
          {STAFF_ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onApprove(role)}
          className="px-4 py-2 rounded-xl bg-forest-900 hover:bg-forest-800 text-white text-xs font-bold cursor-pointer"
        >
          Approve
        </button>
        <button
          type="button"
          onClick={onDecline}
          className="px-4 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold cursor-pointer"
        >
          Decline
        </button>
      </div>
    </div>
  );
}

/** A readable temporary password (no 0/O or 1/l mix-ups) that meets the rules. */
function generateTemporaryPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const pick = (set: string) => set[crypto.getRandomValues(new Uint32Array(1))[0] % set.length];
  const chars = Array.from({ length: 9 }, () => pick(letters));
  chars.push(pick(digits), pick(digits), pick(digits));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

const SEARCHABLE_TABS: AdminTab[] = ["giving", "events", "prayers", "visits", "messages", "staff"];
const SEARCH_HINTS: Partial<Record<AdminTab, string>> = {
  giving: "Search donor, reference, phone or fund",
  events: "Search name, event, code, phone or email",
  prayers: "Search name, category, phone or request",
  visits: "Search name, phone or email",
  messages: "Search name, subject, phone or message",
  staff: "Search name, email or role",
};

// Initial authorized personnel roster
const INITIAL_STAFF_USERS: StaffUser[] = [
  {
    id: "staff-1",
    name: "Rev. Gabriel Dela",
    email: "shepherd@wisdomtemple.org",
    role: "super-admin",
    roleLabel: "Senior Minister & Head Administrator",
    passcode: "7788",
    phone: "+233 24 500 9764",
    dateAdded: "Jan 1, 2026",
    isActive: true,
  },
  {
    id: "staff-2",
    name: "Church Secretariat Desk",
    email: "secretariat@wisdomtemple.org",
    role: "secretariat",
    roleLabel: "Secretariat & Correspondence",
    passcode: "1122",
    phone: "+233 24 000 1122",
    dateAdded: "Jan 10, 2026",
    isActive: true,
  },
  {
    id: "staff-3",
    name: "Treasury & Accounts Officer",
    email: "finance@wisdomtemple.org",
    role: "finance",
    roleLabel: "Treasury & MoMo Reconciliation",
    passcode: "4455",
    phone: "+233 20 888 4455",
    dateAdded: "Feb 1, 2026",
    isActive: true,
  },
  {
    id: "staff-4",
    name: "Pastoral Care & Prayer Lead",
    email: "prayer@wisdomtemple.org",
    role: "pastoral",
    roleLabel: "Intercession & Altar Team",
    passcode: "3344",
    phone: "+233 54 999 3344",
    dateAdded: "Feb 15, 2026",
    isActive: true,
  },
  {
    id: "staff-5",
    name: "Protocol & Guest Reception",
    email: "protocol@wisdomtemple.org",
    role: "protocol",
    roleLabel: "Protocol, Ushers & New Visitors",
    passcode: "5566",
    phone: "+233 27 777 5566",
    dateAdded: "Mar 1, 2026",
    isActive: true,
  },
];

export const AdminView: React.FC<AdminViewProps> = ({
  initialTab,
  prayerRequests: initialPrayerRequests,
  visitPlans: initialVisitPlans,
  contactMessages: initialContactMessages,
  givingRecords: initialGivingRecords,
  eventRegistrations: initialEventRegistrations,
  events,
  onUpdatePrayerStatus: parentUpdatePrayerStatus,
  onUpdateVisitStatus: parentUpdateVisitStatus,
  onUpdateMessageStatus: parentUpdateMessageStatus,
  onUpdateGivingStatus: parentUpdateGivingStatus,
  onNavigate,
}) => {
  // Staff Authentication State
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);

  const [currentStaff, setCurrentStaff] = useState<StaffUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [prayerRequests, setPrayerRequests] = useState(initialPrayerRequests);
  const [visitPlans, setVisitPlans] = useState(initialVisitPlans);
  const [contactMessages, setContactMessages] = useState(
    initialContactMessages,
  );
  const [givingRecords, setGivingRecords] = useState(initialGivingRecords);
  const [eventRegistrations, setEventRegistrations] = useState(
    initialEventRegistrations,
  );

  // Feedback shown to staff: transient confirmations/errors and load failures.
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [loadError, setLoadError] = useState("");
  const [lockedNotice, setLockedNotice] = useState("");
  const notify = (tone: "success" | "error", text: string) => setNotice({ tone, text });

  // Login Form State
  const [showChangePassword, setShowChangePassword] = useState(false);
  /** A temporary password just issued, shown once so it can be passed on. */
  const [issuedPassword, setIssuedPassword] = useState<{ name: string; password: string } | null>(null);

  // Dashboard Navigation State
  const [activeTab, setActiveTabState] = useState<AdminTab>(() => {
    if (
      initialTab &&
      [
        "giving",
        "events",
        "prayers",
        "visits",
        "messages",
        "banners",
        "albums",
        "content",
        "staff",
      ].includes(initialTab)
    ) {
      return initialTab as any;
    }
    return "albums";
  });

  useEffect(() => {
    if (
      initialTab &&
      [
        "giving",
        "events",
        "prayers",
        "visits",
        "messages",
        "banners",
        "albums",
        "content",
        "staff",
      ].includes(initialTab)
    ) {
      setActiveTabState(initialTab as AdminTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (currentStaff && !canAccessTab(activeTab)) {
      const firstAllowedTab =
        (Object.keys(TAB_ACCESS) as AdminTab[]).find(canAccessTab) || "giving";
      setActiveTabState(firstAllowedTab);
    }
  }, [currentStaff, activeTab]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showGuideModal, setShowGuideModal] = useState(false);

  // New Staff Modal State
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffEmail, setNewStaffEmail] = useState("");
  const [newStaffPhone, setNewStaffPhone] = useState("");
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>("secretariat");
  const [newStaffPasscode, setNewStaffPasscode] = useState("");
  const [revealedPasscodes, setRevealedPasscodes] = useState<
    Record<string, boolean>
  >({});

  const canAccessTab = (tab: AdminTab) =>
    Boolean(currentStaff && TAB_ACCESS[tab].includes(currentStaff.role));
  const setActiveTab = (tab: AdminTab) => {
    if (canAccessTab(tab)) setActiveTabState(tab);
  };

  // Keep the section navigation concise while showing record counts where useful.
  const visibleTabs = [
    { id: "albums", group: "site", icon: Images, label: "Photo Albums", short: "Photo Albums" },
    { id: "content", group: "site", icon: Edit3, label: "Website Text", short: "Website Text" },
    { id: "banners", group: "site", icon: ImageIcon, label: "Banners & Images", short: "Banners" },
    {
      id: "giving", group: "records", icon: DollarSign, label: "Giving", short: "Giving",
      count: givingRecords.length,
      attention: givingRecords.filter((r) => r.status === "pending-verification").length,
    },
    { id: "events", group: "records", icon: Ticket, label: "Event Registrations", short: "Events", count: eventRegistrations.length },
    {
      id: "prayers", group: "records", icon: Heart, label: "Prayer Requests", short: "Prayer",
      count: prayerRequests.length,
      attention: prayerRequests.filter((r) => r.status === "new").length,
    },
    {
      id: "visits", group: "records", icon: Users, label: "Visitors", short: "Visitors",
      count: visitPlans.length,
      attention: visitPlans.filter((r) => r.status === "planned").length,
    },
    {
      id: "messages", group: "records", icon: Mail, label: "Messages", short: "Messages",
      count: contactMessages.length,
      attention: contactMessages.filter((r) => r.status === "unread").length,
    },
    {
      id: "staff", group: "records", icon: Shield, label: "Staff Access", short: "Staff",
      count: staffUsers.filter((u) => !u.pending).length,
      attention: staffUsers.filter((u) => u.pending).length,
    },
  ].filter((tab) => canAccessTab(tab.id as AdminTab)) as {
    id: AdminTab;
    group: "site" | "records";
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    short: string;
    count?: number;
    attention?: number;
  }[];

  // Validate the HttpOnly server session on every portal load.
  useEffect(() => {
    fetch("/api/admin/session")
      .then(async (response) => {
        if (!response.ok) return null;
        const payload = await response.json();
        return payload.user as Omit<StaffUser, "passcode" | "dateAdded"> & {
          createdAt?: string;
        };
      })
      .then((user) => {
        if (user) {
          setCurrentStaff({
            ...user,
            passcode: "",
            dateAdded: user.createdAt || new Date().toLocaleDateString(),
          });
        }
      })
      .catch(() => undefined)
      .finally(() => setCheckingSession(false));
  }, []);

  const loadRecords = React.useCallback(() => {
    setLoadError("");
    fetch("/api/admin/records")
      .then(async (response) => {
        if (response.status === 401) {
          setCurrentStaff(null);
          setLockedNotice("Your session expired. Please sign in again.");
          return null;
        }
        if (!response.ok) throw new Error("Could not load protected records.");
        return response.json();
      })
      .then((records) => {
        if (!records) return;
        setGivingRecords(records.givingRecords || []);
        setEventRegistrations(records.eventRegistrations || []);
        setPrayerRequests(records.prayerRequests || []);
        setVisitPlans(records.visitPlans || []);
        setContactMessages(records.contactMessages || []);
      })
      .catch(() =>
        setLoadError("Could not load the latest records. What you see may be out of date."),
      );
  }, []);

  useEffect(() => {
    if (currentStaff && !currentStaff.mustChangePassword) loadRecords();
  }, [currentStaff, loadRecords]);

  useEffect(() => {
    if (!currentStaff || currentStaff.role !== "super-admin" || currentStaff.mustChangePassword) return;

    fetch("/api/admin/staff")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load staff directory.");
        return response.json();
      })
      .then((payload) => {
        setStaffUsers(
          (payload.users || []).map(
            (
              user: Omit<StaffUser, "passcode" | "dateAdded"> & {
                createdAt: string;
              },
            ) => ({
              ...user,
              passcode: "",
              dateAdded: new Date(user.createdAt).toLocaleDateString(),
            }),
          ),
        );
      })
      .catch(() => notify("error", "Could not load the staff directory."));
  }, [currentStaff]);

  const handleSignedIn = (
    user: Omit<StaffUser, "passcode" | "dateAdded"> & { createdAt?: string },
  ) => {
    setCurrentStaff({
      ...user,
      passcode: "",
      dateAdded: user.createdAt || new Date().toLocaleDateString(),
    });
    setLockedNotice("");
  };

  // Handle Logout / Lock
  const handleLogout = (reason = "") => {
    void fetch("/api/admin/logout", { method: "POST" });
    setCurrentStaff(null);
    setShowChangePassword(false);
    setLockedNotice(reason);
  };

  const updateRecordStatus = async (
    collection: string,
    id: string,
    status: string,
  ) => {
    const response = await fetch(
      `/api/admin/records/${collection}/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      },
    ).catch(() => null);
    if (!response || !response.ok) {
      if (response?.status === 401) {
        setCurrentStaff(null);
        setLockedNotice("Your session expired. Please sign in again.");
      }
      notify("error", "Could not save that change. Please try again.");
      return false;
    }
    notify("success", "Saved.");
    return true;
  };

  const onUpdatePrayerStatus = async (
    id: string,
    status: "new" | "prayed" | "archived",
  ) => {
    if (!(await updateRecordStatus("prayerRequests", id, status))) return;
    setPrayerRequests((records) =>
      records.map((record) =>
        record.id === id ? { ...record, status } : record,
      ),
    );
    parentUpdatePrayerStatus(id, status);
  };

  const onUpdateVisitStatus = async (
    id: string,
    status: "planned" | "welcomed" | "followup-assigned",
  ) => {
    if (!(await updateRecordStatus("visitPlans", id, status))) return;
    setVisitPlans((records) =>
      records.map((record) =>
        record.id === id ? { ...record, status } : record,
      ),
    );
    parentUpdateVisitStatus(id, status);
  };

  const onUpdateMessageStatus = async (
    id: string,
    status: "unread" | "read" | "replied",
  ) => {
    if (!(await updateRecordStatus("contactMessages", id, status))) return;
    setContactMessages((records) =>
      records.map((record) =>
        record.id === id ? { ...record, status } : record,
      ),
    );
    parentUpdateMessageStatus(id, status);
  };

  const onUpdateGivingStatus = async (
    id: string,
    status: "pending-verification" | "confirmed",
  ) => {
    if (!(await updateRecordStatus("givingRecords", id, status))) return;
    setGivingRecords((records) =>
      records.map((record) =>
        record.id === id ? { ...record, status } : record,
      ),
    );
    parentUpdateGivingStatus(id, status);
  };

  useEffect(() => {
    if (!currentStaff) return;
    const timeoutId = window.setTimeout(
      () => handleLogout("Your session ended after 8 hours. Please sign in again."),
      SESSION_DURATION_MS,
    );
    return () => window.clearTimeout(timeoutId);
  }, [currentStaff]);

  // Lock the portal when the screen is left unattended.
  useEffect(() => {
    if (!currentStaff) return;
    let idleTimer = window.setTimeout(lock, IDLE_LOCK_MS);
    function lock() {
      handleLogout("Locked after 30 minutes of inactivity. Sign in to continue.");
    }
    const reset = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(lock, IDLE_LOCK_MS);
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, reset, { passive: true }));
    return () => {
      window.clearTimeout(idleTimer);
      events.forEach((name) => window.removeEventListener(name, reset));
    };
  }, [currentStaff]);

  // Confirmations fade away on their own; errors stay until dismissed.
  useEffect(() => {
    if (notice?.tone !== "success") return;
    const id = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(id);
  }, [notice]);

  // A search typed on one list shouldn't silently filter the next one.
  useEffect(() => setSearchQuery(""), [activeTab]);

  // Handle Add New Staff
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newStaffName.trim() ||
      !newStaffEmail.trim() ||
      !newStaffPasscode.trim()
    )
      return;
    const passwordIssue = passwordHint(newStaffPasscode.trim());
    if (passwordIssue) {
      notify("error", `Temporary password: ${passwordIssue}`);
      return;
    }

    const response = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newStaffName,
        email: newStaffEmail,
        phone: newStaffPhone,
        role: newStaffRole,
        password: newStaffPasscode,
      }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      notify("error", payload.error || "Could not add that staff member.");
      return;
    }
    const { user } = await response.json();
    setStaffUsers((prev) => [
      ...prev,
      {
        ...user,
        passcode: "",
        dateAdded: new Date(user.createdAt).toLocaleDateString(),
      },
    ]);
    setShowAddStaffModal(false);
    setNewStaffName("");
    setNewStaffEmail("");
    setNewStaffPhone("");
    setNewStaffPasscode("");
    notify("success", "Staff member added.");
  };

  // Handle Toggle Active
  const handleToggleStaffActive = async (staffId: string) => {
    const staff = staffUsers.find((user) => user.id === staffId);
    if (!staff) return;
    const response = await fetch(
      `/api/admin/staff/${encodeURIComponent(staffId)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !staff.isActive }),
      },
    );
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      notify("error", payload.error || "Could not change that account.");
      return;
    }
    setStaffUsers((prev) =>
      prev.map((user) =>
        user.id === staffId ? { ...user, isActive: !user.isActive } : user,
      ),
    );
    notify("success", staff.isActive ? "Account suspended." : "Account reactivated.");
  };

  // Handle Remove Staff
  const handleRemoveStaff = async (staffId: string) => {
    if (staffUsers.length <= 1) {
      notify("error", "You can't remove the last remaining administrator.");
      return;
    }
    if (
      confirm(
        staffUsers.find((u) => u.id === staffId)?.pending
          ? "Decline this access request? It will be deleted."
          : "Remove this staff member's account? They will lose access straight away.",
      )
    ) {
      const response = await fetch(
        `/api/admin/staff/${encodeURIComponent(staffId)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        notify("error", payload.error || "Could not remove that account.");
        return;
      }
      const wasPending = staffUsers.find((u) => u.id === staffId)?.pending;
      setStaffUsers((prev) => prev.filter((u) => u.id !== staffId));
      notify("success", wasPending ? "Request declined." : "Account removed.");
    }
  };

  /** PATCHes a staff account and swaps the updated copy into the list. */
  const patchStaff = async (staffId: string, body: Record<string, unknown>) => {
    const response = await fetch(`/api/admin/staff/${encodeURIComponent(staffId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      notify("error", payload.error || "Could not update that account.");
      return null;
    }
    setStaffUsers((prev) =>
      prev.map((user) => (user.id === staffId ? { ...user, ...payload.user } : user)),
    );
    return payload.user as StaffUser;
  };

  const handleApproveStaff = async (staff: StaffUser, role: StaffRole) => {
    const user = await patchStaff(staff.id, { approve: true, role });
    if (user) notify("success", `${staff.name} can now sign in.`);
  };

  const handleChangeRole = async (staff: StaffUser, role: StaffRole) => {
    if (role === staff.role) return;
    if (role === "super-admin" && !confirm(`Give ${staff.name} full head-administrator access, including staff accounts?`)) return;
    const user = await patchStaff(staff.id, { role });
    if (user) notify("success", `${staff.name} is now ${user.roleLabel}.`);
  };

  const handleResetPassword = async (staff: StaffUser) => {
    if (!confirm(`Reset ${staff.name}'s password? They'll be signed out and get a temporary password.`)) return;
    const password = generateTemporaryPassword();
    const user = await patchStaff(staff.id, { password });
    if (user) setIssuedPassword({ name: staff.name, password });
  };

  const handleUnlockStaff = async (staff: StaffUser) => {
    const user = await patchStaff(staff.id, { unlock: true });
    if (user) notify("success", `${staff.name}'s account is unlocked.`);
  };

  // Toggle Reveal Passcode
  const toggleRevealPasscode = (staffId: string) => {
    setRevealedPasscodes((prev) => ({
      ...prev,
      [staffId]: !prev[staffId],
    }));
  };

  // Filter records based on search query
  const filteredGiving = useMemo(() => {
    if (!searchQuery.trim()) return givingRecords;
    const q = searchQuery.toLowerCase();
    return givingRecords.filter(
      (g) =>
        g.donorName.toLowerCase().includes(q) ||
        g.referenceCode.toLowerCase().includes(q) ||
        g.phoneOrTxnId.toLowerCase().includes(q) ||
        g.fund.toLowerCase().includes(q),
    );
  }, [givingRecords, searchQuery]);

  const filteredRegistrations = useMemo(() => {
    if (!searchQuery.trim()) return eventRegistrations;
    const q = searchQuery.toLowerCase();
    return eventRegistrations.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.eventName.toLowerCase().includes(q) ||
        r.registrationCode.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q),
    );
  }, [eventRegistrations, searchQuery]);

  const filteredPrayers = useMemo(() => {
    if (!searchQuery.trim()) return prayerRequests;
    const q = searchQuery.toLowerCase();
    return prayerRequests.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.requestText.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q),
    );
  }, [prayerRequests, searchQuery]);

  const filteredVisits = useMemo(() => {
    if (!searchQuery.trim()) return visitPlans;
    const q = searchQuery.toLowerCase();
    return visitPlans.filter(
      (v) =>
        v.fullName.toLowerCase().includes(q) ||
        v.phone.toLowerCase().includes(q) ||
        v.email.toLowerCase().includes(q),
    );
  }, [visitPlans, searchQuery]);

  const filteredMessages = useMemo(() => {
    if (!searchQuery.trim()) return contactMessages;
    const q = searchQuery.toLowerCase();
    return contactMessages.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q),
    );
  }, [contactMessages, searchQuery]);

  const filteredStaff = useMemo(() => {
    if (!searchQuery.trim()) return staffUsers;
    const q = searchQuery.toLowerCase();
    return staffUsers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.roleLabel.toLowerCase().includes(q),
    );
  }, [staffUsers, searchQuery]);

  // Handle CSV Export for Active Tab
  const handleExportTab = () => {
    switch (activeTab) {
      case "giving":
        exportToCSV(givingRecords, "Wisdom_Temple_Giving_Records");
        break;
      case "events":
        exportToCSV(eventRegistrations, "Wisdom_Temple_Event_Registrations");
        break;
      case "prayers":
        exportToCSV(prayerRequests, "Wisdom_Temple_Prayer_Petitions");
        break;
      case "visits":
        exportToCSV(visitPlans, "Wisdom_Temple_Visitor_Connect_Plans");
        break;
      case "messages":
        exportToCSV(contactMessages, "Wisdom_Temple_Contact_Inquiries");
        break;
      case "staff":
        exportToCSV(
          staffUsers.map((s) => ({
            Name: s.name,
            Email: s.email,
            Role: s.roleLabel,
            Phone: s.phone || "N/A",
            DateAdded: s.dateAdded,
            Status: s.isActive ? "Active" : "Suspended",
          })),
          "Wisdom_Temple_Authorized_Staff",
        );
        break;
      case "banners": {
        const data = exportBannersJson();
        const blob = new Blob([data], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `Wisdom_Temple_Banners_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        break;
      }
      case "content": {
        exportContentJson();
        break;
      }
      default:
        break;
    }
  };

  // =========================================================================
  // IF NOT AUTHENTICATED: RENDER SECURE STAFF LOGIN GATE
  // =========================================================================
  if (checkingSession) {
    return (
      <div className="min-h-screen bg-forest-950 flex items-center justify-center text-gold-300 text-xs font-mono uppercase tracking-[0.18em]">
        Verifying secure session...
      </div>
    );
  }

  if (!currentStaff) {
    return (
      <StaffSignIn
        notice={lockedNotice}
        onSignedIn={handleSignedIn}
        onHome={() => onNavigate("home")}
      />
    );
  }

  if (currentStaff.mustChangePassword) {
    return (
      <ChangePasswordForm
        required
        onChanged={handleSignedIn}
        onCancel={() => handleLogout()}
        onHome={() => onNavigate("home")}
      />
    );
  }

  // =========================================================================
  // AUTHENTICATED: RENDER FULL ADMIN DASHBOARD WITH STAFF MANAGEMENT
  // =========================================================================
  return (
    <div className="bg-mist-50 min-h-screen text-slate-900 pb-24">
      {/* Confirmations and errors from staff actions */}
      {notice && (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 duration-200 ${
            notice.tone === "error"
              ? "bg-red-700 text-white"
              : "bg-forest-900 text-gold-200 border border-gold-500/40"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="opacity-80 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {showChangePassword && (
        <ChangePasswordForm
          onChanged={(user) => {
            handleSignedIn(user);
            setShowChangePassword(false);
            notify("success", "Password changed. Other devices have been signed out.");
          }}
          onCancel={() => setShowChangePassword(false)}
          onHome={() => onNavigate("home")}
        />
      )}

      {/* Church identity and a link back to the public site */}
      <header className="bg-forest-950 border-b border-forest-700 text-white py-3 px-4 sm:px-6 lg:px-8 relative z-30 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <ICGCLogo
              size="sm"
              variant="horizontal"
              theme="dark"
              forceWhite={true}
            />
            <span className="hidden sm:inline-block h-4 w-px bg-forest-700" />
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-forest-850 text-gold-300 text-[10px] font-mono font-bold tracking-wider border border-gold-500/30">
              <Lock className="w-3 h-3 text-gold-500" />
              <span>CHURCH ADMINISTRATION PORTAL</span>
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="px-3.5 py-1.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-emerald-200 hover:text-white border border-forest-700 text-xs font-semibold transition-[background-color,border-color,color,box-shadow,opacity,transform] flex items-center space-x-1.5 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5 rotate-180 text-gold-500" />
              <span>Church website</span>
            </button>
          </div>
        </div>
      </header>

      {/* Top Staff Navigation Header */}
      <section className="bg-forest-950 text-white py-8 sm:py-10 border-b border-forest-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2 text-gold-300 font-mono text-xs font-bold uppercase mb-1">
                <Shield className="w-4 h-4 text-gold-500" />
                <span>ADMIN DASHBOARD</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-serif-title">
                Church admin
              </h1>
              <p className="text-xs text-emerald-200/80 mt-1 max-w-2xl">
                Choose a section below to manage the website, photo albums, or
                church submissions.
              </p>
            </div>

            {/* Current Staff Officer Badge & Quick Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="bg-forest-850 border border-forest-700 rounded-2xl px-3.5 py-2 flex items-center space-x-2 text-xs">
                <div className="w-7 h-7 rounded-full bg-gold-500/20 border border-gold-500/40 flex items-center justify-center text-gold-300">
                  <UserCheck className="w-4 h-4 text-gold-500" />
                </div>
                <div>
                  <span className="text-[10px] text-emerald-400 block font-mono">
                    AUTHENTICATED OFFICER
                  </span>
                  <strong className="text-white text-xs block leading-tight">
                    {currentStaff.name}
                  </strong>
                  <span className="text-[10px] text-gold-300 font-mono">
                    ({currentStaff.roleLabel})
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="px-3.5 py-2.5 rounded-xl bg-forest-850 hover:bg-forest-800 text-emerald-200 hover:text-white border border-forest-700 text-xs font-bold transition-[background-color,border-color,color,box-shadow,opacity,transform] flex items-center space-x-1.5 cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-gold-300" />
                <span className="hidden sm:inline">Guide</span>
              </button>

              {activeTab !== "albums" && (
              <button
                type="button"
                onClick={handleExportTab}
                className="px-4 py-2.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-forest-950 font-bold text-xs uppercase tracking-wider transition-colors shadow-sm flex items-center space-x-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{activeTab === "banners" || activeTab === "content" ? "Export backup" : "Export to CSV"}</span>
              </button>
              )}

              <button
                type="button"
                onClick={() => setShowChangePassword(true)}
                className="px-3.5 py-2.5 rounded-xl bg-forest-850 hover:bg-forest-800 text-emerald-200 hover:text-white border border-forest-700 text-xs font-bold transition-colors flex items-center space-x-1.5 cursor-pointer"
              >
                <Key className="w-4 h-4 text-gold-300" />
                <span>Change password</span>
              </button>

              <button
                type="button"
                onClick={() => handleLogout()}
                className="px-3.5 py-2.5 rounded-xl bg-red-950/60 hover:bg-red-900 border border-red-500/40 text-red-200 text-xs font-bold transition-[background-color,border-color,color,box-shadow,opacity,transform] flex items-center space-x-1.5 cursor-pointer"
                title="Lock session and sign out"
              >
                <LogOut className="w-4 h-4 text-red-300" />
                <span>Sign out</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate("home")}
                className="px-3.5 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-850 text-emerald-300 hover:text-white border border-forest-700 text-xs font-semibold transition-[background-color,border-color,color,box-shadow,opacity,transform] flex items-center space-x-1 cursor-pointer"
              >
                <span>Public Site</span>
                <ArrowRight className="w-3.5 h-3.5 text-gold-500" />
              </button>
            </div>
          </div>

          <details className="mt-6 rounded-xl border border-forest-700 bg-forest-900/70">
            <summary className="px-4 py-3 text-sm font-semibold text-emerald-100 cursor-pointer">
              Optional: quick links and record totals
            </summary>
            <div className="p-4 pt-0 space-y-4">
            {/* Top Spotlight Cards: Content Writings & Banners Media */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Card 1: Site Writings & Copy */}
              <div
                onClick={() => setActiveTab("content")}
                className={`p-4 rounded-2xl border transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer flex items-center justify-between group relative overflow-hidden ${
                  activeTab === "content"
                    ? "bg-forest-800 border-gold-500 shadow-lg ring-2 ring-gold-500/40"
                    : "bg-forest-900 border-forest-700 hover:border-gold-500/60 hover:bg-forest-850"
                }`}
              >
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-xl bg-gold-500/20 border border-gold-500/40 text-gold-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Edit3 className="w-6 h-6 text-gold-300" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-bold text-white font-serif-title">
                        Site Writings & Page Copy
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-500 text-forest-950 font-mono">
                        50+ Fields
                      </span>
                    </div>
                    <p className="text-xs text-emerald-200/80 mt-0.5">
                      Edit all headlines, pastoral themes, bio, mission, service
                      times & MoMo accounts
                    </p>
                  </div>
                </div>
                <div className="hidden sm:flex items-center text-xs font-bold text-gold-300 group-hover:translate-x-1 transition-transform">
                  <span>Open Editor</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </div>
              </div>

              {/* Card 2: Banners & Visual Media */}
              <div
                onClick={() => setActiveTab("banners")}
                className={`p-4 rounded-2xl border transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer flex items-center justify-between group relative overflow-hidden ${
                  activeTab === "banners"
                    ? "bg-forest-800 border-gold-500 shadow-lg ring-2 ring-gold-500/40"
                    : "bg-forest-900 border-forest-700 hover:border-gold-500/60 hover:bg-forest-850"
                }`}
              >
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-xl bg-gold-500/20 border border-gold-500/40 text-gold-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <ImageIcon className="w-6 h-6 text-gold-300" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-bold text-white font-serif-title">
                        Banners & Card Media
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold-500 text-forest-950 font-mono">
                        22 Slots
                      </span>
                    </div>
                    <p className="text-xs text-emerald-200/80 mt-0.5">
                      Upload & replace hero background, flyers, ministries &
                      page header graphics
                    </p>
                  </div>
                </div>
                <div className="hidden sm:flex items-center text-xs font-bold text-gold-300 group-hover:translate-x-1 transition-transform">
                  <span>Open Media</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </div>
              </div>
            </div>

            {/* Department Quick Counters Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <div
                onClick={() => setActiveTab("giving")}
                className={`p-3 rounded-xl border transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer ${
                  activeTab === "giving"
                    ? "bg-forest-800 border-gold-500"
                    : "bg-forest-850 border-forest-700 hover:border-gold-500/40"
                }`}
              >
                <span className="text-[11px] text-emerald-300 font-mono block">
                  💰 Giving Logs
                </span>
                <strong className="text-lg sm:text-xl font-bold text-gold-300 font-mono">
                  {givingRecords.length}
                </strong>
              </div>

              <div
                onClick={() => setActiveTab("events")}
                className={`p-3 rounded-xl border transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer ${
                  activeTab === "events"
                    ? "bg-forest-800 border-gold-500"
                    : "bg-forest-850 border-forest-700 hover:border-gold-500/40"
                }`}
              >
                <span className="text-[11px] text-emerald-300 font-mono block">
                  🎟️ Event Passes
                </span>
                <strong className="text-lg sm:text-xl font-bold text-gold-300 font-mono">
                  {eventRegistrations.length}
                </strong>
              </div>

              <div
                onClick={() => setActiveTab("prayers")}
                className={`p-3 rounded-xl border transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer ${
                  activeTab === "prayers"
                    ? "bg-forest-800 border-gold-500"
                    : "bg-forest-850 border-forest-700 hover:border-gold-500/40"
                }`}
              >
                <span className="text-[11px] text-emerald-300 font-mono block">
                  🙏 Prayer Altar
                </span>
                <strong className="text-lg sm:text-xl font-bold text-gold-300 font-mono">
                  {prayerRequests.length}
                </strong>
              </div>

              <div
                onClick={() => setActiveTab("visits")}
                className={`p-3 rounded-xl border transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer ${
                  activeTab === "visits"
                    ? "bg-forest-800 border-gold-500"
                    : "bg-forest-850 border-forest-700 hover:border-gold-500/40"
                }`}
              >
                <span className="text-[11px] text-emerald-300 font-mono block">
                  👥 Guest Visits
                </span>
                <strong className="text-lg sm:text-xl font-bold text-gold-300 font-mono">
                  {visitPlans.length}
                </strong>
              </div>

              <div
                onClick={() => setActiveTab("messages")}
                className={`p-3 rounded-xl border transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer ${
                  activeTab === "messages"
                    ? "bg-forest-800 border-gold-500"
                    : "bg-forest-850 border-forest-700 hover:border-gold-500/40"
                }`}
              >
                <span className="text-[11px] text-emerald-300 font-mono block">
                  ✉️ Inquiries
                </span>
                <strong className="text-lg sm:text-xl font-bold text-gold-300 font-mono">
                  {contactMessages.length}
                </strong>
              </div>

              <div
                onClick={() => setActiveTab("staff")}
                className={`p-3 rounded-xl border transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer ${
                  activeTab === "staff"
                    ? "bg-forest-800 border-gold-500"
                    : "bg-forest-850 border-forest-700 hover:border-gold-500/40"
                }`}
              >
                <span className="text-[11px] text-emerald-300 font-mono block">
                  🛡️ Staff Access
                </span>
                <strong className="text-lg sm:text-xl font-bold text-gold-300 font-mono">
                  {staffUsers.length}
                </strong>
              </div>
            </div>
            </div>
          </details>
        </div>
      </section>

      {/* Tabs Navigation & Search Bar */}
      <div className="bg-white border-b border-mist-300 sticky top-0 z-20 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 py-3">
            {/* Mobile / Compact Dropdown Selector */}
            <div className="lg:hidden flex items-center space-x-2">
              <label
                htmlFor="admin-tab-select"
                className="text-xs font-bold text-slate-500 uppercase font-mono"
              >
                Section
              </label>
              <select
                id="admin-tab-select"
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value as AdminTab)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-300 text-xs font-bold text-forest-900 focus:ring-2 focus:ring-gold-500"
              >
                {visibleTabs.map((tab) => (
                  <option key={tab.id} value={tab.id}>
                    {tab.label}
                    {tab.count !== undefined ? ` (${tab.count})` : ""}
                    {tab.attention ? ` - ${tab.attention} need attention` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Desktop Full Tab Bar */}
            <div
              role="tablist"
              aria-label="Admin sections"
              className="hidden lg:flex flex-wrap items-center gap-1.5 text-xs font-bold"
            >
              {visibleTabs.map((tab, index) => {
                const Icon = tab.icon;
                const selected = activeTab === tab.id;
                const startsRecords =
                  tab.group === "records" &&
                  visibleTabs[index - 1]?.group !== "records" &&
                  index > 0;
                return (
                  <React.Fragment key={tab.id}>
                    {startsRecords && (
                      <span className="h-4 w-px bg-slate-200 mx-1" aria-hidden="true" />
                    )}
                    <button
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3.5 py-2 rounded-xl transition-[background-color,border-color,color,box-shadow,opacity,transform] cursor-pointer flex items-center space-x-1.5 whitespace-nowrap ${
                        selected
                          ? "bg-forest-900 text-gold-300 shadow-sm"
                          : "text-slate-600 hover:bg-mist-100 hover:text-forest-900"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>
                        {tab.short}
                        {tab.count !== undefined ? ` (${tab.count})` : ""}
                      </span>
                      {tab.attention ? (
                        <span
                          className="min-w-5 h-5 px-1.5 inline-flex items-center justify-center rounded-full bg-gold-500 text-forest-950 text-[10px]"
                          title={`${tab.attention} need attention`}
                        >
                          {tab.attention}
                        </span>
                      ) : null}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>

            {/* Live Search Bar (only for tabs that list records) */}
            {SEARCHABLE_TABS.includes(activeTab) && (
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={SEARCH_HINTS[activeTab] || "Search..."}
                aria-label="Search this list"
                className="w-full pl-9 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-gold-500 focus:bg-white"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {loadError && (
          <div
            role="alert"
            className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-3"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadRecords}
              className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* =========================================================================
            TAB 1: GIVING & MOMO RECONCILIATION
            ========================================================================= */}
        {activeTab === "giving" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-mist-300 shadow-sm flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-bold text-forest-900 font-serif-title flex items-center space-x-2">
                  <DollarSign className="w-5 h-5 text-gold-500" />
                  <span>Treasury & Giving Reconciliation Logs</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Submissions from the digital giving portal with reference
                  codes for cross-referencing against MTN MoMo / Bank
                  statements.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportToCSV(givingRecords, "Wisdom_Temple_Giving_Records")
                }
                className="px-3.5 py-2 bg-mist-100 hover:bg-mist-200 text-forest-700 border border-mist-400 text-xs font-bold rounded-xl flex items-center space-x-1.5 cursor-pointer shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4 text-gold-500" />
                <span>Export Giving (.CSV)</span>
              </button>
            </div>

            {filteredGiving.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-mist-300 text-slate-500 text-xs">
                No giving records found matching your search.
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-mist-300 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-mist-50 border-b border-mist-300 text-slate-600 uppercase font-mono text-[10px]">
                      <tr>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Donor Name</th>
                        <th className="py-3 px-4">Fund / Purpose</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Method & Phone / Txn</th>
                        <th className="py-3 px-4">Audit Reference</th>
                        <th className="py-3 px-4">Reconciliation</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-mist-100">
                      {filteredGiving.map((record) => (
                        <tr
                          key={record.id}
                          className="hover:bg-mist-50 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                            {record.dateSubmitted}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-slate-900">
                            {record.donorName}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-full bg-gold-50 text-forest-700 border border-gold-500/40 font-semibold text-[11px]">
                              {record.fund}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-emerald-900 text-sm">
                            {record.currency} {record.amount.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-800">
                              {record.paymentMethod}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {record.phoneOrTxnId}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-gold-500">
                            {record.referenceCode}
                          </td>
                          <td className="py-3.5 px-4">
                            {record.status === "confirmed" ? (
                              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Reconciled</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                <Clock className="w-3 h-3 text-amber-600" />
                                <span>Pending Match</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateGivingStatus(
                                  record.id,
                                  record.status === "confirmed"
                                    ? "pending-verification"
                                    : "confirmed",
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-[11px] transition-colors cursor-pointer"
                            >
                              {record.status === "confirmed"
                                ? "Mark Pending"
                                : "Mark Reconciled"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 2: EVENT PASSES & SUMMIT REGISTRATIONS
            ========================================================================= */}
        {activeTab === "events" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-mist-300 shadow-sm flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-bold text-forest-900 font-serif-title flex items-center space-x-2">
                  <Ticket className="w-5 h-5 text-gold-500" />
                  <span>Wisdom Summit & Church Event Passes</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Digital reservation list of registered attendees and issued
                  pass codes.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportToCSV(
                    eventRegistrations,
                    "Wisdom_Temple_Event_Registrations",
                  )
                }
                className="px-3.5 py-2 bg-mist-100 hover:bg-mist-200 text-forest-700 border border-mist-400 text-xs font-bold rounded-xl flex items-center space-x-1.5 cursor-pointer shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4 text-gold-500" />
                <span>Export Passes (.CSV)</span>
              </button>
            </div>

            {filteredRegistrations.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-mist-300 text-slate-500 text-xs">
                No event registrations found.
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-mist-300 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-mist-50 border-b border-mist-300 text-slate-600 uppercase font-mono text-[10px]">
                      <tr>
                        <th className="py-3 px-4">Date Registered</th>
                        <th className="py-3 px-4">Event Name</th>
                        <th className="py-3 px-4">Attendee Name</th>
                        <th className="py-3 px-4">Contact Phone</th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Seats Reserved</th>
                        <th className="py-3 px-4">Pass Code</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-mist-100">
                      {filteredRegistrations.map((reg) => (
                        <tr
                          key={reg.id}
                          className="hover:bg-mist-50 transition-colors"
                        >
                          <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                            {reg.dateRegistered}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-forest-900">
                            {reg.eventName}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-slate-900">
                            {reg.fullName}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-700">
                            {reg.phone}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {reg.email || "—"}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 font-mono font-bold text-[11px]">
                              {reg.attendeesCount} seat(s)
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-forest-700 bg-mist-100/60">
                            {reg.registrationCode}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 3: PRAYER ALTAR PETITIONS
            ========================================================================= */}
        {activeTab === "prayers" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-mist-300 shadow-sm flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-bold text-forest-900 font-serif-title flex items-center space-x-2">
                  <Heart className="w-5 h-5 text-gold-500" />
                  <span>Confidential Prayer Requests & Intercession</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Member and visitor petitions placed upon the altar for
                  pastoral and intercession team prayer.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportToCSV(prayerRequests, "Wisdom_Temple_Prayer_Petitions")
                }
                className="px-3.5 py-2 bg-mist-100 hover:bg-mist-200 text-forest-700 border border-mist-400 text-xs font-bold rounded-xl flex items-center space-x-1.5 cursor-pointer shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4 text-gold-500" />
                <span>Export Prayers (.CSV)</span>
              </button>
            </div>

            {filteredPrayers.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-mist-300 text-slate-500 text-xs">
                No prayer petitions found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPrayers.map((prayer) => (
                  <div
                    key={prayer.id}
                    className="bg-white rounded-3xl p-5 border border-mist-300 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-2">
                          <strong className="text-sm text-forest-900 font-bold">
                            {prayer.fullName}
                          </strong>
                          {prayer.isConfidential && (
                            <span className="px-2 py-0.5 bg-red-50 text-red-700 text-[10px] font-bold rounded-full border border-red-200">
                              Confidential
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
                          {prayer.dateSubmitted} • Category:{" "}
                          <strong className="text-forest-700">
                            {prayer.category}
                          </strong>
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          prayer.status === "prayed"
                            ? "bg-emerald-100 text-emerald-800"
                            : prayer.status === "new"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {prayer.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="p-3.5 bg-mist-50 rounded-2xl border border-mist-100 text-xs text-slate-800 leading-relaxed italic">
                      "{prayer.requestText}"
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <div className="text-slate-500 font-mono">
                        Phone: {prayer.phone || "N/A"}{" "}
                        {prayer.wantsFollowup && "• (Wants Call)"}
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePrayerStatus(
                              prayer.id,
                              prayer.status === "prayed" ? "new" : "prayed",
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-mist-100 hover:bg-mist-200 text-forest-700 font-bold transition-colors cursor-pointer"
                        >
                          {prayer.status === "prayed"
                            ? "Mark New"
                            : "Mark Prayed"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 4: GUEST VISITS & HOSTING
            ========================================================================= */}
        {activeTab === "visits" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-mist-300 shadow-sm flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-bold text-forest-900 font-serif-title flex items-center space-x-2">
                  <Users className="w-5 h-5 text-gold-500" />
                  <span>First-Time Guest Connect Plans</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Submissions from the "I'm New Here" plan-a-visit portal for
                  protocol and ushering teams.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportToCSV(visitPlans, "Wisdom_Temple_Visitor_Connect_Plans")
                }
                className="px-3.5 py-2 bg-mist-100 hover:bg-mist-200 text-forest-700 border border-mist-400 text-xs font-bold rounded-xl flex items-center space-x-1.5 cursor-pointer shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4 text-gold-500" />
                <span>Export Visitors (.CSV)</span>
              </button>
            </div>

            {filteredVisits.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-mist-300 text-slate-500 text-xs">
                No visitor connect cards found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredVisits.map((visit) => (
                  <div
                    key={visit.id}
                    className="bg-white rounded-3xl p-5 border border-mist-300 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <strong className="text-sm text-forest-900 font-bold block">
                          {visit.fullName}
                        </strong>
                        <span className="text-[11px] text-slate-400 font-mono">
                          Visiting: {visit.serviceDate} ({visit.serviceTime})
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold font-mono">
                        {visit.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 bg-slate-50 rounded-xl">
                        <span className="text-[10px] text-slate-400 uppercase font-mono block">
                          Party Size
                        </span>
                        <strong className="text-slate-800">
                          {visit.adultsCount} Adults, {visit.childrenCount} Kids
                        </strong>
                      </div>
                      <div className="p-2.5 bg-slate-50 rounded-xl">
                        <span className="text-[10px] text-slate-400 uppercase font-mono block">
                          Phone
                        </span>
                        <strong className="text-slate-800 font-mono">
                          {visit.phone}
                        </strong>
                      </div>
                    </div>

                    {visit.specialNeeds && (
                      <div className="text-[11px] text-slate-600 bg-gold-50 p-2.5 rounded-xl border border-gold-500/30">
                        <strong>Notes:</strong> {visit.specialNeeds}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="text-slate-400 font-mono">
                        Submitted: {visit.dateSubmitted}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateVisitStatus(
                            visit.id,
                            visit.status === "welcomed"
                              ? "planned"
                              : "welcomed",
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-mist-100 hover:bg-mist-200 text-forest-700 font-bold transition-colors cursor-pointer"
                      >
                        {visit.status === "welcomed"
                          ? "Mark Planned"
                          : "Mark Welcomed"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 5: INQUIRIES & MESSAGES
            ========================================================================= */}
        {activeTab === "messages" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-mist-300 shadow-sm flex flex-col sm:flex-row justify-between sm:items-center gap-4">
              <div>
                <h2 className="text-xl font-bold text-forest-900 font-serif-title flex items-center space-x-2">
                  <Mail className="w-5 h-5 text-gold-500" />
                  <span>General Church Inquiries & Messages</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Secretariat correspondence received via the website contact
                  form.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportToCSV(
                    contactMessages,
                    "Wisdom_Temple_Contact_Inquiries",
                  )
                }
                className="px-3.5 py-2 bg-mist-100 hover:bg-mist-200 text-forest-700 border border-mist-400 text-xs font-bold rounded-xl flex items-center space-x-1.5 cursor-pointer shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4 text-gold-500" />
                <span>Export Messages (.CSV)</span>
              </button>
            </div>

            {filteredMessages.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-mist-300 text-slate-500 text-xs">
                No contact messages found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="bg-white rounded-3xl p-5 border border-mist-300 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <strong className="text-sm text-forest-900 font-bold block">
                          {msg.fullName}
                        </strong>
                        <span className="text-[11px] text-slate-500 font-mono">
                          {msg.email} • {msg.phone}
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          msg.status === "replied"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {msg.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-forest-700">
                      Subject: {msg.subject}
                    </div>

                    <div className="p-3 bg-mist-50 rounded-2xl border border-mist-100 text-xs text-slate-700 leading-relaxed">
                      "{msg.message}"
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="text-slate-400 font-mono">
                        {msg.dateSubmitted}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateMessageStatus(
                            msg.id,
                            msg.status === "replied" ? "unread" : "replied",
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors cursor-pointer"
                      >
                        {msg.status === "replied"
                          ? "Mark Unread"
                          : "Mark Replied"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB 6: STAFF & DELEGATED ACCESS CONTROL ("ANYONE THEY PUT IN CHARGE")
            ========================================================================= */}
        {activeTab === "staff" && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-mist-300 shadow-sm flex flex-col md:flex-row justify-between md:items-center gap-4">
              <div>
                <div className="flex items-center space-x-2 text-forest-700 font-mono text-xs font-bold uppercase mb-1">
                  <Shield className="w-4 h-4 text-gold-500" />
                  <span>Staff accounts</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-forest-900 font-serif-title">
                  Who can sign in to the staff portal
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
                  New staff request access at <strong className="font-semibold text-forest-900">/staff</strong> (or the
                  “Staff login” link at the bottom of every page). Approve the people you know, give
                  each one the role they need, and reset passwords here when someone forgets theirs.
                </p>
              </div>

              <div className="flex items-center space-x-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(true)}
                  className="px-4 py-2.5 bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs rounded-xl shadow-md flex items-center space-x-2 transition-colors cursor-pointer border border-gold-500/40"
                >
                  <UserPlus className="w-4 h-4 text-gold-300" />
                  <span>Add staff member</span>
                </button>
              </div>
            </div>

            {issuedPassword && (
              <div role="status" className="bg-gold-50 border border-gold-300 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                <div className="text-sm text-forest-900 leading-relaxed">
                  <strong className="block font-semibold">Temporary password for {issuedPassword.name}</strong>
                  Pass it on in person or by phone. It is shown only once, and they'll choose their own when they sign in.
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <code className="px-3 py-2 rounded-xl bg-white border border-gold-300 font-mono text-base text-forest-950 select-all">
                    {issuedPassword.password}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(issuedPassword.password);
                      notify("success", "Copied.");
                    }}
                    className="px-3 py-2 rounded-xl bg-forest-900 text-white text-xs font-bold cursor-pointer"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => setIssuedPassword(null)}
                    aria-label="Dismiss"
                    className="w-9 h-9 rounded-xl hover:bg-gold-100 flex items-center justify-center text-forest-900 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Requests waiting for a decision */}
            {filteredStaff.some((staff) => staff.pending) && (
              <div className="bg-white rounded-3xl border-2 border-gold-400 p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-forest-900 font-serif-title">
                    Waiting for your approval
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Only approve people you know serve at Wisdom Temple. Check the role before you approve.
                  </p>
                </div>
                <div className="divide-y divide-mist-200">
                  {filteredStaff
                    .filter((staff) => staff.pending)
                    .map((staff) => (
                      <PendingStaffRow
                        key={staff.id}
                        staff={staff}
                        onApprove={(role) => handleApproveStaff(staff, role)}
                        onDecline={() => handleRemoveStaff(staff.id)}
                      />
                    ))}
                </div>
              </div>
            )}

            {/* Everyone with an account */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStaff
                .filter((staff) => !staff.pending)
                .map((staff) => {
                  const isSelf = staff.id === currentStaff.id;
                  const locked = Boolean(staff.lockedUntil && Date.parse(staff.lockedUntil) > Date.now());
                  const status = !staff.isActive
                    ? { label: "Suspended", style: "bg-red-100 text-red-800" }
                    : locked
                      ? { label: "Locked", style: "bg-amber-100 text-amber-900" }
                      : staff.mustChangePassword
                        ? { label: "Temporary password", style: "bg-gold-100 text-forest-900" }
                        : { label: "Active", style: "bg-emerald-100 text-emerald-800" };
                  return (
                    <div
                      key={staff.id}
                      className={`bg-white rounded-3xl p-5 border shadow-sm space-y-4 ${
                        staff.isActive ? "border-mist-300" : "border-red-200 bg-red-50/20"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <strong className="text-base font-bold text-forest-900 block">
                            {staff.name}
                            {isSelf && <span className="ml-1.5 text-xs font-semibold text-slate-500">(you)</span>}
                          </strong>
                          <span className="text-[11px] text-slate-500 font-mono mt-0.5 block truncate">
                            {staff.email}
                          </span>
                        </div>
                        <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${status.style}`}>
                          {status.label}
                        </span>
                      </div>

                      <label className="block text-[11px] text-slate-500">
                        Role
                        <select
                          value={staff.role}
                          disabled={isSelf}
                          onChange={(e) => handleChangeRole(staff, e.target.value as StaffRole)}
                          className="mt-1 w-full px-3 py-2 bg-mist-50 border border-mist-300 rounded-xl text-sm text-forest-900 disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-gold-500"
                        >
                          {STAFF_ROLE_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <dl className="p-3 bg-mist-50 rounded-2xl border border-mist-100 space-y-1.5 text-[11px] text-slate-500">
                        {staff.department && (
                          <div className="flex justify-between gap-3">
                            <dt>Department</dt>
                            <dd className="text-slate-700 text-right">{staff.department}</dd>
                          </div>
                        )}
                        <div className="flex justify-between gap-3">
                          <dt>Phone</dt>
                          <dd className="font-mono text-slate-700">{staff.phone || "—"}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>Last signed in</dt>
                          <dd className="font-mono text-slate-700">
                            {staff.lastLogin ? new Date(staff.lastLogin).toLocaleString() : "Never"}
                          </dd>
                        </div>
                      </dl>

                      <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 text-[11px] font-semibold">
                        {locked && (
                          <button type="button" onClick={() => handleUnlockStaff(staff)} className="text-amber-800 hover:text-amber-950 cursor-pointer">
                            Unlock
                          </button>
                        )}
                        {!isSelf && (
                          <button type="button" onClick={() => handleResetPassword(staff)} className="text-forest-800 hover:text-forest-950 cursor-pointer">
                            Reset password
                          </button>
                        )}
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleToggleStaffActive(staff.id)}
                            className={`cursor-pointer ${staff.isActive ? "text-amber-700 hover:text-amber-900" : "text-emerald-700 hover:text-emerald-900"}`}
                          >
                            {staff.isActive ? "Suspend" : "Reactivate"}
                          </button>
                        )}
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleRemoveStaff(staff.id)}
                            className="ml-auto text-red-600 hover:text-red-800 cursor-pointer flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Role Permissions Reference Card */}
            <div className="bg-forest-900 rounded-3xl p-6 text-white border border-forest-600 space-y-4">
              <div className="flex items-center space-x-2 text-gold-300 text-xs font-mono font-bold uppercase">
                <Shield className="w-4 h-4 text-gold-500" />
                <span>ROLE DELEGATION & PERMISSIONS HIERARCHY</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-forest-850 border border-forest-700">
                  <strong className="text-gold-300 block font-mono">
                    1. Head Administrator (Senior Pastor)
                  </strong>
                  <p className="text-[11px] text-emerald-200/80 mt-1 leading-relaxed">
                    Full ecclesiastical authority: manage staff, export all
                    church records, oversee treasury, alter altar prayer
                    petitions.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-forest-850 border border-forest-700">
                  <strong className="text-gold-300 block font-mono">
                    2. Treasury & Accounts (Finance Officer)
                  </strong>
                  <p className="text-[11px] text-emerald-200/80 mt-1 leading-relaxed">
                    Reconciles FirstFruit seeds, tithes, and offerings against
                    MTN Mobile Money and CBG bank statements.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-forest-850 border border-forest-700">
                  <strong className="text-gold-300 block font-mono">
                    3. Pastoral Intercession (Prayer Lead)
                  </strong>
                  <p className="text-[11px] text-emerald-200/80 mt-1 leading-relaxed">
                    Access to altar petitions and confidential prayer requests
                    for pastoral care and intercession nights.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-forest-850 border border-forest-700">
                  <strong className="text-gold-300 block font-mono">
                    4. Secretariat & Front Desk
                  </strong>
                  <p className="text-[11px] text-emerald-200/80 mt-1 leading-relaxed">
                    Monitors website inquiries, Wisdom Summit event
                    reservations, and general church correspondence.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-forest-850 border border-forest-700">
                  <strong className="text-gold-300 block font-mono">
                    5. Protocol & Ushers Directorate
                  </strong>
                  <p className="text-[11px] text-emerald-200/80 mt-1 leading-relaxed">
                    Manages "I'm New Here" guest visit plans, seating
                    preparations, and special accommodations.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 7: BANNERS & CARD MEDIA MANAGER
            ========================================================================= */}
        {activeTab === "banners" && (
          <AdminBannerManager onNavigate={onNavigate} />
        )}

        {activeTab === "albums" && <AdminAlbumManager />}

        {/* =========================================================================
            TAB 8: SITE WRITINGS & COPY MANAGER
            ========================================================================= */}
        {activeTab === "content" && (
          <AdminContentManager onNavigate={onNavigate} />
        )}
      </div>

      {/* =========================================================================
          MODAL: APPOINT NEW AUTHORIZED STAFF
          ========================================================================= */}
      {showAddStaffModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-mist-300 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-mist-100">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-full bg-forest-900 text-gold-300 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-forest-900 font-serif-title">
                    Appoint Authorized Staff
                  </h3>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Grant administrative portal access
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddStaffModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="space-y-4 text-xs">
              <div>
                <label className="block text-forest-900 font-semibold uppercase mb-1">
                  Full Name & Title *
                </label>
                <input
                  type="text"
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="e.g. Deacon Kwame Osei"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-forest-900 font-semibold uppercase mb-1">
                    Official Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={newStaffEmail}
                    onChange={(e) => setNewStaffEmail(e.target.value)}
                    placeholder="k.osei@wisdomtemple.org"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                  />
                </div>
                <div>
                  <label className="block text-forest-900 font-semibold uppercase mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={newStaffPhone}
                    onChange={(e) => setNewStaffPhone(e.target.value)}
                    placeholder="+233 24 000 0000"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-forest-900 font-semibold uppercase mb-1">
                    Assigned Role *
                  </label>
                  <select
                    value={newStaffRole}
                    onChange={(e) =>
                      setNewStaffRole(e.target.value as StaffRole)
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
                  >
                    <option value="super-admin">
                      Head Administrator (Full Access)
                    </option>
                    <option value="finance">Treasury & Accounts Officer</option>
                    <option value="secretariat">
                      Secretariat & Correspondence
                    </option>
                    <option value="pastoral">
                      Pastoral Care & Prayer Lead
                    </option>
                    <option value="protocol">Protocol & Guest Reception</option>
                  </select>
                </div>
                <div>
                  <label className="block text-forest-900 font-semibold uppercase mb-1">
                    Temporary password *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={newStaffPasscode}
                      onChange={(e) => setNewStaffPasscode(e.target.value)}
                      className="min-w-0 flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setNewStaffPasscode(generateTemporaryPassword())}
                      className="px-3 rounded-xl border border-slate-200 text-forest-900 font-semibold hover:bg-slate-100 cursor-pointer"
                    >
                      Generate
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-[12px] text-slate-500 leading-relaxed">
                Give them this password in person or by phone. They'll be asked to
                choose their own the first time they sign in.
              </p>

              <div className="pt-3 flex items-center space-x-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(false)}
                  className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-xl bg-forest-900 hover:bg-forest-800 text-white font-bold transition-[background-color,border-color,color,box-shadow,opacity,transform] shadow-md cursor-pointer border border-gold-500/40"
                >
                  Confirm Appointment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: GUIDE FOR DATA EXTRACTION
          ========================================================================= */}
      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-mist-300 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-mist-100">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-full bg-forest-900 text-gold-300 flex items-center justify-center">
                  <Shield className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-forest-900 font-serif-title">
                  Staff Portal & Access Guide
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <div className="flex items-start space-x-3">
                <span className="w-6 h-6 rounded-full bg-forest-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  1
                </span>
                <div>
                  <strong className="text-forest-900 block">
                    Restricted Access Control:
                  </strong>
                  <span>
                    This portal is completely hidden from regular members. Only
                    appointed staff with recognized credentials and security
                    PINs can unlock it.
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <span className="w-6 h-6 rounded-full bg-forest-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  2
                </span>
                <div>
                  <strong className="text-forest-900 block">
                    Delegating Access ("Anyone Put in Charge"):
                  </strong>
                  <span>
                    Under the <strong>Staff & Access Control</strong> tab, the
                    Head Administrator can appoint new officers (e.g. Treasury
                    Officer, Intercession Lead, Secretariat) and assign
                    customized PINs.
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <span className="w-6 h-6 rounded-full bg-forest-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  3
                </span>
                <div>
                  <strong className="text-forest-900 block">
                    1-Click CSV / Excel Export:
                  </strong>
                  <span>
                    Click <strong>"Export to CSV"</strong> on any tab to
                    download an offline spreadsheet for Microsoft Excel or
                    Google Sheets.
                  </span>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <span className="w-6 h-6 rounded-full bg-forest-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  4
                </span>
                <div>
                  <strong className="text-forest-900 block">
                    Locking the Portal:
                  </strong>
                  <span>
                    When you finish your administrative duties, click{" "}
                    <strong>"Lock Portal"</strong> at the top right to
                    immediately lock the session.
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-3 bg-forest-900 hover:bg-forest-800 text-white font-bold text-xs rounded-xl shadow cursor-pointer transition-[background-color,border-color,color,box-shadow,opacity,transform]"
              >
                Understood, Return to Portal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
