-- Criar tabela de tags
CREATE TABLE IF NOT EXISTS public.tags_2025_11_07_13_00 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#6366F1',
  type TEXT DEFAULT 'client' CHECK (type IN ('client', 'project', 'category', 'other')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, name)
);

-- Criar tabela de relacionamento entre transações e tags
CREATE TABLE IF NOT EXISTS public.transaction_tags_2025_11_07_13_00 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID REFERENCES public.transactions_2025_11_07_12_00(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES public.tags_2025_11_07_13_00(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(transaction_id, tag_id)
);

-- Adicionar coluna de tags na tabela de transações para facilitar consultas
ALTER TABLE public.transactions_2025_11_07_12_00 
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_tags_user_id ON public.tags_2025_11_07_13_00(user_id);
CREATE INDEX IF NOT EXISTS idx_tags_type ON public.tags_2025_11_07_13_00(type);
CREATE INDEX IF NOT EXISTS idx_transaction_tags_transaction_id ON public.transaction_tags_2025_11_07_13_00(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transaction_tags_tag_id ON public.transaction_tags_2025_11_07_13_00(tag_id);

-- Habilitar RLS
ALTER TABLE public.tags_2025_11_07_13_00 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_tags_2025_11_07_13_00 ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para tags
CREATE POLICY "Users can view own tags" ON public.tags_2025_11_07_13_00
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own tags" ON public.tags_2025_11_07_13_00
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tags" ON public.tags_2025_11_07_13_00
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own tags" ON public.tags_2025_11_07_13_00
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas RLS para transaction_tags
CREATE POLICY "Users can view own transaction tags" ON public.transaction_tags_2025_11_07_13_00
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.transactions_2025_11_07_12_00 t 
      WHERE t.id = transaction_id AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own transaction tags" ON public.transaction_tags_2025_11_07_13_00
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.transactions_2025_11_07_12_00 t 
      WHERE t.id = transaction_id AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own transaction tags" ON public.transaction_tags_2025_11_07_13_00
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.transactions_2025_11_07_12_00 t 
      WHERE t.id = transaction_id AND t.user_id = auth.uid()
    )
  );