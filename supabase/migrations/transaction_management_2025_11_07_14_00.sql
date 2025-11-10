-- Função para excluir transação e atualizar saldo da conta
CREATE OR REPLACE FUNCTION delete_transaction_safely(
  transaction_uuid UUID,
  user_uuid UUID
)
RETURNS boolean AS $$
DECLARE
  transaction_record RECORD;
  account_record RECORD;
  new_balance DECIMAL;
BEGIN
  -- Buscar a transação
  SELECT * INTO transaction_record 
  FROM public.transactions_2025_11_07_12_00 
  WHERE id = transaction_uuid AND user_id = user_uuid;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Transação não encontrada ou não pertence ao usuário';
  END IF;
  
  -- Buscar a conta
  SELECT * INTO account_record 
  FROM public.accounts_2025_11_07_12_00 
  WHERE id = transaction_record.account_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conta não encontrada';
  END IF;
  
  -- Calcular novo saldo (reverter a transação)
  IF transaction_record.type = 'income' THEN
    new_balance := account_record.balance - transaction_record.amount;
  ELSE
    new_balance := account_record.balance + transaction_record.amount;
  END IF;
  
  -- Atualizar saldo da conta
  UPDATE public.accounts_2025_11_07_12_00 
  SET balance = new_balance, updated_at = NOW()
  WHERE id = transaction_record.account_id;
  
  -- Excluir relacionamentos com tags
  DELETE FROM public.transaction_tags_2025_11_07_13_00 
  WHERE transaction_id = transaction_uuid;
  
  -- Excluir a transação
  DELETE FROM public.transactions_2025_11_07_12_00 
  WHERE id = transaction_uuid;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;