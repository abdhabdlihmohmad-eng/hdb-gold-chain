/* HDB Gold Vault direction: neo-Art-Deco, asymmetric dashboard, ink + antique gold. */
import { useMemo, useState } from "react";
import { Copy, Download, ArrowUpLeft, Activity, Blocks, Users, ShieldCheck, ChevronLeft, CircleHelp } from "lucide-react";
import { toast } from "sonner";

const TOTAL_SUPPLY = 777_000_777_000;
const INITIAL_REMAINING = 194_250_194_250;
const INITIAL_USERS = 3_241;

const initialHistory = [
  { id: "#3241", key: "HDB_7F3kL9mX2pQ4rS8tU5vW1yZ3aB6cD9eF", amount: 97_125_097_125, time: "منذ 3 ثوانٍ" },
  { id: "#3240", key: "HDB_9D2aR6tK8pM4wX1sV7nQ5zL3cB0eF2", amount: 194_250_194_250, time: "منذ دقيقة" },
  { id: "#3239", key: "HDB_4R6tJ2mP8xV5qS1nK9wL3zA7cD0eF", amount: 388_500_388_500, time: "منذ 3 دقائق" },
];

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
  const [remaining, setRemaining] = useState(INITIAL_REMAINING);
  const [users, setUsers] = useState(INITIAL_USERS);
  const [key, setKey] = useState("");
  const [minted, setMinted] = useState(0);
  const [history, setHistory] = useState(initialHistory);
  const [isMinting, setIsMinting] = useState(false);

  const distributed = TOTAL_SUPPLY - remaining;
  const progress = useMemo(() => (distributed / TOTAL_SUPPLY) * 100, [distributed]);

  const handleMint = () => {
    if (isMinting || remaining <= 0) return;
    setIsMinting(true);
    window.setTimeout(() => {
      const amount = Math.floor(remaining / 2);
      const newKey = makeKey();
      setRemaining((value) => value - amount);
      setUsers((value) => value + 1);
      setMinted(amount);
      setKey(newKey);
      setHistory((items) => [{ id: `#${users + 1}`, key: newKey, amount, time: "الآن" }, ...items].slice(0, 4));
      setIsMinting(false);
      toast.success("تم تسجيل عملية السك محلياً", { description: "احتفظ بالمفتاح في مكان آمن قبل مغادرة الصفحة." });
    }, 780);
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
          <p className="hero-lead">HDB عملة رقمية بشبكة خاصة. لا تعدين، لا ملفات شخصية، ولا ضجيج. زيارة واحدة تكفي لفتح أول كتلة لك.</p>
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
          <p className="panel-copy">كل عملية سك تمنحك نصف المعروض الحالي. الكمية التالية تصبح أندر تلقائياً، وتسجَّل العملية في سجل الشبكة المحلي.</p>
          <button className={`mint-button ${isMinting ? "is-minting" : ""}`} onClick={handleMint} disabled={isMinting || remaining <= 0}>
            <span className="mint-symbol">✦</span><span>{isMinting ? "جاري فتح الكتلة…" : remaining <= 0 ? "اكتمل العرض" : "سك الآن"}</span><small>{remaining > 0 ? `احصل على ${formatNumber(Math.floor(remaining / 2))} HDB` : "لا توجد كمية متبقية"}</small>
          </button>
          <div className="protocol-note"><ShieldCheck size={16} /><span>لا نطلب اسماً أو بريداً. هذه واجهة تجربة محلية، وليست ربطاً بشبكة إنتاجية.</span></div>
        </div>

        <aside className="side-rail" id="explorer">
          <div className="rail-heading"><span className="kicker">LIVE EXPLORER</span><a href="#history">عرض الكل <ChevronLeft size={14} /></a></div>
          <div className="chain-state"><div><span>البلوك الحالي</span><strong>#15,842</strong></div><div><span>المعاملات</span><strong>{formatNumber(users)}</strong></div></div>
          <div className="history-list" id="history">{history.map((item, index) => <div className="history-item" key={`${item.id}-${index}`}><span className="history-node" /><div><b>{item.id} <small>{item.time}</small></b><p>{item.key.slice(0, 16)}…</p></div><strong>{formatNumber(item.amount)} <small>HDB</small></strong></div>)}</div>
          <div className="rail-foot"><CircleHelp size={15} /><span>السك متاح مرة واحدة لكل جلسة</span></div>
        </aside>
      </section>

      {key && <section className="key-reveal container" aria-live="polite"><div className="key-top"><span className="kicker">YOUR PRIVATE KEY / حفظ فوري</span><span className="key-badge">تم التأكيد</span></div><div className="key-value">{key}</div><div className="key-details"><div><span>رصيدك</span><strong>{formatNumber(minted)} HDB</strong></div><div><span>رقمك في التسلسل</span><strong>#{formatNumber(users)}</strong></div><div className="key-actions"><button onClick={copyKey}><Copy size={15} /> نسخ المفتاح</button><button onClick={downloadKey}><Download size={15} /> تنزيل</button></div></div><div className="warning"><span>!</span><p><b>احتفظ بمفتاحك الخاص.</b> لا يمكن استرداده إذا فُقد، ولا ترسله لأي شخص أو تضعه في موقع غير موثوق.</p></div></section>}

      <footer className="footer container"><div><span className="footer-seal">✦</span><b>HDB</b><span>شبكة خاصة للندرة الرقمية</span></div><div><span>HDB CHAIN / PRIVATE · POA · RUST</span><a href="#top">العودة للأعلى <ArrowUpLeft size={14} /></a></div></footer>
    </main>
  );
}
