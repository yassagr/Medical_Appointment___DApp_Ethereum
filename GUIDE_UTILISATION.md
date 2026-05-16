# 🏥 Guide Complet — Application de Rendez-vous Médicaux (DApp)

Ce document contient toutes les informations nécessaires pour comprendre, lancer, utiliser et arrêter l'application décentralisée (DApp) de gestion des rendez-vous médicaux.

---

## 🏗️ 1. Comprendre l'Architecture (Les différents ports)

L'application est divisée en **trois grands composants** qui doivent communiquer entre eux. C'est pour cela que vous voyez plusieurs adresses et ports :

1. **La Blockchain Locale (Ganache) — `http://127.0.0.1:8545`**
   - C'est votre base de données et votre serveur de transactions.
   - Elle simule la blockchain Ethereum sur votre machine.
   - Elle fournit 10 comptes de test avec 1000 faux ETH chacun.

2. **Le Smart Contract (Truffle) — *Déployé sur la blockchain***
   - C'est le code métier (les règles). Il gère les inscriptions, l'argent, les réservations et les remboursements de manière automatique et sécurisée.
   - Il est envoyé (déployé) sur Ganache.

3. **Le Frontend (Interface React) — `http://localhost:3000`**
   - C'est l'interface visuelle (bleu/blanc/gris) que l'utilisateur voit dans son navigateur (Chrome, Firefox, etc.).
   - Le frontend utilise l'extension **MetaMask** pour se connecter à la blockchain (sur le port 8545) et exécuter les actions du Smart Contract.

---

## 🚀 2. Comment Démarrer l'Application (Pas à Pas)

Pour que l'application fonctionne, vous devez lancer les éléments dans un **ordre précis**. Ouvrez plusieurs terminaux (fenêtres de commande) dans le dossier de votre projet (`projet_rendez_vous`).

### ÉTAPE 1 : Démarrer la Blockchain Locale (Terminal 1)
Ouvrez un premier terminal dans le dossier du projet et lancez Ganache :
```bash
npx ganache --port 8545 --deterministic
```
*Attendez que le terminal affiche "RPC Listening on 127.0.0.1:8545". Laissez ce terminal ouvert en arrière-plan.*

### ÉTAPE 2 : Déployer le Smart Contract (Terminal 2)
Ouvrez un deuxième terminal dans le dossier du projet. Vous allez compiler et déployer le contrat sur la blockchain que vous venez d'allumer :
```bash
npx truffle compile
npx truffle migrate --reset
```
*Si tout se passe bien, vous verrez un message "Deploying 'MedicalAppointments'" avec une adresse de contrat.*

### ÉTAPE 3 : Configurer MetaMask dans votre navigateur
1. Installez l'extension **MetaMask** sur Google Chrome ou Brave.
2. Cliquez sur la liste des réseaux en haut à gauche de MetaMask (où il est écrit "Ethereum Mainnet").
3. Cliquez sur **"Ajouter un réseau"** puis **"Ajouter un réseau manuellement"**.
4. Remplissez comme suit :
   - Nom du réseau : `Ganache Local`
   - Nouvelle URL de RPC : `http://127.0.0.1:8545`
   - ID de chaîne : `1337`
   - Symbole de la devise : `ETH`
5. **Importer un compte de test** : 
   - Dans le Terminal 1 (Ganache), vous verrez une liste de "Private Keys" (Clés privées). Copiez la première clé (sans le `(0)`).
   - Dans MetaMask, cliquez sur l'icône de profil en haut au centre, choisissez **"Importer un compte"** et collez la clé privée. Vous aurez maintenant 1000 ETH de test !

### ÉTAPE 4 : Démarrer l'Interface Visuelle (Terminal 2)
Dans le même terminal utilisé pour Truffle (Terminal 2), lancez React :
```bash
npm start
```
*Votre navigateur s'ouvrira automatiquement sur `http://localhost:3000`.*

---

## 📖 3. Comment Utiliser l'Application (Fonctionnalités)

### Si vous êtes "Médecin"
1. **Inscription** : À l'ouverture de la page, sélectionnez "Médecin", entrez votre Nom et votre Spécialité (ex: Cardiologue), puis validez. MetaMask vous demandera de confirmer (c'est gratuit, il y a juste des frais de gaz infimes).
2. **Créer un créneau** : Allez dans l'onglet "Créer un créneau".
   - Choisissez une date dans le futur.
   - Choisissez la durée.
   - Choisissez si c'est Gratuit ou Payant (entrez par exemple `0.05` ETH).
   - Validez via MetaMask.
3. **Gérer les RDV** : Allez dans l'onglet "Mes créneaux".
   - Vous verrez vos créneaux en statut "Disponible".
   - Si un patient réserve, le statut passe à "Réservé".
   - À la fin de la consultation médicale, cliquez sur **"✓ Terminé"**. Le contrat intelligent vous **versera automatiquement le prix de la consultation** sur votre compte MetaMask.
   - Si vous annulez un RDV réservé, le contrat **remboursera automatiquement** le patient.

### Si vous êtes "Patient"
1. **Changer de compte** : Dans MetaMask, importez une 2ème clé privée (le compte numéro 2 de Ganache) pour agir en tant que Patient.
2. **Inscription** : Sélectionnez "Patient", entrez votre Nom, et validez.
3. **Recherche de Médecin** : Allez dans l'onglet "Créneaux disponibles".
   - Vous pouvez utiliser la liste déroulante pour filtrer par spécialité (ex: afficher que les "Cardiologues").
4. **Réserver** : Cliquez sur le bouton "Réserver" d'un créneau.
   - Choisissez votre motif (ex: Urgence, Consultation générale).
   - Validez. MetaMask vous demandera d'envoyer le montant exact demandé par le médecin (ex: 0.05 ETH). L'argent est envoyé et bloqué dans le Smart Contract.
5. **Annuler** : Allez dans l'onglet "Mes rendez-vous". Si vous annulez avant la date, le Smart Contract vous **rembourse instantanément 100% de la somme**.

---

## 🛑 4. Comment Arrêter l'Application

Quand vous avez terminé de travailler ou de tester, voici comment tout éteindre proprement :

1. **Arrêter l'Interface React** : Allez dans le Terminal 2, et appuyez sur les touches `Ctrl + C` (sur Windows/Linux/Mac). Tapez `O` ou `Y` si on vous le demande pour confirmer l'arrêt.
2. **Arrêter la Blockchain Ganache** : Allez dans le Terminal 1, et appuyez également sur `Ctrl + C`. 

> ⚠️ **Note Importante sur Ganache** : Chaque fois que vous redémarrez Ganache, la blockchain est remise à zéro. Vous perdrez les rendez-vous créés et vous devrez refaire l'Étape 2 (`npx truffle migrate --reset`) pour redéployer le contrat sur la "nouvelle" blockchain vide.
