# Homelab Panel · Guide de reprise pour Juju35 et Claude Code

## Point de départ

- Dépôt cible [juju35/ha-homelab-panel](https://github.com/juju35/ha-homelab-panel/tree/6093617b53bbab076e8b46ca184546c2d8ca33f6), version 3.1.0 avec SNMP Device (PR nº 79).
- Référence pour les calculs et les libellés [juju35/ha-nas-card 1.36.0](https://github.com/juju35/ha-nas-card/tree/v1.36.0), licence MIT conservée.
- Contribution de Roura97311. Version de travail proposée 3.2.0, à ajuster si une autre version a été publiée. La fusion et la publication d’une version restent à la main du mainteneur.
- [Mode d’emploi et formats des capteurs](NAS-STORAGE.md). [Exemple reproductible](../scripts/fixtures/nas-storage.mjs).

## Reproduire le défaut

Créer un appareil Synology DSM avec deux entités dont les noms techniques, dans l’ordre alphabétique, correspondent à Active Insight puis au système. Sur 3.0.2, la première entité peut devenir la mise à jour du système. La version imprimée dans le bandeau peut néanmoins être correcte car elle vient du registre des appareils. Comparer les rôles et les identifiants sélectionnés, puis le texte visible. Retirer la vraie entité DSM. Un paquet restant ne doit pas devenir le système.

## Compatibilité avec la version 3.1.0

Conserver la détection des NAS, serveurs Linux et onduleurs SNMP. Les réglages facultatifs de Synology concernent les appareils DSM. Pour vérifier les deux parcours, exécuter ensemble les tests de stockage et ceux de SNMP. La section 3.1.0 du journal reprend celle de la branche principale.

## Fichiers et cheminement

1. Dans `custom_components/homelab_panel/discovery.py`, la fonction `_roles` distingue les métadonnées `update` et `package_update` de Synology avant les règles génériques. Le tri subsiste pour les autres mesures.
2. Dans `src/homelab-panel/detail.js`, la lecture de la vue générale conserve cette distinction. Les choix explicites de mesure déjà enregistrés restent prioritaires dans cette vue. Contrôler un ancien choix manuel incorrect et le réinitialiser si nécessaire.
3. Dans `custom_components/homelab_panel/frontend/modules/nas.js`, la découverte limite les paquets au parent DSM. Les rôles proviennent du registre, indépendamment de la langue ou du nom du serveur. Le bloc Informations héberge les paquets et Arc. Le repli des disques conserve les volumes et le nombre d’alertes. Les listes sont actualisées quand une entité suivie change. Les noms et les versions sont échappés avant affichage.
4. Dans `devices.js` et `panel.js` sous `src/homelab-panel`, les champs optionnels utilisent le dialogue existant et la commande `homelab_panel/update_device`. Les clés `community_packages_entity`, `arc_loader`, `arc_control`, `wake_entity` et `online_entity` sont des rôles de type entité. `collapse_disks` est une préférence booléenne distincte. Le serveur Home Assistant la conserve dans `panel.py` et la retransmet dans `overrides.py`. Aucun changement du format des choix existants.
5. Dans `modules.js`, chaque instance reçoit les options calculées par `optionsFor` avec la racine du registre. Vérifier deux noms identiques, les renommages et la suppression d’une intégration. Un changement de configuration réapplique les options. Les mises à jour ordinaires gardent les panneaux ouverts.
6. La cible de réveil provient exclusivement des entités Wake-on-LAN configurées. Un interrupteur reçoit uniquement une commande de mise en marche. La disponibilité locale utilise la télémétrie et un éventuel capteur de connectivité. Une perte du canal de contrôle Tailscale ne suffit pas. La confirmation est revérifiée juste avant la commande. Il appartient à l’administrateur de vérifier le lien physique d’un bouton de réveil externe avec le bon appareil.
7. Les chaînes de l’éditeur sont dans `core.js` et les 21 fichiers JSON de traduction. Les chaînes de la vue NAS proviennent des 22 langues de la carte. La publication les sépare par langue au moyen du script existant.

## Maintenir la logique commune

Le dépôt reste autonome. Aucun téléchargement du code de la carte au démarrage, aucune dépendance HACS. Comparer la copie avec une extraction locale propre de NAS Card au tag indiqué.

```sh
node scripts/sync-nas-logic.mjs ../ha-nas-card --check
```

Pour une actualisation volontaire, omettre `--check`, puis contrôler le diff et exécuter les tests. Seuls les calculs de `packages.js` et `arc.js` et la notice de licence sont synchronisés. Vérifier séparément le rendu, la découverte, les nouvelles dépendances, les confirmations et les traductions. Le script refuse les imports supplémentaires non reconnus. Le panneau ne lit ni secrets DSM ni adresses de machines pour construire l’inventaire des paquets.

## Vérifications

```sh
npm ci
npx playwright install chromium
npm run check
node --test test/nas-storage.test.mjs test/nas-storage-browser.test.mjs test/snmp.test.mjs
node --test test/*.test.mjs
node scripts/split-frontend.mjs --check
ruff check custom_components tests/test_nas_storage.py
pytest tests/test_nas_storage.py tests/test_discovery.py
pytest
```

Utiliser le même environnement Linux et les contraintes Python 3.14 que `.github/workflows/validate.yml` pour la suite Home Assistant. Avant fusion, vérifier aussi les contrôles de dépôt de CLAUDE.md et la cohérence de version. Les deux modifications de portabilité, séparables du reste, concernent les chemins du bundler et la locale du test de nombres.

## Recette complémentaire sur simulateur

- Dans Paramètres → Appareils, choisir Atlas puis Orion. Configurer les deux catalogues et la préférence de repli indépendamment. Retirer le capteur Arc et constater que son encart disparaît.
- Sur un modèle sans capteur tiers, attendre seulement les paquets DSM natifs. Un catalogue périmé, ambigu ou incompatible ne doit jamais annoncer une installation possible. Tester aussi une version ignorée, une mise à jour en cours et une valeur absente.
- Dans Stockage, vérifier la navigation au clavier et un écran de 360 px. Ouvrir les disques de chaque carte séparément. Marquer une température élevée puis replier. Les alertes restent lisibles.
- Au moyen de services factices, simuler le réveil, l’annulation et le retour en ligne entre demande et confirmation. Changer la cible et vérifier qu’aucune ancienne confirmation ne s’exécute. Ne pas déclencher une action réelle pendant cette recette.
- Les contrôles automatisés ne remplacent pas la validation d’un réveil matériel. Les cas synthétiques ne prétendent pas reproduire une machine privée.

## Retour arrière

Retirer les associations facultatives. En cas de retour à la version précédente, restaurer le paquet complet 3.0.2 et ses fichiers de langue associés. Ne pas mélanger le JavaScript d’une version avec un fichier compressé plus ancien.
