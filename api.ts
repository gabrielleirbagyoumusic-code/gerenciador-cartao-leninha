export interface Person {
  id: number;
  name: string;
  phone: string;
}

export interface Card {
  id: number;
  name: string;
}

export interface Bill {
  id: number;
  card_id: number | null;
  card_name?: string;
  due_day: number;
  month: string;
  year: string;
}

export interface Expense {
  id: number;
  bill_id: number;
  description: string;
  amount: number;
  current_installment: number | null;
  total_installments: number | null;
  person_id: number | null;
}

export const api = {
  // People
  getPeople: async (): Promise<Person[]> => {
    const res = await fetch('/api/people');
    return res.json();
  },
  addPerson: async (name: string, phone: string): Promise<Person> => {
    const res = await fetch('/api/people', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone }),
    });
    return res.json();
  },
  updatePerson: async (id: number, name: string, phone: string): Promise<void> => {
    await fetch(`/api/people/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone }),
    });
  },
  deletePerson: async (id: number): Promise<void> => {
    await fetch(`/api/people/${id}`, { method: 'DELETE' });
  },

  // Cards
  getCards: async (): Promise<Card[]> => {
    const res = await fetch('/api/cards');
    return res.json();
  },
  addCard: async (name: string): Promise<Card> => {
    const res = await fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    return res.json();
  },
  updateCard: async (id: number, name: string): Promise<void> => {
    await fetch(`/api/cards/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
  },
  deleteCard: async (id: number): Promise<void> => {
    await fetch(`/api/cards/${id}`, { method: 'DELETE' });
  },

  // Bills
  getBills: async (): Promise<Bill[]> => {
    const res = await fetch('/api/bills');
    return res.json();
  },
  addBill: async (card_id: number | null, due_day: number, month: string, year: string): Promise<Bill> => {
    const res = await fetch('/api/bills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ card_id, due_day, month, year }),
    });
    return res.json();
  },
  updateBill: async (id: number, card_id: number | null, due_day: number, month: string, year: string): Promise<void> => {
    await fetch(`/api/bills/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ card_id, due_day, month, year }),
    });
  },
  deleteBill: async (id: number): Promise<void> => {
    await fetch(`/api/bills/${id}`, { method: 'DELETE' });
  },

  // Expenses
  getExpenses: async (billId: number): Promise<Expense[]> => {
    const res = await fetch(`/api/bills/${billId}/expenses`);
    return res.json();
  },
  addExpense: async (billId: number, expense: Omit<Expense, 'id' | 'bill_id'>): Promise<Expense> => {
    const res = await fetch(`/api/bills/${billId}/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expense),
    });
    return res.json();
  },
  updateExpense: async (id: number, expense: Omit<Expense, 'id' | 'bill_id'>): Promise<void> => {
    await fetch(`/api/expenses/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expense),
    });
  },
  updateExpensePerson: async (id: number, person_id: number | null): Promise<void> => {
    await fetch(`/api/expenses/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ person_id }),
    });
  },
  deleteExpense: async (id: number): Promise<void> => {
    await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
  },
  batchAddExpenses: async (billId: number, expenses: Omit<Expense, 'id' | 'bill_id'>[]): Promise<void> => {
    await fetch(`/api/bills/${billId}/expenses/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expenses }),
    });
  },
};
