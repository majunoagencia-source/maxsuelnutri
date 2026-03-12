
-- Insert all Brazilian foods (skip if name already exists)
INSERT INTO public.foods (name, category, calories_per_100g, protein_per_100g, carbs_per_100g, fat_per_100g, fiber_per_100g, base_portion_g, processing_level, glycemic_impact, tags)
SELECT v.name, v.category, v.cal, v.prot, v.carb, v.fat, v.fiber, 100, 'natural', v.gi, v.tags
FROM (VALUES
  -- PEIXES
  ('Tilápia','peixe',96,20,0,1.7,0,'low',ARRAY['corte']),
  ('Sardinha','peixe',208,25,0,11,0,'low',ARRAY['corte']),
  ('Atum','peixe',144,23,0,5,0,'low',ARRAY['corte']),
  ('Salmão','peixe',208,20,0,13,0,'low',ARRAY['corte']),
  ('Merluza','peixe',71,17,0,0.4,0,'low',ARRAY['corte']),
  ('Pescada','peixe',89,18,0,1.5,0,'low',ARRAY['corte']),
  ('Tambaqui','peixe',130,22,0,4.5,0,'low',ARRAY['corte']),
  ('Pirarucu','peixe',96,20,0,1.5,0,'low',ARRAY['corte']),
  ('Dourado','peixe',120,21,0,3.5,0,'low',ARRAY['corte']),
  ('Corvina','peixe',104,18,0,3,0,'low',ARRAY['corte']),

  -- FRUTOS DO MAR
  ('Camarão','frutos_do_mar',99,24,0,0.3,0,'low',ARRAY['corte']),
  ('Lula','frutos_do_mar',92,16,3,1.4,0,'low',ARRAY['corte']),
  ('Polvo','frutos_do_mar',82,15,2,1,0,'low',ARRAY['corte']),
  ('Mexilhão','frutos_do_mar',86,12,4,2.2,0,'low',ARRAY['corte']),
  ('Ostra','frutos_do_mar',68,7,4,2.5,0,'low',ARRAY['corte']),

  -- VEGETAIS (novos)
  ('Tomate','vegetal',18,0.9,3.9,0.2,1.2,'low',ARRAY['fruto']),
  ('Pepino','vegetal',15,0.7,3.6,0.1,0.5,'low',ARRAY['fruto']),
  ('Abobrinha','vegetal',17,1.2,3.1,0.3,1,'low',ARRAY['fruto']),
  ('Berinjela','vegetal',25,1,6,0.2,3,'low',ARRAY['fruto']),
  ('Pimentão verde','vegetal',20,0.9,4.6,0.2,1.7,'low',ARRAY['fruto']),
  ('Pimentão vermelho','vegetal',31,1,6,0.3,2.1,'low',ARRAY['fruto']),
  ('Pimentão amarelo','vegetal',27,1,6.3,0.2,0.9,'low',ARRAY['fruto']),
  ('Quiabo','vegetal',33,1.9,7,0.2,3.2,'low',ARRAY['fruto']),
  ('Chuchu','vegetal',19,0.8,4.5,0.1,1.7,'low',ARRAY['fruto']),
  ('Jiló','vegetal',27,1.1,6,0.2,3,'low',ARRAY['fruto']),

  -- FRUTAS
  ('Banana','fruta',89,1.1,23,0.3,2.6,'medium',ARRAY['fruto']),
  ('Banana prata','fruta',98,1.3,26,0.1,2,'medium',ARRAY['fruto']),
  ('Banana nanica','fruta',92,1,24,0.2,1.7,'medium',ARRAY['fruto']),
  ('Maçã','fruta',52,0.3,14,0.2,2.4,'low',ARRAY['fruto']),
  ('Pera','fruta',57,0.4,15,0.1,3.1,'low',ARRAY['fruto']),
  ('Laranja','fruta',47,0.9,12,0.1,2.4,'low',ARRAY['fruto']),
  ('Tangerina','fruta',53,0.8,13,0.3,1.8,'low',ARRAY['fruto']),
  ('Abacaxi','fruta',50,0.5,13,0.1,1.4,'low',ARRAY['fruto']),
  ('Mamão','fruta',43,0.5,11,0.3,1.7,'low',ARRAY['fruto']),
  ('Manga','fruta',60,0.8,15,0.4,1.6,'medium',ARRAY['fruto']),
  ('Melancia','fruta',30,0.6,8,0.2,0.4,'high',ARRAY['fruto']),
  ('Melão','fruta',34,0.8,8,0.2,0.9,'medium',ARRAY['fruto']),
  ('Morango','fruta',32,0.7,8,0.3,2,'low',ARRAY['fruto']),
  ('Uva','fruta',69,0.7,18,0.2,0.9,'medium',ARRAY['fruto']),
  ('Goiaba','fruta',68,2.6,14,1,5.4,'low',ARRAY['fruto']),
  ('Maracujá','fruta',97,2.2,23,0.7,10.4,'low',ARRAY['fruto']),
  ('Abacate','fruta',160,2,9,15,6.7,'low',ARRAY['fruto']),
  ('Acerola','fruta',32,0.4,8,0.3,1.1,'low',ARRAY['fruto']),
  ('Caju','fruta',43,1,10,0.4,0.5,'low',ARRAY['fruto']),
  ('Pitaya','fruta',50,1.1,11,0.4,3,'low',ARRAY['fruto']),
  ('Kiwi','fruta',61,1.1,15,0.5,3,'low',ARRAY['fruto']),

  -- GRÃOS E CEREAIS
  ('Arroz branco','cereal',130,2.7,28,0.3,0.4,'high',ARRAY['grão']),
  ('Arroz integral','cereal',111,2.6,23,0.9,1.8,'medium',ARRAY['grão']),
  ('Arroz parboilizado','cereal',123,2.5,26,0.4,0.6,'medium',ARRAY['grão']),
  ('Milho','cereal',86,3.3,19,1.4,2.7,'medium',ARRAY['grão']),
  ('Aveia','cereal',389,17,66,7,10.6,'medium',ARRAY['grão']),
  ('Quinoa','cereal',368,14,64,6,7,'low',ARRAY['grão']),
  ('Cevada','cereal',354,12,73,2.3,17.3,'medium',ARRAY['grão']),
  ('Centeio','cereal',338,10,76,1.6,15.1,'medium',ARRAY['grão']),
  ('Trigo','cereal',339,14,71,2.5,12.2,'medium',ARRAY['grão']),

  -- LEGUMINOSAS
  ('Feijão carioca','leguminosa',347,21,63,1.3,15.5,'low',ARRAY['grão']),
  ('Feijão preto','leguminosa',341,21,62,1.4,15.5,'low',ARRAY['grão']),
  ('Feijão branco','leguminosa',333,23,60,0.9,15.2,'low',ARRAY['grão']),
  ('Feijão fradinho','leguminosa',336,24,60,1.3,11,'low',ARRAY['grão']),
  ('Lentilha','leguminosa',352,25,63,1.1,11,'low',ARRAY['grão']),
  ('Grão de bico','leguminosa',364,19,61,6,17,'low',ARRAY['grão']),
  ('Ervilha','leguminosa',81,5,14,0.4,5,'low',ARRAY['grão']),

  -- LATICÍNIOS
  ('Leite integral','laticínio',61,3.2,4.8,3.3,0,'low',ARRAY['leite']),
  ('Leite desnatado','laticínio',35,3.4,5,0.1,0,'low',ARRAY['leite']),
  ('Leite semidesnatado','laticínio',46,3.3,4.9,1.6,0,'low',ARRAY['leite']),
  ('Queijo muçarela','laticínio',280,28,2.2,17,0,'low',ARRAY['queijo']),
  ('Queijo prato','laticínio',357,23,1.5,29,0,'low',ARRAY['queijo']),
  ('Queijo minas','laticínio',264,17,3,20,0,'low',ARRAY['queijo']),
  ('Queijo parmesão','laticínio',431,38,4,29,0,'low',ARRAY['queijo']),
  ('Ricota','laticínio',174,11,3,13,0,'low',ARRAY['queijo']),
  ('Iogurte natural','laticínio',61,3.5,4.7,3.3,0,'low',ARRAY['iogurte']),
  ('Iogurte grego','laticínio',97,9,3.6,5,0,'low',ARRAY['iogurte']),

  -- OVOS
  ('Ovo de galinha','ovo',155,13,1.1,11,0,'low',ARRAY['corte']),
  ('Clara de ovo','ovo',52,11,0.7,0.2,0,'low',ARRAY['corte']),
  ('Gema de ovo','ovo',322,16,3.6,27,0,'low',ARRAY['corte']),
  ('Ovo de codorna','ovo',158,13,0.4,11,0,'low',ARRAY['corte']),

  -- OLEAGINOSAS E SEMENTES
  ('Amendoim','oleaginosa',567,26,16,49,8.5,'low',ARRAY['castanha']),
  ('Castanha do pará','oleaginosa',659,14,12,67,7.5,'low',ARRAY['castanha']),
  ('Castanha de caju','oleaginosa',553,18,30,44,3.3,'low',ARRAY['castanha']),
  ('Noz','oleaginosa',654,15,14,65,6.7,'low',ARRAY['castanha']),
  ('Amêndoa','oleaginosa',579,21,22,50,12.5,'low',ARRAY['castanha']),
  ('Pistache','oleaginosa',562,20,28,45,10,'low',ARRAY['castanha']),
  ('Chia','semente',486,17,42,31,34,'low',ARRAY['semente']),
  ('Linhaça','semente',534,18,29,42,27,'low',ARRAY['semente']),
  ('Gergelim','semente',573,18,23,50,12,'low',ARRAY['semente']),

  -- BEBIDAS
  ('Café','bebida',2,0.3,0,0,0,'low',ARRAY['bebida']),
  ('Café com açúcar','bebida',30,0.2,7,0,0,'medium',ARRAY['bebida']),
  ('Café com leite','bebida',28,1.2,3,1.2,0,'low',ARRAY['bebida']),
  ('Chá','bebida',1,0,0.2,0,0,'low',ARRAY['bebida']),
  ('Suco de laranja','bebida',45,0.7,10,0.2,0.2,'medium',ARRAY['bebida']),
  ('Suco de uva','bebida',60,0.4,15,0.1,0.2,'medium',ARRAY['bebida']),
  ('Suco de limão','bebida',22,0.4,7,0.2,0.3,'low',ARRAY['bebida']),
  ('Refrigerante','bebida',41,0,10.6,0,0,'high',ARRAY['bebida']),
  ('Água de coco','bebida',19,0.7,3.7,0.2,1.1,'low',ARRAY['bebida']),

  -- TEMPEROS
  ('Sal','tempero',0,0,0,0,0,'low',ARRAY['tempero']),
  ('Pimenta do reino','tempero',251,10,64,3.3,25,'low',ARRAY['tempero']),
  ('Páprica','tempero',282,14,54,13,35,'low',ARRAY['tempero']),
  ('Cúrcuma','tempero',354,8,65,10,21,'low',ARRAY['tempero']),
  ('Cominho','tempero',375,18,44,22,11,'low',ARRAY['tempero']),
  ('Orégano','tempero',265,9,69,4,43,'low',ARRAY['tempero']),
  ('Manjericão','tempero',23,3.2,2.7,0.6,1.6,'low',ARRAY['tempero']),
  ('Alecrim','tempero',131,3.3,21,5.9,14,'low',ARRAY['tempero']),

  -- SUÍNO extras - already exist but adding aliases
  -- AVES aliases
  ('Alface','folha',14,1.4,2.8,0.2,1.3,'low',ARRAY['folha']),
  ('Couve','folha',32,3,6,0.7,3.6,'low',ARRAY['folha']),
  ('Sobrecoxa','frango',221,25,0,15,0,'low',ARRAY['corte']),
  ('Bucho','vísceras',85,12,0,4,0,'low',ARRAY['órgão']),
  ('Dobradinha','vísceras',85,12,0,4,0,'low',ARRAY['órgão']),
  ('Moela','vísceras',94,18,0,2,0,'low',ARRAY['órgão']),
  ('Peito de frango','frango',165,31,0,3.6,0,'low',ARRAY['corte']),
  ('Coxa de frango','frango',209,26,0,10,0,'low',ARRAY['corte']),
  ('Peito de peru','aves',135,29,0,1,0,'low',ARRAY['corte']),
  ('Mandioquinha','tubérculo',101,1,24,0.2,2,'medium',ARRAY['tubérculo'])
) AS v(name, category, cal, prot, carb, fat, fiber, gi, tags)
WHERE NOT EXISTS (
  SELECT 1 FROM public.foods f WHERE LOWER(f.name) = LOWER(v.name)
);
