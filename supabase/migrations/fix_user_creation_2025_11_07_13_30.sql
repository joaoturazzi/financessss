-- Função melhorada para criar dados padrão para novos usuários
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Criar perfil do usuário com tratamento de erro
  BEGIN
    INSERT INTO public.user_profiles_2025_11_07_12_00 (user_id, full_name)
    VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
  EXCEPTION WHEN OTHERS THEN
    -- Log do erro mas não falha
    RAISE WARNING 'Erro ao criar perfil do usuário: %', SQLERRM;
  END;
  
  -- Criar categorias padrão com tratamento de erro
  BEGIN
    PERFORM create_default_categories_for_user(NEW.id);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Erro ao criar categorias padrão: %', SQLERRM;
  END;
  
  -- Criar conta padrão com tratamento de erro
  BEGIN
    PERFORM create_default_account_for_user(NEW.id);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Erro ao criar conta padrão: %', SQLERRM;
  END;
  
  -- Criar tags padrão com tratamento de erro
  BEGIN
    PERFORM create_default_tags_for_user(NEW.id);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Erro ao criar tags padrão: %', SQLERRM;
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recriar o trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Função para verificar se um usuário já tem dados iniciais
CREATE OR REPLACE FUNCTION ensure_user_data(user_uuid UUID)
RETURNS void AS $$
BEGIN
  -- Verificar se o perfil existe
  IF NOT EXISTS (SELECT 1 FROM public.user_profiles_2025_11_07_12_00 WHERE user_id = user_uuid) THEN
    INSERT INTO public.user_profiles_2025_11_07_12_00 (user_id, full_name)
    VALUES (user_uuid, 'Usuário');
  END IF;
  
  -- Verificar se tem categorias
  IF NOT EXISTS (SELECT 1 FROM public.categories_2025_11_07_12_00 WHERE user_id = user_uuid) THEN
    PERFORM create_default_categories_for_user(user_uuid);
  END IF;
  
  -- Verificar se tem contas
  IF NOT EXISTS (SELECT 1 FROM public.accounts_2025_11_07_12_00 WHERE user_id = user_uuid) THEN
    PERFORM create_default_account_for_user(user_uuid);
  END IF;
  
  -- Verificar se tem tags
  IF NOT EXISTS (SELECT 1 FROM public.tags_2025_11_07_13_00 WHERE user_id = user_uuid) THEN
    PERFORM create_default_tags_for_user(user_uuid);
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;