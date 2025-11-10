-- Função de teste para verificar se tudo está funcionando
CREATE OR REPLACE FUNCTION test_user_creation()
RETURNS text AS $$
DECLARE
  test_result text := '';
BEGIN
  -- Testar se as tabelas existem
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_profiles_2025_11_07_12_00') THEN
    test_result := test_result || 'Tabela user_profiles existe. ';
  ELSE
    test_result := test_result || 'ERRO: Tabela user_profiles não existe. ';
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'categories_2025_11_07_12_00') THEN
    test_result := test_result || 'Tabela categories existe. ';
  ELSE
    test_result := test_result || 'ERRO: Tabela categories não existe. ';
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'accounts_2025_11_07_12_00') THEN
    test_result := test_result || 'Tabela accounts existe. ';
  ELSE
    test_result := test_result || 'ERRO: Tabela accounts não existe. ';
  END IF;
  
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'tags_2025_11_07_13_00') THEN
    test_result := test_result || 'Tabela tags existe. ';
  ELSE
    test_result := test_result || 'ERRO: Tabela tags não existe. ';
  END IF;
  
  -- Testar se as funções existem
  IF EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'create_default_categories_for_user') THEN
    test_result := test_result || 'Função create_default_categories_for_user existe. ';
  ELSE
    test_result := test_result || 'ERRO: Função create_default_categories_for_user não existe. ';
  END IF;
  
  RETURN test_result;
END;
$$ LANGUAGE plpgsql;

-- Habilitar confirmação de email como opcional (para testes)
-- Isso permite que usuários façam login imediatamente após o cadastro
UPDATE auth.users SET email_confirmed_at = NOW() WHERE email_confirmed_at IS NULL;

-- Verificar se RLS está habilitado corretamente
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename LIKE '%2025_11_07%';