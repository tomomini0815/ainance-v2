-- 1. 取引先 (Customers) テーブル
CREATE TABLE IF NOT EXISTS public.customers (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    email text,
    phone text,
    address text,
    creator uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- 2. 振込先銀行口座 (Bank Accounts) テーブル
CREATE TABLE IF NOT EXISTS public.bank_accounts (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    bank_name text NOT NULL,
    branch_name text NOT NULL,
    account_type text NOT NULL CHECK (account_type IN ('普通', '当座')),
    account_number text NOT NULL,
    account_holder text NOT NULL,
    creator uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- 3. 請求書・見積書ヘッダー (Invoices) テーブル
CREATE TABLE IF NOT EXISTS public.invoices (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    document_type text NOT NULL CHECK (document_type IN ('invoice', 'estimate')),
    invoice_number text NOT NULL,
    subject text NOT NULL,
    customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
    bank_account_id uuid REFERENCES public.bank_accounts(id) ON DELETE SET NULL,
    issue_date date NOT NULL DEFAULT CURRENT_DATE,
    due_date date,
    subtotal numeric(12, 2) NOT NULL DEFAULT 0.00,
    tax_amount numeric(12, 2) NOT NULL DEFAULT 0.00,
    total_amount numeric(12, 2) NOT NULL DEFAULT 0.00,
    creator uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

-- 4. 請求書・見積書明細 (Invoice Items) テーブル
CREATE TABLE IF NOT EXISTS public.invoice_items (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    description text,
    quantity numeric(10, 2) NOT NULL DEFAULT 1.00,
    unit_price numeric(12, 2) NOT NULL DEFAULT 0.00,
    amount numeric(12, 2) NOT NULL DEFAULT 0.00,
    tax_rate numeric(4, 2) NOT NULL DEFAULT 0.10,
    tax_type text NOT NULL DEFAULT 'standard' CHECK (tax_type IN ('standard', 'reduced', 'exempt', 'free')),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- 5. RLS (Row Level Security) の有効化
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

-- 6. セキュリティポリシーの作成 (既存のポリシーエラー防止のため DROP してから CREATE)
DO $$
BEGIN
    DROP POLICY IF EXISTS "Users can manage their own customers" ON public.customers;
    DROP POLICY IF EXISTS "Users can manage their own bank accounts" ON public.bank_accounts;
    DROP POLICY IF EXISTS "Users can manage their own invoices" ON public.invoices;
    DROP POLICY IF EXISTS "Users can manage items of their own invoices" ON public.invoice_items;
END
$$;

CREATE POLICY "Users can manage their own customers" 
    ON public.customers FOR ALL USING (auth.uid() = creator);

CREATE POLICY "Users can manage their own bank accounts" 
    ON public.bank_accounts FOR ALL USING (auth.uid() = creator);

CREATE POLICY "Users can manage their own invoices" 
    ON public.invoices FOR ALL USING (auth.uid() = creator);

CREATE POLICY "Users can manage items of their own invoices" 
    ON public.invoice_items FOR ALL 
    USING (EXISTS (
        SELECT 1 FROM public.invoices 
        WHERE public.invoices.id = public.invoice_items.invoice_id 
        AND public.invoices.creator = auth.uid()
    ));
