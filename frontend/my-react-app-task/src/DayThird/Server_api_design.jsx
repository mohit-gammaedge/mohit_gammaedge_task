import { useState } from "react";
import axios from "axios";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { apiClient } from "../lib/apiClient";
import { HTTP_STATUS_CODES } from "./statusCodes";
import { getStatusMessageKey } from "./statusMessages";

const BODY_METHODS = new Set(["POST", "PUT", "PATCH"]);

function isValidJson(value) {
  if (!value.trim()) return true;

  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

function getErrorPayload(error) {
  if (axios.isAxiosError(error)) {
    return {
      status: error.response?.status ?? null,
      data: error.response?.data ?? null,
      serverMessage:
        error.response?.data?.error?.message ??
        error.response?.data?.message ??
        null,
    };
  }

  throw error;
}

export default function ServerApiDesign() {
  const { t, i18n } = useTranslation();
  const [result, setResult] = useState(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      method: "GET",
      endpoint: "/api/v1/health",
      body: '{\n  "name": "Ada Lovelace",\n  "email": "ada@example.com",\n  "age": 32\n}',
    },
  });
  const method = useWatch({ control, name: "method" });

  async function sendRequest(values) {
    setResult(null);

    try {
      const response = await apiClient.request({
        method: values.method,
        url: values.endpoint,
        data: BODY_METHODS.has(values.method) && values.body.trim()
          ? JSON.parse(values.body)
          : undefined,
      });

      setResult({
        status: response.status,
        data: response.data,
        serverMessage: null,
      });
    } catch (error) {
      const payload = getErrorPayload(error);
      setResult({
        ...payload,
      });
    }
  }

  function changeLanguage(language) {
    i18n.changeLanguage(language);
  }

  const resultIsSuccessful = result?.status >= 200 && result?.status < 300;

  return (
    <main className="min-h-screen bg-[#f7f8fc] px-4 py-6 text-slate-900 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-12 flex items-center justify-between gap-4">
          <a className="flex items-center gap-3 no-underline" href="#api-design">
            <span className="grid size-11 place-items-center rounded-2xl bg-indigo-600 text-lg font-black text-white shadow-lg shadow-indigo-200">
              A
            </span>
            <span>
              <span className="block text-sm font-bold tracking-tight text-slate-900">API Studio</span>
              <span className="block text-xs font-medium text-slate-500">{t("header.course")}</span>
            </span>
          </a>
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm" aria-label={t("language.label")}>
            {["en", "fr"].map((language) => (
              <button
                key={language}
                type="button"
                onClick={() => changeLanguage(language)}
                aria-pressed={i18n.language.startsWith(language)}
                className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                  i18n.language.startsWith(language)
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {t(`language.${language}`)}
              </button>
            ))}
          </div>
        </header>

        <section id="api-design" className="mb-10 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] text-indigo-700">
              <span className="size-1.5 rounded-full bg-indigo-500" />
              {t("hero.eyebrow")}
            </p>
            <h1 className="max-w-3xl text-4xl font-black leading-[1.08] tracking-tight text-slate-950 sm:text-6xl">
              {t("hero.title")}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              {t("hero.description")}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["server", "async", "validation", "auth"].map((topic) => (
                <span key={topic} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                  {t(`hero.tags.${topic}`)}
                </span>
              ))}
            </div>
          </div>
          <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-bold text-slate-900">{t("flow.title")}</p>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">{t("flow.label")}</span>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-2">
              {["client", "server", "response"].map((step, index) => (
                <div key={step} className="contents">
                  <div className="rounded-xl bg-slate-50 px-2 py-3 text-center text-xs font-bold text-slate-700 sm:px-3">
                    {t(`flow.${step}`)}
                  </div>
                  {index < 2 && <span className="text-sm font-bold text-indigo-500" aria-hidden="true">→</span>}
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-500">{t("flow.caption")}</p>
          </aside>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]" aria-label={t("playground.title")}>
          <form
            onSubmit={handleSubmit(sendRequest)}
            noValidate
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-indigo-600">{t("playground.eyebrow")}</p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900">{t("playground.title")}</h2>
              </div>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-slate-500">AXIOS</span>
            </div>

            <label htmlFor="method" className="mb-2 block text-xs font-bold text-slate-700">{t("playground.method")}</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                id="method"
                {...register("method", { required: true })}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 font-mono text-sm font-bold text-indigo-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 sm:w-32"
              >
                {["GET", "POST", "PUT", "PATCH", "DELETE"].map((item) => <option key={item}>{item}</option>)}
              </select>
              <input
                id="endpoint"
                aria-label={t("playground.endpoint")}
                placeholder="/api/v1/health"
                {...register("endpoint", {
                  required: t("validation.endpointRequired"),
                  validate: (value) => value.startsWith("/") || t("validation.endpointSlash"),
                })}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-wait disabled:opacity-60"
              >
                {isSubmitting ? t("playground.sending") : t("playground.send")}
              </button>
            </div>
            {errors.endpoint && <p className="mt-2 text-xs font-medium text-rose-600" role="alert">{errors.endpoint.message}</p>}

            {BODY_METHODS.has(method) && (
              <div className="mt-5">
                <label htmlFor="body" className="mb-2 block text-xs font-bold text-slate-700">{t("playground.body")}</label>
                <textarea
                  id="body"
                  rows={5}
                  spellCheck="false"
                  {...register("body", {
                    validate: (value) => isValidJson(value) || t("validation.invalidJson"),
                  })}
                  className="w-full resize-y rounded-xl border border-slate-200 bg-slate-950 px-4 py-3 font-mono text-xs leading-5 text-emerald-200 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                />
                {errors.body && <p className="mt-2 text-xs font-medium text-rose-600" role="alert">{errors.body.message}</p>}
              </div>
            )}
            <p className="mt-4 text-xs leading-5 text-slate-500">{t("playground.hint")}</p>
          </form>

          <section aria-live="polite" className="flex min-h-72 flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 shadow-sm">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="text-sm font-bold text-white">{t("response.title")}</h2>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="size-2 rounded-full bg-rose-400" />
                <span className="size-2 rounded-full bg-amber-300" />
                <span className="size-2 rounded-full bg-emerald-400" />
              </div>
            </div>
            {result ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold ${
                      result.status === null
                        ? "bg-rose-500/15 text-rose-300"
                        : resultIsSuccessful
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-200"
                    }`}>
                      {result.status === null ? t("response.networkLabel") : `HTTP ${result.status}`}
                    </span>
                    <span className="text-xs text-slate-300">
                      {result.status === null
                        ? t("response.networkError")
                        : result.serverMessage || t(getStatusMessageKey(result.status))}
                    </span>
                  </div>
                </div>
                <pre className="max-h-72 flex-1 overflow-auto p-5 text-xs leading-5 text-slate-300">
                  <code className="whitespace-pre-wrap break-words bg-transparent p-0 text-inherit">
                    {result.data === null
                      ? t("response.noBody")
                      : JSON.stringify(result.data, null, 2)}
                  </code>
                </pre>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
                <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-white/5 text-xl text-indigo-300" aria-hidden="true">↗</span>
                <p className="text-sm font-semibold text-slate-200">{t("response.emptyTitle")}</p>
                <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">{t("response.emptyDescription")}</p>
              </div>
            )}
          </section>
        </section>

        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-indigo-600">{t("statuses.eyebrow")}</p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">{t("statuses.title")}</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-500">{t("statuses.description")}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {HTTP_STATUS_CODES.map(({ code, category, messageKey }) => (
              <article key={code} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <span className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-bold ${
                  category === "success"
                    ? "bg-emerald-50 text-emerald-700"
                    : category === "client"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-rose-50 text-rose-700"
                }`}>
                  {code}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">{t(`statuses.codes.${code}.title`)}</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{t(messageKey)}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <footer className="mt-10 border-t border-slate-200 py-6 text-center text-xs text-slate-500">
          {t("footer")}
        </footer>
      </div>
    </main>
  );
}
