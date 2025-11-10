-- Função para obter gastos por tag em um período
CREATE OR REPLACE FUNCTION get_expenses_by_tag(
  user_uuid UUID,
  start_date DATE DEFAULT NULL,
  end_date DATE DEFAULT NULL
)
RETURNS TABLE (
  tag_id UUID,
  tag_name TEXT,
  tag_type TEXT,
  tag_color TEXT,
  total_amount DECIMAL,
  transaction_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    t.id as tag_id,
    t.name as tag_name,
    t.type as tag_type,
    t.color as tag_color,
    COALESCE(SUM(tr.amount), 0) as total_amount,
    COUNT(tr.id) as transaction_count
  FROM public.tags_2025_11_07_13_00 t
  LEFT JOIN public.transaction_tags_2025_11_07_13_00 tt ON t.id = tt.tag_id
  LEFT JOIN public.transactions_2025_11_07_12_00 tr ON tt.transaction_id = tr.id 
    AND tr.type = 'expense'
    AND (start_date IS NULL OR tr.date >= start_date)
    AND (end_date IS NULL OR tr.date <= end_date)
  WHERE t.user_id = user_uuid 
    AND t.is_active = true
  GROUP BY t.id, t.name, t.type, t.color
  ORDER BY total_amount DESC;
END;
$$ LANGUAGE plpgsql;

-- Função para obter transações detalhadas por tag
CREATE OR REPLACE FUNCTION get_transactions_by_tag(
  user_uuid UUID,
  tag_uuid UUID,
  start_date DATE DEFAULT NULL,
  end_date DATE DEFAULT NULL
)
RETURNS TABLE (
  transaction_id UUID,
  amount DECIMAL,
  description TEXT,
  date DATE,
  category_name TEXT,
  account_name TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    tr.id as transaction_id,
    tr.amount,
    tr.description,
    tr.date,
    c.name as category_name,
    a.name as account_name
  FROM public.transactions_2025_11_07_12_00 tr
  JOIN public.transaction_tags_2025_11_07_13_00 tt ON tr.id = tt.transaction_id
  LEFT JOIN public.categories_2025_11_07_12_00 c ON tr.category_id = c.id
  LEFT JOIN public.accounts_2025_11_07_12_00 a ON tr.account_id = a.id
  WHERE tr.user_id = user_uuid 
    AND tt.tag_id = tag_uuid
    AND (start_date IS NULL OR tr.date >= start_date)
    AND (end_date IS NULL OR tr.date <= end_date)
  ORDER BY tr.date DESC, tr.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- Função para criar tags padrão para novos usuários
CREATE OR REPLACE FUNCTION create_default_tags_for_user(user_uuid UUID)
RETURNS void AS $$
BEGIN
  -- Tags de clientes exemplo
  INSERT INTO public.tags_2025_11_07_13_00 (user_id, name, description, type, color) VALUES
    (user_uuid, 'Cliente A', 'Gastos relacionados ao Cliente A', 'client', '#3B82F6'),
    (user_uuid, 'Cliente B', 'Gastos relacionados ao Cliente B', 'client', '#10B981'),
    (user_uuid, 'Cliente C', 'Gastos relacionados ao Cliente C', 'client', '#F59E0B');
    
  -- Tags de projetos exemplo
  INSERT INTO public.tags_2025_11_07_13_00 (user_id, name, description, type, color) VALUES
    (user_uuid, 'Projeto Alpha', 'Gastos do projeto Alpha', 'project', '#8B5CF6'),
    (user_uuid, 'Projeto Beta', 'Gastos do projeto Beta', 'project', '#EF4444');
    
  -- Tags outras
  INSERT INTO public.tags_2025_11_07_13_00 (user_id, name, description, type, color) VALUES
    (user_uuid, 'Mercado', 'Compras no mercado', 'other', '#06B6D4'),
    (user_uuid, 'Combustível', 'Gastos com combustível', 'other', '#F97316');
END;
$$ LANGUAGE plpgsql;

-- Atualizar a função handle_new_user para incluir tags padrão
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Criar perfil do usuário
  INSERT INTO public.user_profiles_2025_11_07_12_00 (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name');
  
  -- Criar categorias padrão
  PERFORM create_default_categories_for_user(NEW.id);
  
  -- Criar conta padrão
  PERFORM create_default_account_for_user(NEW.id);
  
  -- Criar tags padrão
  PERFORM create_default_tags_for_user(NEW.id);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;