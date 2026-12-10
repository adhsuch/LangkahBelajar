import { reportQuerySchema } from "@langkahbelajar/shared";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, useLoad, type Report } from "../api";
import { useChild } from "../App";
import { ErrorNotice, Field, Loading, validate } from "../components";
import { SKILL_LABELS, STAGE_LABELS } from "../copy";

const STATUS_LABELS = { PRACTICING: "Berlatih", NEXT_STAGE_OFFERED: "Siap naik tahap", FINAL_STAGE_REACHED: "Tahap terakhir" } as const;
const longDate = (value: string) => new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

/** A period report a caregiver can print or save as PDF for school meetings and individual learning plans. */
export function ReportPage() {
  const { child } = useChild();
  const [period, setPeriod] = useState<{ from?: string; to?: string }>({});
  const query = period.from && period.to ? `?from=${period.from}&to=${period.to}` : "";
  const { data, error, loading } = useLoad(() => api<{ report: Report }>(`/children/${child.id}/report${query}`), [child.id, query]);
  const report = data?.report;
  const [draft, setDraft] = useState<{ from: string; to: string } | null>(null);
  const shown = draft ?? (report ? { from: report.from, to: report.to } : { from: "", to: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = validate(reportQuerySchema, shown);
    setErrors(result.errors);
    if (result.data) setPeriod(result.data);
  }

  return (
    <div className="stack-lg report">
      <header>
        <h1>Laporan belajar {child.nickname}</h1>
        {report && <p className="insight">{longDate(`${report.from}T00:00:00+07:00`)} sampai {longDate(`${report.to}T00:00:00+07:00`)}</p>}
        <p className="fine">Catatan pendampingan untuk pertemuan dengan guru atau terapis, bukan diagnosis.</p>
      </header>
      <form className="report-period no-print" onSubmit={submit} noValidate>
        <Field label="Dari tanggal" type="date" value={shown.from} error={errors.from} onChange={(e) => setDraft({ ...shown, from: e.target.value })} />
        <Field label="Sampai tanggal" type="date" value={shown.to} error={errors.to} onChange={(e) => setDraft({ ...shown, to: e.target.value })} />
        <button className="button quiet">Tampilkan</button>
        <button type="button" className="button" disabled={!report} onClick={() => window.print()}>Cetak atau simpan PDF</button>
      </form>
      <ErrorNotice error={error} />
      {loading && !report && <Loading />}
      {report && (
        <>
          <p><strong>{report.sessionsCompleted} sesi selesai</strong> dalam periode ini.</p>
          <div className="table-wrap" role="region" aria-label="Hasil per kemampuan" tabIndex={0}>
            <table>
              <caption className="sr-only">Hasil per kemampuan</caption>
              <thead>
                <tr><th scope="col">Kemampuan</th><th scope="col">Tahap sekarang</th><th scope="col">Langkah selesai</th><th scope="col">Mandiri</th><th scope="col">Dengan bantuan</th><th scope="col">Dilewati</th><th scope="col">Ditunda</th></tr>
              </thead>
              <tbody>
                {report.skills.map((skill) => (
                  <tr key={skill.skillCode}>
                    <th scope="row">{SKILL_LABELS[skill.skillCode]}</th>
                    <td>{skill.currentLevel} dari {skill.maxLevel}: {STAGE_LABELS[skill.skillCode][skill.currentLevel - 1]}. {STATUS_LABELS[skill.status]}</td>
                    <td>{skill.completed}</td>
                    <td>{skill.independent}</td>
                    <td>{skill.withTaskHelp}</td>
                    <td>{skill.skipped}</td>
                    <td>{skill.postponed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <section>
            <h2>Catatan pendamping</h2>
            {report.notes.length === 0 ? <p className="muted">Belum ada catatan dalam periode ini.</p> : (
              <ul className="note-list">
                {report.notes.map((note) => (
                  <li key={note.createdAt + note.body}>
                    <p>{note.body}</p>
                    <p className="fine">{note.authorName}, {longDate(note.createdAt)}{note.skillCode ? `, ${SKILL_LABELS[note.skillCode]}` : ""}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <p className="fine">Dibuat dengan LangkahBelajar pada {longDate(new Date().toISOString())}.</p>
        </>
      )}
      <Link className="button quiet no-print" to={`/children/${child.id}/progress`}>Kembali ke Progres</Link>
    </div>
  );
}
