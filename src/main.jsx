import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import Papa from "papaparse";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";
import {
  Activity, ArrowDownLeft, ArrowUpRight, BarChart3, Bell, CalendarDays,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, CreditCard, Download,
  FileSpreadsheet, Filter, Home, Lightbulb, Menu, Plus, Search, Settings,
  ShieldCheck, Sparkles, Target, TrendingUp, Upload, Wallet, X
} from "lucide-react";
import "./styles.css";

const COLORS = ["#67e8a5", "#8ab4ff", "#c4a5ff", "#f7c873", "#ff9c9c", "#72d5d0", "#a4b0bd"];
const CATEGORIES = ["Housing", "Food & dining", "Shopping", "Transport", "Entertainment", "Health", "Other", "Salary"];

function parseRows(raw) {
  return raw.map((r, i) => {
    const amount = Math.abs(Number(String(r.amount ?? "").replace(/[₹$£€,\s]/g, "")));
    const kind = String(r.transaction_type ?? r.type ?? "").toLowerCase();
    const signed = kind === "credit" || kind === "income" ? amount : -amount;
    return {
      id: String(r.transaction_id ?? r.id ?? `row-${i + 1}`),
      date: String(r.date ?? r.transaction_date ?? ""),
      description: String(r.description ?? r.merchant ?? "Transaction"),
      category: String(r.category ?? "Other"),
      amount: signed,
      payment_method: String(r.payment_method ?? ""),
      transaction_type: signed >= 0 ? "Credit" : "Debit"
    };
  }).filter(t => t.date && Number.isFinite(t.amount));
}

const initialBudgets = [
  { category: "Food & dining", amount: 12000 },
  { category: "Shopping", amount: 10000 },
  { category: "Transport", amount: 5000 },
  { category: "Entertainment", amount: 4000 }
];

