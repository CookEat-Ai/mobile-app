CookEat 1.8.3 : objectifs grossesse et allaitement, recettes importées adaptées dans toutes les langues de l'app, noms du scan dans la langue de l'app, bandeau serveur plus fiable.

Source binaire : 5de33fd (main), avec les correctifs Expo SDK 57 alignés (Expo Doctor 21/21) et le retrait du patch expo-modules-jsi, devenu inutile en 57.1.3. API associée : 1.10.22 (fe8786e), déployée le 20 décembre 2026. Les réglages Android R8/ProGuard locaux de app.json ne sont pas dans ce binaire (décision du propriétaire).

iOS : 1.8.3 (31), EAS 317df002-13e5-4dfb-a8fd-bd04d7cffdda, IPA inspectée (com.gokugen.cookeat, équipe P48MLLHB99). Build Apple 21b90410-1eaa-4e89-be4b-c638ce8f5e63 VALID, joint à la version 2c34ba7d-e9a6-45e9-ac22-b71187443dd4. Publication MANUAL. Dossier c5c65de8-4fae-43a7-b804-688a72ae345d envoyé le 20 décembre 2026, état WAITING_FOR_REVIEW. Notes App Review réécrites : parcours normal avec achat sandbox, aucune mention de code ni de geste caché.

Android : 1.8.3 (17), EAS 9b87ab4d-ed28-4a54-9433-4a6c251814f7, AAB signé avec le même certificat d'envoi (E9:2E:31:CB…). Release de production « 1.8.3 » enregistrée par l'API Play (édition validée puis commitée), notes dans les 9 langues.

Notes de version : release-notes.json (fr, en, de, es-ES, es-MX/es-419, pt-BR).

Contrôles : 51 scripts de test et tsc valides, lint sans erreur (57 avertissements), exports Metro production iOS et Android réussis, Expo Doctor 21/21. Validation Apple : seulement 7 recommandations facultatives d'images promotionnelles d'abonnements.

Échecs corrigés pendant la préparation : patch expo-modules-jsi refusé sur EAS (paquet passé en 57.1.3), puis empreinte iOS différente entre le poste et EAS (paquet absent localement après suppression ; réinstallé avec --check-files).

Non testé : parcours natif complet sur le nouveau binaire, achats et restaurations réels.
