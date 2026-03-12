
INSERT INTO public.foods (name, category, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g, base_portion_g, processing_level, glycemic_impact, tags)
SELECT v.name, v.category, v.cal, v.prot, v.carb, v.fat, 0, 100, 'natural', 'low', v.tags
FROM (VALUES
  ('Mandioca','tubérculo',160,1.4,38,0.3,ARRAY['tubérculo']),
  ('Aipim','tubérculo',160,1.4,38,0.3,ARRAY['tubérculo']),
  ('Macaxeira','tubérculo',160,1.4,38,0.3,ARRAY['tubérculo']),
  ('Batata inglesa','tubérculo',77,2,17,0.1,ARRAY['tubérculo']),
  ('Batata doce','tubérculo',86,1.6,20,0.1,ARRAY['tubérculo']),
  ('Batata baroa (mandioquinha)','tubérculo',101,1.0,24,0.2,ARRAY['tubérculo']),
  ('Inhame','tubérculo',118,1.5,28,0.2,ARRAY['tubérculo']),
  ('Cará','tubérculo',97,2.1,23,0.2,ARRAY['tubérculo']),
  ('Batata roxa','tubérculo',90,2,21,0.1,ARRAY['tubérculo']),
  ('Batata yacon','tubérculo',54,0.3,12,0.1,ARRAY['tubérculo']),
  ('Cenoura','raiz',41,0.9,10,0.2,ARRAY['raiz']),
  ('Beterraba','raiz',43,1.6,10,0.2,ARRAY['raiz']),
  ('Rabanete','raiz',16,0.7,3.4,0.1,ARRAY['raiz']),
  ('Nabo','raiz',28,0.9,6,0.1,ARRAY['raiz']),
  ('Gengibre','raiz',80,1.8,18,0.8,ARRAY['raiz']),
  ('Cúrcuma fresca','raiz',90,2.0,20,1.0,ARRAY['raiz']),
  ('Alface americana','folha',14,1.4,3,0.2,ARRAY['folha']),
  ('Alface crespa','folha',15,1.4,2.9,0.2,ARRAY['folha']),
  ('Alface roxa','folha',16,1.3,3.3,0.2,ARRAY['folha']),
  ('Alface lisa','folha',15,1.4,2.8,0.2,ARRAY['folha']),
  ('Rúcula','folha',25,2.6,3.7,0.7,ARRAY['folha']),
  ('Agrião','folha',11,2.3,1.3,0.1,ARRAY['folha']),
  ('Espinafre','folha',23,2.9,3.6,0.4,ARRAY['folha']),
  ('Couve manteiga','folha',49,4.3,9,0.9,ARRAY['folha']),
  ('Couve roxa','folha',31,1.4,7.4,0.2,ARRAY['folha']),
  ('Couve chinesa','folha',13,1.5,2.2,0.2,ARRAY['folha']),
  ('Mostarda folha','folha',27,2.9,4.7,0.4,ARRAY['folha']),
  ('Repolho verde','folha',25,1.3,6,0.1,ARRAY['folha']),
  ('Repolho roxo','folha',31,1.4,7,0.2,ARRAY['folha']),
  ('Chicória','folha',23,1.7,4.7,0.3,ARRAY['folha']),
  ('Escarola','folha',17,1.3,3.4,0.2,ARRAY['folha']),
  ('Endívia','folha',17,1.2,3.4,0.2,ARRAY['folha']),
  ('Salsa (cheiro verde)','folha',36,3,6,0.8,ARRAY['folha']),
  ('Coentro','folha',23,2.1,3.7,0.5,ARRAY['folha']),
  ('Cebolinha','folha',32,1.8,7.3,0.2,ARRAY['folha']),
  ('Alho poró','vegetal',61,1.5,14,0.3,ARRAY['talo']),
  ('Cebola','vegetal',40,1.1,9,0.1,ARRAY['bulbo']),
  ('Cebola roxa','vegetal',42,1.0,9.3,0.1,ARRAY['bulbo']),
  ('Alho','vegetal',149,6.4,33,0.5,ARRAY['bulbo'])
) AS v(name,category,cal,prot,carb,fat,tags)
WHERE NOT EXISTS (
  SELECT 1 FROM public.foods f WHERE LOWER(f.name) = LOWER(v.name)
);
