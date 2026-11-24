import { useState } from "react";
import { ToastContainer, toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { apiClient } from "../lib/apiClient";
import "react-toastify/dist/ReactToastify.css";

const EMPTY_AUTH = { name: "", email: "", password: "" };
const EMPTY_USER = { name: "", email: "", age: "" };

function getErrorMessage(error, fallback) {
  const details = error.response?.data?.error?.details;
  const detailMessage = Array.isArray(details)
    ? details.map((item) => `${item.field}: ${item.message}`).join(" ")
    : null;

  return (
    detailMessage ||
    error.response?.data?.error?.message ||
    error.response?.data?.message ||
    (error.request ? error.message : null) ||
    fallback
  );
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function inputClassName() {
  return "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100";
}

export default function UserApi() {
  const { t, i18n } = useTranslation();
  const [view, setView] = useState("register");
  const [authForm, setAuthForm] = useState(EMPTY_AUTH);
  const [accessToken, setAccessToken] = useState("");
  const [account, setAccount] = useState(null);
  const [users, setUsers] = useState([]);
  const [userForm, setUserForm] = useState(EMPTY_USER);
  const [editingUserId, setEditingUserId] = useState(null);
  const [pendingDeleteUser, setPendingDeleteUser] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [userFormOpen, setUserFormOpen] = useState(false);

  const authConfig = (token = accessToken) => ({
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  async function loadUsers(token = accessToken) {
    setIsLoadingUsers(true);
    try {
      const response = await apiClient.get("/api/users", authConfig(token));
      if (!Array.isArray(response.data?.data)) {
        throw new Error(t("accountApp.errors.invalidUsers"));
      }
      setUsers(response.data.data);
    } finally {
      setIsLoadingUsers(false);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const email = authForm.email.trim().toLowerCase();
      const response = await apiClient.post("/api/v1/auth/register", {
        name: authForm.name.trim(),
        email,
        password: authForm.password,
      });
      if (!response.data?.data?.user) {
        throw new Error(t("accountApp.errors.generic"));
      }

      setAuthForm({ name: "", email: response.data.data.user.email || email, password: "" });
      setView("login");
      toast.success(t("accountApp.toast.registerSuccess", { email }));
    } catch (error) {
      toast.error(getErrorMessage(error, t("accountApp.errors.generic")));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await apiClient.post("/api/v1/auth/login", {
        email: authForm.email.trim().toLowerCase(),
        password: authForm.password,
      });
      const user = response.data?.data?.user;
      const token = response.data?.data?.accessToken;
      if (!user || !token) {
        throw new Error(t("accountApp.errors.generic"));
      }

      setAccessToken(token);
      setAccount(user);
      setView("dashboard");
      setAuthForm(EMPTY_AUTH);
      toast.success(t("accountApp.toast.loginSuccess", { name: user.name }));
      loadUsers(token).catch((error) => {
        toast.error(getErrorMessage(error, t("accountApp.errors.users")));
      });
    } catch (error) {
      toast.error(getErrorMessage(error, t("accountApp.errors.generic")));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await apiClient.post("/api/v1/auth/logout");
      setAccessToken("");
      setAccount(null);
      setUsers([]);
      setView("login");
      toast.success(t("accountApp.toast.logoutSuccess"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("accountApp.errors.logout")));
    } finally {
      setIsLoggingOut(false);
    }
  }

  function openCreateUser() {
    setEditingUserId(null);
    setUserForm(EMPTY_USER);
    setUserFormOpen(true);
  }

  function openEditUser(user) {
    setEditingUserId(user.id);
    setUserForm({ name: user.name, email: user.email, age: String(user.age) });
    setUserFormOpen(true);
  }

  async function handleSaveUser(event) {
    event.preventDefault();
    setIsSavingUser(true);

    const payload = {
      name: userForm.name.trim(),
      email: userForm.email.trim().toLowerCase(),
      age: Number(userForm.age),
    };

    try {
      const response = editingUserId === null
        ? await apiClient.post("/api/users", payload, authConfig())
        : await apiClient.put(`/api/users/${editingUserId}`, payload, authConfig());
      const savedUser = response.data?.data;
      if (!savedUser || savedUser.id === undefined) {
        throw new Error(t("accountApp.errors.generic"));
      }

      if (editingUserId === null) {
        setUsers((currentUsers) => [...currentUsers, savedUser]);
        toast.success(t("accountApp.toast.addSuccess"));
      } else {
        setUsers((currentUsers) =>
          currentUsers.map((user) => (user.id === editingUserId ? savedUser : user)),
        );
        toast.success(t("accountApp.toast.updateSuccess"));
      }
      setUserFormOpen(false);
      setUserForm(EMPTY_USER);
      setEditingUserId(null);
    } catch (error) {
      toast.error(getErrorMessage(error, t("accountApp.errors.saveUser")));
    } finally {
      setIsSavingUser(false);
    }
  }

  async function handleDeleteUser() {
    if (!pendingDeleteUser) return;

    setIsDeletingUser(true);
    try {
      await apiClient.delete(`/api/users/${pendingDeleteUser.id}`, authConfig());
      setUsers((currentUsers) =>
        currentUsers.filter((user) => user.id !== pendingDeleteUser.id),
      );
      setPendingDeleteUser(null);
      toast.success(t("accountApp.toast.deleteSuccess"));
    } catch (error) {
      toast.error(getErrorMessage(error, t("accountApp.errors.deleteUser")));
    } finally {
      setIsDeletingUser(false);
    }
  }

  const languagePicker = (
    <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1" aria-label={t("language.label")}>
      {["en", "fr"].map((language) => (
        <button
          key={language}
          type="button"
          onClick={() => i18n.changeLanguage(language)}
          aria-pressed={i18n.language.startsWith(language)}
          className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
            i18n.language.startsWith(language)
              ? "bg-indigo-600 text-white"
              : "text-slate-500 hover:bg-slate-100"
          }`}
        >
          {t(`language.${language}`)}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={3500}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        draggable
        theme="light"
      />

      {view === "dashboard" && account ? (
        <div className="min-h-screen bg-slate-50 text-slate-900">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
              <a href="#" className="flex min-w-0 items-center gap-3 no-underline">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-sm font-black text-white">P</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-extrabold tracking-tight text-slate-900">{t("accountApp.brand")}</span>
                  <span className="hidden text-xs text-slate-500 sm:block">{t("accountApp.tagline")}</span>
                </span>
              </a>

              <div className="flex items-center gap-2 sm:gap-4">
                {languagePicker}
                <div className="flex items-center gap-2 border-l border-slate-200 pl-3 sm:gap-3 sm:pl-4">
                  <span className="grid size-10 place-items-center rounded-full bg-indigo-50 text-sm font-bold text-indigo-700">
                    {getInitials(account.name)}
                  </span>
                  <span className="sr-only sm:not-sr-only sm:max-w-40">
                    <span className="block truncate text-sm font-bold text-slate-800">{account.name}</span>
                    <span className="block truncate text-xs text-slate-500">{account.email}</span>
                    <span className="block truncate text-[10px] capitalize text-slate-400">{account.role || t("accountApp.profile.role")}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60 sm:px-4 sm:text-sm"
                >
                  {isLoggingOut ? t("accountApp.profile.loggingOut") : t("accountApp.profile.logout")}
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            <section className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-indigo-600">{t("accountApp.brand")}</p>
                <h1 className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">
                  {t("accountApp.dashboard.greeting", { name: account.name })}
                </h1>
                <p className="mt-2 text-sm text-slate-500">{t("accountApp.dashboard.description")}</p>
              </div>
              <button
                type="button"
                onClick={openCreateUser}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200"
              >
                <span aria-hidden="true" className="text-lg leading-none">+</span>
                {t("accountApp.dashboard.addUser")}
              </button>
            </section>

            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
                <div>
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900">{t("accountApp.dashboard.users")}</h2>
                  <p className="mt-1 text-sm text-slate-500">{t("accountApp.dashboard.usersDescription")}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                    {t("accountApp.dashboard.count", { count: users.length })}
                  </span>
                  <button
                    type="button"
                    onClick={() => loadUsers().catch((error) => toast.error(getErrorMessage(error, t("accountApp.errors.users"))))}
                    disabled={isLoadingUsers}
                    aria-label={t("accountApp.dashboard.refresh")}
                    title={t("accountApp.dashboard.refresh")}
                    className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-indigo-600 disabled:opacity-50"
                  >
                    <span aria-hidden="true" className={isLoadingUsers ? "animate-spin" : ""}>↻</span>
                  </button>
                </div>
              </div>

              {isLoadingUsers && users.length === 0 ? (
                <div className="px-6 py-16 text-center text-sm text-slate-500">{t("accountApp.dashboard.loading")}</div>
              ) : users.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <span className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-indigo-50 text-xl text-indigo-600" aria-hidden="true">＋</span>
                  <h3 className="font-bold text-slate-800">{t("accountApp.dashboard.emptyTitle")}</h3>
                  <p className="mt-1 text-sm text-slate-500">{t("accountApp.dashboard.emptyDescription")}</p>
                  <button
                    type="button"
                    onClick={openCreateUser}
                    className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700"
                  >
                    {t("accountApp.dashboard.addUser")}
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px] border-collapse text-left">
                    <thead>
                      <tr className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                        <th className="px-6 py-3.5">{t("accountApp.dashboard.name")}</th>
                        <th className="px-6 py-3.5">{t("accountApp.dashboard.email")}</th>
                        <th className="px-6 py-3.5">{t("accountApp.dashboard.age")}</th>
                        <th className="px-6 py-3.5 text-right">{t("accountApp.dashboard.actions")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {users.map((user) => (
                        <tr key={user.id} className="transition hover:bg-slate-50/70">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-violet-50 text-xs font-bold text-violet-700">
                                {getInitials(user.name)}
                              </span>
                              <span className="text-sm font-bold text-slate-800">{user.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-600">{user.email}</td>
                          <td className="px-6 py-4 text-sm text-slate-600">{user.age}</td>
                          <td className="px-6 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditUser(user)}
                                className="rounded-lg px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50"
                              >
                                {t("accountApp.dashboard.edit")}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteUser(user)}
                                className="rounded-lg px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                              >
                                {t("accountApp.dashboard.delete")}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </main>
        </div>
      ) : (
        <main className="min-h-screen bg-slate-950 px-4 py-5 text-slate-900 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">
            <header className="mb-6 flex items-center justify-between gap-4">
              <a href="#" className="flex items-center gap-3 no-underline">
                <span className="grid size-10 place-items-center rounded-xl bg-indigo-500 text-sm font-black text-white">P</span>
                <span>
                  <span className="block text-sm font-extrabold text-white">{t("accountApp.brand")}</span>
                  <span className="hidden text-xs text-slate-400 sm:block">{t("accountApp.tagline")}</span>
                </span>
              </a>
              {languagePicker}
            </header>

            <section className="grid min-h-[min(760px,calc(100vh-100px))] overflow-hidden rounded-[2rem] bg-white shadow-2xl shadow-black/20 lg:grid-cols-[0.95fr_1.05fr]">
              <aside className="relative hidden flex-col justify-between overflow-hidden bg-indigo-600 p-10 text-white lg:flex xl:p-14">
                <div className="absolute -right-20 -top-20 size-80 rounded-full border-[1px] border-white/10" />
                <div className="absolute -bottom-36 -left-20 size-96 rounded-full border-[1px] border-white/10" />
                <div className="relative">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-200">{t("accountApp.authVisual.eyebrow")}</p>
                  <h1 className="mt-8 max-w-sm text-5xl font-black leading-[1.05] tracking-tight">
                    {view === "register"
                      ? t("accountApp.authVisual.registerHeading")
                      : t("accountApp.authVisual.loginHeading")}
                  </h1>
                  <p className="mt-5 max-w-sm text-sm leading-6 text-indigo-100">
                    {t("accountApp.tagline")}. {t("accountApp.authVisual.description")}
                  </p>
                </div>
                <div className="relative flex items-center gap-3 text-sm text-indigo-100">
                  <span className="flex -space-x-2">
                    {["M", "A", "J"].map((initial, index) => (
                      <span key={initial} className={`grid size-9 place-items-center rounded-full border-2 border-indigo-600 text-xs font-bold text-indigo-700 ${["bg-amber-200", "bg-emerald-200", "bg-sky-200"][index]}`}>
                        {initial}
                      </span>
                    ))}
                  </span>
                  <span>{t("accountApp.authVisual.socialProof")}</span>
                </div>
              </aside>

              <div className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-14">
                <div className="w-full max-w-md">
                  {view === "register" ? (
                    <>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-600">{t("accountApp.register.eyebrow")}</p>
                      <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">{t("accountApp.register.heading")}</h2>
                      <p className="mt-2 text-sm leading-6 text-slate-500">{t("accountApp.register.description")}</p>
                      <form className="mt-8 space-y-4" onSubmit={handleRegister}>
                        <label className="block text-sm font-semibold text-slate-700">
                          {t("accountApp.register.name")}
                          <input
                            autoComplete="name"
                            value={authForm.name}
                            onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })}
                            minLength={2}
                            maxLength={50}
                            required
                            className={inputClassName()}
                          />
                        </label>
                        <label className="block text-sm font-semibold text-slate-700">
                          {t("accountApp.register.email")}
                          <input
                            type="email"
                            autoComplete="email"
                            value={authForm.email}
                            onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                            required
                            className={inputClassName()}
                          />
                        </label>
                        <label className="block text-sm font-semibold text-slate-700">
                          {t("accountApp.register.password")}
                          <input
                            type="password"
                            autoComplete="new-password"
                            value={authForm.password}
                            onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                            minLength={8}
                            required
                            className={inputClassName()}
                          />
                        </label>
                        <p className="-mt-1 text-xs leading-5 text-slate-500">{t("accountApp.register.passwordHint")}</p>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-wait disabled:opacity-60"
                        >
                          {isSubmitting ? t("accountApp.register.submitting") : t("accountApp.register.submit")}
                        </button>
                      </form>
                      <p className="mt-6 text-center text-sm text-slate-500">
                        {t("accountApp.register.existing")}{" "}
                        <button type="button" onClick={() => setView("login")} className="font-bold text-indigo-600 hover:text-indigo-700">
                          {t("accountApp.register.signIn")}
                        </button>
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-600">{t("accountApp.login.eyebrow")}</p>
                      <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-950">{t("accountApp.login.heading")}</h2>
                      <p className="mt-2 text-sm leading-6 text-slate-500">{t("accountApp.login.description")}</p>
                      <form className="mt-8 space-y-4" onSubmit={handleLogin}>
                        <label className="block text-sm font-semibold text-slate-700">
                          {t("accountApp.login.email")}
                          <input
                            type="email"
                            autoComplete="email"
                            value={authForm.email}
                            onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                            required
                            className={inputClassName()}
                          />
                        </label>
                        <label className="block text-sm font-semibold text-slate-700">
                          {t("accountApp.login.password")}
                          <input
                            type="password"
                            autoComplete="current-password"
                            value={authForm.password}
                            onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                            required
                            className={inputClassName()}
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="w-full rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-wait disabled:opacity-60"
                        >
                          {isSubmitting ? t("accountApp.login.submitting") : t("accountApp.login.submit")}
                        </button>
                      </form>
                      <p className="mt-6 text-center text-sm text-slate-500">
                        {t("accountApp.login.newAccount")}{" "}
                        <button type="button" onClick={() => setView("register")} className="font-bold text-indigo-600 hover:text-indigo-700">
                          {t("accountApp.login.create")}
                        </button>
                      </p>
                    </>
                  )}
                </div>
              </div>
            </section>
          </div>
        </main>
      )}

      {userFormOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-labelledby="user-form-title" className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <h2 id="user-form-title" className="text-xl font-extrabold tracking-tight text-slate-900">
              {editingUserId === null ? t("accountApp.modal.addTitle") : t("accountApp.modal.editTitle")}
            </h2>
            <form className="mt-6 space-y-4" onSubmit={handleSaveUser}>
              <label className="block text-sm font-semibold text-slate-700">
                {t("accountApp.modal.name")}
                <input
                  autoFocus
                  value={userForm.name}
                  onChange={(event) => setUserForm({ ...userForm, name: event.target.value })}
                  minLength={2}
                  required
                  className={inputClassName()}
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                {t("accountApp.modal.email")}
                <input
                  type="email"
                  value={userForm.email}
                  onChange={(event) => setUserForm({ ...userForm, email: event.target.value })}
                  required
                  className={inputClassName()}
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                {t("accountApp.modal.age")}
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={userForm.age}
                  onChange={(event) => setUserForm({ ...userForm, age: event.target.value })}
                  required
                  className={inputClassName()}
                />
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setUserFormOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  {t("accountApp.modal.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isSavingUser}
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                >
                  {isSavingUser
                    ? t("accountApp.modal.saving")
                    : editingUserId === null
                      ? t("accountApp.modal.create")
                      : t("accountApp.modal.update")}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {pendingDeleteUser && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <section role="alertdialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <span className="mb-4 grid size-11 place-items-center rounded-2xl bg-rose-50 text-xl text-rose-600" aria-hidden="true">!</span>
            <h2 id="delete-title" className="text-xl font-extrabold tracking-tight text-slate-900">{t("accountApp.modal.deleteTitle")}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {t("accountApp.modal.deleteDescription", { name: pendingDeleteUser.name })}
            </p>
            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setPendingDeleteUser(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
              >
                {t("accountApp.modal.cancel")}
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                disabled={isDeletingUser}
                className="rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {isDeletingUser ? t("accountApp.modal.deleting") : t("accountApp.modal.confirmDelete")}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
