const { useEffect, useMemo, useState } = React;
const h = React.createElement;

const AREAS = [
  {
    name: "Freedom Clean",
    key: "freedom",
    color: "bg-freedom",
    text: "text-emerald-700",
    border: "border-emerald-200",
    tint: "bg-emerald-50 text-emerald-800 border-emerald-100",
    soft: "from-emerald-50 to-white",
  },
  {
    name: "Studio AI Creator",
    key: "studio",
    color: "bg-studio",
    text: "text-violet-700",
    border: "border-violet-200",
    tint: "bg-violet-50 text-violet-800 border-violet-100",
    soft: "from-violet-50 to-white",
  },
  {
    name: "AXIOMA",
    key: "axioma",
    color: "bg-axioma",
    text: "text-blue-800",
    border: "border-blue-200",
    tint: "bg-blue-50 text-blue-800 border-blue-100",
    soft: "from-blue-50 to-white",
  },
];

const STATUSES = ["New", "In Progress", "Done", "Declined", "Postponed"];
const PRIORITIES = ["High", "Medium", "Low"];
const RECURRENCE = ["None", "Daily", "Weekly", "Monthly"];
const STORAGE_KEY = "business-task-dashboard-v1";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "D" },
  { id: "calendar", label: "Calendar", icon: "C" },
  { id: "tasks", label: "Tasks", icon: "T" },
  { id: "recurring", label: "Recurring Tasks", icon: "R" },
  { id: "ideas", label: "Ideas", icon: "I" },
  { id: "reports", label: "Reports", icon: "P" },
];

const seedTasks = [
  {
    id: crypto.randomUUID(),
    title: "Confirm weekly cleaning route",
    area: "Freedom Clean",
    status: "In Progress",
    priority: "High",
    dueDate: todayPlus(1),
    dueTime: "09:30",
    reminder10: false,
    recurrence: "Weekly",
    notes: "Review team coverage and customer timing.",
    isIdea: false,
  },
  {
    id: crypto.randomUUID(),
    title: "Draft AI content product ladder",
    area: "Studio AI Creator",
    status: "New",
    priority: "Medium",
    dueDate: todayPlus(3),
    dueTime: "14:30",
    reminder10: false,
    recurrence: "None",
    notes: "Include starter, pro, and VIP creation offers.",
    isIdea: false,
  },
  {
    id: crypto.randomUUID(),
    title: "Map AXIOMA client onboarding checklist",
    area: "AXIOMA",
    status: "Postponed",
    priority: "Low",
    dueDate: todayPlus(8),
    dueTime: "",
    reminder10: false,
    recurrence: "Monthly",
    notes: "Turn repeated admin steps into a clean template.",
    isIdea: false,
  },
  {
    id: crypto.randomUUID(),
    title: "Create shared SOP library",
    area: "AXIOMA",
    status: "New",
    priority: "Medium",
    dueDate: "",
    dueTime: "",
    reminder10: false,
    recurrence: "None",
    notes: "Idea backlog item for standard operating procedures.",
    isIdea: true,
  },
];

function todayPlus(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localIso(date);
}

function localIso(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todayIso() {
  return todayPlus(0);
}

function normalizeTask(task) {
  return {
    ...blankTask(),
    ...task,
    dueTime: task.dueTime || "",
    reminder10: Boolean(task.reminder10 && task.dueDate && task.dueTime),
  };
}

function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return (a.title || "").localeCompare(b.title || "");
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    const dateCompare = a.dueDate.localeCompare(b.dueDate);
    if (dateCompare !== 0) return dateCompare;
    if (a.dueTime && !b.dueTime) return -1;
    if (!a.dueTime && b.dueTime) return 1;
    return (a.dueTime || "99:99").localeCompare(b.dueTime || "99:99");
  });
}

function compareTasks(a, b) {
  return sortTasks([a, b])[0].id === a.id ? -1 : 1;
}

function blankTask() {
  return {
    id: "",
    title: "",
    area: AREAS[0].name,
    status: "New",
    priority: "Medium",
    dueDate: todayPlus(0),
    dueTime: "",
    reminder10: false,
    recurrence: "None",
    notes: "",
    isIdea: false,
  };
}

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

