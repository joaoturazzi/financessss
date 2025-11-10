-- Função para processar transações recorrentes vencidas
CREATE OR REPLACE FUNCTION process_recurring_transactions()
RETURNS integer AS $$
DECLARE
  recurring_record RECORD;
  new_transaction_id UUID;
  processed_count integer := 0;
BEGIN
  -- Buscar transações recorrentes que devem ser processadas
  FOR recurring_record IN 
    SELECT * FROM public.recurring_transactions_2025_11_07_12_00 
    WHERE is_active = true 
    AND next_occurrence <= CURRENT_DATE
    AND (end_date IS NULL OR next_occurrence <= end_date)
  LOOP
    -- Criar nova transação
    INSERT INTO public.transactions_2025_11_07_12_00 (
      user_id, account_id, category_id, amount, type, description, date, is_recurring, recurring_transaction_id
    ) VALUES (
      recurring_record.user_id,
      recurring_record.account_id,
      recurring_record.category_id,
      recurring_record.amount,
      recurring_record.type,
      recurring_record.description,
      recurring_record.next_occurrence,
      true,
      recurring_record.id
    ) RETURNING id INTO new_transaction_id;
    
    -- Atualizar saldo da conta
    UPDATE public.accounts_2025_11_07_12_00 
    SET balance = CASE 
      WHEN recurring_record.type = 'income' THEN balance + recurring_record.amount
      ELSE balance - recurring_record.amount
    END,
    updated_at = NOW()
    WHERE id = recurring_record.account_id;
    
    -- Calcular próxima ocorrência
    UPDATE public.recurring_transactions_2025_11_07_12_00 
    SET next_occurrence = CASE 
      WHEN frequency = 'daily' THEN next_occurrence + INTERVAL '1 day'
      WHEN frequency = 'weekly' THEN next_occurrence + INTERVAL '1 week'
      WHEN frequency = 'monthly' THEN next_occurrence + INTERVAL '1 month'
      WHEN frequency = 'yearly' THEN next_occurrence + INTERVAL '1 year'
    END,
    updated_at = NOW()
    WHERE id = recurring_record.id;
    
    processed_count := processed_count + 1;
  END LOOP;
  
  RETURN processed_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para obter alertas do usuário
CREATE OR REPLACE FUNCTION get_user_alerts(user_uuid UUID)
RETURNS TABLE (
  alert_type TEXT,
  title TEXT,
  message TEXT,
  severity TEXT,
  data JSONB
) AS $$
DECLARE
  total_balance DECIMAL;
  upcoming_expenses DECIMAL;
  low_balance_threshold DECIMAL := 500.00;
BEGIN
  -- Calcular saldo total
  SELECT COALESCE(SUM(balance), 0) INTO total_balance
  FROM public.accounts_2025_11_07_12_00 
  WHERE user_id = user_uuid AND is_active = true;
  
  -- Calcular despesas dos próximos 30 dias (recorrentes)
  SELECT COALESCE(SUM(amount), 0) INTO upcoming_expenses
  FROM public.recurring_transactions_2025_11_07_12_00 
  WHERE user_id = user_uuid 
  AND is_active = true 
  AND type = 'expense'
  AND next_occurrence <= CURRENT_DATE + INTERVAL '30 days';
  
  -- Alerta de saldo baixo
  IF total_balance < low_balance_threshold THEN
    RETURN QUERY SELECT 
      'low_balance'::TEXT,
      'Saldo Baixo'::TEXT,
      format('Seu saldo total é de %s. Considere revisar seus gastos.', 
        to_char(total_balance, 'FM999G999G999D00'))::TEXT,
      'warning'::TEXT,
      jsonb_build_object('balance', total_balance)::JSONB;
  END IF;
  
  -- Alerta de saldo insuficiente para despesas futuras
  IF total_balance < upcoming_expenses THEN
    RETURN QUERY SELECT 
      'insufficient_funds'::TEXT,
      'Saldo Insuficiente'::TEXT,
      format('Você tem %s em despesas programadas nos próximos 30 dias, mas seu saldo é de apenas %s.',
        to_char(upcoming_expenses, 'FM999G999G999D00'),
        to_char(total_balance, 'FM999G999G999D00'))::TEXT,
      'error'::TEXT,
      jsonb_build_object('balance', total_balance, 'upcoming_expenses', upcoming_expenses)::JSONB;
  END IF;
  
  -- Alerta de transações recorrentes próximas (próximos 7 dias)
  FOR alert_type, title, message, severity, data IN
    SELECT 
      'upcoming_recurring'::TEXT,
      'Despesa Recorrente Próxima'::TEXT,
      format('A despesa "%s" de %s vence em %s dias.',
        description,
        to_char(amount, 'FM999G999G999D00'),
        (next_occurrence - CURRENT_DATE)::integer)::TEXT,
      'info'::TEXT,
      jsonb_build_object('amount', amount, 'description', description, 'days_until', (next_occurrence - CURRENT_DATE)::integer)::JSONB
    FROM public.recurring_transactions_2025_11_07_12_00 
    WHERE user_id = user_uuid 
    AND is_active = true 
    AND type = 'expense'
    AND next_occurrence BETWEEN CURRENT_DATE + INTERVAL '1 day' AND CURRENT_DATE + INTERVAL '7 days'
  LOOP
    RETURN NEXT;
  END LOOP;
  
  RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;