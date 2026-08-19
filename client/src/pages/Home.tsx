/* HDB Gold Vault direction: neo-Art-Deco, asymmetric dashboard, ink + antique gold. */
import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { Copy, Download, ArrowUpLeft, Activity, Blocks, Users, ShieldCheck, ChevronLeft, CircleHelp } from "lucide-react";
import { toast } from "sonner";

const TOTAL_SUPPLY = 777_000_777_000;

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(Math.max(0, Math.round(value)));
}

function makeKey() {
  const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  const bytes = new Uint8Array(48);
  crypto.getRandomValues(bytes);
  return "HDB_" + Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export default function Home() {
  const { user, isAuthenticated, loading } = useAuth();
  const statsQuery = trpc.hdb.stats.useQuery();
  const [ledgerCursor, setLedgerCursor] = useState<number | undefined>();
  const [ledgerItems, setLedgerItems] = useState<Array<{ id: number; receiverAddress: string; amount: string; type: "mint" | "transfer" }>>([]);
  const ledgerQuery = trpc.hdb.ledgerPage.useQuery({ limit: 4, cursor: ledgerCursor });
  useEffect(() => {
    if (!ledgerQuery.data) return;
    setLedgerItems((items) => ledgerCursor ? [...items, ...ledgerQuery.data.items] : ledgerQuery.data.items);
  }, [ledgerQuery.data, ledgerCursor]);
  const walletQuery = trpc.hdb.wallet.useQuery(undefined, { enabled: isAuthenticated });
  const createWallet = trpc.hdb.createWallet.useMutation();
  const mint = trpc.hdb.mint.useMutation();
  const transfer = trpc.hdb.transfer.useMutation();
  const [key, setKey] = useState("");
  const [receiverAddress, setReceiverAddress] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [minted, setMinted] = useState(0);
  const [isMinting, setIsMinting] = useState(false);
  const stats = statsQuery.data ?? { totalSupply: String(TOTAL_SUPPLY), remainingSupply: String(TOTAL_SUPPLY), usersCount: 0 };
  const remaining = Number(stats.remainingSupply);
  const users = stats.usersCount;
  const distributed = Number(stats.totalSupply) - remaining;
  const progress = useMemo(() => (distributed / Number(stats.totalSupply)) * 100, [distributed, stats.totalSupply]);

  const handleCreateWallet = async () => {
    if (!isAuthenticated) { startLogin(); return; }
    try {
      const wallet = await createWallet.mutateAsync();
      setKey(wallet.privateKey ?? "");
      await walletQuery.refetch();
      toast.success(wallet.privateKey ? "تم إنشاء المحفظة؛ احفظ المفتاح الآن" : "المحفظة موجودة بالفعل");
    } catch (error) { toast.error(error instanceof Error ? error.message : "تعذر إنشاء المحفظة"); }
  };

  const handleMint = async () => {
    if (!isAuthenticated) { startLogin(); return; }
    if (isMinting || remaining <= 0) return;
    setIsMinting(true);
    try {
      const wallet = walletQuery.data ? { ...walletQuery.data, privateKey: null } : await createWallet.mutateAsync();
      const result = await mint.mutateAsync();
      setKey(wallet.privateKey ?? "");
      setMinted(Number(result.amount));
      await Promise.all([statsQuery.refetch(), ledgerQuery.refetch(), walletQuery.refetch()]);
      toast.success("تم تسجيل عملية السك", { description: wallet.privateKey ? "احفظ مفتاحك الخاص الآن؛ لن يظهر مرة أخرى." : "تم تحديث رصيد محفظتك." });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر تنفيذ عملية السك");
    } finally { setIsMinting(false); }
  };

  const handleTransfer = async () => {
    if (!isAuthenticated) { startLogin(); return; }
    try {
      await transfer.mutateAsync({ receiverAddress, amount: transferAmount });
      setReceiverAddress(""); setTransferAmount("");
      await Promise.all([statsQuery.refetch(), ledgerQuery.refetch(), walletQuery.refetch()]);
      toast.success("تم تسجيل التحويل");
    } catch (error) { toast.error(error instanceof Error ? error.message : "تعذر تنفيذ التحويل"); }
  };

  const copyKey = async () => {
    if (!key) return;
    await navigator.clipboard.writeText(key);
    toast.success("تم نسخ المفتاح");
  };

  const downloadKey = () => {
    if (!key) return;
    const blob = new Blob([`HDB PRIVATE KEY\n${key}\n\nBalance: ${formatNumber(minted)} HDB`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hdb-key.txt";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("تم تنزيل ملف المفتاح");
  };

  return (
    <main className="hdb-shell" dir="rtl">
      <div className="grain" aria-hidden="true" />
      <header className="topbar container">
        <a className="brand" href="#top" aria-label="HDB الصفحة الرئيسية">
          <img src="/manus-storage/hdb-mark_5f27eb7c.png" alt="" className="brand-mark" />
          <span><b>HDB</b><small>PRIVATE CHAIN</small></span>
        </a>
        <div className="topbar-meta"><span className="live-dot" /> <span>الشبكة الخاصة متصلة</span><i>01 / 03</i></div>
      </header>

      <section className="hero container" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span>01</span> أصل رقمي نادر · إصدار خاص</p>
          <h1>الندرة<br /><em>تُسكّ</em> مرةً واحدة.</h1>
          <p className="hero-lead">HDB عملة رقمية بشبكة خاصة. لا تعدين، لا ملفات شخصية، ولا ضجيج. {loading ? "جارٍ التحقق من الجلسة…" : user ? `مرحباً ${user.name ?? "بك"}.` : "زيارة واحدة تكفي لفتح أول كتلة لك."}</p>
          <div className="hero-actions"><a href="#mint" className="gold-link">ابدأ من الخزنة <ArrowUpLeft size={16} /></a><a href="#explorer" className="quiet-link">استكشف السجل</a></div>
        </div>
        <div className="hero-coin" aria-label="عملة HDB الذهبية">
          <div className="coin-orbit orbit-one" /><div className="coin-orbit orbit-two" />
          <img src="/manus-storage/hdb-coin-hero_894a1ad3.jpg" alt="عملة HDB ذهبية" />
          <div className="hero-caption"><span>HDB / 2026</span><span>GENESIS ASSET</span></div>
        </div>
      </section>

      <section className="stats-band container" aria-label="إحصائيات الشبكة">
        <div className="section-label"><span>NETWORK LEDGER</span><b>ملخص العرض</b></div>
        <div className="stats-grid">
          <div className="stat-card"><span className="stat-icon"><Blocks size={18} /></span><p>إجمالي العرض</p><strong>{formatNumber(TOTAL_SUPPLY)}</strong><small>HDB / ثابت</small></div>
          <div className="stat-card featured"><span className="stat-icon"><Activity size={18} /></span><p>المتبقي للسك</p><strong>{formatNumber(remaining)}</strong><div className="progress-track"><span style={{ width: `${100 - progress}%` }} /></div><small>{(100 - progress).toFixed(2)}% متاح الآن</small></div>
          <div className="stat-card"><span className="stat-icon"><Users size={18} /></span><p>المستخدمون</p><strong>{formatNumber(users)}</strong><small>مستخدم مجهول</small></div>
        </div>
      </section>

      <section className="workspace container" id="mint">
        <div className="mint-panel">
          <div className="panel-heading"><div><span className="kicker">MINT PROTOCOL / 50%</span><h2>افتح خزنتك.</h2></div><img src="/manus-storage/hdb-seal_1170ca34.png" alt="" /></div>
          <p className="panel-copy">كل عملية سك تمنحك نصف المعروض الحالي. الكمية التالية تصبح أندر تلقائياً، وتسجَّل العملية في السجل الدائم. لا يحدث أي سك عند فتح الصفحة؛ يبدأ فقط بعد تسجيل الدخول والضغط على الزر.</p>
          <button className={`mint-button ${isMinting ? "is-minting" : ""}`} onClick={handleMint} disabled={isMinting || remaining <= 0}>
            <span className="mint-symbol">✦</span><span>{isMinting ? "جاري فتح الكتلة…" : remaining <= 0 ? "اكتمل العرض" : "سك الآن"}</span><small>{remaining > 0 ? `احصل على ${formatNumber(Math.floor(remaining / 2))} HDB` : "لا توجد كمية متبقية"}</small>
          </button>
          <div className="wallet-strip"><div><span>محفظتك</span><strong>{walletQuery.data?.address ? walletQuery.data.address.slice(0, 20) + "…" : "لم تُنشأ بعد"}</strong><small>{walletQuery.data ? `${formatNumber(Number(walletQuery.data.balance))} HDB` : "أنشئها قبل السك"}</small></div><button onClick={handleCreateWallet} disabled={createWallet.isPending}>{createWallet.isPending ? "جارٍ الإنشاء…" : walletQuery.data ? "تحديث المحفظة" : "إنشاء محفظة"}</button></div><div className="protocol-note"><ShieldCheck size={16} /><span>لا نطلب اسماً أو بريداً. السك والتحويلات تُحفظ الآن في قاعدة بيانات الخادم ولا تُنفّذ تلقائياً.</span></div>
        </div>

        <aside className="side-rail" id="explorer">
          <div className="rail-heading"><span className="kicker">LIVE EXPLORER</span><a href="#history">عرض الكل <ChevronLeft size={14} /></a></div>
          <div className="chain-state"><div><span>البلوك الحالي</span><strong>#15,842</strong></div><div><span>المعاملات</span><strong>{formatNumber(users)}</strong></div></div>
          <div className="history-list" id="history">{ledgerItems.map((item) => <div className="history-item" key={String(item.id)}><span className="history-node" /><div><b>#{String(item.id)} <small>{item.type === "mint" ? "سك" : "نقل"}</small></b><p>{item.receiverAddress.slice(0, 16)}…</p></div><strong>{formatNumber(Number(item.amount))} <small>HDB</small></strong></div>)}</div>
          <div className="rail-foot"><CircleHelp size={15} /><span>السك متاح مرة واحدة لكل جلسة</span></div>{ledgerQuery.data?.nextCursor && <button className="ledger-more" onClick={() => setLedgerCursor(ledgerQuery.data?.nextCursor ?? undefined)} disabled={ledgerQuery.isFetching}>{ledgerQuery.isFetching ? "جارٍ التحميل…" : "تحميل المزيد"}</button>}
        </aside>
      </section>

      {key && <section className="key-reveal container" aria-live="polite"><div className="key-top"><span className="kicker">YOUR PRIVATE KEY / حفظ فوري</span><span className="key-badge">تم التأكيد</span></div><div className="key-value">{key}</div><div className="key-details"><div><span>رصيدك</span><strong>{formatNumber(minted)} HDB</strong></div><div><span>رقمك في التسلسل</span><strong>#{formatNumber(users)}</strong></div><div className="key-actions"><button onClick={copyKey}><Copy size={15} /> نسخ المفتاح</button><button onClick={downloadKey}><Download size={15} /> تنزيل</button></div></div><div className="warning"><span>!</span><p><b>احتفظ بمفتاحك الخاص.</b> لا يمكن استرداده إذا فُقد، ولا ترسله لأي شخص أو تضعه في موقع غير موثوق.</p></div></section>}

      <section className="transfer-panel container" aria-label="نقل HDB"><div><span className="kicker">P2P TRANSFER</span><h2>انقل من خزنتك.</h2></div><div className="transfer-form"><input aria-label="عنوان المستلم" placeholder="HDB_عنوان المستلم" value={receiverAddress} onChange={(event) => setReceiverAddress(event.target.value)} /><input aria-label="المبلغ" inputMode="numeric" placeholder="المبلغ" value={transferAmount} onChange={(event) => setTransferAmount(event.target.value.replace(/[^0-9]/g, ""))} /><button onClick={handleTransfer} disabled={transfer.isPending || !receiverAddress || !transferAmount}>{transfer.isPending ? "جارٍ النقل…" : "تنفيذ النقل"}</button></div><small>لا يمكن النقل إلا إلى محفظة موجودة، ويُرفض الرصيد السالب والتحويل إلى نفس العنوان.</small></section>

      <footer className="footer container"><div><span className="footer-seal">✦</span><b>HDB</b><span>شبكة خاصة للندرة الرقمية</span></div><div><span>HDB CHAIN / PRIVATE · POA · RUST</span><a href="#top">العودة للأعلى <ArrowUpLeft size={14} /></a></div></footer>
    </main>
  );
}
