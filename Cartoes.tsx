import React, { useState, useEffect } from 'react';
import { api, Card } from '../services/api';
import { Plus, Trash2, CreditCard, Edit2, X, Check } from 'lucide-react';

export default function Cartoes() {
  const [cards, setCards] = useState<Card[]>([]);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    loadCards();
  }, []);

  const loadCards = async () => {
    const data = await api.getCards();
    setCards(data);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;
    await api.addCard(name);
    setName('');
    loadCards();
  };

  const handleDelete = async (id: number) => {
    if (confirm('Tem certeza que deseja excluir este cartão? Todas as faturas e despesas vinculadas a ele serão apagadas!')) {
      await api.deleteCard(id);
      loadCards();
    }
  };

  const startEdit = (card: Card) => {
    setEditingId(card.id);
    setEditName(card.name);
  };

  const saveEdit = async () => {
    if (editingId && editName) {
      await api.updateCard(editingId, editName);
      setEditingId(null);
      loadCards();
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-pink-100">
        <h2 className="text-lg font-medium text-pink-900 mb-4">Novo Cartão</h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-pink-700 uppercase tracking-wider mb-1">Nome do Cartão</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none transition-all"
              placeholder="Ex: Nubank, Itaú..."
            />
          </div>
          <button
            type="submit"
            className="w-full bg-pink-500 hover:bg-pink-600 text-white font-medium py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Adicionar Cartão
          </button>
        </form>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-medium text-pink-900 uppercase tracking-wider px-2">Cartões Cadastrados</h2>
        {cards.length === 0 ? (
          <p className="text-center text-pink-400 py-8">Nenhum cartão cadastrado ainda.</p>
        ) : (
          cards.map((card) => (
            <div key={card.id} className="bg-white p-4 rounded-2xl shadow-sm border border-pink-100 flex items-center justify-between">
              {editingId === card.id ? (
                <div className="flex-1 flex items-center gap-2 mr-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                    autoFocus
                  />
                  <button onClick={saveEdit} className="p-2 text-green-500 hover:bg-green-50 rounded-full">
                    <Check className="w-5 h-5" />
                  </button>
                  <button onClick={() => setEditingId(null)} className="p-2 text-gray-400 hover:bg-gray-50 rounded-full">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    <div className="bg-pink-100 text-pink-600 p-2 rounded-lg">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <h3 className="font-medium text-gray-900">{card.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => startEdit(card)}
                      className="p-2 text-pink-300 hover:text-pink-600 hover:bg-pink-50 rounded-full transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(card.id)}
                      className="p-2 text-pink-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
