-- Create saved_products table
CREATE TABLE IF NOT EXISTS public.saved_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_name TEXT NOT NULL,
  category TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  tax_rate TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.saved_products ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (no authentication required)
-- Allow anyone to view saved products
CREATE POLICY "saved_products_select_all"
  ON public.saved_products FOR SELECT
  USING (true);

-- Allow anyone to insert saved products
CREATE POLICY "saved_products_insert_all"
  ON public.saved_products FOR INSERT
  WITH CHECK (true);

-- Allow anyone to delete saved products
CREATE POLICY "saved_products_delete_all"
  ON public.saved_products FOR DELETE
  USING (true);
