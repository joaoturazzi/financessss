import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Loader2, Plus, Edit, Trash2, Tag, Users, Briefcase, MoreHorizontal } from 'lucide-react';

interface Tag {
  id: string;
  name: string;
  type: 'client' | 'project' | 'category' | 'other';
  color: string;
  description?: string;
}

interface TagManagerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const TagManager: React.FC<TagManagerProps> = ({ isOpen, onClose, onSuccess }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [tags, setTags] = useState<Tag[]>([]);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    type: 'client' as 'client' | 'project' | 'category' | 'other',
    color: '#3B82F6',
    description: '',
  });

  const predefinedColors = [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
    '#06B6D4', '#F97316', '#84CC16', '#EC4899', '#6366F1'
  ];

  const typeIcons = {
    client: Users,
    project: Briefcase,
    category: Tag,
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
      loadTags();
    }
  }, [isOpen, user]);

  const loadTags = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('tags_2025_11_07_13_00')
        .select('*')
        .eq('user_id', user?.id)
        .eq('is_active', true)
        .order('type, name');

      if (error) throw error;
      setTags(data || []);
    } catch (error: any) {
      console.error('Erro ao carregar tags:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as tags",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast({
        title: "Nome obrigatório",
        description: "Digite um nome para a tag",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      if (editingTag) {
        // Update existing tag
        const { error } = await supabase
          .from('tags_2025_11_07_13_00')
          .update({
            name: formData.name.trim(),
            type: formData.type,
            color: formData.color,
            description: formData.description.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingTag.id);

        if (error) throw error;

        toast({
          title: "Tag atualizada",
          description: `Tag "${formData.name}" foi atualizada com sucesso`,
        });
      } else {
        // Create new tag
        const { error } = await supabase
          .from('tags_2025_11_07_13_00')
          .insert({
            user_id: user?.id,
            name: formData.name.trim(),
            type: formData.type,
            color: formData.color,
            description: formData.description.trim() || null,
          });

        if (error) throw error;

        toast({
          title: "Tag criada",
          description: `Tag "${formData.name}" foi criada com sucesso`,
        });
      }

      // Reset form
      setFormData({
        name: '',
        type: 'client',
        color: '#3B82F6',
        description: '',
      });
      setEditingTag(null);
      setShowForm(false);
      loadTags();
      onSuccess();
    } catch (error: any) {
      console.error('Erro ao salvar tag:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível salvar a tag",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (tag: Tag) => {
    setEditingTag(tag);
    setFormData({
      name: tag.name,
      type: tag.type,
      color: tag.color,
      description: tag.description || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (tag: Tag) => {
    if (!confirm(`Tem certeza que deseja excluir a tag "${tag.name}"?`)) {
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('tags_2025_11_07_13_00')
        .update({ is_active: false })
        .eq('id', tag.id);

      if (error) throw error;

      toast({
        title: "Tag excluída",
        description: `Tag "${tag.name}" foi excluída com sucesso`,
      });

      loadTags();
      onSuccess();
    } catch (error: any) {
      console.error('Erro ao excluir tag:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível excluir a tag",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const cancelForm = () => {
    setFormData({
      name: '',
      type: 'client',
      color: '#3B82F6',
      description: '',
    });
    setEditingTag(null);
    setShowForm(false);
  };

  const getTagsByType = (type: string) => {
    return tags.filter(tag => tag.type === type);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gerenciar Tags</DialogTitle>
          <DialogDescription>
            Crie e gerencie tags para organizar seus gastos por cliente, projeto ou categoria
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Add/Edit Form */}
          {showForm && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  {editingTag ? 'Editar Tag' : 'Nova Tag'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nome *</Label>
                      <Input
                        id="name"
                        placeholder="Ex: Cliente ABC, Projeto X"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="type">Tipo *</Label>
                      <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value as any })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="client">Cliente</SelectItem>
                          <SelectItem value="project">Projeto</SelectItem>
                          <SelectItem value="category">Categoria</SelectItem>
                          <SelectItem value="other">Outro</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Cor</Label>
                    <div className="flex flex-wrap gap-2">
                      {predefinedColors.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className={`w-8 h-8 rounded-full border-2 ${
                            formData.color === color ? 'border-gray-900' : 'border-gray-300'
                          }`}
                          style={{ backgroundColor: color }}
                          onClick={() => setFormData({ ...formData, color })}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Descrição</Label>
                    <Textarea
                      id="description"
                      placeholder="Descrição opcional da tag"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={2}
                    />
                  </div>

                  <div className="flex justify-end space-x-2">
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
                          {editingTag ? 'Atualizar' : 'Criar'} Tag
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
              Nova Tag
            </Button>
          )}

          {/* Tags List */}
          <div className="space-y-4">
            {['client', 'project', 'category', 'other'].map((type) => {
              const typeTags = getTagsByType(type);
              if (typeTags.length === 0) return null;

              const Icon = typeIcons[type as keyof typeof typeIcons];

              return (
                <Card key={type}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center space-x-2">
                      <Icon className="h-4 w-4" />
                      <span>{typeLabels[type as keyof typeof typeLabels]}s</span>
                      <Badge variant="secondary">{typeTags.length}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {typeTags.map((tag) => (
                        <div
                          key={tag.id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                        >
                          <div className="flex items-center space-x-3">
                            <div
                              className="w-4 h-4 rounded-full"
                              style={{ backgroundColor: tag.color }}
                            />
                            <div>
                              <p className="font-medium text-sm">{tag.name}</p>
                              {tag.description && (
                                <p className="text-xs text-gray-500">{tag.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex space-x-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(tag)}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(tag)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {tags.length === 0 && !loading && (
            <div className="text-center py-8">
              <Tag className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Nenhuma tag encontrada</p>
              <p className="text-sm text-gray-400">Crie sua primeira tag para organizar seus gastos</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TagManager;