import React, { useState, useEffect } from 'react';
import { PlusCircle, Trash2, DollarSign, TrendingUp, TrendingDown, CheckSquare, Search } from 'lucide-react';

const ExpensesTab = ({ EXPENSES, updateExpenses, students }) => {
    const [expenses, setExpenses] = useState(EXPENSES || []);
    const [showForm, setShowForm] = useState(false);

    useEffect(() => {
        if (EXPENSES) setExpenses(EXPENSES);
    }, [EXPENSES]);

    const [newExpense, setNewExpense] = useState({
        title: '', amount: '', date: new Date().toISOString().split('T')[0], category: 'Utilities', status: 'Paid'
    });
    const [search, setSearch] = useState('');

    const calcRevenue = () => {
        let total = 0;
        students.forEach(s => {
            (s.feeHistory || []).forEach(h => {
                if(h.status === 'paid' || h.status === 'partial') {
                    // Try to use paidAmount, otherwise fallback
                    if (h.paidAmount !== undefined) {
                        total += Number(h.paidAmount);
                    } else if (h.status === 'paid') {
                        // legacy logic fallback if paidAmount missing
                        const t = h.tuitionFee||1000; const a = h.admissionFee||0; const an = h.annualFee||0;
                        const e = h.examFee||0; const tr = h.transportFee||0; const l = h.labFee||0;
                        const lt = h.lateFine||0; const d = h.discount||0;
                        total += (t+a+an+e+tr+l+lt-d);
                    }
                }
            });
        });
        return total;
    };

    const totalRevenue = calcRevenue();
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const netProfit = totalRevenue - totalExpenses;

    const handleAddExpense = async () => {
        if(!newExpense.title || !newExpense.amount) return;
        const entry = { id: Date.now().toString(), ...newExpense, amount: Number(newExpense.amount) };
        const newList = [entry, ...expenses];
        setExpenses(newList);
        await updateExpenses(newList);
        setShowForm(false);
        setNewExpense({ title: '', amount: '', date: new Date().toISOString().split('T')[0], category: 'Utilities', status: 'Paid' });
    };

    const handleDelete = async (id) => {
        if(!window.confirm("Delete this expense record?")) return;
        const newList = expenses.filter(e => e.id !== id);
        setExpenses(newList);
        await updateExpenses(newList);
    };

    const filtered = expenses.filter(e => e.title.toLowerCase().includes(search.toLowerCase()) || e.category.toLowerCase().includes(search.toLowerCase()));

    return (
        <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#2E2B27' }}>Expense Tracker & P&L</h2>
                    <p style={{ color: '#7A746A', fontSize: '0.9rem', marginTop: '0.25rem' }}>Track outgoing costs and view overall net profit</p>
                </div>
                <button onClick={() => setShowForm(!showForm)} className="btn btn-primary" style={{ gap: '0.4rem' }}>
                    <PlusCircle size={16} /> Log Expense
                </button>
            </div>

            {/* Stats Dashboard */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                <div style={{ background: '#EFF6F1', border: '1px solid #D9EBDF', borderRadius: '16px', padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ color: '#3A845E', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Total Revenue</div>
                    <div style={{ fontSize: '2rem', fontWeight: 800, color: '#2F6E4E', marginTop: '0.5rem' }}>RS {totalRevenue.toLocaleString()}</div>
                    <TrendingUp size={60} style={{ position: 'absolute', right: '-10px', bottom: '-10px', color: '#3A845E', opacity: 0.1 }} />
                </div>
                <div style={{ background: '#FAF9F6', border: '1px solid #F5DEDA', borderRadius: '16px', padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ color: '#B4463C', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Total Expenses</div>
                    <div style={{ fontSize: '2rem', fontWeight: 800, color: '#9C3A31', marginTop: '0.5rem' }}>RS {totalExpenses.toLocaleString()}</div>
                    <TrendingDown size={60} style={{ position: 'absolute', right: '-10px', bottom: '-10px', color: '#B4463C', opacity: 0.1 }} />
                </div>
                <div style={{ background: netProfit >= 0 ? '#FAF9F6' : '#FAF5EC', border: `1px solid ${netProfit >= 0 ? '#E1EAE4' : '#E6D0A8'}`, borderRadius: '16px', padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ color: netProfit >= 0 ? '#6E9580' : '#8C6A3D', fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Net Profit</div>
                    <div style={{ fontSize: '2rem', fontWeight: 800, color: netProfit >= 0 ? '#6E9580' : '#8C6A3D', marginTop: '0.5rem' }}>RS {netProfit.toLocaleString()}</div>
                    <DollarSign size={60} style={{ position: 'absolute', right: '-10px', bottom: '-10px', color: netProfit >= 0 ? '#6E9580' : '#8C6A3D', opacity: 0.1 }} />
                </div>
            </div>

            {showForm && (
                <div className="card" style={{ marginBottom: '2rem', border: '1px solid #F3F1EC', background: '#FAF9F6' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', color: '#1E1C19' }}>Log New Expense</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                        <div>
                            <label className="form-label">Expense Title</label>
                            <input type="text" className="form-input" placeholder="e.g. Electric Bill" value={newExpense.title} onChange={e => setNewExpense({...newExpense, title: e.target.value})} />
                        </div>
                        <div>
                            <label className="form-label">Amount (RS)</label>
                            <input type="number" className="form-input" placeholder="0" value={newExpense.amount} onChange={e => setNewExpense({...newExpense, amount: e.target.value})} />
                        </div>
                        <div>
                            <label className="form-label">Category</label>
                            <select className="form-input" value={newExpense.category} onChange={e => setNewExpense({...newExpense, category: e.target.value})}>
                                <option>Utilities (Elec/Water)</option>
                                <option>Teacher Salaries</option>
                                <option>Staff Wages</option>
                                <option>Building Rent</option>
                                <option>Stationery/Supplies</option>
                                <option>Maintenance</option>
                                <option>Event/Function</option>
                                <option>Other</option>
                            </select>
                        </div>
                        <div>
                            <label className="form-label">Date</label>
                            <input type="date" className="form-input" value={newExpense.date} onChange={e => setNewExpense({...newExpense, date: e.target.value})} />
                        </div>
                    </div>
                    <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
                        <button onClick={handleAddExpense} className="btn btn-primary" style={{ flex: 1 }}>Save Expense Record</button>
                        <button onClick={() => setShowForm(false)} className="btn" style={{ background: '#F3F1EC', color: '#5C574F' }}>Cancel</button>
                    </div>
                </div>
            )}

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '1.2rem 1.5rem', borderBottom: '1px solid #F3F1EC', background: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#2E2B27' }}>Ledger History</h3>
                    <div className="search-box" style={{ width: 'min(250px, 100%)' }}>
                        <Search size={16} />
                        <input type="text" placeholder="Search expenses..." value={search} onChange={e => setSearch(e.target.value)} />
                    </div>
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Description</th>
                            <th>Category</th>
                            <th>Status</th>
                            <th>Amount (RS)</th>
                            <th style={{ textAlign: 'center' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map(exp => (
                            <tr key={exp.id}>
                                <td style={{ fontWeight: 600, color: '#5C574F', fontSize: '0.85rem' }}>{new Date(exp.date).toLocaleDateString('en-GB')}</td>
                                <td><span style={{ fontWeight: 700, color: '#1E1C19' }}>{exp.title}</span></td>
                                <td><span style={{ background: '#FAF9F6', color: '#5C574F', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600 }}>{exp.category}</span></td>
                                <td><span style={{ background: '#EFF6F1', color: '#3A845E', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}><CheckSquare size={12}/> {exp.status}</span></td>
                                <td style={{ fontWeight: 800, color: '#B4463C' }}>{Number(exp.amount).toLocaleString()}</td>
                                <td style={{ textAlign: 'center' }}>
                                    <button onClick={() => handleDelete(exp.id)} className="action-btn delete" title="Delete Expense">
                                        <Trash2 size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                        {filtered.length === 0 && (
                            <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#A8A196', fontStyle: 'italic' }}>No expenses found.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ExpensesTab;
