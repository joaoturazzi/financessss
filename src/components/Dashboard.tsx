import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import TransactionModal from '@/components/TransactionModal';
import TagManager from '@/components/TagManager';
import TagAnalytics from '@/components/TagAnalytics';
import RecurringTransactions from '@/components/RecurringTransactions';
import AlertsPanel from '@/components/AlertsPanel';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  PieChart,
  Tag,
  BarChart3,
  Trash2,
  Repeat
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from '@/hooks/use-toast';

interface FinancialSummary {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyBalance: number;
  accountsCount: number;
  transactionsCount: number;
}

interface RecentTransaction {
  id: string;
  amount: number;
  type: 'income' | 'expense';
  description: string;
  date: string;
  category_name: string;
  account_name: string;
}

const Dashboard: React.FC = () => {
  const { user, signOut } = useAuth();
  const [summary, setSummary] = useState<FinancialSummary>({
    totalBalance: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    monthlyBalance: 0,
    accountsCount: 0,
    transactionsCount: 0,
  });
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [transactionModalType, setTransactionModalType] = useState<'income' | 'expense'>('expense');
  const [isTagManagerOpen, setIsTagManagerOpen] = useState(false);
  const [isTagAnalyticsOpen, setIsTagAnalyticsOpen] = useState(false);
  const [isRecurringTransactionsOpen, setIsRecurringTransactionsOpen] = useState(false);
  const [recentTransactions, setRecentTransactions] = useState<RecentTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadFinancialData();
    }
  }, [user]);

  const loadFinancialData = async () => {
    try {
      setLoading(true);

      // Buscar resumo das contas
      const { data: accounts } = await supabase
        .from('accounts_2025_11_07_12_00')
        .select('balance')
        .eq('user_id', user?.id)
        .eq('is_active', true);

      const totalBalance = accounts?.reduce((sum, account) => sum + Number(account.balance), 0) || 0;
      const accountsCount = accounts?.length || 0;

      // Buscar transações do mês atual
      const currentMonth = new Date();
      const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

      const { data: transactions } = await supabase
        .from('transactions_2025_11_07_12_00')
        .select(`
          id,
          amount,
          type,
          description,
          date,
          categories_2025_11_07_12_00(name),
          accounts_2025_11_07_12_00(name)
        `)
        .eq('user_id', user?.id)
        .gte('date', firstDay.toISOString().split('T')[0])
        .lte('date', lastDay.toISOString().split('T')[0])
        .order('date', { ascending: false });

      const monthlyIncome = transactions?.filter(t => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount), 0) || 0;
      
      const monthlyExpenses = transactions?.filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount), 0) || 0;

      // Buscar transações recentes
      const { data: recentTrans } = await supabase
        .from('transactions_2025_11_07_12_00')
        .select(`
          id,
          amount,
          type,
          description,
          date,
          categories_2025_11_07_12_00(name),
          accounts_2025_11_07_12_00(name)
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(5);

      setSummary({
        totalBalance,
        monthlyIncome,
        monthlyExpenses,
        monthlyBalance: monthlyIncome - monthlyExpenses,
        accountsCount,
        transactionsCount: transactions?.length || 0,
      });

      setRecentTransactions(recentTrans?.map(t => ({
        id: t.id,
        amount: Number(t.amount),
        type: t.type as 'income' | 'expense',
        description: t.description || '',
        date: t.date,
        category_name: t.categories_2025_11_07_12_00?.name || 'Sem categoria',
        account_name: t.accounts_2025_11_07_12_00?.name || 'Conta removida',
      })) || []);

    } catch (error) {
      console.error('Erro ao carregar dados financeiros:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const handleDeleteTransaction = async (transactionId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta transação?')) {
      return;
    }

    try {
      const { error } = await supabase
        .rpc('delete_transaction_safely', {
          transaction_uuid: transactionId,
          user_uuid: user?.id
        });

      if (error) throw error;

      toast({
        title: "Transação excluída",
        description: "A transação foi excluída com sucesso",
      });

      loadFinancialData();
    } catch (error: any) {
      console.error('Erro ao excluir transação:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível excluir a transação",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando seus dados financeiros...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <div className="bg-blue-600 p-2 rounded-lg mr-3">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Gestão Financeira</h1>
                <p className="text-sm text-gray-600">Olá, {user?.user_metadata?.full_name || user?.email}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => {
                  setTransactionModalType('expense');
                  setIsTransactionModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Nova Transação
              </Button>
              <Button variant="ghost" size="sm" onClick={signOut}>
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Saldo Total</CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(summary.totalBalance)}</div>
              <p className="text-xs text-muted-foreground">
                {summary.accountsCount} conta(s) ativa(s)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Receitas do Mês</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{formatCurrency(summary.monthlyIncome)}</div>
              <p className="text-xs text-muted-foreground">
                {format(new Date(), 'MMMM yyyy', { locale: ptBR })}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Despesas do Mês</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{formatCurrency(summary.monthlyExpenses)}</div>
              <p className="text-xs text-muted-foreground">
                {format(new Date(), 'MMMM yyyy', { locale: ptBR })}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Saldo do Mês</CardTitle>
              <PieChart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${summary.monthlyBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(summary.monthlyBalance)}
              </div>
              <p className="text-xs text-muted-foreground">
                {summary.transactionsCount} transação(ões)
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Alerts Panel */}
        <AlertsPanel className="mb-8" />

        {/* Recent Transactions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Transações Recentes</CardTitle>
              <CardDescription>
                Suas últimas movimentações financeiras
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentTransactions.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">Nenhuma transação encontrada</p>
                  <p className="text-sm text-gray-400">Adicione sua primeira transação para começar</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentTransactions.map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-full ${
                          transaction.type === 'income' ? 'bg-green-100' : 'bg-red-100'
                        }`}>
                          {transaction.type === 'income' ? (
                            <ArrowUpRight className="h-4 w-4 text-green-600" />
                          ) : (
                            <ArrowDownRight className="h-4 w-4 text-red-600" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-sm">{transaction.description}</p>
                          <p className="text-xs text-gray-500">
                            {transaction.category_name} • {transaction.account_name}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="text-right">
                          <p className={`font-semibold ${
                            transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {format(new Date(transaction.date), 'dd/MM/yyyy')}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteTransaction(transaction.id)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ações Rápidas</CardTitle>
              <CardDescription>
                Gerencie suas finanças rapidamente
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                <Button 
                  className="h-20 flex-col space-y-2" 
                  variant="outline"
                  onClick={() => {
                    setTransactionModalType('income');
                    setIsTransactionModalOpen(true);
                  }}
                >
                  <Plus className="h-6 w-6" />
                  <span className="text-sm">Nova Receita</span>
                </Button>
                <Button 
                  className="h-20 flex-col space-y-2" 
                  variant="outline"
                  onClick={() => {
                    setTransactionModalType('expense');
                    setIsTransactionModalOpen(true);
                  }}
                >
                  <Plus className="h-6 w-6" />
                  <span className="text-sm">Nova Despesa</span>
                </Button>
                <Button 
                  className="h-20 flex-col space-y-2" 
                  variant="outline"
                  onClick={() => setIsTagManagerOpen(true)}
                >
                  <Tag className="h-6 w-6" />
                  <span className="text-sm">Gerenciar Tags</span>
                </Button>
                <Button 
                  className="h-20 flex-col space-y-2" 
                  variant="outline"
                  onClick={() => setIsTagAnalyticsOpen(true)}
                >
                  <BarChart3 className="h-6 w-6" />
                  <span className="text-sm">Análise por Tags</span>
                </Button>
                <Button 
                  className="h-20 flex-col space-y-2" 
                  variant="outline"
                  onClick={() => setIsRecurringTransactionsOpen(true)}
                >
                  <Repeat className="h-6 w-6" />
                  <span className="text-sm">Transações Recorrentes</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <TransactionModal
        isOpen={isTransactionModalOpen}
        onClose={() => setIsTransactionModalOpen(false)}
        onSuccess={loadFinancialData}
        defaultType={transactionModalType}
      />
      
      <TagManager
        isOpen={isTagManagerOpen}
        onClose={() => setIsTagManagerOpen(false)}
        onSuccess={loadFinancialData}
      />
      
      <TagAnalytics
        isOpen={isTagAnalyticsOpen}
        onClose={() => setIsTagAnalyticsOpen(false)}
      />
      
      <RecurringTransactions
        isOpen={isRecurringTransactionsOpen}
        onClose={() => setIsRecurringTransactionsOpen(false)}
        onSuccess={loadFinancialData}
      />
    </div>
  );
};

export default Dashboard;