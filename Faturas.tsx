import React, { useState, useEffect } from 'react';
import { api, Bill, Card } from '../services/api';
import { Plus, Trash2, Calendar, ChevronRight, Edit2, Check, X, CreditCard } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Faturas() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [cardId, setCardId] = useState('');
  const [dueDay, setDueDay] = useState('10');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editCardId, setEditCardId] = useState('');
  const [editDueDay, setEditDueDay] = useState('');
  const [editMonth, setEditMonth] = useState('');
  const [editYear, setEditYear] = useState('');

  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    const now = new Date();
    setMonth(String(now.getMonth() + 1).padStart(2, '0'));
    setYear(String(now.getFullYear()));
    loadData();
  }, []);

  const loadData = async () => {
    const [billsData, cardsData] = await Promise.all([
      api.getBills(),
      api.getCards()
    ]);
    setBills(billsData);
    setCards(cardsData);
    if (cardsData.length > 0 && !cardId) {
      setCardId(String(cardsData[0].id));
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dueDay || !month || !year) return;
    await api.addBill(cardId ? parseInt(cardId) : null, parseInt(dueDay), month, year);
    loadData();
  };

  const handleDelete = async (id: number) => {
    await api.deleteBill(id);
    setDeletingId(null);
    loadData();
  };

  const startEdit = (bill: Bill) => {
    setEditingId(bill.id);
    setEditCardId(bill.card_id ? String(bill.card_id) : '');
    setEditDueDay(String(bill.due_day));
    setEditMonth(bill.month);
    setEditYear(bill.year);
  };

  const saveEdit = async () => {
    if (editingId && editDueDay && editMonth && editYear) {
      await api.updateBill(editingId, editCardId ? parseInt(editCardId) : null, parseInt(editDueDay), editMonth, editYear);
      setEditingId(null);
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-pink-100">
        <h2 className="text-lg font-medium text-pink-900 mb-4">Nova Fatura</h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-pink-700 uppercase tracking-wider mb-1">Cartão</label>
            <select
              value={cardId}
              onChange={(e) => setCardId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none transition-all"
            >
              <option value="">Sem cartão específico</option>
              {cards.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-pink-700 uppercase tracking-wider mb-1">Dia do Vencimento</label>
              <input
                type="number"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none transition-all"
                placeholder="Ex: 10"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-pink-700 uppercase tracking-wider mb-1">Mês/Ano</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="w-1/2 px-4 py-3 rounded-xl bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none transition-all"
                  placeholder="MM"
                  maxLength={2}
                />
                <input
                  type="text"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-1/2 px-4 py-3 rounded-xl bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none transition-all"
                  placeholder="AAAA"
                  maxLength={4}
                />
              </div>
            </div>
          </div>
          <button
            type="submit"
            className="w-full bg-pink-500 hover:bg-pink-600 text-white font-medium py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Criar Fatura
          </button>
        </form>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-medium text-pink-900 uppercase tracking-wider px-2">Faturas Cadastradas</h2>
        {bills.length === 0 ? (
          <p className="text-center text-pink-400 py-8">Nenhuma fatura cadastrada ainda.</p>
        ) : (
          bills.map((bill) => (
            <div key={bill.id} className="bg-white p-4 rounded-2xl shadow-sm border border-pink-100 flex flex-col gap-2">
              {editingId === bill.id ? (
                <div className="space-y-3">
                  <select
                    value={editCardId}
                    onChange={(e) => setEditCardId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                  >
                    <option value="">Sem cartão</option>
                    {cards.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={editDueDay}
                      onChange={(e) => setEditDueDay(e.target.value)}
                      className="w-1/3 px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                      placeholder="Dia"
                    />
                    <input
                      type="text"
                      value={editMonth}
                      onChange={(e) => setEditMonth(e.target.value)}
                      className="w-1/3 px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                      placeholder="Mês"
                    />
                    <input
                      type="text"
                      value={editYear}
                      onChange={(e) => setEditYear(e.target.value)}
                      className="w-1/3 px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                      placeholder="Ano"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setEditingId(null)} className="px-4 py-2 text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-xl text-sm font-medium transition-colors">
                      Cancelar
                    </button>
                    <button onClick={saveEdit} className="px-4 py-2 text-white bg-green-500 hover:bg-green-600 rounded-xl text-sm font-medium transition-colors">
                      Salvar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between group">
                  <Link to={`/faturas/${bill.id}`} className="flex-1 flex items-center gap-4">
                    <div className="bg-pink-100 text-pink-600 p-3 rounded-xl">
                      <Calendar className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900 flex items-center gap-2">
                        Vencimento dia {bill.due_day}
                      </h3>
                      <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-2">
                        {bill.card_name && <span className="flex items-center gap-1"><CreditCard className="w-3 h-3"/> {bill.card_name}</span>}
                        <span>Ref: {bill.month}/{bill.year}</span>
                      </p>
                    </div>
                  </Link>
                  <div className="flex items-center gap-1">
                    {deletingId === bill.id ? (
                      <div className="flex items-center gap-2 bg-red-50 p-1 rounded-xl">
                        <span className="text-xs text-red-600 font-medium px-2">Excluir?</span>
                        <button onClick={() => handleDelete(bill.id)} className="p-1.5 text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors">
                          <Check className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeletingId(null)} className="p-1.5 text-gray-500 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => startEdit(bill)}
                          className="p-2 text-pink-300 hover:text-pink-600 hover:bg-pink-50 rounded-full transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeletingId(bill.id)}
                          className="p-2 text-pink-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <Link to={`/faturas/${bill.id}`} className="p-2 text-pink-400 hover:text-pink-600 transition-colors">
                          <ChevronRight className="w-5 h-5" />
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
