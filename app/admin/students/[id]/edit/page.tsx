import Link from "next/link";
import { notFound } from "next/navigation";
import { getCachedStudent } from "@/app/lib/cms-data";
import { dateKey } from "@/app/lib/dates";
import StudentEditForm from "../StudentEditForm";

export default async function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const student = await getCachedStudent(Number(id));
  if (!student?.user) notFound();
  return <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8"><div className="mx-auto max-w-4xl space-y-5"><Link href={`/admin/students/${student.id}`} className="text-sm font-semibold text-blue-700 hover:underline">Back to profile</Link><div><h1 className="text-3xl font-bold text-slate-900">Edit {student.name}</h1><p className="mt-1 text-slate-600">Update identity, regional, curriculum, and internship details.</p></div><StudentEditForm student={{ id: student.id, name: student.name, email: student.user.email, registrationNo: student.registrationNo ?? "", region: student.region ?? "", phone: student.phone ?? "", batch: student.batch ?? "", rosterGroupTag: student.rosterGroupTag ?? "", curriculum: student.curriculum ?? "", joiningDate: student.joiningDate ? dateKey(student.joiningDate) : "", expectedEndDate: student.expectedEndDate ? dateKey(student.expectedEndDate) : "" }} /></div></main>;
}