function App() {
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved).map(normalizeTask) : seedTasks.map(normalizeTask);
  });
  const [form, setForm] = useState(blankTask());
  const [editingId, setEditingId] = useState(null);
  const [activeArea, setActiveArea] = useState("All");
  const [activeStatus, setActiveStatus] = useState("All");
  const [view, setView] = useState("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(() => (
    "Notification" in window ? Notification.permission : "unsupported"
  ));
  const [inAppAlerts, setInAppAlerts] = useState([]);
  const [sentReminders, setSentReminders] = useState({});

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      tasks.forEach((task) => {
        if (!shouldScheduleReminder(task)) return;
        const reminderAt = getTaskDateTime(task).getTime() - 10 * 60 * 1000;
        const key = `${task.id}-${task.dueDate}-${task.dueTime}`;
        if (sentReminders[key]) return;
        if (now >= reminderAt && now < reminderAt + 60 * 1000) {
          sendReminder(task, notificationPermission, setInAppAlerts);
          setSentReminders((current) => ({ ...current, [key]: true }));
        }
      });
    }, 30000);
    return () => window.clearInterval(interval);
  }, [tasks, notificationPermission, sentReminders]);

  const visibleTasks = useMemo(() => {
    return tasks.filter((task) => {
      const areaMatch = activeArea === "All" || task.area === activeArea;
      const statusMatch = activeStatus === "All" || task.status === activeStatus;
      return areaMatch && statusMatch;
    });
  }, [tasks, activeArea, activeStatus]);

  const activeTasks = sortTasks(visibleTasks.filter((task) => !task.isIdea));
  const ideas = sortTasks(visibleTasks.filter((task) => task.isIdea));
  const doneCount = tasks.filter((task) => task.status === "Done").length;
  const highPriority = tasks.filter((task) => task.priority === "High" && task.status !== "Done").length;
  const recurring = tasks.filter((task) => task.recurrence !== "None").length;
  const pending = tasks.filter((task) => !["Done", "Declined"].includes(task.status)).length;
  const focusTasks = sortTasks(tasks.filter((task) => (
    !task.isIdea &&
    !["Done", "Declined"].includes(task.status) &&
    (task.priority === "High" || task.dueDate === todayIso())
  )));

  function saveTask(event) {
    event.preventDefault();
    if (!form.title.trim()) return;

    const payload = {
      ...form,
      title: form.title.trim(),
      notes: form.notes.trim(),
      dueTime: form.dueTime || "",
      reminder10: Boolean(form.reminder10 && form.dueDate && form.dueTime),
      id: editingId || crypto.randomUUID(),
    };

    setTasks((current) => editingId
      ? current.map((task) => task.id === editingId ? payload : task)
      : [payload, ...current]
    );
    setForm(blankTask());
    setEditingId(null);
  }

  function editTask(task) {
    setForm(normalizeTask(task));
    setEditingId(task.id);
    setView("dashboard");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteTask(id) {
    setTasks((current) => current.filter((task) => task.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setForm(blankTask());
    }
  }

  function duplicateTask(task) {
    setTasks((current) => [{
      ...task,
      id: crypto.randomUUID(),
      title: `${task.title} copy`,
      status: "New",
    }, ...current]);
  }

  function updateStatus(id, status) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, status } : task));
  }

  function requestReminderPermission() {
    if (!("Notification" in window)) {
      setNotificationPermission("unsupported");
      return;
    }
    if (Notification.permission === "default") {
      Notification.requestPermission().then((permission) => {
        setNotificationPermission(permission);
        if (permission !== "granted") {
          setInAppAlerts((current) => [{
            id: crypto.randomUUID(),
            text: "Browser notifications are not enabled. Reminder alerts will appear inside the dashboard while it is open.",
          }, ...current].slice(0, 3));
        }
      });
      return;
    }
    setNotificationPermission(Notification.permission);
  }

  function exportCsv() {
    const headers = ["Title", "Area", "Status", "Priority", "Due Date", "Time", "Reminder 10 Min Before", "Recurrence", "Type", "Notes"];
    const rows = tasks.map((task) => [
      task.title,
      task.area,
      task.status,
      task.priority,
      task.dueDate,
      task.dueTime || "",
      task.reminder10 ? "Yes" : "No",
      task.recurrence,
      task.isIdea ? "Idea" : "Task",
      task.notes,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value || "").replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "business-tasks.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const taskActions = { editTask, deleteTask, duplicateTask, updateStatus };
  const currentTitle = NAV_ITEMS.find((item) => item.id === view)?.label || "Dashboard";

  if (view === "focus") {
    return h(FocusMode, { tasks: focusTasks, taskActions, setView });
  }

  return h("main", { className: "min-h-screen bg-[linear-gradient(135deg,#fff7fb_0%,#f6f9ff_42%,#eefaf6_100%)] text-ink" },
    h("div", { className: "flex min-h-screen flex-col lg:flex-row" },
      h(Sidebar, { view, setView, tasks, collapsed: sidebarCollapsed, setCollapsed: setSidebarCollapsed }),
      h("div", { className: "min-w-0 flex-1" },
        h(TopHeader, { currentTitle, pending, exportCsv, setView }),
        h(AlertStack, { alerts: inAppAlerts, dismiss: (id) => setInAppAlerts((current) => current.filter((alert) => alert.id !== id)) }),
        h("section", { className: "mx-auto max-w-[1500px] px-4 py-8 sm:px-6 lg:px-10" },
          view === "dashboard"
            ? h(DashboardPage, {
              form,
              setForm,
              editingId,
              saveTask,
              cancelEdit: () => { setEditingId(null); setForm(blankTask()); },
              requestReminderPermission,
              tasks,
              focusTasks,
              taskActions,
              metrics: { total: tasks.length, doneCount, highPriority, recurring, pending },
              setView,
            })
            : h("div", { className: "space-y-8" },
              h(Filters, { activeArea, setActiveArea, activeStatus, setActiveStatus }),
              h(MainView, { view, activeTasks, ideas, tasks, exportCsv, taskActions })
            )
        )
      )
    )
  );
}

function Sidebar({ view, setView, tasks, collapsed, setCollapsed }) {
  return h("aside", { className: cx("border-b border-white/70 bg-white/78 px-4 py-4 shadow-[0_20px_60px_rgba(39,57,86,0.08)] backdrop-blur transition-all duration-300 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r lg:px-5 lg:py-6", collapsed ? "lg:w-24" : "lg:w-72") },
    h("div", { className: cx("mb-7 flex items-center gap-3", collapsed && "lg:justify-center") },
      h("div", { className: "flex h-11 w-11 items-center justify-center rounded-md bg-ink text-sm font-black text-white shadow-soft" }, "BC"),
      !collapsed && h("div", { className: "transition-opacity duration-200" },
        h("p", { className: "text-sm font-bold text-slate-500" }, "Founder HQ"),
        h("h2", { className: "text-lg font-black" }, "Command Center")
      )
    ),
    h("button", {
      type: "button",
      onClick: () => setCollapsed(!collapsed),
      className: cx("mb-5 flex w-full items-center rounded-md border border-white bg-white/80 px-3 py-2 text-sm font-black text-slate-600 shadow-sm transition hover:bg-white", collapsed ? "justify-center" : "justify-between")
    },
      h("span", null, collapsed ? ">" : "Collapse"),
      !collapsed && h("span", { className: "text-slate-400" }, "<")
    ),
    h("nav", { className: "grid gap-2 sm:grid-cols-3 lg:grid-cols-1" },
      NAV_ITEMS.map((item) => h("button", {
        key: item.id,
        type: "button",
        onClick: () => setView(item.id),
        className: cx(
          "flex items-center rounded-md px-4 py-3 text-left text-sm font-bold transition",
          collapsed ? "justify-center lg:px-3" : "justify-between",
          view === item.id
            ? "bg-ink text-white shadow-soft"
            : "text-slate-600 hover:bg-white hover:text-ink hover:shadow-sm"
        )
      },
        h("span", { className: "flex items-center gap-3" },
          h("span", { className: cx("flex h-7 w-7 items-center justify-center rounded-md text-xs font-black", view === item.id ? "bg-white/15 text-white" : "bg-white text-slate-500") }, item.icon),
          !collapsed && h("span", null, item.label)
        ),
        !collapsed && h("span", { className: cx("rounded-full px-2 py-0.5 text-xs", view === item.id ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500") }, navCount(item.id, tasks))
      ))
    ),
    !collapsed && h("div", { className: "mt-8 hidden rounded-lg border border-white bg-gradient-to-br from-rose-50 via-white to-emerald-50 p-5 shadow-soft lg:block" },
      h("p", { className: "text-sm font-black text-ink" }, "Today focus"),
      h("p", { className: "mt-2 text-sm leading-6 text-slate-600" }, "Resolve the most important work, keep postponed items visible, and protect your idea flow.")
    )
  );
}

function navCount(id, tasks) {
  if (id === "calendar") return tasks.filter((task) => task.dueDate && !task.isIdea).length;
  if (id === "tasks") return tasks.filter((task) => !task.isIdea).length;
  if (id === "recurring") return tasks.filter((task) => task.recurrence !== "None").length;
  if (id === "ideas") return tasks.filter((task) => task.isIdea).length;
  if (id === "reports") return "CSV";
  return tasks.length;
}

function TopHeader({ currentTitle, pending, exportCsv, setView }) {
  return h("header", { className: "border-b border-white/70 bg-white/65 backdrop-blur" },
    h("div", { className: "mx-auto flex max-w-[1500px] flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8" },
      h("div", null,
        h("p", { className: "text-sm font-bold text-slate-500" }, currentTitle),
        h("h1", { className: "mt-1 text-3xl font-black leading-tight text-ink sm:text-4xl" }, "Business Command Center"),
        h("p", { className: "mt-2 text-sm font-semibold text-slate-500" }, "Freedom Clean \u00b7 Studio AI Creator \u00b7 AXIOMA")
      ),
      h("div", { className: "flex flex-wrap items-center gap-3" },
        h("button", { type: "button", onClick: () => setView("focus"), className: "rounded-md border border-white bg-white/80 px-4 py-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:bg-white hover:shadow-soft" },
          h("p", { className: "text-xs font-bold text-slate-500" }, "Open focus"),
          h("p", { className: "text-2xl font-black" }, pending)
        ),
        h(Button, { onClick: exportCsv, variant: "dark" }, "Export CSV")
      )
    )
  );
}

function AlertStack({ alerts, dismiss }) {
  if (!alerts.length) return null;
  return h("div", { className: "mx-auto max-w-[1500px] px-4 pt-4 sm:px-6 lg:px-10" },
    h("div", { className: "space-y-2" },
      alerts.map((alert) => h("div", { key: alert.id, className: "flex items-center justify-between gap-3 rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800 shadow-sm" },
        h("span", null, alert.text),
        h("button", { type: "button", onClick: () => dismiss(alert.id), className: "rounded-md px-2 py-1 text-xs font-black hover:bg-amber-100" }, "Dismiss")
      ))
    )
  );
}

function DashboardPage({ form, setForm, editingId, saveTask, cancelEdit, requestReminderPermission, tasks, focusTasks, taskActions, metrics, setView }) {
  return h("div", { className: "space-y-10" },
    h("section", { className: "grid gap-6 xl:grid-cols-[minmax(0,1fr)_410px]" },
      h("div", { className: "space-y-8" },
        h(Overview, { ...metrics, setView }),
        h("section", { className: "rounded-lg border border-white bg-white/84 p-6 shadow-soft backdrop-blur" },
          h("div", { className: "mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between" },
            h("div", null,
              h("p", { className: "text-sm font-black text-rose-500" }, "Today / high priority"),
              h("h2", { className: "text-2xl font-black" }, "Focus tasks")
            ),
            h(Button, { onClick: () => setView("focus") }, "Open focus")
          ),
          focusTasks.length
            ? h(TaskCardList, { tasks: focusTasks.slice(0, 5), taskActions, compact: true })
            : h(EmptyState, { text: "No urgent tasks right now. Keep the day spacious." })
        ),
        h("div", { className: "h-1" })
      ),
      h(TaskForm, { form, setForm, editingId, saveTask, cancelEdit, requestReminderPermission })
    )
  );
}

function MainView({ view, activeTasks, ideas, tasks, exportCsv, taskActions }) {
  if (view === "calendar") return h(CalendarView, { tasks: activeTasks, taskActions });
  if (view === "tasks") return h(TaskListView, { title: "All tasks", tasks: activeTasks, taskActions });
  if (view === "recurring") return h(TaskListView, { title: "Recurring tasks", tasks: activeTasks.filter((task) => task.recurrence !== "None"), taskActions });
  if (view === "ideas") return h(IdeaView, { ideas, taskActions });
  if (view === "reports") return h(ReportsView, { tasks, exportCsv });
  return h(DashboardView, { activeTasks, ideas, taskActions });
}

function Button({ children, onClick, active, variant = "light", type = "button" }) {
  return h("button", {
    type,
    onClick,
    className: cx(
      "rounded-md border px-4 py-2.5 text-sm font-black transition focus:outline-none focus:ring-4 focus:ring-slate-200",
      variant === "dark"
        ? "border-ink bg-ink text-white shadow-soft hover:bg-slate-700"
        : active
          ? "border-ink bg-ink text-white shadow-soft"
          : "border-white bg-white/85 text-slate-700 shadow-sm hover:border-slate-200 hover:bg-white"
    )
  }, children);
}

function TaskForm({ form, setForm, editingId, saveTask, cancelEdit, requestReminderPermission }) {
  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  return h("form", { onSubmit: saveTask, className: "h-fit rounded-lg border border-white bg-white/82 p-5 shadow-soft backdrop-blur lg:sticky lg:top-6" },
    h("div", { className: "mb-5 rounded-lg bg-gradient-to-br from-white to-rose-50 p-4" },
      h("p", { className: "text-xs font-black uppercase text-rose-500" }, editingId ? "Currently editing" : "Quick capture"),
      h("h2", { className: "mt-1 text-2xl font-black" }, editingId ? "Edit task" : "Create task"),
      h("p", { className: "mt-2 text-sm leading-6 text-slate-500" }, "Add tasks or capture ideas for any business area.")
    ),
    h(Field, { label: "Title" },
      h("input", { className: inputClass(), value: form.title, onChange: (e) => setField("title", e.target.value), placeholder: "What needs to happen?" })
    ),
    h("div", { className: "grid gap-4 sm:grid-cols-2" },
      h(Field, { label: "Business area" }, h(Select, { value: form.area, onChange: (e) => setField("area", e.target.value), options: AREAS.map((area) => area.name) })),
      h(Field, { label: "Status" }, h(Select, { value: form.status, onChange: (e) => setField("status", e.target.value), options: STATUSES }))
    ),
    h("div", { className: "grid gap-4 sm:grid-cols-3" },
      h(Field, { label: "Priority" }, h(Select, { value: form.priority, onChange: (e) => setField("priority", e.target.value), options: PRIORITIES })),
      h(Field, { label: "Due date" }, h("input", { type: "date", className: inputClass(), value: form.dueDate, onChange: (e) => setField("dueDate", e.target.value) })),
      h(Field, { label: "Time" }, h("input", { type: "time", className: inputClass(), value: form.dueTime || "", onChange: (e) => setField("dueTime", e.target.value) }))
    ),
    h("label", { className: cx("mb-4 flex items-center gap-3 rounded-md border px-4 py-3 text-sm font-bold shadow-sm", form.dueDate && form.dueTime ? "border-white bg-slate-50/90 text-slate-700" : "border-slate-100 bg-slate-50/60 text-slate-400") },
      h("input", {
        type: "checkbox",
        checked: Boolean(form.reminder10 && form.dueDate && form.dueTime),
        disabled: !(form.dueDate && form.dueTime),
        onChange: (e) => {
          setField("reminder10", e.target.checked);
          if (e.target.checked) requestReminderPermission();
        },
        className: "h-4 w-4 rounded border-slate-300 accent-ink disabled:opacity-40"
      }),
      "Reminder 10 min before"
    ),
    h(Field, { label: "Recurring" }, h(Select, { value: form.recurrence, onChange: (e) => setField("recurrence", e.target.value), options: RECURRENCE })),
    h(Field, { label: "Notes" },
      h("textarea", { className: cx(inputClass(), "min-h-28 resize-y leading-6"), value: form.notes, onChange: (e) => setField("notes", e.target.value), placeholder: "Add context, links, or next steps." })
    ),
    h("label", { className: "mb-5 flex items-center gap-3 rounded-md border border-white bg-slate-50/90 px-4 py-3 text-sm font-bold text-slate-700 shadow-sm" },
      h("input", { type: "checkbox", checked: form.isIdea, onChange: (e) => setField("isIdea", e.target.checked), className: "h-4 w-4 rounded border-slate-300 accent-ink" }),
      "Save in idea backlog"
    ),
    h("div", { className: "flex flex-wrap gap-2" },
      h(Button, { type: "submit", variant: "dark" }, editingId ? "Save changes" : "Add task"),
      editingId && h(Button, { onClick: cancelEdit }, "Cancel")
    )
  );
}

function Field({ label, children }) {
  return h("label", { className: "mb-4 block" },
    h("span", { className: "mb-1.5 block text-sm font-black text-slate-600" }, label),
    children
  );
}

function Select({ value, onChange, options }) {
  return h("select", { value, onChange, className: inputClass() },
    options.map((option) => h("option", { key: option, value: option }, option))
  );
}

function inputClass() {
  return "w-full rounded-md border border-slate-200 bg-white/95 px-4 py-3 text-sm font-semibold outline-none transition placeholder:text-slate-400 focus:border-ink focus:ring-4 focus:ring-slate-200";
}

function Overview({ total, doneCount, highPriority, recurring, pending, setView }) {
  const stats = [
    ["Total items", total, "bg-white"],
    ["Open focus", pending, "bg-rose-50"],
    ["Completed", doneCount, "bg-emerald-50"],
    ["High priority", highPriority, "bg-amber-50"],
    ["Recurring", recurring, "bg-indigo-50"],
  ];
  return h("section", { className: "grid gap-3 sm:grid-cols-2 xl:grid-cols-5" },
    stats.map(([label, value, bg]) => h("button", {
      key: label,
      type: "button",
      onClick: label === "Open focus" ? () => setView("focus") : undefined,
      className: cx("rounded-lg border border-white p-5 text-left shadow-soft transition hover:-translate-y-0.5 hover:shadow-[0_18px_50px_rgba(36,48,75,0.12)]", bg)
    },
      h("p", { className: "text-sm font-black text-slate-500" }, label),
      h("p", { className: "mt-2 text-4xl font-black" }, value)
    ))
  );
}

function AreaPulse({ tasks }) {
  return h("section", { className: "grid gap-4 xl:grid-cols-3" },
    AREAS.map((area) => {
      const areaTasks = tasks.filter((task) => task.area === area.name);
      const done = areaTasks.filter((task) => task.status === "Done").length;
      const open = areaTasks.filter((task) => !["Done", "Declined"].includes(task.status)).length;
      const pct = areaTasks.length ? Math.round((done / areaTasks.length) * 100) : 0;
      return h("article", { key: area.name, className: cx("overflow-hidden rounded-lg border border-white bg-gradient-to-br p-5 shadow-soft", area.soft) },
        h("div", { className: "flex items-start justify-between gap-3" },
          h("div", null,
            h("div", { className: cx("mb-3 h-2 w-16 rounded-full", area.color) }),
            h("h3", { className: "text-lg font-black" }, area.name),
            h("p", { className: "mt-1 text-sm font-semibold text-slate-500" }, `${open} open tasks`)
          ),
          h("span", { className: cx("rounded-md border px-3 py-1 text-sm font-black", area.tint) }, `${pct}% done`)
        )
      );
    })
  );
}

function Filters({ activeArea, setActiveArea, activeStatus, setActiveStatus }) {
  return h("section", { className: "rounded-lg border border-white bg-white/82 p-4 shadow-soft backdrop-blur" },
    h("div", { className: "flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between" },
      h("div", { className: "flex flex-wrap gap-2" },
        ["All", ...AREAS.map((area) => area.name)].map((area) => h(Button, { key: area, active: activeArea === area, onClick: () => setActiveArea(area) }, area))
      ),
      h("select", { value: activeStatus, onChange: (e) => setActiveStatus(e.target.value), className: cx(inputClass(), "xl:w-48") },
        ["All", ...STATUSES].map((status) => h("option", { key: status, value: status }, status))
      )
    )
  );
}

function DashboardView({ activeTasks, ideas, taskActions }) {
  const grouped = STATUSES.map((status) => ({
    status,
    tasks: activeTasks.filter((task) => task.status === status),
  }));

  return h("div", { className: "space-y-6" },
    h("section", { className: "grid items-start gap-4 xl:grid-cols-5" },
      grouped.map((group) => h("div", { key: group.status, className: "rounded-lg border border-white bg-white/82 p-4 shadow-soft backdrop-blur" },
        h("div", { className: "mb-4 flex items-center justify-between" },
          h("h3", { className: "font-black" }, group.status),
          h(StatusBadge, { status: group.status }, group.tasks.length)
        ),
        h("div", { className: "space-y-3" },
          group.tasks.length
            ? group.tasks.map((task) => h(TaskCard, { key: task.id, task, ...taskActions }))
            : h(EmptyState, { text: emptyStatusMessage(group.status) })
        )
      ))
    ),
    h(IdeaView, { ideas, taskActions, compact: true })
  );
}

function TaskListView({ title, tasks, taskActions }) {
  return h("section", { className: "rounded-lg border border-white bg-white/82 p-5 shadow-soft backdrop-blur" },
    h("div", { className: "mb-4 flex items-center justify-between" },
      h("h2", { className: "text-2xl font-black" }, title),
      h("span", { className: "rounded-md bg-slate-100 px-3 py-1 text-sm font-black text-slate-600" }, `${tasks.length} items`)
    ),
    tasks.length
      ? h(TaskCardList, { tasks, taskActions, masonry: true })
      : h(EmptyState, { text: "No tasks match these filters." })
  );
}

function IdeaView({ ideas, taskActions, compact = false }) {
  return h("section", { className: "rounded-lg border border-white bg-white/82 p-5 shadow-soft backdrop-blur" },
    h("div", { className: "mb-4 flex items-center justify-between" },
      h("div", null,
        h("p", { className: "text-sm font-black text-rose-500" }, "Backlog"),
        h("h2", { className: "text-2xl font-black" }, compact ? "Idea backlog" : "Ideas")
      ),
      h("span", { className: "rounded-md bg-rose-50 px-3 py-1 text-sm font-black text-rose-700" }, `${ideas.length} ideas`)
    ),
    ideas.length
      ? h(TaskCardList, { tasks: ideas, taskActions, masonry: true })
      : h(EmptyState, { text: "Capture future improvements, campaigns, and process ideas here." })
  );
}

function FocusMode({ tasks, taskActions, setView }) {
  return h("main", { className: "min-h-screen bg-[linear-gradient(135deg,#fff7fb_0%,#f6f9ff_48%,#eefaf6_100%)] px-4 py-6 text-ink sm:px-6 lg:px-8" },
    h("section", { className: "mx-auto max-w-5xl" },
      h("div", { className: "mb-6 flex flex-col gap-4 rounded-lg border border-white bg-white/85 p-5 shadow-soft backdrop-blur sm:flex-row sm:items-center sm:justify-between" },
        h("div", null,
          h("p", { className: "text-sm font-black text-rose-500" }, "Focus mode"),
          h("h1", { className: "mt-1 text-3xl font-black sm:text-4xl" }, "High priority and today"),
          h("p", { className: "mt-2 text-sm font-semibold text-slate-500" }, "Only urgent work is visible here.")
        ),
        h(Button, { onClick: () => setView("dashboard"), variant: "dark" }, "Back to dashboard")
      ),
      tasks.length
        ? h(TaskCardList, { tasks, taskActions, masonry: true })
        : h("div", { className: "rounded-lg border border-white bg-white/85 p-8 text-center shadow-soft" },
          h("p", { className: "text-lg font-black" }, "Nothing urgent right now."),
          h("p", { className: "mt-2 text-sm font-semibold text-slate-500" }, "High priority tasks and tasks due today will appear here.")
        )
    )
  );
}

function ReportsView({ tasks, exportCsv }) {
  const byArea = AREAS.map((area) => ({
    area,
    total: tasks.filter((task) => task.area === area.name).length,
    done: tasks.filter((task) => task.area === area.name && task.status === "Done").length,
    high: tasks.filter((task) => task.area === area.name && task.priority === "High").length,
  }));

  return h("section", { className: "rounded-lg border border-white bg-white/82 p-5 shadow-soft backdrop-blur" },
    h("div", { className: "mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" },
      h("div", null,
        h("p", { className: "text-sm font-black text-blue-600" }, "Reports"),
        h("h2", { className: "text-2xl font-black" }, "Business snapshot")
      ),
      h(Button, { onClick: exportCsv, variant: "dark" }, "Export CSV")
    ),
    h("div", { className: "grid gap-4 lg:grid-cols-3" },
      byArea.map(({ area, total, done, high }) => h("article", { key: area.name, className: cx("rounded-lg border bg-gradient-to-br p-5", area.border, area.soft) },
        h("h3", { className: "text-lg font-black" }, area.name),
        h("dl", { className: "mt-4 grid grid-cols-3 gap-2 text-center" },
          h(ReportMetric, { label: "Total", value: total }),
          h(ReportMetric, { label: "Done", value: done }),
          h(ReportMetric, { label: "High", value: high })
        )
      ))
    )
  );
}

function ReportMetric({ label, value }) {
  return h("div", { className: "rounded-md bg-white/75 p-3" },
    h("dt", { className: "text-xs font-black text-slate-500" }, label),
    h("dd", { className: "mt-1 text-2xl font-black" }, value)
  );
}

function TaskCardList({ tasks, taskActions, masonry = false, compact = false }) {
  const className = masonry
    ? "columns-1 gap-4 xl:columns-2"
    : "space-y-3";

  return h("div", { className },
    tasks.map((task) => h("div", { key: task.id, className: masonry ? "mb-4 break-inside-avoid" : "" },
      h(TaskCard, { task, compact, ...taskActions })
    ))
  );
}

function TaskCard({ task, editTask, deleteTask, duplicateTask, updateStatus, compact = false }) {
  const area = AREAS.find((item) => item.name === task.area);

  return h("article", { className: cx("group h-auto rounded-lg border bg-white p-3 shadow-[0_8px_24px_rgba(36,48,75,0.06)] transition hover:-translate-y-0.5 hover:shadow-soft", area?.border || "border-slate-100") },
    h("div", { className: "mb-2.5 flex items-start gap-2.5" },
      h("span", { className: cx("mt-1 h-4 w-1.5 flex-none rounded-full shadow-sm", area?.color || "bg-slate-400") }),
      h("div", { className: "min-w-0 flex-1" },
        h("div", { className: "mb-1.5 flex flex-wrap gap-1.5" },
          h(Pill, { className: area?.tint || "bg-slate-50 text-slate-700 border-slate-100" }, task.area),
          h(StatusBadge, { status: task.status }, task.status),
          h(PriorityBadge, { priority: task.priority })
        ),
        h("h4", { className: cx("break-words font-black text-slate-900", compact ? "text-sm leading-5" : "text-[15px] leading-5") }, task.title)
      )
    ),
    task.notes && h("p", { className: "mb-2.5 max-h-20 overflow-hidden rounded-md bg-slate-50 px-2.5 py-2 text-sm leading-5 text-slate-600" }, task.notes),
    h("div", { className: "mb-0 flex flex-wrap gap-1.5" },
      task.recurrence !== "None" && h(Pill, { className: "bg-indigo-50 text-indigo-700 border-indigo-100" }, task.recurrence),
      task.reminder10 && task.dueDate && task.dueTime && h(Pill, { className: "bg-amber-50 text-amber-700 border-amber-100" }, "Reminder"),
      task.dueDate && h(Pill, { className: "bg-white text-slate-700 border-slate-200" }, formatDateTime(task)),
      task.isIdea && h(Pill, { className: "bg-rose-50 text-rose-700 border-rose-100" }, "Idea")
    ),
    h("div", { className: "mt-2 grid grid-cols-2 gap-1.5 sm:hidden sm:group-hover:grid sm:group-focus-within:grid" },
      h(ActionButton, { onClick: () => updateStatus(task.id, "Done"), tone: "resolve" }, "Done"),
      h(ActionButton, { onClick: () => updateStatus(task.id, "Declined"), tone: "decline" }, "Decline"),
      h(ActionButton, { onClick: () => updateStatus(task.id, "Postponed"), tone: "postpone" }, "Postpone"),
      h(ActionButton, { onClick: () => editTask(task) }, "Edit"),
      h(ActionButton, { onClick: () => duplicateTask(task) }, "Duplicate"),
      h(ActionButton, { onClick: () => deleteTask(task.id), tone: "delete" }, "Delete")
    )
  );
}

function Pill({ children, className }) {
  return h("span", { className: cx("rounded-full border px-2.5 py-1 text-xs font-black", className) }, children);
}

function StatusBadge({ status, children }) {
  const classes = {
    New: "bg-slate-100 text-slate-700 border-slate-200",
    "In Progress": "bg-blue-50 text-blue-700 border-blue-100",
    Done: "bg-emerald-50 text-emerald-700 border-emerald-100",
    Declined: "bg-rose-50 text-rose-700 border-rose-100",
    Postponed: "bg-amber-50 text-amber-700 border-amber-100",
  }[status] || "bg-slate-100 text-slate-700 border-slate-200";
  return h(Pill, { className: classes }, children);
}

function PriorityBadge({ priority }) {
  const classes = {
    High: "bg-rose-50 text-rose-700 border-rose-100",
    Medium: "bg-amber-50 text-amber-700 border-amber-100",
    Low: "bg-emerald-50 text-emerald-700 border-emerald-100",
  }[priority];
  return h(Pill, { className: classes }, priority);
}

function ActionButton({ children, onClick, tone = "default" }) {
  const classes = {
    resolve: "border-emerald-100 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
    decline: "border-rose-100 bg-rose-50 text-rose-700 hover:bg-rose-100",
    postpone: "border-amber-100 bg-amber-50 text-amber-700 hover:bg-amber-100",
    delete: "border-slate-200 bg-white text-slate-400 hover:border-rose-100 hover:text-rose-700",
    default: "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
  }[tone];
  return h("button", {
    type: "button",
    onClick,
    className: cx("rounded-md border px-2.5 py-1.5 text-xs font-black transition", classes)
  }, children);
}

function EmptyState({ text }) {
  return h("p", { className: "rounded-lg border border-dashed border-slate-200 bg-white/65 p-5 text-sm font-semibold leading-6 text-slate-400" }, text);
}

function emptyStatusMessage(status) {
  return {
    New: "No new tasks. Capture something important.",
    "In Progress": "Nothing in progress. Start your next move.",
    Done: "No completed tasks yet. Build momentum.",
    Declined: "No declined tasks. Stay focused.",
    Postponed: "No postponed tasks. Stay disciplined.",
  }[status] || "No tasks match this status.";
}

function CalendarView({ tasks, taskActions }) {
  const [monthDate, setMonthDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const calendarDays = buildMonthDays(monthDate);
  const monthLabel = monthDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const selectedTasks = sortTasks(tasks.filter((task) => task.dueDate === selectedDate));

  function moveMonth(delta) {
    const next = new Date(monthDate);
    next.setMonth(next.getMonth() + delta);
    setMonthDate(next);
  }

  return h("section", { className: "grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]" },
    h("div", { className: "rounded-lg border border-white bg-white/84 p-6 shadow-soft backdrop-blur" },
      h("div", { className: "mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between" },
        h("div", null,
          h("p", { className: "text-sm font-black text-blue-600" }, "Monthly calendar"),
          h("h2", { className: "text-3xl font-black" }, monthLabel)
        ),
        h("div", { className: "flex gap-2" },
          h(Button, { onClick: () => moveMonth(-1) }, "Previous"),
          h(Button, { onClick: () => { setMonthDate(new Date()); setSelectedDate(todayIso()); } }, "Today"),
          h(Button, { onClick: () => moveMonth(1) }, "Next")
        )
      ),
      h("div", { className: "grid grid-cols-7 border-b border-slate-100 pb-2 text-center text-xs font-black uppercase text-slate-400" },
        ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => h("div", { key: day }, day))
      ),
      h("div", { className: "mt-3 grid grid-cols-7 gap-2" },
        calendarDays.map((day) => {
          const dayTasks = sortTasks(tasks.filter((task) => task.dueDate === day.iso));
          const isToday = day.iso === todayIso();
          const isSelected = day.iso === selectedDate;
          return h("button", {
            key: day.iso,
            type: "button",
            onClick: () => setSelectedDate(day.iso),
            className: cx(
              "min-h-28 rounded-lg border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-soft",
              day.inMonth ? "bg-white" : "bg-slate-50/70 text-slate-300",
              isToday && "border-rose-300 bg-rose-50",
              isSelected && "ring-4 ring-slate-200",
              !isToday && !isSelected && "border-slate-100"
            )
          },
            h("div", { className: "flex items-start justify-between gap-2" },
              h("span", { className: cx("text-sm font-black", isToday ? "text-rose-600" : "text-slate-700") }, day.date.getDate()),
              dayTasks.length > 0 && h("span", { className: "rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-black text-slate-600" }, `${dayTasks.length} ${dayTasks.length === 1 ? "task" : "tasks"}`)
            ),
            h("div", { className: "mt-4 flex flex-wrap gap-1.5" },
              uniqueAreas(dayTasks).map((area) => h("span", { key: area.name, className: cx("h-2.5 w-2.5 rounded-full", area.color) }))
            )
          );
        })
      )
    ),
    h("aside", { className: "rounded-lg border border-white bg-white/84 p-6 shadow-soft backdrop-blur" },
      h("p", { className: "text-sm font-black text-slate-500" }, "Selected day"),
      h("h3", { className: "mt-1 text-2xl font-black" }, formatDate(selectedDate)),
      h("div", { className: "mt-5 space-y-4" },
        selectedTasks.length
          ? selectedTasks.map((task) => h(TaskCard, { key: task.id, task, ...taskActions }))
          : h(EmptyState, { text: "No scheduled tasks for this day." })
      )
    )
  );
}

function buildMonthDays(monthDate) {
  const first = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1);
  const startOffset = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - startOffset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      date,
      iso: localIso(date),
      inMonth: date.getMonth() === monthDate.getMonth(),
    };
  });
}

function uniqueAreas(tasks) {
  return AREAS.filter((area) => tasks.some((task) => task.area === area.name));
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(task) {
  return task.dueTime ? `${formatDate(task.dueDate)} at ${task.dueTime}` : formatDate(task.dueDate);
}

function shouldScheduleReminder(task) {
  return Boolean(
    task.reminder10 &&
    task.dueDate &&
    task.dueTime &&
    !task.isIdea &&
    !["Done", "Declined"].includes(task.status)
  );
}

function getTaskDateTime(task) {
  return new Date(`${task.dueDate}T${task.dueTime}:00`);
}

function sendReminder(task, permission, setInAppAlerts) {
  const text = `Upcoming task in 10 minutes: ${task.title}`;
  if ("Notification" in window && permission === "granted") {
    new Notification(text);
    return;
  }
  setInAppAlerts((current) => [{
    id: crypto.randomUUID(),
    text,
  }, ...current].slice(0, 3));
}

ReactDOM.createRoot(document.getElementById("root")).render(h(App));
