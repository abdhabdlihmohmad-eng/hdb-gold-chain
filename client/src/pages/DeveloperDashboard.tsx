import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Blocks, ShieldCheck, ArrowLeft, Activity, Users } from "lucide-react";
import { Link } from "wouter";

export default function DeveloperDashboard() {
  const overview = trpc.hdb.admin.overview.useQuery();
  const stats = overview.data?.stats;
  return (
    <DashboardLayout>
      <div className="min-h-screen bg-[#0b0d10] text-[#f1ede4] p-4 sm:p-8" dir="rtl">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d9a441]/20 pb-6 mb-8">
            <div><p className="text-[10px] tracking-[.2em] text-[#d9a441]">HDB / DEVELOPER CONTROL</p><h1 className="text-3xl font-bold mt-3">لوحة إدارة الشبكة</h1><p className="text-sm text-[#92979d] mt-2">قراءة تشغيلية للسجل الحالي، دون عمليات حذف أو سك تلقائية.</p></div>
            <Link href="/" className="inline-flex items-center gap-2 text-sm text-[#d9a441]">العودة للموقع <ArrowLeft size={15} /></Link>
          </div>
          {overview.isLoading && <p className="text-[#92979d]">جارٍ تحميل بيانات الشبكة…</p>}
          {overview.error && <div className="border border-red-400/30 bg-red-400/10 p-4 text-red-200">لا يمكن فتح لوحة المطور: {overview.error.message}</div>}
          {stats && <>
            <div className="grid gap-4 md:grid-cols-3 mb-8">
              <Metric icon={<Blocks size={18} />} label="إجمالي العرض" value={String(stats.totalSupply)} />
              <Metric icon={<Activity size={18} />} label="المتبقي" value={String(stats.remainingSupply)} />
              <Metric icon={<Users size={18} />} label="المستخدمون" value={String(stats.usersCount)} />
            </div>
            <section className="border border-[#f1ede4]/10 bg-[#11151a] p-5">
              <div className="flex items-center justify-between border-b border-[#f1ede4]/10 pb-4 mb-2"><h2 className="font-semibold">آخر المعاملات</h2><span className="text-xs text-[#70b889] inline-flex items-center gap-1"><ShieldCheck size={14} /> سجل دائم</span></div>
              <div className="divide-y divide-[#f1ede4]/10">{(overview.data?.ledger ?? []).map((item) => <div key={String(item.id)} className="py-4 flex flex-wrap items-center justify-between gap-3 text-sm"><div><b>#{String(item.id)}</b><span className="mr-3 text-[#92979d]">{item.type === "mint" ? "سك" : "نقل"}</span><p className="text-xs text-[#6f767b] mt-1">إلى {item.receiverAddress}</p></div><strong className="text-[#d9a441]">{String(item.amount)} HDB</strong></div>)}</div>
              {(overview.data?.ledger ?? []).length === 0 && <p className="text-sm text-[#92979d] py-6">لا توجد معاملات بعد. السجل يبدأ من أول سك صريح.</p>}
            </section>
          </>}
        </div>
      </div>
    </DashboardLayout>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="border border-[#d9a441]/20 bg-[#11151a] p-5"><div className="text-[#d9a441] mb-4">{icon}</div><p className="text-xs text-[#92979d]">{label}</p><strong className="block mt-2 text-2xl tracking-wide" dir="ltr">{value}</strong></div>;
}
