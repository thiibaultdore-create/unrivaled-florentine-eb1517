# Boutique de Quazahrr — première version

Vitrine catalogue mobile-first + espace de gestion privé. Les cartes sont classées par date d'ajout, les visiteurs ne voient que les cartes visibles non vendues. Les fiches peuvent afficher un bouton « Scan PSA » facultatif, configuré avec un lien saisi manuellement. Le statut « Réservée » reste visible publiquement. Les articles vendus sont exclus de la vitrine.

## Architecture
- Frontend statique hébergé sur Netlify.
- Base + stockage médias sur Supabase (offre gratuite selon quotas en vigueur).
- Fonctions Netlify pour garder la clé Supabase côté serveur.
- Administration : URL `?admin` + code secret configuré dans Netlify. Le lien public ordinaire n'expose aucun outil de gestion.

## Mise en route
1. Créer un projet Supabase.
2. Dans SQL Editor, exécuter `supabase-setup.sql`. Si tu avais déjà créé la table avec une ancienne version, exécute aussi `alter table public.cards add column if not exists psa_url text;`.
3. Dans Supabase > Project Settings > API, copier `Project URL` et `service_role` key.
4. Créer un site Netlify en important ce dossier (ou le dépôt Git qui le contient).
5. Dans Netlify > Site configuration > Environment variables, définir :
   - `SUPABASE_URL` = URL du projet Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` = clé `service_role` (secret, jamais dans le frontend)
   - `ADMIN_SECRET` = une longue phrase secrète aléatoire
6. Redéployer le site.
7. Lien public : URL du site Netlify.
8. Administration : URL du site suivie de `?admin`, puis saisir `ADMIN_SECRET`.

## Notes importantes
- Ce projet est un socle de première version, pas un site déjà publié : il faut connecter Supabase et Netlify avec tes propres comptes.
- Les médias sont limités à 45 Mo par fichier dans cette version. Les quotas de stockage/bande passante dépendent de Supabase.
- Pour une vraie protection renforcée, ne partage jamais `ADMIN_SECRET`; l'accès admin utilise une session de navigateur et expire quand la session est fermée.
- Les visiteurs voient les cartes visibles disponibles ou réservées. Les vendues et masquées restent privées.
- Scan PSA : dans la fiche d'une carte, renseigner le champ facultatif « Lien du scan PSA ». Le bouton apparaît aux visiteurs uniquement si le lien est renseigné. Vérifier que le lien mène bien à une page publique accessible sans connexion.
- Instagram : `https://www.instagram.com/quazahrr_/`.