function App() {
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState(initialBudgets);
  const [page, setPage] = useState("Overview");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [month, setMonth] = useState("All months");
  const [currency, setCurrency] = useState("INR");
  const [showBudget, setShowBudget] = useState(false);
  const [budgetCategory, setBudgetCategory] = useState("Food & dining");
  const [budgetAmount, setBudgetAmount] = useState("5000");
  const [notice, setNotice] = useState("Import your transaction CSV to get started.");
  const [mobileNav, setMobileNav] = useState(false);

  const fmt = n => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(n || 0);
  const months = useMemo(() => [...new Set(transactions.map(t => t.date.slice(0, 7)))].sort().reverse(), [transactions]);
  const filtered = useMemo(() => transactions.filter(t =>
    (category === "All categories" || t.category === category) &&
    (month === "All months" || t.date.startsWith(month)) &&
    (`${t.description} ${t.category} ${t.payment_method}`.toLowerCase().includes(query.toLowerCase()))
  ).sort((a,b) => b.date.localeCompare(a.date)), [transactions, category, month, query]);

  const totals = useMemo(() => {
    const income = filtered.reduce((s,t) => s + Math.max(0,t.amount), 0);
    const expenses = filtered.reduce((s,t) => s + Math.max(0,-t.amount), 0);
    return { income, expenses, savings: income-expenses, rate: income ? ((income-expenses)/income)*100 : 0 };
  }, [filtered]);

  const spendByCategory = useMemo(() => {
    const map = {};
    filtered.filter(t => t.amount < 0).forEach(t => map[t.category] = (map[t.category] || 0) + Math.abs(t.amount));
    return Object.entries(map).map(([name,value]) => ({name,value})).sort((a,b)=>b.value-a.value);
  }, [filtered]);

  const cashflow = useMemo(() => {
    const map = {};
    filtered.forEach(t => {
      const key = t.date.slice(0,7);
      map[key] ||= { month: new Date(`${key}-02`).toLocaleString("en",{month:"short",year:"2-digit"}), income:0, expenses:0 };
      if (t.amount >= 0) map[key].income += t.amount; else map[key].expenses += Math.abs(t.amount);
    });
    return Object.values(map).reverse();
  }, [filtered]);

  function importFile(file) {
    if (!file) return;
    Papa.parse(file, { header:true, skipEmptyLines:true, complete: result => {
      const rows = parseRows(result.data);
      if (!rows.length) { setNotice("Could not find valid transactions. Expected date, amount and transaction_type columns."); return; }
      const seen = new Set(transactions.map(t => `${t.date}|${t.description}|${t.amount}`));
      const fresh = rows.filter(t => { const k=`${t.date}|${t.description}|${t.amount}`; if(seen.has(k)) return false; seen.add(k); return true; });
      setTransactions(old => [...old, ...fresh]);
      setNotice(`Imported ${fresh.length} transactions. Skipped ${rows.length-fresh.length} duplicates.`);
      setPage("Overview");
    }, error: () => setNotice("CSV import failed. Please check the file and try again.") });
  }

  function exportCsv() {
    const csv = Papa.unparse(filtered.map(t => ({
      transaction_id:t.id, date:t.date, description:t.description, amount:Math.abs(t.amount),
      transaction_type:t.amount >= 0 ? "Credit" : "Debit", category:t.category, payment_method:t.payment_method
    })));
    const url = URL.createObjectURL(new Blob([csv], {type:"text/csv"}));
    const a = document.createElement("a"); a.href=url; a.download="spendsense-transactions.csv"; a.click(); URL.revokeObjectURL(url);
  }

  function saveBudget() {
    const value = Number(budgetAmount);
    if (!value || value < 0) return;
    setBudgets(old => [...old.filter(b => b.category !== budgetCategory), {category:budgetCategory, amount:value}]);
    setShowBudget(false); setNotice(`${budgetCategory} budget updated.`);
  }

  const nav = [
    ["Overview", Home], ["Transactions", FileSpreadsheet], ["Budgets", Wallet], ["Insights", Sparkles]
  ];

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="brand"><span className="brand-mark"><Activity size={22}/></span><span>Spend<span className="mint">Sense</span><small>PERSONAL FINANCE</small></span></div>
      <div className="nav-caption">WORKSPACE</div>
      {nav.map(([name,Icon]) => <button key={name} className={`nav-link ${page===name?"active":""}`} onClick={()=>{setPage(name);setMobileNav(false)}}><Icon size={18}/>{name}</button>)}
      <div className="sidebar-bottom">
        <div className="privacy"><ShieldCheck size={20}/><strong>Your money. Your space.</strong><p>Your transaction data stays in this browser session.</p></div>
        <button className="nav-link" onClick={()=>setNotice("Choose your preferred currency from the selector above.")}><Settings size={18}/>Settings</button>
        <div className="user-chip"><div className="avatar">S</div><div><b>Personal workspace</b><small>Local session</small></div></div>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <button className="mobile-menu icon-btn" onClick={()=>setMobileNav(!mobileNav)}><Menu size={20}/></button>
        <div className="crumb">Workspace <ChevronRight size={14}/><b>{page}</b></div>
        <div className="top-actions">
          <span className="private"><i/> Local data</span>
          <select value={currency} onChange={e=>setCurrency(e.target.value)} aria-label="Currency">
            <option value="INR">INR ₹</option><option value="USD">USD $</option><option value="GBP">GBP £</option><option value="EUR">EUR €</option>
          </select>
        </div>
      </header>

      <div className="content">
        <div className="heading">
          <div><div className="eyebrow">YOUR FINANCIAL PICTURE</div><h1>{page}<span>.</span></h1><p>A little clarity. A lot more confidence.</p></div>
          <label className="upload-btn"><Upload size={16}/> Import CSV<input type="file" accept=".csv,text/csv" onChange={e=>importFile(e.target.files?.[0])}/></label>
        </div>
        {notice && <div className="notice"><span>{notice}</span><button onClick={()=>setNotice("")}><X size={15}/></button></div>}

        <section className="hero">
          <div className="hero-copy"><div className="hero-tag"><span/> SMARTER MONEY HABITS START HERE</div><h2>Good habits.<br/><em>Brighter future.</em></h2><p>Know where your money goes. Decide where it takes you.</p></div>
          <div className="hero-orbit"><div className="orbit-ring"/><div className="coin">₹</div><div className="float-card">↗ <b>Money in motion</b></div></div>
        </section>

        <div className="filters">
          <div className="filter-item"><CalendarDays size={16}/><select value={month} onChange={e=>setMonth(e.target.value)}><option>All months</option>{months.map(m=><option key={m} value={m}>{m}</option>)}</select></div>
          <div className="filter-item"><Filter size={16}/><select value={category} onChange={e=>setCategory(e.target.value)}><option>All categories</option>{[...new Set(transactions.map(t=>t.category))].sort().map(c=><option key={c}>{c}</option>)}</select></div>
          <div className="search-box"><Search size={16}/><input placeholder="Search transactions..." value={query} onChange={e=>setQuery(e.target.value)}/></div>
          <button className="ghost-btn" onClick={exportCsv} disabled={!filtered.length}><Download size={16}/> Export CSV</button>
        </div>

        {page==="Overview" && <>
          <div className="kpi-grid">
            <Kpi label="Total income" value={fmt(totals.income)} icon={<ArrowDownLeft/>} tone="green" foot="Credits recorded"/>
            <Kpi label="Total expenses" value={fmt(totals.expenses)} icon={<ArrowUpRight/>} tone="rose" foot="Debits recorded"/>
            <Kpi label="Net savings" value={fmt(totals.savings)} icon={<Wallet/>} tone="blue" foot="Income minus expenses"/>
            <Kpi label="Savings rate" value={`${totals.rate.toFixed(1)}%`} icon={<Target/>} tone="gold" foot="Net savings ÷ income"/>
          </div>
          <div className="chart-grid">
            <section className="panel"><div className="panel-head"><div><h3>Cash flow</h3><p>Income and expenses over time</p></div><span className="chart-pill">MONTHLY</span></div>
              <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={cashflow}><defs><linearGradient id="inc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#67e8a5" stopOpacity=".3"/><stop offset="100%" stopColor="#67e8a5" stopOpacity="0"/></linearGradient></defs><CartesianGrid stroke="#263a34" strokeDasharray="4 5" vertical={false}/><XAxis dataKey="month" stroke="#81938a" fontSize={11}/><YAxis stroke="#81938a" fontSize={10} tickFormatter={v=>`${Math.round(v/1000)}k`}/><Tooltip contentStyle={{background:"#10211b",border:"1px solid #294238",borderRadius:12}}/><Area type="monotone" dataKey="income" stroke="#67e8a5" fill="url(#inc)" strokeWidth={2.5}/><Area type="monotone" dataKey="expenses" stroke="#f59b9b" fill="#f59b9b" fillOpacity={.08} strokeWidth={2}/></AreaChart></ResponsiveContainer></div>
            </section>
            <section className="panel"><div className="panel-head"><div><h3>Spending breakdown</h3><p>Expenses by category</p></div><BarChart3 size={18}/></div>
              <div className="donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={spendByCategory} dataKey="value" nameKey="name" innerRadius={58} outerRadius={83} paddingAngle={3}>{spendByCategory.map((d,i)=><Cell key={d.name} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip formatter={v=>fmt(v)}/></PieChart></ResponsiveContainer></div>
              <div className="legend">{spendByCategory.slice(0,5).map((d,i)=><span key={d.name}><i style={{background:COLORS[i%COLORS.length]}}/>{d.name}<b>{fmt(d.value)}</b></span>)}</div>
            </section>
          </div>
          <section className="panel transactions-panel"><div className="panel-head"><div><h3>Recent transactions</h3><p>{filtered.length} matching records</p></div><button className="text-btn" onClick={()=>setPage("Transactions")}>View all <ArrowUpRight size={15}/></button></div><TransactionTable rows={filtered.slice(0,7)} fmt={fmt}/></section>
        </>}

        {page==="Transactions" && <section className="panel transactions-panel"><div className="panel-head"><div><h3>All transactions</h3><p>Search, filter and export your records</p></div><span className="chart-pill">{filtered.length} RECORDS</span></div><TransactionTable rows={filtered} fmt={fmt}/></section>}

        {page==="Budgets" && <><div className="section-title"><div><h2>Category budgets</h2><p>Set limits and keep an eye on spending.</p></div><button className="primary-btn" onClick={()=>setShowBudget(true)}><Plus size={16}/> Add budget</button></div><div className="budget-grid">{budgets.map(b=>{const spent=spendByCategory.find(s=>s.name===b.category)?.value||0;const pct=b.amount?Math.min(100,spent/b.amount*100):0;return <section className="panel budget-card" key={b.category}><div className="budget-head"><b>{b.category}</b><span>{pct.toFixed(0)}%</span></div><h3>{fmt(spent)} <small>of {fmt(b.amount)}</small></h3><div className="progress"><i style={{width:`${pct}%`,background:pct>=100?"#f59b9b":"#67e8a5"}}/></div><p>{fmt(Math.max(0,b.amount-spent))} remaining</p></section>})}</div></>}

        {page==="Insights" && <><div className="section-title"><div><h2>Spending insights</h2><p>Observations calculated from the visible transaction records.</p></div><span className="chart-pill">DATA-BASED</span></div><div className="insight-grid"><Insight icon={<Lightbulb/>} title="Your current cash flow" body={`Income is ${fmt(totals.income)} and expenses are ${fmt(totals.expenses)} across the selected records. Net cash flow is ${fmt(totals.savings)}.`}/><Insight icon={<TrendingUp/>} title="Largest spending category" body={spendByCategory[0]?`${spendByCategory[0].name} is your largest recorded expense category at ${fmt(spendByCategory[0].value)}.`:"Import transactions to identify your largest expense category."}/><Insight icon={<Target/>} title="Savings rate" body={`Your calculated savings rate is ${totals.rate.toFixed(1)}%. This is net savings divided by recorded income.`}/></div></>}
      </div>
      <footer> <span><ShieldCheck size={14}/> Your data stays in this browser session.</span><span>SpendSense · Personal finance, with a little more sense.</span></footer>
    </main>

    {showBudget && <div className="modal-backdrop" onClick={()=>setShowBudget(false)}><div className="modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowBudget(false)}><X/></button><h2>Set category budget</h2><label>Category<select value={budgetCategory} onChange={e=>setBudgetCategory(e.target.value)}>{CATEGORIES.filter(c=>c!=="Salary").map(c=><option key={c}>{c}</option>)}</select></label><label>Budget amount<input type="number" min="0" value={budgetAmount} onChange={e=>setBudgetAmount(e.target.value)}/></label><button className="primary-btn full" onClick={saveBudget}>Save budget</button></div></div>}
  </div>;
}

function Kpi({label,value,icon,tone,foot}) { return <section className={`panel kpi ${tone}`}><div className="kpi-top"><span>{label}</span><i>{icon}</i></div><h2>{value}</h2><p>{foot}</p></section>; }
function Insight({icon,title,body}) { return <section className="panel insight"><i>{icon}</i><h3>{title}</h3><p>{body}</p></section>; }
function TransactionTable({rows,fmt}) { return <div className="table-wrap">{rows.length?<table><thead><tr><th>TRANSACTION</th><th>DATE</th><th>CATEGORY</th><th>PAYMENT</th><th className="right">AMOUNT</th></tr></thead><tbody>{rows.map(t=><tr key={t.id}><td><b>{t.description}</b><small>{t.id}</small></td><td>{t.date}</td><td><span className="category">{t.category}</span></td><td>{t.payment_method||"—"}</td><td className={`right amount ${t.amount>=0?"positive":"negative"}`}>{t.amount>=0?"+":"−"}{fmt(Math.abs(t.amount))}</td></tr>)}</tbody></table>:<div className="empty"><FileSpreadsheet size={28}/><b>No transactions yet</b><span>Import your CSV file to populate the dashboard.</span></div>}</div>; }

createRoot(document.getElementById("root")).render(<App/>);
