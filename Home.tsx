import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, Bill, Expense } from '../services/api';
import { FileText, PlusCircle, CreditCard, Users, Send } from 'lucide-react';

export default function Home() {
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [activeBillsCount, setActiveBillsCount] = useState(0);

  useEffect(() => {
    loadSummary();
  }, []);

  const loadSummary = async () => {
    const bills = await api.getBills();
    setActiveBillsCount(bills.length);

    let total = 0;
    for (const bill of bills) {
      const expenses = await api.getExpenses(bill.id);
      total += expenses.reduce((sum, exp) => sum + exp.amount, 0);
    }
    setTotalExpenses(total);
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-pink-500 to-pink-600 p-6 rounded-3xl shadow-md text-white">
        <h2 className="text-sm font-medium uppercase tracking-wider mb-2 opacity-90">Resumo Geral</h2>
        <p className="text-4xl font-light tracking-tight mb-4">
          R$ {totalExpenses.toFixed(2).replace('.', ',')}
        </p>
        <div className="flex items-center gap-2 text-pink-100 text-sm">
          <FileText className="w-4 h-4" />
          <span>{activeBillsCount} faturas ativas</span>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-medium text-pink-900 uppercase tracking-wider px-2">Ações Rápidas</h2>
        <div className="grid grid-cols-2 gap-4">
          <Link to="/faturas" className="bg-white p-4 rounded-2xl shadow-sm border border-pink-100 flex flex-col items-center justify-center gap-3 hover:bg-pink-50 transition-colors">
            <div className="bg-pink-100 p-3 rounded-full text-pink-600">
              <PlusCircle className="w-6 h-6" />
            </div>
            <span className="text-sm font-medium text-gray-700">Cadastrar Fatura</span>
          </Link>
          
          <Link to="/faturas" className="bg-white p-4 rounded-2xl shadow-sm border border-pink-100 flex flex-col items-center justify-center gap-3 hover:bg-pink-50 transition-colors">
            <div className="bg-pink-100 p-3 rounded-full text-pink-600">
              <FileText className="w-6 h-6" />
            </div>
            <span className="text-sm font-medium text-gray-700">Informar Valores</span>
          </Link>

          <Link to="/envios" className="bg-white p-4 rounded-2xl shadow-sm border border-pink-100 flex flex-col items-center justify-center gap-3 hover:bg-pink-50 transition-colors">
            <div className="bg-pink-100 p-3 rounded-full text-pink-600">
              <Send className="w-6 h-6" />
            </div>
            <span className="text-sm font-medium text-gray-700">Fazer Envios</span>
          </Link>

          <Link to="/pessoas" className="bg-white p-4 rounded-2xl shadow-sm border border-pink-100 flex flex-col items-center justify-center gap-3 hover:bg-pink-50 transition-colors">
            <div className="bg-pink-100 p-3 rounded-full text-pink-600">
              <Users className="w-6 h-6" />
            </div>
            <span className="text-sm font-medium text-gray-700">Gerenciar Pessoas</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
