import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Loader2, Plus, Minus, X, Tag } from 'lucide-react';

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

interface Tag {
  id: string;
  name: string;
  type: 'client' | 'project' | 'category' | 'other';
  color: string;
  description?: string;
}

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultType?: 'income' | 'expense';
}

const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultType = 'expense'
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [tags, setTags] = useState<Tag[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeTab, setActiveTab] = useState(defaultType);

  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    accountId: '',
    categoryId: '',
    selectedTags: [] as string[],
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    if (isOpen && user) {
      loadData();
      setActiveTab(defaultType);
    }
  }, [isOpen, user, defaultType]);

  useEffect(() => {
    // Reset form when tab changes
    setFormData(prev => ({
      ...prev,
      categoryId: '',
    }));
  }, [activeTab]);

  const loadData = async () => {
    try {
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

      // Load tags
      const { data: tagsData } = await supabase
        .from('tags_2025_11_07_13_00')
        .select('id, name, type, color, description')
        .eq('user_id', user?.id)
        .eq('is_active', true)
        .order('type, name');

      setAccounts(accountsData || []);
      setCategories(categoriesData || []);
      setTags(tagsData || []);

      // Set default account if only one exists
      if (accountsData && accountsData.length === 1) {
        setFormData(prev => ({ ...prev, accountId: accountsData[0].id }));
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados necessários",
        variant: "destructive",
      });
    }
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
      
      // Insert transaction
      const { data: transactionData, error: transactionError } = await supabase
        .from('transactions_2025_11_07_12_00')
        .insert({
          user_id: user?.id,
          account_id: formData.accountId,
          category_id: formData.categoryId || null,
          amount: amount,
          type: activeTab,
          description: formData.description,
          date: formData.date,
        })
        .select()
        .single();

      if (transactionError) throw transactionError;

      // Insert transaction tags if any selected
      if (formData.selectedTags.length > 0 && transactionData) {
        const tagInserts = formData.selectedTags.map(tagId => ({
          transaction_id: transactionData.id,
          tag_id: tagId
        }));

        const { error: tagsError } = await supabase
          .from('transaction_tags_2025_11_07_13_00')
          .insert(tagInserts);

        if (tagsError) throw tagsError;
      }

      // Update account balance
      const selectedAccount = accounts.find(acc => acc.id === formData.accountId);
      if (selectedAccount) {
        const newBalance = activeTab === 'income' 
          ? selectedAccount.balance + amount 
          : selectedAccount.balance - amount;

        const { error: balanceError } = await supabase
          .from('accounts_2025_11_07_12_00')
          .update({ balance: newBalance })
          .eq('id', formData.accountId);

        if (balanceError) throw balanceError;
      }

      toast({
        title: "Transação adicionada",
        description: `${activeTab === 'income' ? 'Receita' : 'Despesa'} de ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount)} adicionada com sucesso`,
      });

      // Reset form
      setFormData({
        amount: '',
        description: '',
        accountId: accounts.length === 1 ? accounts[0].id : '',
        categoryId: '',
        selectedTags: [],
        date: new Date().toISOString().split('T')[0],
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Erro ao adicionar transação:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível adicionar a transação",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredCategories = categories.filter(cat => cat.type === activeTab);

  const handleTagToggle = (tagId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedTags: prev.selectedTags.includes(tagId)
        ? prev.selectedTags.filter(id => id !== tagId)
        : [...prev.selectedTags, tagId]
    }));
  };

  const removeTag = (tagId: string) => {
    setFormData(prev => ({
      ...prev,
      selectedTags: prev.selectedTags.filter(id => id !== tagId)
    }));
  };

  const getTagsByType = (type: string) => {
    return tags.filter(tag => tag.type === type);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Nova Transação</DialogTitle>
          <DialogDescription>
            Adicione uma nova receita ou despesa à sua conta
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'income' | 'expense')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="income" className="flex items-center space-x-2">
              <Plus className="h-4 w-4" />
              <span>Receita</span>
            </TabsTrigger>
            <TabsTrigger value="expense" className="flex items-center space-x-2">
              <Minus className="h-4 w-4" />
              <span>Despesa</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="space-y-4 mt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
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
                <div className="space-y-2">
                  <Label htmlFor="date">Data *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição *</Label>
                <Input
                  id="description"
                  placeholder={`Descrição da ${activeTab === 'income' ? 'receita' : 'despesa'}`}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="account">Conta *</Label>
                <Select value={formData.accountId} onValueChange={(value) => setFormData({ ...formData, accountId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma conta" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name} - {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(account.balance)}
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
                        <div className="flex items-center space-x-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: category.color }}
                          />
                          <span>{category.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Tags Section */}
              <div className="space-y-3">
                <Label>Tags (Clientes, Projetos, etc.)</Label>
                
                {/* Selected Tags */}
                {formData.selectedTags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.selectedTags.map((tagId) => {
                      const tag = tags.find(t => t.id === tagId);
                      return tag ? (
                        <Badge 
                          key={tagId} 
                          variant="secondary" 
                          className="flex items-center space-x-1"
                          style={{ backgroundColor: tag.color + '20', color: tag.color }}
                        >
                          <span>{tag.name}</span>
                          <X 
                            className="h-3 w-3 cursor-pointer hover:text-red-500" 
                            onClick={() => removeTag(tagId)}
                          />
                        </Badge>
                      ) : null;
                    })}
                  </div>
                )}

                {/* Tag Selection by Type */}
                <div className="space-y-3">
                  {['client', 'project', 'other'].map((type) => {
                    const typeTags = getTagsByType(type);
                    if (typeTags.length === 0) return null;
                    
                    const typeLabels = {
                      client: 'Clientes',
                      project: 'Projetos', 
                      other: 'Outros'
                    };

                    return (
                      <div key={type} className="space-y-2">
                        <Label className="text-sm font-medium text-gray-600">
                          {typeLabels[type as keyof typeof typeLabels]}
                        </Label>
                        <div className="flex flex-wrap gap-2">
                          {typeTags.map((tag) => (
                            <Badge
                              key={tag.id}
                              variant={formData.selectedTags.includes(tag.id) ? "default" : "outline"}
                              className="cursor-pointer hover:opacity-80 transition-opacity"
                              style={{
                                backgroundColor: formData.selectedTags.includes(tag.id) ? tag.color : 'transparent',
                                borderColor: tag.color,
                                color: formData.selectedTags.includes(tag.id) ? 'white' : tag.color
                              }}
                              onClick={() => handleTagToggle(tag.id)}
                            >
                              <Tag className="h-3 w-3 mr-1" />
                              {tag.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={onClose}>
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
                      Adicionar {activeTab === 'income' ? 'Receita' : 'Despesa'}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default TransactionModal;