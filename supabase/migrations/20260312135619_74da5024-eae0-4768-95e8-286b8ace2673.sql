
-- Delete all related data for all recipes (none belong to this app)
DELETE FROM public.recipe_saves;
DELETE FROM public.recipe_likes;
DELETE FROM public.recipe_comments;
DELETE FROM public.recipe_steps;
DELETE FROM public.recipe_ingredients;
DELETE FROM public.recipes;
