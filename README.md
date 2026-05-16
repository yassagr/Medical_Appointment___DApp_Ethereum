# ⚕️ Rendez-vous Médicaux — DApp Ethereum

Application décentralisée de gestion de rendez-vous médicaux, construite avec **Solidity**, **React** et **Web3.js v4**. Les médecins publient des créneaux de consultation sur la blockchain, les patients les réservent en payant directement en ETH.

---

## Table des matières

1. [Prérequis](#1-prérequis)
2. [Installation & Lancement](#2-installation--lancement)
3. [Configuration MetaMask — Tutoriel complet](#3-configuration-metamask--tutoriel-complet)
4. [Architecture du projet](#4-architecture-du-projet)
5. [Manuel d'utilisation](#5-manuel-dutilisation)
6. [Résolution de problèmes](#6-résolution-de-problèmes)

---

## 1. Prérequis

| Outil | Version recommandée | Vérification |
|---|---|---|
| Node.js | ≥ 18.x | `node --version` |
| npm | ≥ 9.x | `npm --version` |
| Google Chrome ou Brave | Dernière version | — |
| Extension MetaMask | Dernière version | [metamask.io](https://metamask.io) |

---

## 2. Installation & Lancement

### Étape 1 — Cloner et installer les dépendances

```bash
cd projet_rendez_vous
npm install
```

### Étape 2 — Démarrer la blockchain locale (Ganache)

Ouvrez un **premier terminal** et laissez-le ouvert :

```bash
npx ganache --port 8545 --deterministic
```

Attendez le message : `RPC Listening on 127.0.0.1:8545`

> L'option `--deterministic` garantit que les mêmes comptes et clés privées sont générés à chaque redémarrage.

### Étape 3 — Déployer le Smart Contract

Ouvrez un **deuxième terminal** :

```bash
npx truffle migrate --reset
```

Vous devriez voir :
```
Deploying 'MedicalAppointments'
> contract address: 0xe78A0F7E598Cc8b0Bb87894B0F60dD2a88d6a8Ab
```

### Étape 4 — Lancer l'application React

Dans le même terminal :

```bash
npm start
```

L'application s'ouvre automatiquement sur `http://localhost:3000`.

---

## 3. Configuration MetaMask — Tutoriel complet

### 3.1 Installer MetaMask

1. Allez sur [metamask.io/download](https://metamask.io/download/)
2. Cliquez sur **"Install MetaMask for Chrome"**
3. Suivez l'assistant d'installation et créez un nouveau portefeuille (ou importez-en un existant)
4. **Conservez précieusement votre phrase secrète de récupération** (elle ne sera jamais demandée par cette application)

### 3.2 Ajouter le réseau Ganache Local

> **Important :** L'application ajoute automatiquement le réseau Ganache et bascule MetaMask dessus au premier chargement. Si la popup apparaît, cliquez **"Approuver"** puis **"Changer de réseau"**.

Si vous souhaitez l'ajouter manuellement :

1. Ouvrez MetaMask → cliquez sur le sélecteur de réseau en haut (ex : "Ethereum Mainnet")
2. Cliquez **"Ajouter un réseau"** → **"Ajouter un réseau manuellement"**
3. Remplissez les champs :

| Champ | Valeur |
|---|---|
| Nom du réseau | `Ganache Local` |
| Nouvelle URL de RPC | `http://127.0.0.1:8545` |
| ID de chaîne | `1337` |
| Symbole de la devise | `ETH` |

4. Cliquez **"Enregistrer"**

### 3.3 Importer un compte de test Ganache

Les comptes Ganache pré-chargés ont chacun **1000 ETH de test**. Pour les utiliser :

1. Dans MetaMask, cliquez sur **l'icône de profil** (cercle coloré en haut à droite)
2. Choisissez **"Ajouter un compte ou un portefeuille matériel"**
3. Sélectionnez **"Importer un compte"**
4. Choisissez le **Type : Clé privée**
5. Copiez-collez la clé privée du compte souhaité depuis le terminal Ganache :

| Compte | Adresse (publique) | Clé privée |
|---|---|---|
| (0) — Déployeur | `0x90F8bf6A...` | `0x4f3edf983ac636a65a842ce7c78d9aa706d3b113bce9c46f30d7d21715b23b1d` |
| (1) — Test principal | `0xFFcf8FDE...` | `0x6cbed15c793ce57650b9877cf6fa156fbef513c4e6134f022a85b1ffdd59b2a1` |
| (2) — Second utilisateur | `0x22d491BD...` | `0x6370fd033278c143179d81c5526140625662b8daa446c22ee2d73db3707e620c` |
| (3) — Troisième | `0xE11BA2b4...` | `0x646f1ce2fdad0e6deeeb5c7e8e5543bdde65e86029e2fd9fc169899c440a7913` |

> **Recommandation :** Importez au moins les comptes (1) et (2) pour tester les deux rôles simultanément (médecin et patient).

6. Cliquez **"Importer"** — le compte affichera ~999 ETH

### 3.4 Réinitialiser le cache MetaMask après redémarrage de Ganache

Chaque fois que vous redémarrez Ganache, le compteur de transactions (nonce) est remis à zéro. MetaMask conserve l'ancien nonce en cache, ce qui peut bloquer les transactions. Pour corriger cela :

1. Ouvrez MetaMask → cliquez sur les **3 points** en haut à droite
2. Allez dans **Paramètres** → **Avancé**
3. Cliquez sur **"Effacer les données de l'onglet Activité"** (Clear activity tab data)
4. Confirmez — vos fonds sont conservés, seul l'historique est effacé

---

## 4. Architecture du projet

```
projet_rendez_vous/
├── contracts/
│   └── MedicalAppointments.sol   # Smart Contract Solidity (logique métier)
├── migrations/
│   └── 1_deploy_medical.js       # Script de déploiement Truffle
├── src/
│   ├── contracts/
│   │   └── MedicalAppointments.json  # ABI compilé (généré par Truffle)
│   ├── components/
│   │   ├── Navbar.js             # Barre de navigation (compte, rôle)
│   │   ├── Footer.js             # Pied de page (réseau, contrat)
│   │   ├── RegisterPage.js       # Formulaire d'inscription Médecin/Patient
│   │   ├── DoctorDashboard.js    # Dashboard médecin (tabs)
│   │   ├── PatientDashboard.js   # Dashboard patient (tabs)
│   │   ├── CreateSlotForm.js     # Formulaire de création de créneau
│   │   ├── DoctorSlotList.js     # Liste des créneaux du médecin
│   │   ├── AvailableSlots.js     # Créneaux disponibles (vue patient)
│   │   ├── MyAppointments.js     # Mes rendez-vous (vue patient)
│   │   └── AppointmentCard.js    # Carte réutilisable pour un RDV
│   ├── utils/
│   │   └── web3Utils.js          # Fonctions utilitaires (formatage, conversions)
│   ├── App.js                    # Composant racine — connexion blockchain, routage
│   ├── App.css                   # Styles du layout global
│   └── index.css                 # Design system (variables, tokens, composants)
├── debug-web3.js                 # Script de diagnostic Node.js
├── truffle-config.js             # Configuration Truffle
└── package.json
```

### Composants détaillés

| Composant | Rôle |
|---|---|
| `App.js` | Point d'entrée. Gère la connexion MetaMask, le switch réseau automatique vers Ganache (Chain ID 1337), le changement de compte dynamique, et le routage selon le rôle détecté |
| `RegisterPage.js` | Formulaire d'inscription. L'utilisateur choisit son rôle (Médecin / Patient) et soumet une transaction au Smart Contract |
| `DoctorDashboard.js` | Interface à onglets pour le médecin : voir ses créneaux et en créer de nouveaux |
| `PatientDashboard.js` | Interface à onglets pour le patient : parcourir les créneaux disponibles et gérer ses RDV |
| `CreateSlotForm.js` | Formulaire de création de créneau (date, durée, tarif gratuit ou payant) |
| `DoctorSlotList.js` | Affiche les créneaux du médecin avec filtres par statut, et boutons d'action (Annuler, Marquer terminé) |
| `AvailableSlots.js` | Affiche tous les créneaux disponibles avec filtre par spécialité et modale de réservation |
| `MyAppointments.js` | Historique des RDV du patient avec filtre par statut et bouton d'annulation |
| `AppointmentCard.js` | Carte réutilisable affichant les détails d'un RDV et les actions contextuelles selon le rôle |

### Smart Contract — Fonctions principales

| Fonction | Rôle | Payante |
|---|---|---|
| `registerDoctor(name, specialty)` | Inscrire un médecin | Non |
| `registerPatient(name)` | Inscrire un patient | Non |
| `createSlot(timestamp, duration, feeWei)` | Créer un créneau de consultation | Non |
| `bookAppointment(slotId, reasonHash)` | Réserver un créneau | **Oui** (fee du créneau) |
| `cancelSlot(slotId)` | Annuler un créneau (médecin) | Non |
| `cancelBooking(slotId)` | Annuler une réservation (patient, remboursé) | Non |
| `completeAppointment(slotId)` | Marquer un RDV comme terminé (paiement médecin) | Non |
| `getRole(address)` | Retourne "doctor", "patient" ou "none" | Non |

---

## 5. Manuel d'utilisation

### 5.1 Première connexion

1. Ouvrez `http://localhost:3000` dans Chrome/Brave avec MetaMask installé
2. MetaMask affiche une popup **"Connexion"** → cliquez **"Connecter"**
3. Si vous n'êtes pas sur le réseau Ganache, MetaMask affiche une popup de changement de réseau → cliquez **"Changer de réseau"**
4. L'application affiche le statut de connexion : adresse, Chain ID, et le formulaire d'inscription

### 5.2 S'inscrire en tant que Médecin

1. Sur la page d'accueil, cliquez sur la carte **"Médecin"** dans le sélecteur de rôle
2. Entrez votre **Nom complet** (ex : "Dr. Alami Mohammed")
3. Entrez votre **Spécialité** (ex : "Cardiologie")
4. Cliquez **"S'inscrire en tant que Médecin"**
5. MetaMask affiche une popup de confirmation de transaction → cliquez **"Confirmer"**
6. Après confirmation (~2 secondes), le Dashboard Médecin s'affiche

### 5.3 Créer un créneau de consultation (Médecin)

1. Dans le Dashboard Médecin, cliquez l'onglet **"Créer un créneau"**
2. Sélectionnez la **date et l'heure** (doit être dans le futur)
3. Choisissez la **durée** (15 min, 30 min, 45 min, 1h, 1h30)
4. Choisissez le **tarif** : Gratuit ou Payant (saisissez le montant en ETH)
5. Cliquez **"Créer le créneau"** → confirmez dans MetaMask
6. Le créneau apparaît dans l'onglet **"Mes créneaux"** avec le statut "Disponible"

### 5.4 Gérer ses créneaux (Médecin)

Dans l'onglet **"Mes créneaux"** :
- **Filtrer** par statut : Tous / Disponibles / Réservés / Terminés / Annulés
- **Annuler un créneau libre** : bouton "Annuler le créneau" → le créneau passe en "Annulé"
- **Annuler un RDV réservé** : bouton "Annuler & rembourser" → le patient est remboursé automatiquement
- **Marquer un RDV terminé** : bouton "✓ Marquer terminé" → le paiement du patient est transféré au médecin

### 5.5 S'inscrire en tant que Patient

> Utilisez un **compte Ganache différent** de celui du médecin (ex : clé privée du compte (2)).

1. Dans MetaMask, changez de compte → sélectionnez le compte importé pour le patient
2. L'application détecte automatiquement le changement et affiche le formulaire d'inscription
3. Cliquez sur **"Patient"**, entrez votre nom, cliquez **"S'inscrire"** → confirmez dans MetaMask

### 5.6 Réserver un rendez-vous (Patient)

1. Dans le Dashboard Patient, onglet **"Créneaux disponibles"**
2. Filtrez par spécialité si besoin
3. Cliquez **"Réserver ce créneau"** sur la carte souhaitée
4. La modale de confirmation s'ouvre → choisissez le **motif de consultation**
5. Cliquez **"Confirmer la réservation"** → MetaMask affiche le montant à payer (fee du créneau + gas)
6. Confirmez → le RDV apparaît dans **"Mes rendez-vous"** avec le statut "Réservé"

### 5.7 Changer de compte (sans recharger la page)

1. Dans MetaMask, cliquez sur votre avatar → sélectionnez un autre compte
2. L'application détecte **automatiquement** le changement
3. Le rôle du nouveau compte est détecté et le dashboard correspondant s'affiche instantanément
4. Si le nouveau compte n'est pas encore inscrit, la page d'inscription s'affiche

---

## 6. Résolution de problèmes

### "Contrat non déployé sur ce réseau"

**Cause :** Ganache a été redémarré mais le contrat n'a pas été redéployé.

**Solution :**
```bash
npx truffle migrate --reset
```

### "Insufficient funds" dans MetaMask

**Cause :** MetaMask est sur le mauvais réseau (Ethereum Mainnet) au lieu de Ganache Local.

**Solution :** L'application bascule automatiquement vers Ganache. Acceptez la popup de changement de réseau dans MetaMask. Si le problème persiste, allez dans MetaMask → Paramètres → Avancé → **"Effacer les données de l'onglet Activité"**.

### Transaction bloquée / nonce incorrect

**Cause :** Ganache a été redémarré, le nonce MetaMask est désynchronisé.

**Solution :** MetaMask → Paramètres → Avancé → **"Effacer les données de l'onglet Activité"**.

### Solde affiché : 0 ETH sur Ganache

**Cause :** Le compte MetaMask actuel n'a pas été importé depuis Ganache — c'est un compte "créé" (adresse vide).

**Solution :** Importez un compte existant de Ganache via sa clé privée (voir section 3.3).

### Script de diagnostic

En cas de problème persistant, lancez le script de diagnostic :
```bash
node debug-web3.js
```
Il teste la connexion RPC, le solde du compte, la présence du bytecode du contrat, et simule une transaction réelle en bypassant MetaMask.
