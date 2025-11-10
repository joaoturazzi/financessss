-- Criar tabela de perfis de usuário
CREATE TABLE IF NOT EXISTS public.user_profiles_2025_11_07_12_00 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Criar tabela de contas (bancos, carteiras, etc)
CREATE TABLE IF NOT EXISTS public.accounts_2025_11_07_12_00 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('checking', 'savings', 'credit_card', 'cash', 'investment')),
  balance DECIMAL(12,2) DEFAULT 0,
  color TEXT DEFAULT '#3B82F6',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar tabela de categorias
CREATE TABLE IF NOT EXISTS public.categories_2025_11_07_12_00 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  color TEXT DEFAULT '#10B981',
  icon TEXT DEFAULT 'DollarSign',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar tabela de transações
CREATE TABLE IF NOT EXISTS public.transactions_2025_11_07_12_00 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts_2025_11_07_12_00(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories_2025_11_07_12_00(id) ON DELETE SET NULL,
  amount DECIMAL(12,2) NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  description TEXT,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_recurring BOOLEAN DEFAULT false,
  recurring_transaction_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar tabela de transações recorrentes
CREATE TABLE IF NOT EXISTS public.recurring_transactions_2025_11_07_12_00 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts_2025_11_07_12_00(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories_2025_11_07_12_00(id) ON DELETE SET NULL,
  amount DECIMAL(12,2) NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  description TEXT,
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
  start_date DATE NOT NULL,
  end_date DATE,
  next_occurrence DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON public.accounts_2025_11_07_12_00(user_id);
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories_2025_11_07_12_00(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions_2025_11_07_12_00(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions_2025_11_07_12_00(date);
CREATE INDEX IF NOT EXISTS idx_recurring_transactions_user_id ON public.recurring_transactions_2025_11_07_12_00(user_id);

-- Habilitar RLS (Row Level Security)
ALTER TABLE public.user_profiles_2025_11_07_12_00 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts_2025_11_07_12_00 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories_2025_11_07_12_00 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions_2025_11_07_12_00 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_transactions_2025_11_07_12_00 ENABLE ROW LEVEL SECURITY;