
-- Insert only foods that don't already exist (checking by name)
INSERT INTO public.foods (name, category, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g, base_portion_g, processing_level, glycemic_impact, tags)
SELECT * FROM (VALUES
  ('Pão francês', 'cereal', 300, 8, 58, 3, 2.3, 50, 'processado', 'high', ARRAY['pão']),
  ('Pão integral', 'cereal', 247, 13, 41, 4, 6.9, 50, 'minimamente_processado', 'medium', ARRAY['pão','integral']),
  ('Pão de forma branco', 'cereal', 265, 9, 49, 3, 2.5, 25, 'processado', 'high', ARRAY['pão','industrializado']),
  ('Pão de forma integral', 'cereal', 252, 12, 43, 4, 6.5, 25, 'processado', 'medium', ARRAY['pão','integral']),
  ('Pão sírio', 'cereal', 275, 9, 55, 1, 2, 30, 'processado', 'high', ARRAY['pão']),
  ('Pão de hambúrguer', 'cereal', 279, 9, 51, 4, 2, 60, 'processado', 'high', ARRAY['pão']),
  ('Tapioca (goma hidratada)', 'cereal', 330, 0, 82, 0, 0.5, 50, 'minimamente_processado', 'high', ARRAY['raiz','tapioca']),
  ('Cuscuz de milho', 'cereal', 112, 2, 23, 1, 1.5, 100, 'minimamente_processado', 'medium', ARRAY['grão','milho']),
  ('Cuscuz nordestino', 'cereal', 113, 3, 24, 0.5, 1.5, 100, 'minimamente_processado', 'medium', ARRAY['grão','milho']),
  ('Carne bovina magra', 'bovino', 250, 26, 0, 15, 0, 100, 'natural', 'low', ARRAY['corte','proteína']),
  ('Azeite de oliva', 'gordura', 900, 0, 0, 100, 0, 10, 'minimamente_processado', 'low', ARRAY['gordura','saudável']),
  ('Manteiga', 'laticínio', 720, 0, 0, 80, 0, 10, 'processado', 'low', ARRAY['gordura','laticínio']),
  ('Margarina', 'industrializado', 720, 0, 0, 80, 0, 10, 'ultraprocessado', 'low', ARRAY['gordura','industrializado'])
) AS v(name, category, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g, base_portion_g, processing_level, glycemic_impact, tags)
WHERE NOT EXISTS (SELECT 1 FROM public.foods f WHERE LOWER(f.name) = LOWER(v.name));
