import React, { useState, useEffect } from 'react';
import { api, Person } from '../services/api';
import { Plus, Trash2, Phone, Edit2, Check, X } from 'lucide-react';

export default function Pessoas() {
  const [people, setPeople] = useState<Person[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  useEffect(() => {
    loadPeople();
  }, []);

  const loadPeople = async () => {
    const data = await api.getPeople();
    setPeople(data);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) return;
    await api.addPerson(name, phone);
    setName('');
    setPhone('');
    loadPeople();
  };

  const handleDelete = async (id: number) => {
    if (confirm('Tem certeza que deseja excluir esta pessoa? As despesas dela ficarão sem responsável.')) {
      await api.deletePerson(id);
      loadPeople();
    }
  };

  const startEdit = (person: Person) => {
    setEditingId(person.id);
    setEditName(person.name);
    setEditPhone(person.phone);
  };

  const saveEdit = async () => {
    if (editingId && editName && editPhone) {
      await api.updatePerson(editingId, editName, editPhone);
      setEditingId(null);
      loadPeople();
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-pink-100">
        <h2 className="text-lg font-medium text-pink-900 mb-4">Nova Pessoa</h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-pink-700 uppercase tracking-wider mb-1">Nome</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none transition-all"
              placeholder="Ex: João Silva"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-pink-700 uppercase tracking-wider mb-1">WhatsApp</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none transition-all"
              placeholder="Ex: 5511999999999"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-pink-500 hover:bg-pink-600 text-white font-medium py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Adicionar Pessoa
          </button>
        </form>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-medium text-pink-900 uppercase tracking-wider px-2">Pessoas Cadastradas ({people.length})</h2>
        {people.length === 0 ? (
          <p className="text-center text-pink-400 py-8">Nenhuma pessoa cadastrada ainda.</p>
        ) : (
          <div className="space-y-3 max-h-[50vh] overflow-y-auto pb-4 pr-1">
            {people.map((person) => (
              <div key={person.id} className="bg-white p-4 rounded-2xl shadow-sm border border-pink-100 flex flex-col gap-2">
                {editingId === person.id ? (
                  <div className="flex flex-col gap-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                      placeholder="Nome"
                    />
                    <input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                      placeholder="WhatsApp"
                    />
                    <div className="flex justify-end gap-2 mt-2">
                      <button onClick={() => setEditingId(null)} className="px-4 py-2 text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-xl text-sm font-medium transition-colors">
                        Cancelar
                      </button>
                      <button onClick={saveEdit} className="px-4 py-2 text-white bg-green-500 hover:bg-green-600 rounded-xl text-sm font-medium transition-colors">
                        Salvar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">{person.name}</h3>
                      <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                        <Phone className="w-3 h-3" />
                        {person.phone}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => startEdit(person)}
                        className="p-2 text-pink-300 hover:text-pink-600 hover:bg-pink-50 rounded-full transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(person.id)}
                        className="p-2 text-pink-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
