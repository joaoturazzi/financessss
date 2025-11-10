import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Loader2, Plus, Edit, Trash2, Calendar, Repeat, Clock } from 'lucide-react';
import { format, addDays, addWeeks, addMonths, addYears } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Account {
  id: string;
  name: string;
  type: string;
  balance: number;
}

interface Category {
  id: string;
  name: string;
  type: 'income' | 'expense';
  color: string;
}

interface RecurringTransaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  description: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  start_date: string;
  end_date?: string;
  next_occurrence: string;
  is_active: boolean;
  account_name: string;
  category_name?: string;
}

interface RecurringTransactionsProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const RecurringTransactions: React.FC<RecurringTransactionsProps> = ({
  isOpen,
  onClose,
  onSuccess
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recurringTransactions, setRecurringTransactions] = useState<RecurringTransaction[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<RecurringTransaction | null>(null);

  const [formData, setFormData] = useState({
    amount: '',
    type: 'expense' as 'income' | 'expense',
    description: '',
    accountId: '',
    categoryId: '',
    frequency: 'monthly' as 'daily' | 'weekly' | 'monthly' | 'yearly',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
  });

  const frequencyLabels = {
    daily: 'Diário',
    weekly: 'Semanal',
    monthly: 'Mensal',
    yearly: 'Anual',
  };

  useEffect(() => {
    if (isOpen && user) {
      loadData();
    }
  }, [isOpen, user]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load accounts
      const { data: accountsData } = await supabase
        .from('accounts_2025_11_07_12_00')
        .select('id, name, type, balance')
        .eq('user_id', user?.id)
        .eq('is_active', true)
        .order('name');

      // Load categories
      const { data: categoriesData } = await supabase
        .from('categories_2025_11_07_12_00')
        .select('id, name, type, color')
        .eq('user_id', user?.id)
        .eq('is_active', true)
        .order('name');

      // Load recurring transactions
      const { data: recurringData } = await supabase
        .from('recurring_transactions_2025_11_07_12_00')
        .select(`
          *,
          accounts_2025_11_07_12_00(name),
          categories_2025_11_07_12_00(name)
        `)
        .eq('user_id', user?.id)
        .order('next_occurrence');

      setAccounts(accountsData || []);
      setCategories(categoriesData || []);
      setRecurringTransactions(recurringData?.map(item => ({
        id: item.id,
        amount: Number(item.amount),
        type: item.type,
        description: item.description,
        frequency: item.frequency,
        start_date: item.start_date,
        end_date: item.end_date,
        next_occurrence: item.next_occurrence,
        is_active: item.is_active,
        account_name: item.accounts_2025_11_07_12_00?.name || 'Conta removida',
        category_name: item.categories_2025_11_07_12_00?.name,
      })) || []);

      // Set default account if only one exists
      if (accountsData && accountsData.length === 1) {
        setFormData(prev => ({ ...prev, accountId: accountsData[0].id }));
      }
    } catch (error: any) {
      console.error('Erro ao carregar dados:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateNextOccurrence = (startDate: string, frequency: string) => {
    const start = new Date(startDate);
    const today = new Date();
    
    if (start > today) return startDate;
    
    let next = new Date(start);
    
    while (next <= today) {
      switch (frequency) {
        case 'daily':
          next = addDays(next, 1);
          break;
        case 'weekly':
          next = addWeeks(next, 1);
          break;
        case 'monthly':
          next = addMonths(next, 1);
          break;
        case 'yearly':
          next = addYears(next, 1);
          break;
      }
    }
    
    return next.toISOString().split('T')[0];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.amount || !formData.accountId || !formData.description) {
      toast({
        title: "Campos obrigatórios",
        description: "Preencha todos os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const amount = parseFloat(formData.amount);
      const nextOccurrence = calculateNextOccurrence(formData.startDate, formData.frequency);

      if (editingTransaction) {
        // Update existing recurring transaction
        const { error } = await supabase
          .from('recurring_transactions_2025_11_07_12_00')
          .update({
            amount: amount,
            type: formData.type,
            description: formData.description,
            account_id: formData.accountId,
            category_id: formData.categoryId || null,
            frequency: formData.frequency,
            start_date: formData.startDate,
            end_date: formData.endDate || null,
            next_occurrence: nextOccurrence,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingTransaction.id);

        if (error) throw error;

        toast({
          title: "Transação recorrente atualizada",
          description: "A transação recorrente foi atualizada com sucesso",
        });
      } else {
        // Create new recurring transaction
        const { error } = await supabase
          .from('recurring_transactions_2025_11_07_12_00')
          .insert({
            user_id: user?.id,
            amount: amount,
            type: formData.type,
            description: formData.description,
            account_id: formData.accountId,
            category_id: formData.categoryId || null,
            frequency: formData.frequency,
            start_date: formData.startDate,
            end_date: formData.endDate || null,
            next_occurrence: nextOccurrence,
          });

        if (error) throw error;

        toast({
          title: "Transação recorrente criada",
          description: `${formData.type === 'income' ? 'Receita' : 'Despesa'} recorrente criada com sucesso`,
        });
      }

      // Reset form
      setFormData({
        amount: '',
        type: 'expense',
        description: '',
        accountId: accounts.length === 1 ? accounts[0].id : '',
        categoryId: '',
        frequency: 'monthly',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
      });
      setEditingTransaction(null);
      setShowForm(false);
      loadData();
      onSuccess();
    } catch (error: any) {
      console.error('Erro ao salvar transação recorrente:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível salvar a transação recorrente",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (transaction: RecurringTransaction) => {
    setEditingTransaction(transaction);
    setFormData({
      amount: transaction.amount.toString(),
      type: transaction.type,
      description: transaction.description,
      accountId: '', // Will be set after loading accounts
      categoryId: '', // Will be set after loading categories
      frequency: transaction.frequency,
      startDate: transaction.start_date,
      endDate: transaction.end_date || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (transaction: RecurringTransaction) => {
    if (!confirm(`Tem certeza que deseja excluir a transação recorrente "${transaction.description}"?`)) {
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('recurring_transactions_2025_11_07_12_00')
        .update({ is_active: false })
        .eq('id', transaction.id);

      if (error) throw error;

      toast({
        title: "Transação recorrente excluída",
        description: "A transação recorrente foi desativada com sucesso",
      });

      loadData();
      onSuccess();
    } catch (error: any) {
      console.error('Erro ao excluir transação recorrente:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível excluir a transação recorrente",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const cancelForm = () => {
    setFormData({
      amount: '',
      type: 'expense',
      description: '',
      accountId: accounts.length === 1 ? accounts[0].id : '',
      categoryId: '',
      frequency: 'monthly',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
    });
    setEditingTransaction(null);
    setShowForm(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const filteredCategories = categories.filter(cat => cat.type === formData.type);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Transações Recorrentes</DialogTitle>
          <DialogDescription>
            Gerencie receitas e despesas que se repetem automaticamente
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Add/Edit Form */}
          {showForm && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  {editingTransaction ? 'Editar Transação Recorrente' : 'Nova Transação Recorrente'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="type">Tipo *</Label>
                      <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value as any })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="income">Receita</SelectItem>
                          <SelectItem value="expense">Despesa</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="amount">Valor *</Label>
                      <Input
                        id="amount"
                        type="number"
                        step="0.01"
                        placeholder="0,00"
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Descrição *</Label>
                    <Input
                      id="description"
                      placeholder="Ex: Aluguel, Salário, Conta de luz"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="account">Conta *</Label>
                      <Select value={formData.accountId} onValueChange={(value) => setFormData({ ...formData, accountId: value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione uma conta" />
                        </SelectTrigger>
                        <SelectContent>
                          {accounts.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="category">Categoria</Label>
                      <Select value={formData.categoryId} onValueChange={(value) => setFormData({ ...formData, categoryId: value === "none" ? "" : value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione uma categoria" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Sem categoria</SelectItem>
                          {filteredCategories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="frequency">Frequência *</Label>
                      <Select value={formData.frequency} onValueChange={(value) => setFormData({ ...formData, frequency: value as any })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="daily">Diário</SelectItem>
                          <SelectItem value="weekly">Semanal</SelectItem>
                          <SelectItem value="monthly">Mensal</SelectItem>
                          <SelectItem value="yearly">Anual</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="startDate">Data de Início *</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="endDate">Data de Fim (opcional)</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={formData.endDate}
                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={cancelForm}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={loading}>
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Salvando...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          {editingTransaction ? 'Atualizar' : 'Criar'} Transação
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Add New Button */}
          {!showForm && (
            <Button onClick={() => setShowForm(true)} className="w-full">
              <Plus className="mr-2 h-4 w-4" />
              Nova Transação Recorrente
            </Button>
          )}

          {/* Recurring Transactions List */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Transações Ativas</h3>
            {recurringTransactions.filter(t => t.is_active).length === 0 ? (
              <div className="text-center py-8">
                <Repeat className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Nenhuma transação recorrente encontrada</p>
                <p className="text-sm text-gray-400">Crie sua primeira transação recorrente</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {recurringTransactions.filter(t => t.is_active).map((transaction) => (
                  <Card key={transaction.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className={`p-2 rounded-full ${
                            transaction.type === 'income' ? 'bg-green-100' : 'bg-red-100'
                          }`}>
                            {transaction.type === 'income' ? (
                              <Calendar className="h-4 w-4 text-green-600" />
                            ) : (
                              <Clock className="h-4 w-4 text-red-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{transaction.description}</p>
                            <p className="text-sm text-gray-500">
                              {transaction.account_name} • {transaction.category_name || 'Sem categoria'}
                            </p>
                            <div className="flex items-center space-x-2 mt-1">
                              <Badge variant="outline">
                                {frequencyLabels[transaction.frequency]}
                              </Badge>
                              <span className="text-xs text-gray-500">
                                Próxima: {format(new Date(transaction.next_occurrence), 'dd/MM/yyyy', { locale: ptBR })}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="text-right">
                            <p className={`font-semibold ${
                              transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                            </p>
                          </div>
                          <div className="flex space-x-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(transaction)}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(transaction)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RecurringTransactions;