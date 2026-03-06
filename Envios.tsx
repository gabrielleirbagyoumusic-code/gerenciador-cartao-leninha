import React, { useState, useEffect } from 'react';
import { api, Bill, Expense, Person, Card } from '../services/api';
import { MessageCircle, FileText, ChevronDown, CreditCard, Calendar } from 'lucide-react';

export default function Dashboard() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  
  const [selectedMonthYear, setSelectedMonthYear] = useState<string>('');
  const [selectedCardId, setSelectedCardId] = useState<string>('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [billsData, cardsData, peopleData] = await Promise.all([
      api.getBills(),
      api.getCards(),
      api.getPeople(),
    ]);
    setBills(billsData);
    setCards(cardsData);
    setPeople(peopleData);
    
    // Set default month/year to the most recent bill's month/year
    if (billsData.length > 0) {
      const firstBill = billsData[0];
      setSelectedMonthYear(`${firstBill.month}/${firstBill.year}`);
    } else {
      const now = new Date();
      setSelectedMonthYear(`${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`);
    }
  };

  useEffect(() => {
    if (selectedMonthYear) {
      loadExpensesForMonth(selectedMonthYear);
    }
  }, [selectedMonthYear, bills]);

  const loadExpensesForMonth = async (monthYear: string) => {
    const [month, year] = monthYear.split('/');
    const monthBills = bills.filter(b => b.month === month && b.year === year);
    
    let allExpenses: Expense[] = [];
    for (const bill of monthBills) {
      const exps = await api.getExpenses(bill.id);
      allExpenses = [...allExpenses, ...exps];
    }
    setExpenses(allExpenses);
  };

  const getFilteredBills = () => {
    const [month, year] = selectedMonthYear.split('/');
    let filtered = bills.filter(b => b.month === month && b.year === year);
    if (selectedCardId !== 'all') {
      filtered = filtered.filter(b => String(b.card_id) === selectedCardId);
    }
    return filtered;
  };

  const getFilteredExpenses = () => {
    const filteredBills = getFilteredBills();
    const billIds = filteredBills.map(b => b.id);
    return expenses.filter(e => billIds.includes(e.bill_id));
  };

  const calculateSummary = () => {
    const summary: Record<number, { total: number; expenses: (Expense & { bill: Bill })[]; remaining: number }> = {};
    const filteredBills = getFilteredBills();
    const filteredExpenses = getFilteredExpenses();

    people.forEach(p => {
      summary[p.id] = { total: 0, expenses: [], remaining: 0 };
    });

    filteredExpenses.forEach(exp => {
      if (exp.person_id && summary[exp.person_id]) {
        const bill = filteredBills.find(b => b.id === exp.bill_id);
        if (bill) {
          summary[exp.person_id].total += exp.amount;
          summary[exp.person_id].expenses.push({ ...exp, bill });
          
          if (exp.total_installments && exp.current_installment) {
            const remainingInstallments = exp.total_installments - exp.current_installment;
            if (remainingInstallments > 0) {
              summary[exp.person_id].remaining += (exp.amount * remainingInstallments);
            }
          }
        }
      }
    });

    return summary;
  };

  const handleSendWhatsApp = (person: Person, data: { total: number; expenses: (Expense & { bill: Bill })[]; remaining: number }, type: 'total' | 'detailed') => {
    if (data.total === 0) {
      alert(`${person.name} não tem despesas neste período.`);
      return;
    }

    let message = `Oi ${person.name}, o resumo das faturas de *${selectedMonthYear}* chegou!\n\n`;
    message += `*Seu total este mês: R$ ${data.total.toFixed(2).replace('.', ',')}*\n\n`;
    
    if (type === 'detailed') {
      message += `*Detalhes das suas compras:*\n`;
      
      // Group by card
      const byCard: Record<string, typeof data.expenses> = {};
      data.expenses.forEach(exp => {
        const cardName = exp.bill.card_name || 'Sem Cartão';
        if (!byCard[cardName]) byCard[cardName] = [];
        byCard[cardName].push(exp);
      });

      Object.entries(byCard).forEach(([cardName, exps]) => {
        message += `\n💳 *${cardName}*\n`;
        exps.forEach(exp => {
          message += `- ${exp.description}: R$ ${exp.amount.toFixed(2).replace('.', ',')}`;
          if (exp.total_installments) {
            message += ` (Parc. ${exp.current_installment}/${exp.total_installments})`;
          }
          message += `\n`;
        });
      });

      if (data.remaining > 0) {
        message += `\n*Previsão para próximos meses (parcelas restantes):* R$ ${data.remaining.toFixed(2).replace('.', ',')}\n`;
      }
    }
    
    message += `\nQualquer dúvida, me avisa!`;

    const encodedMessage = encodeURIComponent(message);
    const cleanPhone = person.phone.replace(/\D/g, '');
    
    window.open(`https://wa.me/${cleanPhone}?text=${encodedMessage}`, '_blank');
  };

  // Get unique month/years from bills
  const monthYears = Array.from(new Set(bills.map(b => `${b.month}/${b.year}`)));
  const summary = calculateSummary();
  const filteredExpenses = getFilteredExpenses();
  const totalGeral = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-pink-100 space-y-4">
        <div>
          <h2 className="text-sm font-medium text-pink-700 uppercase tracking-wider mb-2">Mês de Referência</h2>
          <div className="relative">
            <select
              value={selectedMonthYear}
              onChange={(e) => setSelectedMonthYear(e.target.value)}
              className="w-full appearance-none bg-pink-50 text-pink-900 font-semibold text-lg px-4 py-3 rounded-xl border-none focus:ring-2 focus:ring-pink-300 outline-none transition-all pr-10"
            >
              {monthYears.length === 0 && <option value="">Nenhuma fatura...</option>}
              {monthYears.map(my => (
                <option key={my} value={my}>{my}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-pink-500 pointer-events-none" />
          </div>
        </div>

        <div>
          <h2 className="text-sm font-medium text-pink-700 uppercase tracking-wider mb-2">Cartão</h2>
          <div className="relative">
            <select
              value={selectedCardId}
              onChange={(e) => setSelectedCardId(e.target.value)}
              className="w-full appearance-none bg-pink-50 text-pink-900 font-medium px-4 py-3 rounded-xl border-none focus:ring-2 focus:ring-pink-300 outline-none transition-all pr-10"
            >
              <option value="all">Todos os Cartões</option>
              <option value="null">Sem Cartão Específico</option>
              {cards.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-pink-500 pointer-events-none" />
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-pink-100 text-center">
        <h2 className="text-sm font-medium text-pink-700 uppercase tracking-wider mb-2">Total do Período</h2>
        <p className="text-4xl font-light text-gray-900 tracking-tight">
          R$ {totalGeral.toFixed(2).replace('.', ',')}
        </p>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-medium text-pink-900 uppercase tracking-wider px-2">Resumo por Pessoa</h2>
        
        {people.length === 0 ? (
          <p className="text-center text-pink-400 py-8">Cadastre pessoas para ver o resumo.</p>
        ) : (
          people.map(person => {
            const data = summary[person.id];
            if (!data) return null;
            
            const hasExpenses = data.total > 0;

            return (
              <details key={person.id} className="group bg-white p-5 rounded-3xl shadow-sm border border-pink-100 flex flex-col gap-4">
                <summary className="flex justify-between items-center cursor-pointer list-none">
                  <div className="flex items-center gap-2">
                    <ChevronDown className="w-5 h-5 text-pink-400 group-open:-rotate-180 transition-transform" />
                    <div>
                      <h3 className="font-semibold text-gray-900 text-lg">{person.name}</h3>
                      <p className="text-sm text-gray-500">{data.expenses.length} despesas</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-light text-pink-600 tracking-tight">
                      R$ {data.total.toFixed(2).replace('.', ',')}
                    </p>
                    {data.remaining > 0 && (
                      <p className="text-[10px] font-medium text-gray-400 uppercase tracking-wider mt-1">
                        Restante: R$ {data.remaining.toFixed(2).replace('.', ',')}
                      </p>
                    )}
                  </div>
                </summary>

                <div className="mt-4 space-y-4">
                  {hasExpenses && (
                    <div className="bg-pink-50/50 p-3 rounded-xl space-y-2">
                      {data.expenses.map(exp => (
                        <div key={exp.id} className="flex justify-between text-sm">
                          <span className="text-gray-600 truncate pr-2">
                            {exp.description}
                            {exp.bill.card_name && <span className="text-xs text-pink-400 ml-1">({exp.bill.card_name})</span>}
                          </span>
                          <span className="font-medium text-gray-900 whitespace-nowrap">R$ {exp.amount.toFixed(2).replace('.', ',')}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSendWhatsApp(person, data, 'total')}
                      disabled={!hasExpenses}
                      className={`flex-1 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors ${
                        hasExpenses 
                          ? 'bg-[#25D366] hover:bg-[#128C7E] text-white' 
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      <MessageCircle className="w-5 h-5" />
                      <span className="text-sm">Enviar Total</span>
                    </button>
                    
                    <button
                      onClick={() => handleSendWhatsApp(person, data, 'detailed')}
                      disabled={!hasExpenses}
                      className={`flex-1 py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors ${
                        hasExpenses 
                          ? 'bg-white border-2 border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white' 
                          : 'bg-gray-100 border-2 border-gray-200 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      <FileText className="w-5 h-5" />
                      <span className="text-sm">Enviar Detalhado</span>
                    </button>
                  </div>
                </div>
              </details>
            );
          })
        )}
      </div>
    </div>
  );
}
