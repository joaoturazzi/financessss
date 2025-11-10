import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { 
  TrendingDown, 
  Users, 
  Briefcase, 
  Tag as TagIcon,
  MoreHorizontal,
  Calendar,
  DollarSign,
  ArrowDownRight
} from 'lucide-react';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface TagExpense {
  tag_id: string;
  tag_name: string;
  tag_type: string;
  tag_color: string;
  total_amount: number;
  transaction_count: number;
}

interface Transaction {
  transaction_id: string;
  amount: number;
  description: string;
  date: string;
  category_name: string;
  account_name: string;
}

interface TagAnalyticsProps {
  isOpen: boolean;
  onClose: () => void;
}

const TagAnalytics: React.FC<TagAnalyticsProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [tagExpenses, setTagExpenses] = useState<TagExpense[]>([]);
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [tagTransactions, setTagTransactions] = useState<Transaction[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('current_month');

  const typeIcons = {
    client: Users,
    project: Briefcase,
    category: TagIcon,
    other: MoreHorizontal,
  };

  const typeLabels = {
    client: 'Cliente',
    project: 'Projeto',
    category: 'Categoria',
    other: 'Outro',
  };

  useEffect(() => {
    if (isOpen && user) {
      loadTagExpenses();
    }
  }, [isOpen, user, selectedPeriod]);

  useEffect(() => {
    if (selectedTag && user) {
      loadTagTransactions();
    }
  }, [selectedTag, user, selectedPeriod]);

  const getPeriodDates = () => {
    const now = new Date();
    
    switch (selectedPeriod) {
      case 'current_month':
        return {
          start: startOfMonth(now),
          end: endOfMonth(now)
        };
      case 'last_month':
        const lastMonth = subMonths(now, 1);
        return {
          start: startOfMonth(lastMonth),
          end: endOfMonth(lastMonth)
        };
      case 'last_3_months':
        return {
          start: startOfMonth(subMonths(now, 2)),
          end: endOfMonth(now)
        };
      case 'last_6_months':
        return {
          start: startOfMonth(subMonths(now, 5)),
          end: endOfMonth(now)
        };
      default:
        return {
          start: startOfMonth(now),
          end: endOfMonth(now)
        };
    }
  };

  const loadTagExpenses = async () => {
    try {
      setLoading(true);
      const { start, end } = getPeriodDates();

      const { data, error } = await supabase
        .rpc('get_expenses_by_tag', {
          user_uuid: user?.id,
          start_date: start.toISOString().split('T')[0],
          end_date: end.toISOString().split('T')[0]
        });

      if (error) throw error;
      
      const expenses = (data || []).filter((expense: TagExpense) => expense.total_amount > 0);
      setTagExpenses(expenses);
      
      // Auto-select first tag if none selected
      if (expenses.length > 0 && !selectedTag) {
        setSelectedTag(expenses[0].tag_id);
      }
    } catch (error: any) {
      console.error('Erro ao carregar gastos por tag:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTagTransactions = async () => {
    if (!selectedTag) return;

    try {
      const { start, end } = getPeriodDates();

      const { data, error } = await supabase
        .rpc('get_transactions_by_tag', {
          user_uuid: user?.id,
          tag_uuid: selectedTag,
          start_date: start.toISOString().split('T')[0],
          end_date: end.toISOString().split('T')[0]
        });

      if (error) throw error;
      setTagTransactions(data || []);
    } catch (error: any) {
      console.error('Erro ao carregar transações da tag:', error);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const totalExpenses = tagExpenses.reduce((sum, expense) => sum + expense.total_amount, 0);
  const selectedTagData = tagExpenses.find(expense => expense.tag_id === selectedTag);

  const chartData = tagExpenses.slice(0, 10).map(expense => ({
    name: expense.tag_name,
    value: expense.total_amount,
    color: expense.tag_color,
    type: expense.tag_type,
  }));

  const pieData = tagExpenses.slice(0, 8).map(expense => ({
    name: expense.tag_name,
    value: expense.total_amount,
    color: expense.tag_color,
  }));

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold">Análise por Tags</h2>
              <p className="text-gray-600">Gastos organizados por cliente, projeto e categoria</p>
            </div>
            <Button variant="outline" onClick={onClose}>
              Fechar
            </Button>
          </div>

          {/* Period Selection */}
          <div className="mb-6">
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="current_month">Mês atual</SelectItem>
                <SelectItem value="last_month">Mês passado</SelectItem>
                <SelectItem value="last_3_months">Últimos 3 meses</SelectItem>
                <SelectItem value="last_6_months">Últimos 6 meses</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Carregando análise...</p>
            </div>
          ) : tagExpenses.length === 0 ? (
            <div className="text-center py-12">
              <TagIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">Nenhum gasto encontrado</p>
              <p className="text-gray-400">Adicione transações com tags para ver a análise</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total de Gastos</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(totalExpenses)}</div>
                    <p className="text-xs text-muted-foreground">
                      {tagExpenses.length} tag(s) com gastos
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Maior Gasto</CardTitle>
                    <TrendingDown className="h-4 w-4 text-red-600" />
                  </CardHeader>
                  <CardContent>
                    {tagExpenses.length > 0 && (
                      <>
                        <div className="text-2xl font-bold text-red-600">
                          {formatCurrency(tagExpenses[0].total_amount)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {tagExpenses[0].tag_name}
                        </p>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Transações</CardTitle>
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {tagExpenses.reduce((sum, expense) => sum + expense.transaction_count, 0)}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Total de transações
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Bar Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle>Gastos por Tag</CardTitle>
                    <CardDescription>Top 10 tags com maiores gastos</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="name" 
                          angle={-45}
                          textAnchor="end"
                          height={80}
                          fontSize={12}
                        />
                        <YAxis 
                          tickFormatter={(value) => formatCurrency(value)}
                          fontSize={12}
                        />
                        <Tooltip 
                          formatter={(value: number) => [formatCurrency(value), 'Gasto']}
                          labelStyle={{ color: '#000' }}
                        />
                        <Bar dataKey="value" fill="#3B82F6">
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Pie Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle>Distribuição de Gastos</CardTitle>
                    <CardDescription>Proporção dos gastos por tag</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          labelLine={false}
                          fontSize={12}
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Tags List and Details */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Tags List */}
                <Card>
                  <CardHeader>
                    <CardTitle>Lista de Tags</CardTitle>
                    <CardDescription>Clique em uma tag para ver detalhes</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {tagExpenses.map((expense) => {
                        const Icon = typeIcons[expense.tag_type as keyof typeof typeIcons];
                        return (
                          <div
                            key={expense.tag_id}
                            className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
                              selectedTag === expense.tag_id 
                                ? 'bg-blue-50 border border-blue-200' 
                                : 'bg-gray-50 hover:bg-gray-100'
                            }`}
                            onClick={() => setSelectedTag(expense.tag_id)}
                          >
                            <div className="flex items-center space-x-3">
                              <div className="flex items-center space-x-2">
                                <div
                                  className="w-4 h-4 rounded-full"
                                  style={{ backgroundColor: expense.tag_color }}
                                />
                                <Icon className="h-4 w-4 text-gray-500" />
                              </div>
                              <div>
                                <p className="font-medium text-sm">{expense.tag_name}</p>
                                <p className="text-xs text-gray-500">
                                  {typeLabels[expense.tag_type as keyof typeof typeLabels]} • {expense.transaction_count} transação(ões)
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-red-600">
                                {formatCurrency(expense.total_amount)}
                              </p>
                              <p className="text-xs text-gray-500">
                                {((expense.total_amount / totalExpenses) * 100).toFixed(1)}%
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                {/* Tag Details */}
                {selectedTagData && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <div
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: selectedTagData.tag_color }}
                        />
                        <span>{selectedTagData.tag_name}</span>
                      </CardTitle>
                      <CardDescription>
                        Transações detalhadas da tag selecionada
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3 max-h-80 overflow-y-auto">
                        {tagTransactions.length === 0 ? (
                          <p className="text-gray-500 text-center py-4">
                            Nenhuma transação encontrada
                          </p>
                        ) : (
                          tagTransactions.map((transaction) => (
                            <div
                              key={transaction.transaction_id}
                              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                            >
                              <div className="flex items-center space-x-3">
                                <div className="p-2 rounded-full bg-red-100">
                                  <ArrowDownRight className="h-4 w-4 text-red-600" />
                                </div>
                                <div>
                                  <p className="font-medium text-sm">{transaction.description}</p>
                                  <p className="text-xs text-gray-500">
                                    {transaction.category_name || 'Sem categoria'} • {transaction.account_name}
                                  </p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold text-red-600">
                                  {formatCurrency(transaction.amount)}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {format(new Date(transaction.date), 'dd/MM/yyyy')}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TagAnalytics;