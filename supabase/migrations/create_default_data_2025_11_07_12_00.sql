-- Função para criar categorias padrão para novos usuários
CREATE OR REPLACE FUNCTION create_default_categories_for_user(user_uuid UUID)
RETURNS void AS $$
BEGIN
  -- Categorias de receita padrão
  INSERT INTO public.categories_2025_11_07_12_00 (user_id, name, type, color, icon) VALUES
    (user_uuid, 'Salário', 'income', '#10B981', 'Briefcase'),
    (user_uuid, 'Freelance', 'income', '#059669', 'Code'),
    (user_uuid, 'Investimentos', 'income', '#047857', 'TrendingUp'),
    (user_uuid, 'Outros', 'income', '#065F46', 'Plus');

  -- Categorias de despesa padrão
  INSERT INTO public.categories_2025_11_07_12_00 (user_id, name, type, color, icon) VALUES
    (user_uuid, 'Alimentação', 'expense', '#EF4444', 'Utensils'),
    (user_uuid, 'Transporte', 'expense', '#DC2626', 'Car'),
    (user_uuid, 'Moradia', 'expense', '#B91C1C', 'Home'),
    (user_uuid, 'Saúde', 'expense', '#991B1B', 'Heart'),
    (user_uuid, 'Educação', 'expense', '#7F1D1D', 'BookOpen'),
    (user_uuid, 'Lazer', 'expense', '#F59E0B', 'Gamepad2'),
    (user_uuid, 'Compras', 'expense', '#D97706', 'ShoppingBag'),
    (user_uuid, 'Contas', 'expense', '#B45309', 'Receipt'),
    (user_uuid, 'Outros', 'expense', '#92400E', 'MoreHorizontal');
END;
$$ LANGUAGE plpgsql;

-- Função para criar conta padrão para novos usuários
CREATE OR REPLACE FUNCTION create_default_account_for_user(user_uuid UUID)
RETURNS void AS $$
BEGIN
  INSERT INTO public.accounts_2025_11_07_12_00 (user_id, name, type, balance, color) VALUES
    (user_uuid, 'Conta Principal', 'checking', 0, '#3B82F6');
END;
$$ LANGUAGE plpgsql;

-- Trigger para criar dados padrão quando um novo usuário se registra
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
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar trigger para novos usuários
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();