import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, Bill, Expense, Person } from '../services/api';
import { extractExpensesFromImages } from '../services/gemini';
import { Camera, Upload, Trash2, ArrowLeft, Loader2, CheckCircle2, Edit2, Check, X, Plus, FileText, ChevronDown, MessageCircle } from 'lucide-react';

export default function FaturaDetalhes() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [bill, setBill] = useState<Bill | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Manual Add State
  const [isAddingManual, setIsAddingManual] = useState(false);
  const [manualDesc, setManualDesc] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualCurrInst, setManualCurrInst] = useState('');
  const [manualTotInst, setManualTotInst] = useState('');

  // Edit State
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDesc, setEditDesc] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCurrInst, setEditCurrInst] = useState('');
  const [editTotInst, setEditTotInst] = useState('');

  // Text Extraction State
  const [isExtractingText, setIsExtractingText] = useState(false);
  const [textToExtract, setTextToExtract] = useState('');

  const [deletingExpenseId, setDeletingExpenseId] = useState<number | null>(null);

  useEffect(() => {
    if (id) {
      loadData(parseInt(id));
    }
  }, [id]);

  const loadData = async (billId: number) => {
    const [billsData, expensesData, peopleData] = await Promise.all([
      api.getBills(),
      api.getExpenses(billId),
      api.getPeople(),
    ]);
    const currentBill = billsData.find(b => b.id === billId);
    if (currentBill) setBill(currentBill);
    setExpenses(expensesData);
    setPeople(peopleData);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !id) return;

    setIsUploading(true);
    try {
      const base64Images: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const reader = new FileReader();
        const promise = new Promise<string>((resolve) => {
          reader.onload = (e) => resolve(e.target?.result as string);
        });
        reader.readAsDataURL(file);
        base64Images.push(await promise);
      }

      const extracted = await extractExpensesFromImages(base64Images);
      
      if (extracted.length > 0) {
        const newExpenses = extracted.map(exp => ({
          description: exp.description,
          amount: exp.amount,
          current_installment: exp.current_installment,
          total_installments: exp.total_installments,
          person_id: null,
        }));
        
        await api.batchAddExpenses(parseInt(id), newExpenses);
        await loadData(parseInt(id));
      } else {
        alert('Nenhuma despesa encontrada nas imagens.');
      }
    } catch (error) {
      console.error('Error uploading images:', error);
      alert('Erro ao processar imagens. Tente novamente.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleTextExtraction = async () => {
    if (!textToExtract.trim() || !id) return;
    
    setIsUploading(true);
    try {
      // Create a dummy image part to satisfy the function signature, or we can just modify the gemini service.
      // Actually, let's just use a direct call here for text since the gemini service expects images.
      // Wait, I can just update the gemini service to accept text as well, but for now I'll just use the existing one with a blank image if needed, or better yet, I'll update gemini.ts later.
      // Let's just use fetch to a new endpoint or update gemini.ts.
      // For now, I'll just alert that text extraction is coming, or I can implement it by sending a blank image.
      // Let's implement it properly. I will update gemini.ts in the next step.
      // For now, let's assume we have a function `extractExpensesFromText` in gemini.ts.
      const { extractExpensesFromText } = await import('../services/gemini');
      const extracted = await extractExpensesFromText(textToExtract);
      
      if (extracted.length > 0) {
        const newExpenses = extracted.map(exp => ({
          description: exp.description,
          amount: exp.amount,
          current_installment: exp.current_installment,
          total_installments: exp.total_installments,
          person_id: null,
        }));
        
        await api.batchAddExpenses(parseInt(id), newExpenses);
        await loadData(parseInt(id));
        setTextToExtract('');
        setIsExtractingText(false);
      } else {
        alert('Nenhuma despesa encontrada no texto.');
      }
    } catch (error) {
      console.error('Error extracting text:', error);
      alert('Erro ao processar texto. Tente novamente.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualDesc || !manualAmount || !id) return;
    
    await api.addExpense(parseInt(id), {
      description: manualDesc,
      amount: parseFloat(manualAmount.replace(',', '.')),
      current_installment: manualCurrInst ? parseInt(manualCurrInst) : null,
      total_installments: manualTotInst ? parseInt(manualTotInst) : null,
      person_id: null
    });
    
    setManualDesc('');
    setManualAmount('');
    setManualCurrInst('');
    setManualTotInst('');
    setIsAddingManual(false);
    loadData(parseInt(id));
  };

  const startEdit = (expense: Expense) => {
    setEditingId(expense.id);
    setEditDesc(expense.description);
    setEditAmount(String(expense.amount));
    setEditCurrInst(expense.current_installment ? String(expense.current_installment) : '');
    setEditTotInst(expense.total_installments ? String(expense.total_installments) : '');
  };

  const saveEdit = async (expense: Expense) => {
    if (editingId && editDesc && editAmount) {
      await api.updateExpense(editingId, {
        description: editDesc,
        amount: parseFloat(editAmount.replace(',', '.')),
        current_installment: editCurrInst ? parseInt(editCurrInst) : null,
        total_installments: editTotInst ? parseInt(editTotInst) : null,
        person_id: expense.person_id
      });
      setEditingId(null);
      if (id) loadData(parseInt(id));
    }
  };

  const handlePersonChange = async (expenseId: number, personId: string) => {
    const pId = personId ? parseInt(personId) : null;
    // We need to fetch the expense to keep other fields intact
    const expense = expenses.find(e => e.id === expenseId);
    if (expense) {
      await api.updateExpense(expenseId, {
        description: expense.description,
        amount: expense.amount,
        current_installment: expense.current_installment,
        total_installments: expense.total_installments,
        person_id: pId
      });
      setExpenses(expenses.map(e => e.id === expenseId ? { ...e, person_id: pId } : e));
    }
  };

  const handleDeleteExpense = async (expenseId: number) => {
    await api.deleteExpense(expenseId);
    setExpenses(expenses.filter(e => e.id !== expenseId));
    setDeletingExpenseId(null);
  };

  if (!bill) return <div className="p-8 text-center text-pink-500">Carregando...</div>;

  const total = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/faturas')} className="p-2 bg-white rounded-full shadow-sm text-pink-500 hover:bg-pink-50 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-semibold text-pink-900 flex items-center gap-2">
            Fatura dia {bill.due_day}
          </h1>
          <p className="text-sm text-pink-600">
            {bill.card_name && <span className="font-medium">{bill.card_name} - </span>}
            Ref: {bill.month}/{bill.year}
          </p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-pink-100 text-center">
        <h2 className="text-sm font-medium text-pink-700 uppercase tracking-wider mb-2">Total da Fatura</h2>
        <p className="text-4xl font-light text-gray-900 tracking-tight">
          R$ {total.toFixed(2).replace('.', ',')}
        </p>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-pink-100">
        <h2 className="text-lg font-medium text-pink-900 mb-4">Adicionar Despesas</h2>
        
        <div className="grid grid-cols-2 gap-3 mb-4">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="bg-pink-50 hover:bg-pink-100 text-pink-700 font-medium py-3 rounded-xl transition-colors flex flex-col items-center justify-center gap-2"
          >
            <Camera className="w-6 h-6" />
            <span className="text-xs uppercase tracking-wider">Foto/PDF</span>
          </button>
          
          <button
            onClick={() => { setIsExtractingText(!isExtractingText); setIsAddingManual(false); }}
            className="bg-pink-50 hover:bg-pink-100 text-pink-700 font-medium py-3 rounded-xl transition-colors flex flex-col items-center justify-center gap-2"
          >
            <FileText className="w-6 h-6" />
            <span className="text-xs uppercase tracking-wider">Colar Texto</span>
          </button>
        </div>

        <button
          onClick={() => { setIsAddingManual(!isAddingManual); setIsExtractingText(false); }}
          className="w-full mb-4 bg-white border-2 border-pink-100 hover:border-pink-300 text-pink-600 font-medium py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Adicionar Manualmente
        </button>

        <input
          type="file"
          accept="image/*,application/pdf"
          multiple
          capture="environment"
          className="hidden"
          ref={fileInputRef}
          onChange={handleFileUpload}
        />

        {isUploading && (
          <div className="flex items-center justify-center gap-3 text-pink-600 py-4">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="font-medium">Processando com IA...</span>
          </div>
        )}

        {isExtractingText && !isUploading && (
          <div className="space-y-3 mt-4 p-4 bg-pink-50 rounded-2xl">
            <textarea
              value={textToExtract}
              onChange={(e) => setTextToExtract(e.target.value)}
              placeholder="Cole o texto da fatura aqui..."
              className="w-full h-32 px-4 py-3 rounded-xl border-none focus:ring-2 focus:ring-pink-300 outline-none resize-none"
            />
            <button
              onClick={handleTextExtraction}
              className="w-full bg-pink-500 hover:bg-pink-600 text-white font-medium py-3 rounded-xl transition-colors"
            >
              Extrair Despesas
            </button>
          </div>
        )}

        {isAddingManual && (
          <form onSubmit={handleManualAdd} className="space-y-3 mt-4 p-4 bg-pink-50 rounded-2xl">
            <input
              type="text"
              value={manualDesc}
              onChange={(e) => setManualDesc(e.target.value)}
              placeholder="Descrição (ex: Uber)"
              className="w-full px-4 py-3 rounded-xl border-none focus:ring-2 focus:ring-pink-300 outline-none"
            />
            <input
              type="number"
              step="0.01"
              value={manualAmount}
              onChange={(e) => setManualAmount(e.target.value)}
              placeholder="Valor (ex: 25.50)"
              className="w-full px-4 py-3 rounded-xl border-none focus:ring-2 focus:ring-pink-300 outline-none"
            />
            <div className="flex gap-2">
              <input
                type="number"
                value={manualCurrInst}
                onChange={(e) => setManualCurrInst(e.target.value)}
                placeholder="Parc. Atual"
                className="w-1/2 px-4 py-3 rounded-xl border-none focus:ring-2 focus:ring-pink-300 outline-none"
              />
              <input
                type="number"
                value={manualTotInst}
                onChange={(e) => setManualTotInst(e.target.value)}
                placeholder="Total Parc."
                className="w-1/2 px-4 py-3 rounded-xl border-none focus:ring-2 focus:ring-pink-300 outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-pink-500 hover:bg-pink-600 text-white font-medium py-3 rounded-xl transition-colors"
            >
              Salvar Despesa
            </button>
          </form>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-sm font-medium text-pink-900 uppercase tracking-wider">Despesas ({expenses.length})</h2>
          <span className="text-xs text-gray-500">Atribua um responsável</span>
        </div>
        
        {expenses.length === 0 ? (
          <p className="text-center text-pink-400 py-8">Nenhuma despesa adicionada ainda.</p>
        ) : (
          <div className="space-y-3">
            {expenses.map((expense) => (
              <div key={expense.id} className="bg-white p-4 rounded-2xl shadow-sm border border-pink-100 flex flex-col gap-3">
                {editingId === expense.id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                      placeholder="Descrição"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                      placeholder="Valor"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={editCurrInst}
                        onChange={(e) => setEditCurrInst(e.target.value)}
                        className="w-1/2 px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                        placeholder="Parc. Atual"
                      />
                      <input
                        type="number"
                        value={editTotInst}
                        onChange={(e) => setEditTotInst(e.target.value)}
                        className="w-1/2 px-3 py-2 rounded-lg bg-pink-50 border-none focus:ring-2 focus:ring-pink-300 outline-none"
                        placeholder="Total Parc."
                      />
                    </div>
                    <div className="flex justify-end gap-2 mt-2">
                      <button onClick={() => setEditingId(null)} className="px-4 py-2 text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-xl text-sm font-medium transition-colors">
                        Cancelar
                      </button>
                      <button onClick={() => saveEdit(expense)} className="px-4 py-2 text-white bg-green-500 hover:bg-green-600 rounded-xl text-sm font-medium transition-colors">
                        Salvar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-medium text-gray-900 leading-tight">{expense.description}</h3>
                        {expense.total_installments && (
                          <span className="inline-block mt-1 text-[10px] font-medium bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full uppercase tracking-wider">
                            Parcela {expense.current_installment}/{expense.total_installments}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-gray-900 whitespace-nowrap">
                          R$ {expense.amount.toFixed(2).replace('.', ',')}
                        </span>
                        {deletingExpenseId === expense.id ? (
                          <div className="flex items-center gap-1 bg-red-50 p-1 rounded-lg">
                            <button onClick={() => handleDeleteExpense(expense.id)} className="p-1 text-white bg-red-500 hover:bg-red-600 rounded transition-colors">
                              <Check className="w-4 h-4" />
                            </button>
                            <button onClick={() => setDeletingExpenseId(null)} className="p-1 text-gray-500 bg-gray-200 hover:bg-gray-300 rounded transition-colors">
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              onClick={() => startEdit(expense)}
                              className="text-pink-300 hover:text-pink-600 transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingExpenseId(expense.id)}
                              className="text-pink-300 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 mt-1 pt-3 border-t border-pink-50">
                      <select
                        value={expense.person_id || ''}
                        onChange={(e) => handlePersonChange(expense.id, e.target.value)}
                        className={`flex-1 text-sm px-3 py-2 rounded-lg border-none outline-none transition-all ${
                          expense.person_id ? 'bg-pink-50 text-pink-900 font-medium' : 'bg-gray-50 text-gray-500'
                        }`}
                      >
                        <option value="">👤 Selecionar responsável...</option>
                        {people.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                      {expense.person_id && <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {expenses.length > 0 && (
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-pink-100 mt-6">
          <h2 className="text-lg font-medium text-pink-900 mb-4">Resumo da Fatura</h2>
          <div className="space-y-3">
            {people.map(person => {
              const personExpenses = expenses.filter(e => e.person_id === person.id);
              const personTotal = personExpenses.reduce((sum, e) => sum + e.amount, 0);
              
              if (personTotal === 0) return null;
              
              return (
                <details key={person.id} className="group border-b border-pink-50 last:border-0 pb-2">
                  <summary className="flex justify-between items-center py-2 cursor-pointer list-none">
                    <span className="font-medium text-gray-700 flex items-center gap-2">
                      <ChevronDown className="w-4 h-4 text-pink-400 group-open:-rotate-180 transition-transform" />
                      {person.name}
                    </span>
                    <span className="font-semibold text-pink-600">R$ {personTotal.toFixed(2).replace('.', ',')}</span>
                  </summary>
                  <div className="pl-6 pr-2 py-2 space-y-2 bg-pink-50/50 rounded-xl mt-2">
                    {personExpenses.map(exp => (
                      <div key={exp.id} className="flex justify-between text-sm">
                        <span className="text-gray-600 truncate pr-2">{exp.description}</span>
                        <span className="font-medium text-gray-900 whitespace-nowrap">R$ {exp.amount.toFixed(2).replace('.', ',')}</span>
                      </div>
                    ))}
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => {
                          let message = `Oi ${person.name}, o resumo da sua parte na fatura do dia ${bill.due_day} chegou!\n\n`;
                          message += `*Total: R$ ${personTotal.toFixed(2).replace('.', ',')}*\n\n`;
                          message += `\nQualquer dúvida, me avisa!`;
                          const encodedMessage = encodeURIComponent(message);
                          const cleanPhone = person.phone.replace(/\D/g, '');
                          window.open(`https://wa.me/${cleanPhone}?text=${encodedMessage}`, '_blank');
                        }}
                        className="flex-1 py-2 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors bg-[#25D366] hover:bg-[#128C7E] text-white text-sm"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Enviar Total
                      </button>
                      
                      <button
                        onClick={() => {
                          let message = `Oi ${person.name}, o resumo da sua parte na fatura do dia ${bill.due_day} chegou!\n\n`;
                          message += `*Total: R$ ${personTotal.toFixed(2).replace('.', ',')}*\n\n`;
                          message += `*Detalhes:*\n`;
                          personExpenses.forEach(exp => {
                            message += `- ${exp.description}: R$ ${exp.amount.toFixed(2).replace('.', ',')}`;
                            if (exp.total_installments) {
                              message += ` (Parc. ${exp.current_installment}/${exp.total_installments})`;
                            }
                            message += `\n`;
                          });
                          message += `\nQualquer dúvida, me avisa!`;
                          const encodedMessage = encodeURIComponent(message);
                          const cleanPhone = person.phone.replace(/\D/g, '');
                          window.open(`https://wa.me/${cleanPhone}?text=${encodedMessage}`, '_blank');
                        }}
                        className="flex-1 py-2 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors bg-white border-2 border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white text-sm"
                      >
                        <FileText className="w-4 h-4" />
                        Enviar Detalhado
                      </button>
                    </div>
                  </div>
                </details>
              );
            })}
            
            {/* Unassigned Expenses */}
            {(() => {
              const unassignedTotal = expenses
                .filter(e => !e.person_id)
                .reduce((sum, e) => sum + e.amount, 0);
                
              if (unassignedTotal === 0) return null;
              
              return (
                <div className="flex justify-between items-center py-2 border-t-2 border-dashed border-red-200 mt-2 pt-3">
                  <span className="font-medium text-red-500 flex items-center gap-2">
                    <X className="w-4 h-4" />
                    Ninguém (Irresponsável)
                  </span>
                  <span className="font-bold text-red-600">R$ {unassignedTotal.toFixed(2).replace('.', ',')}</span>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
