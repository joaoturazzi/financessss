-- Políticas RLS para user_profiles
CREATE POLICY "Users can view own profile" ON public.user_profiles_2025_11_07_12_00
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON public.user_profiles_2025_11_07_12_00
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.user_profiles_2025_11_07_12_00
  FOR UPDATE USING (auth.uid() = user_id);

-- Políticas RLS para accounts
CREATE POLICY "Users can view own accounts" ON public.accounts_2025_11_07_12_00
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own accounts" ON public.accounts_2025_11_07_12_00
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own accounts" ON public.accounts_2025_11_07_12_00
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own accounts" ON public.accounts_2025_11_07_12_00
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas RLS para categories
CREATE POLICY "Users can view own categories" ON public.categories_2025_11_07_12_00
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own categories" ON public.categories_2025_11_07_12_00
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own categories" ON public.categories_2025_11_07_12_00
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own categories" ON public.categories_2025_11_07_12_00
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas RLS para transactions
CREATE POLICY "Users can view own transactions" ON public.transactions_2025_11_07_12_00
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transactions" ON public.transactions_2025_11_07_12_00
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own transactions" ON public.transactions_2025_11_07_12_00
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own transactions" ON public.transactions_2025_11_07_12_00
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas RLS para recurring_transactions
CREATE POLICY "Users can view own recurring transactions" ON public.recurring_transactions_2025_11_07_12_00
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own recurring transactions" ON public.recurring_transactions_2025_11_07_12_00
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own recurring transactions" ON public.recurring_transactions_2025_11_07_12_00
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own recurring transactions" ON public.recurring_transactions_2025_11_07_12_00
  FOR DELETE USING (auth.uid() = user_id);