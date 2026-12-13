"use client";

import { useActionState, useState } from "react";
import { Clipboard, Copy, Download, FileJson } from "lucide-react";
import { importStudentsJson } from "@/app/actions/students";
import { initialBulkImportState } from "@/app/lib/action-state";
import SubmitButton from "@/app/components/SubmitButton";

const example = `[
  {
    "name": "Asha Sharma",
    "email": "asha@example.com",
    "registrationNo": "MBBS-001",
    "region": "NEPALI",
    "phone": "+9779800000000",
    "batch": "2026",
    "rosterGroupTag": "COHORT-A"
  }
]`;

const aiFormattingPrompt = `Convert the student information I provide below into a valid JSON array for a bulk student import.

Return only the JSON array. Do not include markdown fences, explanations, comments, or any text before or after the JSON.

Use this exact structure for every student:
{
  "name": "Full name",
  "email": "student@example.com",
  "registrationNo": "MBBS-001",
  "region": "NEPALI",
  "phone": "+9779800000000",
  "batch": "2026",
  "curriculum": "",
  "rosterGroupTag": "COHORT-A"
}

Rules:
- name, email, registrationNo, and region are required for every student.
- region must be NEPALI, INDIAN, or SAARC.
- phone, batch, curriculum, and rosterGroupTag are optional; use an empty string when they are not provided.
- Preserve names, email addresses, registration numbers, and phone numbers exactly as supplied.
- Do not invent required information. If any required value is missing, use "MISSING" for that value so I can correct it before importing.
- Keep students in the same order as the source information.
- Use the same rosterGroupTag for students who should remain together in the initially generated roster group.

Student information:
[PASTE STUDENT INFORMATION HERE]`;

export default function BulkStudentImport() {
  const [state, action] = useActionState(importStudentsJson, initialBulkImportState);
  const [json, setJson] = useState("");
  const [copyLabel, setCopyLabel] = useState("Copy credentials");
  const [promptCopyLabel, setPromptCopyLabel] = useState("Copy AI formatting prompt");

  async function readFile(file?: File) {
    if (!file) return;
    setJson(await file.text());
  }

  const credentialsJson = JSON.stringify(state.credentials ?? [], null, 2);

  async function copyCredentials() {
    await navigator.clipboard.writeText(credentialsJson);
    setCopyLabel("Copied");
    window.setTimeout(() => setCopyLabel("Copy credentials"), 1500);
  }

  async function copyFormattingPrompt() {
    await navigator.clipboard.writeText(aiFormattingPrompt);
    setPromptCopyLabel("Prompt copied");
    window.setTimeout(() => setPromptCopyLabel("Copy AI formatting prompt"), 1500);
  }

  function downloadCredentials() {
    const blob = new Blob([credentialsJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "student-login-credentials.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-violet-100 p-2 text-violet-700"><FileJson size={20} /></span>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Import students from JSON</h2>
          <p className="mt-1 text-sm text-slate-600">Import up to 500 accounts together. The whole import is rejected if any email or registration number is duplicated.</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-lg border border-violet-200 bg-violet-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-violet-950">Format student details with AI</p>
          <p className="mt-1 text-xs text-violet-800">Copy this prompt, add your student information, and paste the AI&apos;s JSON response below.</p>
        </div>
        <button
          type="button"
          onClick={copyFormattingPrompt}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-violet-300 bg-white px-3 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-100"
        >
          <Copy size={16} />
          {promptCopyLabel}
        </button>
      </div>

      <form action={action} className="mt-5 space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Choose a .json file (optional)</span>
          <input type="file" accept="application/json,.json" onChange={(event) => readFile(event.target.files?.[0])} className="block w-full rounded-lg border border-slate-300 p-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:font-semibold" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Student JSON</span>
          <textarea name="studentsJson" value={json} onChange={(event) => setJson(event.target.value)} placeholder={example} rows={11} required className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100" />
        </label>
        <p className="text-xs text-slate-500"><strong>Required:</strong> name, email, registrationNo, region. <strong>Optional:</strong> phone, batch, curriculum, rosterGroupTag. Students sharing a rosterGroupTag stay together in the initial generated group. Region accepts NEPALI, INDIAN, or SAARC (case-insensitive).</p>
        {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
        <div className="max-w-xs"><SubmitButton idle="Import student accounts" pending="Importing..." /></div>
      </form>

      {state.success && state.credentials && (
        <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4">
          <p className="font-semibold text-green-800">{state.success}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copyCredentials} className="inline-flex items-center gap-2 rounded-lg border border-green-300 bg-white px-3 py-2 text-sm font-semibold text-green-800 hover:bg-green-100"><Clipboard size={16} />{copyLabel}</button>
            <button type="button" onClick={downloadCredentials} className="inline-flex items-center gap-2 rounded-lg border border-green-300 bg-white px-3 py-2 text-sm font-semibold text-green-800 hover:bg-green-100"><Download size={16} />Download credentials</button>
          </div>
          <div className="mt-4 max-h-64 overflow-auto rounded-lg bg-white">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="sticky top-0 bg-slate-100 text-slate-600"><tr><th className="px-3 py-2">Registration</th><th className="px-3 py-2">Name</th><th className="px-3 py-2">Email</th><th className="px-3 py-2">Temporary password</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{state.credentials.map((credential) => <tr key={credential.registrationNo}><td className="px-3 py-2 font-semibold">{credential.registrationNo}</td><td className="px-3 py-2">{credential.name}</td><td className="px-3 py-2">{credential.email}</td><td className="px-3 py-2 font-mono">{credential.temporaryPassword}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
